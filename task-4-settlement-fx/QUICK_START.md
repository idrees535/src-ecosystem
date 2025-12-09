# Task 4: Quick Start Guide

## Quick Verification

Run these commands to verify Task 4 is complete:

```bash
cd task-4-settlement-fx

# 1. Run FX & Settlement demo
npm run fx-demo

# 2. Run complete trade lifecycle
npm run lifecycle

# 3. Check event logs
ls -la logs/
cat logs/all-events.jsonl | tail -5
```

## Expected Output

### FX Demo
```
✓ Swap quote received
✓ Swap executed
✓ Settlement created
✓ Settlement confirmed
```

### Lifecycle Demo
```
✓ TradeAsset financed
✓ FX swap completed
✓ Settlement created
✓ Settlement confirmed
✓ LP repayment completed
```

## Event Logs

All events are logged to `logs/` directory:
- `lifecycle_started.jsonl`
- `fx_swap_executed.jsonl`
- `settlement_created.jsonl`
- `settlement_confirmed.jsonl`
- `lp_repayment_completed.jsonl`
- `all-events.jsonl`

## Ripple Service

To start Ripple service separately:
```bash
npm run ripple-server
```

Service runs on: `http://localhost:3001`

## Key Components

- **DEX Service**: UniswapV3 simulation for FX swaps
- **Ripple Service**: Settlement API server
- **Settlement Orchestrator**: Complete lifecycle management
- **Event Logger**: Comprehensive logging

## Status

**Task 4: 100% Complete** ✅

