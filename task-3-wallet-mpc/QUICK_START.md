# Task 3: Quick Start Guide

## Quick Verification

Run these commands to verify Task 3 is complete:

```bash
cd task-3-wallet-mpc

# 1. Setup MPC wallet
npm run setup-mpc

# 2. Run demonstration flow
npm run demo
```

## Expected Output

### Setup MPC
```
✓ MPC Wallet Address: 0x...
✓ Parties: 3, Threshold: 2
```

### Demo Flow
```
✓ MPC Wallet initialized
✓ Contracts loaded
✓ Auto-investment completed
✓ Auto-withdrawal completed
✓ Auto-swap completed
```

## Integration Test

To test with real blockchain events:

```bash
# Terminal 1: Start automation service
npm start

# Terminal 2: Trigger events
cd ../task-2-smart-contracts
PRIVATE_KEY=<key> npm run example-flow
```

## Key Components

- **MPC Wallet**: Secure multi-party wallet (simulated)
- **Event Listener**: Monitors blockchain events
- **Automation Service**: Triggers automated actions
- **Swap Service**: Handles FX swaps

## Status

**Task 3: 100% Complete** ✅

