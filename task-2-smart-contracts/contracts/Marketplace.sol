// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./TradeAsset.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title Marketplace
 * @notice Marketplace contract for listing, pledging, and financing tokenized trade assets
 * @dev Handles the complete financing workflow for TradeAsset NFTs
 */
contract Marketplace is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // Listing status
    enum ListingStatus {
        ACTIVE,
        FINANCED,
        CANCELLED
    }

    // Listing structure
    struct Listing {
        uint256 tokenId; // TradeAsset token ID
        address seller; // Owner of the asset
        uint256 askingPrice; // Price in SRC tokens
        uint256 financingAmount; // Amount being financed
        uint256 interestRate; // Annual interest rate (basis points, e.g., 500 = 5%)
        uint256 listingDate; // When listing was created
        ListingStatus status; // Current status
        address financier; // Who financed it (if financed)
        uint256 financingDate; // When it was financed
    }

    // Pledge structure
    struct Pledge {
        uint256 tokenId; // TradeAsset token ID
        address pledgor; // Who is pledging
        address beneficiary; // Who benefits from the pledge
        uint256 pledgeDate; // When pledge was created
        bool isActive; // Whether pledge is active
    }

    // References to other contracts
    TradeAsset public tradeAsset;
    IERC20 public srcToken;

    // Marketplace fee (basis points, e.g., 100 = 1%)
    uint256 public marketplaceFee = 100; // 1% default

    // Fee recipient
    address public feeRecipient;

    // Mappings
    mapping(uint256 => Listing) public listings;
    mapping(uint256 => Pledge) public pledges;
    mapping(address => uint256[]) public userListings;
    mapping(address => uint256[]) public userFinancings;

    // Events
    event AssetListed(
        uint256 indexed tokenId,
        address indexed seller,
        uint256 askingPrice,
        uint256 financingAmount,
        uint256 interestRate
    );

    event AssetFinanced(
        uint256 indexed tokenId,
        address indexed seller,
        address indexed financier,
        uint256 financingAmount,
        uint256 interestRate
    );

    event AssetPledged(
        uint256 indexed tokenId,
        address indexed pledgor,
        address indexed beneficiary
    );

    event ListingCancelled(uint256 indexed tokenId, address indexed seller);

    event MarketplaceFeeUpdated(uint256 oldFee, uint256 newFee);

    /**
     * @notice Constructor
     * @param _tradeAsset Address of TradeAsset contract
     * @param _srcToken Address of SRC Token contract
     * @param _feeRecipient Address to receive marketplace fees
     */
    constructor(
        address _tradeAsset,
        address _srcToken,
        address _feeRecipient
    ) Ownable(msg.sender) {
        require(
            _tradeAsset != address(0),
            "Marketplace: Invalid trade asset address"
        );
        require(
            _srcToken != address(0),
            "Marketplace: Invalid SRC token address"
        );
        require(
            _feeRecipient != address(0),
            "Marketplace: Invalid fee recipient"
        );

        tradeAsset = TradeAsset(_tradeAsset);
        srcToken = IERC20(_srcToken);
        feeRecipient = _feeRecipient;
    }

    /**
     * @notice List a trade asset for financing
     * @param _tokenId Token ID of the TradeAsset
     * @param _askingPrice Asking price in SRC tokens
     * @param _financingAmount Amount to be financed in SRC tokens
     * @param _interestRate Annual interest rate in basis points (e.g., 500 = 5%)
     */
    function listAsset(
        uint256 _tokenId,
        uint256 _askingPrice,
        uint256 _financingAmount,
        uint256 _interestRate
    ) external {
        require(
            tradeAsset.ownerOf(_tokenId) == msg.sender,
            "Marketplace: Not asset owner"
        );
        require(
            _askingPrice > 0,
            "Marketplace: Asking price must be greater than 0"
        );
        require(
            _financingAmount > 0,
            "Marketplace: Financing amount must be greater than 0"
        );
        require(
            _financingAmount <= _askingPrice,
            "Marketplace: Financing amount exceeds asking price"
        );
        require(
            _interestRate <= 10000,
            "Marketplace: Interest rate cannot exceed 100%"
        );
        require(
            listings[_tokenId].status == ListingStatus.ACTIVE ||
                listings[_tokenId].status == ListingStatus.CANCELLED ||
                listings[_tokenId].tokenId == 0,
            "Marketplace: Asset already listed"
        );

        // Get asset metadata
        TradeAsset.AssetMetadata memory metadata = tradeAsset.getAssetMetadata(
            _tokenId
        );
        require(!metadata.isFinanced, "Marketplace: Asset already financed");
        require(
            _financingAmount <= metadata.value,
            "Marketplace: Financing amount exceeds asset value"
        );

        // Create listing
        listings[_tokenId] = Listing({
            tokenId: _tokenId,
            seller: msg.sender,
            askingPrice: _askingPrice,
            financingAmount: _financingAmount,
            interestRate: _interestRate,
            listingDate: block.timestamp,
            status: ListingStatus.ACTIVE,
            financier: address(0),
            financingDate: 0
        });

        userListings[msg.sender].push(_tokenId);

        emit AssetListed(
            _tokenId,
            msg.sender,
            _askingPrice,
            _financingAmount,
            _interestRate
        );
    }

    /**
     * @notice Finance a listed asset
     * @param _tokenId Token ID of the TradeAsset to finance
     */
    function financeAsset(uint256 _tokenId) external nonReentrant {
        Listing storage listing = listings[_tokenId];

        require(
            listing.status == ListingStatus.ACTIVE,
            "Marketplace: Listing not active"
        );
        require(
            listing.seller != msg.sender,
            "Marketplace: Cannot finance own listing"
        );
        require(
            tradeAsset.ownerOf(_tokenId) == listing.seller,
            "Marketplace: Asset ownership changed"
        );

        // Calculate marketplace fee
        uint256 fee = (listing.financingAmount * marketplaceFee) / 10000;
        uint256 amountToSeller = listing.financingAmount - fee;

        // Check financier has enough tokens
        require(
            srcToken.balanceOf(msg.sender) >= listing.financingAmount,
            "Marketplace: Insufficient SRC tokens"
        );

        // Transfer SRC tokens from financier to seller (minus fee)
        srcToken.safeTransferFrom(msg.sender, listing.seller, amountToSeller);

        // Transfer fee to fee recipient
        if (fee > 0) {
            srcToken.safeTransferFrom(msg.sender, feeRecipient, fee);
        }

        // Transfer NFT from seller to financier
        tradeAsset.safeTransferFrom(listing.seller, msg.sender, _tokenId);

        // Update listing
        listing.status = ListingStatus.FINANCED;
        listing.financier = msg.sender;
        listing.financingDate = block.timestamp;

        // Mark asset as financed in TradeAsset contract
        tradeAsset.markAsFinanced(_tokenId, msg.sender);

        // Track user financings
        userFinancings[msg.sender].push(_tokenId);

        emit AssetFinanced(
            _tokenId,
            listing.seller,
            msg.sender,
            listing.financingAmount,
            listing.interestRate
        );
    }

    /**
     * @notice Pledge an asset (collateral for financing)
     * @param _tokenId Token ID of the TradeAsset to pledge
     * @param _beneficiary Address that benefits from the pledge
     */
    function pledgeAsset(uint256 _tokenId, address _beneficiary) external {
        require(
            tradeAsset.ownerOf(_tokenId) == msg.sender,
            "Marketplace: Not asset owner"
        );
        require(_beneficiary != address(0), "Marketplace: Invalid beneficiary");
        require(
            !pledges[_tokenId].isActive,
            "Marketplace: Asset already pledged"
        );

        // Get asset metadata
        TradeAsset.AssetMetadata memory metadata = tradeAsset.getAssetMetadata(
            _tokenId
        );
        require(
            !metadata.isFinanced,
            "Marketplace: Cannot pledge financed asset"
        );

        pledges[_tokenId] = Pledge({
            tokenId: _tokenId,
            pledgor: msg.sender,
            beneficiary: _beneficiary,
            pledgeDate: block.timestamp,
            isActive: true
        });

        emit AssetPledged(_tokenId, msg.sender, _beneficiary);
    }

    /**
     * @notice Cancel a listing
     * @param _tokenId Token ID of the listing to cancel
     */
    function cancelListing(uint256 _tokenId) external {
        Listing storage listing = listings[_tokenId];

        require(
            listing.seller == msg.sender,
            "Marketplace: Not listing seller"
        );
        require(
            listing.status == ListingStatus.ACTIVE,
            "Marketplace: Listing not active"
        );

        listing.status = ListingStatus.CANCELLED;

        emit ListingCancelled(_tokenId, msg.sender);
    }

    /**
     * @notice Get listing details
     * @param _tokenId Token ID
     * @return Listing struct
     */
    function getListing(
        uint256 _tokenId
    ) external view returns (Listing memory) {
        return listings[_tokenId];
    }

    /**
     * @notice Get pledge details
     * @param _tokenId Token ID
     * @return Pledge struct
     */
    function getPledge(uint256 _tokenId) external view returns (Pledge memory) {
        return pledges[_tokenId];
    }

    /**
     * @notice Get user's listings
     * @param _user User address
     * @return Array of token IDs
     */
    function getUserListings(
        address _user
    ) external view returns (uint256[] memory) {
        return userListings[_user];
    }

    /**
     * @notice Get user's financings
     * @param _user User address
     * @return Array of token IDs
     */
    function getUserFinancings(
        address _user
    ) external view returns (uint256[] memory) {
        return userFinancings[_user];
    }

    /**
     * @notice Update marketplace fee (owner only)
     * @param _newFee New fee in basis points
     */
    function setMarketplaceFee(uint256 _newFee) external onlyOwner {
        require(_newFee <= 1000, "Marketplace: Fee cannot exceed 10%");

        uint256 oldFee = marketplaceFee;
        marketplaceFee = _newFee;

        emit MarketplaceFeeUpdated(oldFee, _newFee);
    }

    /**
     * @notice Update fee recipient (owner only)
     * @param _newRecipient New fee recipient address
     */
    function setFeeRecipient(address _newRecipient) external onlyOwner {
        require(_newRecipient != address(0), "Marketplace: Invalid recipient");
        feeRecipient = _newRecipient;
    }
}
