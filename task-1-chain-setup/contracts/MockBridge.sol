// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./SRCToken.sol";

/**
 * @title MockBridge
 * @notice Mock bridge contract for bridging tokens between XDC Subnet and XDC Mainnet/Ethereum
 * @dev This is a simplified mock implementation for demonstration purposes
 */
contract MockBridge {
    SRCToken public srcToken;

    // Bridge state
    mapping(bytes32 => bool) public processedDeposits;
    mapping(address => uint256) public lockedBalances;

    // Target chains
    enum TargetChain {
        XDC_MAINNET,
        ETHEREUM
    }

    // Events
    event Deposit(
        address indexed from,
        uint256 amount,
        TargetChain targetChain,
        bytes32 depositId
    );
    event Withdrawal(
        address indexed to,
        uint256 amount,
        TargetChain sourceChain,
        bytes32 depositId
    );
    event BridgeInitialized(address indexed srcToken);

    address public admin;
    bool public bridgeActive;

    modifier onlyAdmin() {
        require(msg.sender == admin, "Bridge: Not admin");
        _;
    }

    modifier bridgeActiveCheck() {
        require(bridgeActive, "Bridge: Not active");
        _;
    }

    constructor(address _srcToken) {
        srcToken = SRCToken(_srcToken);
        admin = msg.sender;
        bridgeActive = true;
        emit BridgeInitialized(_srcToken);
    }

    /**
     * @notice Deposit tokens to bridge to another chain
     * @param _amount Amount of tokens to bridge
     * @param _targetChain Target chain (XDC_MAINNET or ETHEREUM)
     */
    function deposit(
        uint256 _amount,
        TargetChain _targetChain
    ) public bridgeActiveCheck {
        require(_amount > 0, "Bridge: Amount must be greater than 0");
        require(
            srcToken.balanceOf(msg.sender) >= _amount,
            "Bridge: Insufficient balance"
        );

        // Lock tokens in bridge
        srcToken.bridgeDeposit(
            msg.sender,
            _amount,
            _getChainName(_targetChain)
        );
        lockedBalances[msg.sender] += _amount;

        // Generate deposit ID
        bytes32 depositId = keccak256(
            abi.encodePacked(
                msg.sender,
                _amount,
                _targetChain,
                block.timestamp,
                block.number
            )
        );

        processedDeposits[depositId] = true;

        emit Deposit(msg.sender, _amount, _targetChain, depositId);
    }

    /**
     * @notice Withdraw tokens from another chain (mock function)
     * @param _to Recipient address
     * @param _amount Amount to withdraw
     * @param _sourceChain Source chain
     * @param _depositId Deposit ID from source chain
     */
    function withdraw(
        address _to,
        uint256 _amount,
        TargetChain _sourceChain,
        bytes32 _depositId
    ) public onlyAdmin bridgeActiveCheck {
        require(_to != address(0), "Bridge: Invalid recipient");
        require(_amount > 0, "Bridge: Amount must be greater than 0");
        require(!processedDeposits[_depositId], "Bridge: Already processed");

        // Mark as processed
        processedDeposits[_depositId] = true;

        // Mint/release tokens
        srcToken.bridgeWithdraw(_to, _amount);

        emit Withdrawal(_to, _amount, _sourceChain, _depositId);
    }

    /**
     * @notice Get locked balance for an address
     */
    function getLockedBalance(address _user) public view returns (uint256) {
        return lockedBalances[_user];
    }

    /**
     * @notice Check if deposit is processed
     */
    function isDepositProcessed(bytes32 _depositId) public view returns (bool) {
        return processedDeposits[_depositId];
    }

    /**
     * @notice Toggle bridge active status
     */
    function setBridgeActive(bool _active) public onlyAdmin {
        bridgeActive = _active;
    }

    /**
     * @notice Transfer admin role
     */
    function transferAdmin(address _newAdmin) public onlyAdmin {
        require(_newAdmin != address(0), "Bridge: Invalid admin");
        admin = _newAdmin;
    }

    /**
     * @notice Get chain name for logging
     */
    function _getChainName(
        TargetChain _chain
    ) private pure returns (string memory) {
        if (_chain == TargetChain.XDC_MAINNET) {
            return "XDC_MAINNET";
        } else {
            return "ETHEREUM";
        }
    }
}
