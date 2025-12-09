# Task 5: Compliance & KYC-KYB Hook

This task implements a compliance middleware service that verifies wallet addresses via DID (Decentralized Identifier) and enforces KYC/KYB checks before allowing tokenization or settlement operations.

## Overview

Task 5 builds on all previous tasks to add:
- **DID Verification Service**: Verifies wallet addresses via dummy DID JSON
- **KYC/KYB Checker**: Validates compliance flags
- **Compliance Middleware**: Blocks operations if KYC is false
- **Event Integration**: Listens to on-chain events and applies compliance logic

## Requirements

### Compliance Logic
- Verify wallet address via dummy DID JSON
- Check KYC/KYB flags
- Block tokenization if KYC flag = false
- Block settlement if KYC flag = false

### Deliverables
- Middleware service in Node.js
- Listens to on-chain events
- Applies compliance logic before executing functions

## Architecture

```
┌─────────────────────────────────────────┐
│      On-Chain Events                     │
│  - AssetMinted                           │
│  - AssetFinanced                         │
│  - Settlement Created                    │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│   Event Listener                        │
│   - Monitors blockchain events          │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│   Compliance Middleware                 │
│   - Intercepts events                   │
│   - Applies compliance checks           │
└──────────────┬──────────────────────────┘
               │
               ├──────────────┬──────────────┐
               │              │              │
               ▼              ▼              ▼
    ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
    │ DID Service  │ │ KYC Checker │ │ KYB Checker  │
    └──────────────┘ └──────────────┘ └──────────────┘
               │              │              │
               └──────────────┼──────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │  Allow/Block     │
                    │  Operation       │
                    └─────────────────┘
```

## File Structure

```
task-5-compliance-kyc/
├── src/
│   ├── services/
│   │   ├── compliance-middleware.js    # Main middleware
│   │   ├── did-service.js               # DID verification
│   │   └── kyc-kyb-service.js           # KYC/KYB checks
│   ├── listeners/
│   │   └── event-listener.js            # Blockchain event listener
│   └── utils/
│       └── contract-helpers.js          # Contract loading
├── data/
│   └── did-registry.json                # Dummy DID registry
├── scripts/
│   ├── compliance-demo.js               # Compliance demonstration
│   └── setup-did.js                      # Setup DID registry
├── package.json
└── README.md
```

