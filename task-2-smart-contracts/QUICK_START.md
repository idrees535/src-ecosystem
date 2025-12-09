# Task 2: Quick Start Guide

## Quick Verification

Run these commands to verify Task 2 is complete:

```bash
cd task-2-smart-contracts

# 1. Check contracts are compiled
npm run compile

# 2. Check deployment file exists
cat deployments/deployment.json

# 3. Run example flow
PRIVATE_KEY=0x9e17f39f20c9ebe270d8183b45ac1e35569f17507c51bb3dfd69e1fcb4630cea npm run example-flow
```

## Contract Addresses

- **TradeAsset**: `0x0BB51ac5eD96BBCD1C189a938F92d272b5Ac1da7`
- **Marketplace**: `0x2E13fe1A812D435B8A2b56feb1d01420B1076D9D`
- **SRC Token**: `0xC6a47Fb756cbc46364Bf4e38AE3b65849B9A778A`

## Example Flow Output

The example flow successfully demonstrates:
1. ✅ Minting Invoice NFT (Token ID: 3)
2. ✅ Listing for financing (8,000 SRC at 5% interest)
3. ✅ Financing and ownership transfer

## Status

**Task 2: 100% Complete** ✅

