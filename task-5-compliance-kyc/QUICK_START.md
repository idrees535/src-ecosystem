# Task 5: Quick Start Guide

## Quick Verification

Run these commands to verify Task 5 is complete:

```bash
cd task-5-compliance-kyc

# 1. Setup DID registry
npm run setup-did

# 2. Run compliance demonstration
npm run demo
```

## Expected Output

### Setup DID
```
✓ DID Registry loaded successfully
Total DID Documents: 4
```

### Compliance Demo
```
✓ DID verification tests
✓ KYC compliance checks
✓ Tokenization compliance (allow/block)
✓ Settlement compliance (allow/block)
✓ Middleware integration
```

## Test Addresses

- `0xDAeF06C0f7824467d497612F1B0F81FECc47AeAe` - ✓ Verified (KYC: true)
- `0x53BbA67e44Aa6A8b3145b1c7fcfdb1D42a3c726a` - ✓ Verified (KYC: true)
- `0xEBa385aF942f897266Dbd1cDCEF095D761fCb175` - ✗ Unverified (KYC: false)

## Compliance Rules

- **Tokenization**: Requires KYC = true
- **Settlement**: Requires both parties KYC = true
- **Blocking**: Operations blocked if KYC = false

## Start Middleware

To listen to real blockchain events:
```bash
npm start
```

## Status

**Task 5: 100% Complete** ✅

**All 5 Tasks: 100% Complete** 🎉

