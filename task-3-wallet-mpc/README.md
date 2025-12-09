# Task 3: Wallet & MPC Automation

This task implements automated wallet operations using MPC (Multi-Party Computation) wallet technology for secure crypto custody and workflow automation.

## Overview

Task 3 builds on Tasks 1 and 2 to create:
- **MPC Wallet Module**: Secure multi-party wallet for automated operations
- **Automation Microservice**: Listens to on-chain events and triggers automated actions
- **Automated Workflows**:
  - Auto-investment from LP pool upon trade approval
  - Auto-withdrawal to exporter after settlement
  - Auto-swap between stablecoins for FX

## Requirements

### Integration
- Integrate or simulate MPC wallet (tss-lib, lit protocol, or Safeheron's MPC SDK)
- Demonstrate automated workflows triggered by on-chain events

### Deliverables
- Node.js or Python microservice triggering on-chain actions
- Script demonstrating transaction flow: approval → wallet action → event confirmation

## Architecture

```
┌─────────────────────────────────────────┐
│      On-Chain Events                     │
│  - TradeAsset financed                   │
│  - Settlement confirmed                  │
│  - Trade approved                        │
└──────────────┬────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│   Event Listener Microservice            │
│   - Listens to blockchain events         │
│   - Processes event data                 │
│   - Triggers automated actions           │
└──────────────┬────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│      MPC Wallet Module                   │
│   - Secure key management                │
│   - Transaction signing                  │
│   - Multi-party computation              │
└──────────────┬────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│   Automated Actions                      │
│   - LP pool investment                   │
│   - Exporter withdrawal                  │
│   - Stablecoin swap                      │
└─────────────────────────────────────────┘
```

## File Structure

```
task-3-wallet-mpc/
├── src/
│   ├── mpc/
│   │   ├── mpc-wallet.js          # MPC wallet implementation
│   │   └── key-share-manager.js   # Key share management
│   ├── services/
│   │   ├── event-listener.js      # Blockchain event listener
│   │   ├── automation-service.js  # Automation logic
│   │   └── swap-service.js        # FX swap service
│   └── utils/
│       └── contract-helpers.js     # Contract interaction helpers
├── scripts/
│   ├── demo-flow.js               # Complete demonstration flow
│   └── setup-mpc.js               # MPC wallet setup
├── config/
│   └── contracts.json              # Contract addresses
├── package.json
└── README.md
```

