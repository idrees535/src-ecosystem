// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title TradeAsset
 * @notice ERC721 contract for tokenizing trade documents
 * @dev Represents tokenized trade documents such as invoices, Bills of Lading (BL), and Warehouse Receipts (WR)
 */
contract TradeAsset is ERC721, ERC721URIStorage, Ownable {
    // Token ID counter
    uint256 private _tokenIdCounter;

    // Document types
    enum DocumentType {
        INVOICE,
        BILL_OF_LADING,
        WAREHOUSE_RECEIPT
    }

    // Asset metadata structure
    struct AssetMetadata {
        DocumentType docType;
        string documentHash; // IPFS hash or document reference
        uint256 value; // Asset value in SRC tokens
        address issuer; // Who issued/minted the asset
        uint256 issueDate; // Timestamp when asset was created
        bool isFinanced; // Whether asset has been financed
        address financier; // Address that financed the asset
    }

    // Mapping from token ID to metadata
    mapping(uint256 => AssetMetadata) public assetMetadata;

    // Mapping from issuer to their token IDs
    mapping(address => uint256[]) public issuerTokens;

    // Marketplace address (can mark assets as financed)
    address public marketplace;

    // Events
    event AssetMinted(
        uint256 indexed tokenId,
        address indexed issuer,
        DocumentType docType,
        uint256 value,
        string documentHash
    );

    event AssetFinanced(
        uint256 indexed tokenId,
        address indexed financier,
        uint256 financingAmount
    );

    /**
     * @notice Constructor
     * @param _name Token name
     * @param _symbol Token symbol
     */
    constructor(
        string memory _name,
        string memory _symbol
    ) ERC721(_name, _symbol) Ownable(msg.sender) {}

    /**
     * @notice Mint a new trade asset
     * @param _to Address to mint the token to
     * @param _docType Type of document (INVOICE, BILL_OF_LADING, WAREHOUSE_RECEIPT)
     * @param _documentHash IPFS hash or reference to the document
     * @param _value Value of the asset in SRC tokens
     * @param _tokenURI URI for the token metadata
     * @return tokenId The ID of the newly minted token
     */
    function mintAsset(
        address _to,
        DocumentType _docType,
        string memory _documentHash,
        uint256 _value,
        string memory _tokenURI
    ) public returns (uint256) {
        require(_to != address(0), "TradeAsset: Cannot mint to zero address");
        require(_value > 0, "TradeAsset: Asset value must be greater than 0");
        require(
            bytes(_documentHash).length > 0,
            "TradeAsset: Document hash required"
        );

        // Increment token ID
        _tokenIdCounter++;
        uint256 tokenId = _tokenIdCounter;

        // Mint the NFT
        _safeMint(_to, tokenId);
        _setTokenURI(tokenId, _tokenURI);

        // Store metadata
        assetMetadata[tokenId] = AssetMetadata({
            docType: _docType,
            documentHash: _documentHash,
            value: _value,
            issuer: msg.sender,
            issueDate: block.timestamp,
            isFinanced: false,
            financier: address(0)
        });

        // Track issuer's tokens
        issuerTokens[msg.sender].push(tokenId);

        emit AssetMinted(tokenId, msg.sender, _docType, _value, _documentHash);

        return tokenId;
    }

    /**
     * @notice Mint an invoice asset (convenience function)
     * @param _to Address to mint the token to
     * @param _documentHash IPFS hash or reference to the invoice
     * @param _value Invoice value in SRC tokens
     * @param _tokenURI URI for the token metadata
     * @return tokenId The ID of the newly minted token
     */
    function mintInvoice(
        address _to,
        string memory _documentHash,
        uint256 _value,
        string memory _tokenURI
    ) external returns (uint256) {
        return
            mintAsset(
                _to,
                DocumentType.INVOICE,
                _documentHash,
                _value,
                _tokenURI
            );
    }

    /**
     * @notice Mint a Bill of Lading asset (convenience function)
     * @param _to Address to mint the token to
     * @param _documentHash IPFS hash or reference to the BL
     * @param _value BL value in SRC tokens
     * @param _tokenURI URI for the token metadata
     * @return tokenId The ID of the newly minted token
     */
    function mintBillOfLading(
        address _to,
        string memory _documentHash,
        uint256 _value,
        string memory _tokenURI
    ) external returns (uint256) {
        return
            mintAsset(
                _to,
                DocumentType.BILL_OF_LADING,
                _documentHash,
                _value,
                _tokenURI
            );
    }

    /**
     * @notice Mint a Warehouse Receipt asset (convenience function)
     * @param _to Address to mint the token to
     * @param _documentHash IPFS hash or reference to the WR
     * @param _value WR value in SRC tokens
     * @param _tokenURI URI for the token metadata
     * @return tokenId The ID of the newly minted token
     */
    function mintWarehouseReceipt(
        address _to,
        string memory _documentHash,
        uint256 _value,
        string memory _tokenURI
    ) external returns (uint256) {
        return
            mintAsset(
                _to,
                DocumentType.WAREHOUSE_RECEIPT,
                _documentHash,
                _value,
                _tokenURI
            );
    }

    /**
     * @notice Set marketplace address (owner only)
     * @param _marketplace Marketplace contract address
     */
    function setMarketplace(address _marketplace) external onlyOwner {
        require(
            _marketplace != address(0),
            "TradeAsset: Invalid marketplace address"
        );
        marketplace = _marketplace;
    }

    /**
     * @notice Mark an asset as financed (only callable by marketplace)
     * @param _tokenId Token ID to mark as financed
     * @param _financier Address that financed the asset
     */
    function markAsFinanced(uint256 _tokenId, address _financier) external {
        require(
            msg.sender == owner() || msg.sender == marketplace,
            "TradeAsset: Only owner or marketplace can mark as financed"
        );
        require(
            _ownerOf(_tokenId) != address(0),
            "TradeAsset: Token does not exist"
        );
        require(
            !assetMetadata[_tokenId].isFinanced,
            "TradeAsset: Asset already financed"
        );

        assetMetadata[_tokenId].isFinanced = true;
        assetMetadata[_tokenId].financier = _financier;

        emit AssetFinanced(_tokenId, _financier, assetMetadata[_tokenId].value);
    }

    /**
     * @notice Get asset metadata
     * @param _tokenId Token ID
     * @return metadata Asset metadata struct
     */
    function getAssetMetadata(
        uint256 _tokenId
    ) external view returns (AssetMetadata memory) {
        require(
            _ownerOf(_tokenId) != address(0),
            "TradeAsset: Token does not exist"
        );
        return assetMetadata[_tokenId];
    }

    /**
     * @notice Get all tokens issued by an address
     * @param _issuer Issuer address
     * @return Array of token IDs
     */
    function getIssuerTokens(
        address _issuer
    ) external view returns (uint256[] memory) {
        return issuerTokens[_issuer];
    }

    /**
     * @notice Get total number of minted tokens
     * @return Total supply
     */
    function totalSupply() external view returns (uint256) {
        return _tokenIdCounter;
    }

    // Override required by Solidity
    function tokenURI(
        uint256 tokenId
    ) public view override(ERC721, ERC721URIStorage) returns (string memory) {
        return super.tokenURI(tokenId);
    }

    // Override required by Solidity
    function supportsInterface(
        bytes4 interfaceId
    ) public view override(ERC721, ERC721URIStorage) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
