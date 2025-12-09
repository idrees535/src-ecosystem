# Task 2: Smart Contract Layer (Token + Tokenization Flow)

This task implements the smart contract layer for tokenizing trade documents and creating a marketplace for financing.

## Overview

Task 2 builds on Task 1's infrastructure to create:
- **TradeAsset Contract (ERC721)**: Tokenizes trade documents (invoices, Bills of Lading, Warehouse Receipts)
- **Marketplace Contract**: Enables listing, pledging, and financing of tokenized assets
- **Example Flow**: Demonstrates the complete tokenization and financing workflow

## Requirements

### Contracts to Deploy
1. ✅ SRC Token (ERC20) - Already deployed in Task 1
2. TradeAsset contract (ERC721) - Represents tokenized trade documents
3. Marketplace contract - For listing, pledging, and financing

### Deliverables
- Solidity contracts with comments
- Example flow showing:
  - Minting a TradeAsset for an invoice
  - Listing it for financing
  - Transferring ownership via financing smart contract

## Contract Architecture

```
┌─────────────────────────────────────────┐
│         TradeAsset (ERC721)             │
│  - Invoice NFTs                         │
│  - Bill of Lading NFTs                  │
│  - Warehouse Receipt NFTs               │
└──────────────┬──────────────────────────┘
               │
               │ Uses
               ▼
┌─────────────────────────────────────────┐
│         Marketplace                     │
│  - List assets for financing            │
│  - Pledge assets                        │
│  - Finance assets                       │
│  - Transfer ownership on financing     │
└─────────────────────────────────────────┘
               │
               │ Uses
               ▼
┌─────────────────────────────────────────┐
│         SRC Token (ERC20)               │
│  - Payment token                        │
│  - Gas fees                            │
└─────────────────────────────────────────┘
```

## File Structure

```
task-2-smart-contracts/
├── contracts/
│   ├── TradeAsset.sol          # ERC721 for trade documents
│   └── Marketplace.sol         # Marketplace for financing
├── scripts/
│   ├── deploy-contracts.js     # Deploy all contracts
│   └── example-flow.js         # Complete tokenization flow
├── test/
│   └── TradeAsset.test.js      # Contract tests
├── hardhat.config.js           # Hardhat configuration
├── package.json                # Dependencies
└── README.md                   # This file
```

