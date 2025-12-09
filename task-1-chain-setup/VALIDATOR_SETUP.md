# Validator Setup and Network Parameters

## Network Architecture

The XDC Subnet is configured as a private Proof of Authority (PoA) network using the Clique consensus algorithm.

## Consensus Mechanism

**Type**: Clique (Proof of Authority)
- **Block Time**: 5 seconds
- **Epoch**: 30,000 blocks
- **Signers**: Pre-configured validator addresses

## Validator Nodes

### Validator-1
- **Container Name**: `xdc-subnet-validator-1`
- **Address**: `0x0000000000000000000000000000000000000001`
- **RPC Endpoint**: `http://localhost:8545`
- **WebSocket**: `ws://localhost:8546`
- **P2P Port**: 30303
- **IP Address**: 172.20.0.10
- **Mining**: Enabled
- **Threads**: 1

### Validator-2
- **Container Name**: `xdc-subnet-validator-2`
- **Address**: `0x0000000000000000000000000000000000000002`
- **RPC Endpoint**: `http://localhost:8547`
- **WebSocket**: `ws://localhost:8548`
- **P2P Port**: 30304
- **IP Address**: 172.20.0.11
- **Mining**: Enabled
- **Threads**: 1

### RPC Node (Non-validator)
- **Container Name**: `xdc-subnet-rpc-node`
- **RPC Endpoint**: `http://localhost:8549`
- **WebSocket**: `ws://localhost:8550`
- **P2P Port**: 30305
- **IP Address**: 172.20.0.12
- **Mining**: Disabled (read-only)

## Network Parameters

### Chain Configuration
- **Chain ID**: 2024
- **Network ID**: 2024
- **Gas Limit**: 134,217,728 (128M gas)
- **Difficulty**: 1 (PoA - difficulty is minimal)

### Genesis Block Allocations
- Validator-1: 1,000,000 XDC
- Validator-2: 1,000,000 XDC
- Additional account: 1,000,000 XDC

### EIP Support
All major Ethereum Improvement Proposals are enabled from block 0:
- EIP-150 (Gas cost changes)
- EIP-155 (Simple replay attack protection)
- EIP-158 (State clearing)
- EIP-160 (EXP cost increase)
- EIP-161 (State trie clearing)
- EIP-170 (Contract code size limit)
- EIP-1884 (Repricing for trie-size-dependent opcodes)
- EIP-2028 (Calldata gas cost reduction)
- EIP-2200 (Net gas metering)
- EIP-2565 (ModExp gas cost)
- EIP-2929 (Gas cost increases for state access opcodes)
- EIP-2930 (Optional access lists)

## Adding a New Validator

### Step 1: Create Validator Account

```bash
# Create new account
docker run --rm -v $(pwd)/validator3-data:/data \
  ethereum/client-go:latest \
  account new --datadir /data

# Note the address that is generated
```

### Step 2: Initialize Node

```bash
# Initialize with genesis
docker run --rm \
  -v $(pwd)/validator3-data:/data \
  -v $(pwd)/config/genesis.json:/genesis.json \
  ethereum/client-go:latest \
  init /genesis.json --datadir /data
```

### Step 3: Update Genesis File

Add the new validator address to the `extraData` field in `genesis.json`. The `extraData` field contains the list of signers for Clique consensus.

### Step 4: Add to Docker Compose

Add a new service to `docker-compose.yml`:

```yaml
validator-3:
  image: ethereum/client-go:latest
  container_name: xdc-subnet-validator-3
  command:
    - --datadir=/data
    - --networkid=2024
    - --http
    - --http.addr=0.0.0.0
    - --http.port=8545
    - --http.api=eth,net,web3,personal,admin,miner,txpool
    - --mine
    - --miner.threads=1
    - --miner.etherbase=<VALIDATOR_3_ADDRESS>
    - --unlock=<VALIDATOR_3_ADDRESS>
    - --password=/data/password.txt
    - --nodiscover
    - --maxpeers=2
    - --port=30303
    - --bootnodes=enode://<BOOTNODE_ENODE>
  volumes:
    - validator3-data:/data
    - ./config/genesis.json:/data/genesis.json:ro
    - ./config/password.txt:/data/password.txt:ro
  networks:
    xdc-subnet:
      ipv4_address: 172.20.0.13
```

### Step 5: Propose Validator (Existing Validators)

Existing validators need to propose the new validator:

```bash
# From validator-1 or validator-2
curl -X POST http://localhost:8545 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc":"2.0",
    "method":"clique_propose",
    "params":["<NEW_VALIDATOR_ADDRESS>", true],
    "id":1
  }'
```

### Step 6: Restart Network

```bash
docker-compose down
docker-compose up -d
```

## Removing a Validator

### Step 1: Propose Removal

```bash
curl -X POST http://localhost:8545 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc":"2.0",
    "method":"clique_propose",
    "params":["<VALIDATOR_ADDRESS>", false],
    "id":1
  }'
```

### Step 2: Wait for Epoch

The removal takes effect after the next epoch (30,000 blocks).

## Validator Operations

### Check Validator Status

```bash
# Get list of signers
curl -X POST http://localhost:8545 \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"clique_getSigners","params":["latest"],"id":1}'

# Get proposals
curl -X POST http://localhost:8545 \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"clique_getSignersAtHash","params":["<BLOCK_HASH>"],"id":1}'
```

### Start/Stop Mining

```bash
# Start mining
curl -X POST http://localhost:8545 \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"miner_start","params":[1],"id":1}'

# Stop mining
curl -X POST http://localhost:8545 \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"miner_stop","params":[],"id":1}'
```

### Check Mining Status

```bash
curl -X POST http://localhost:8545 \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"eth_mining","params":[],"id":1}'
```

## Network Monitoring

### Block Production Rate

```bash
# Get latest block
curl -X POST http://localhost:8545 \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}'

# Monitor block time
watch -n 1 'curl -s -X POST http://localhost:8545 -H "Content-Type: application/json" -d "{\"jsonrpc\":\"2.0\",\"method\":\"eth_blockNumber\",\"params\":[],\"id\":1}" | jq -r .result'
```

### Validator Performance

```bash
# Get block by number with validator info
curl -X POST http://localhost:8545 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc":"2.0",
    "method":"eth_getBlockByNumber",
    "params":["latest", true],
    "id":1
  }' | jq '.result.miner'
```

## Security Considerations

1. **Private Keys**: Store validator private keys securely. Never commit them to version control.

2. **Network Isolation**: In production, use proper network isolation and firewall rules.

3. **Access Control**: Restrict RPC access to trusted IPs only.

4. **Validator Distribution**: Distribute validators across different geographic locations and infrastructure providers.

5. **Monitoring**: Set up monitoring and alerting for validator uptime and block production.

6. **Backup**: Regularly backup validator keys and node data.

## Troubleshooting

### Validator Not Producing Blocks

1. Check if mining is enabled:
   ```bash
   curl -X POST http://localhost:8545 \
     -H "Content-Type: application/json" \
     -d '{"jsonrpc":"2.0","method":"eth_mining","params":[],"id":1}'
   ```

2. Verify validator is in signer list:
   ```bash
   curl -X POST http://localhost:8545 \
     -H "Content-Type: application/json" \
     -d '{"jsonrpc":"2.0","method":"clique_getSigners","params":["latest"],"id":1}'
   ```

3. Check logs for errors:
   ```bash
   docker-compose logs validator-1
   ```

### Nodes Not Syncing

1. Verify network connectivity:
   ```bash
   docker-compose exec validator-1 ping validator-2
   ```

2. Check peer count:
   ```bash
   curl -X POST http://localhost:8545 \
     -H "Content-Type: application/json" \
     -d '{"jsonrpc":"2.0","method":"net_peerCount","params":[],"id":1}'
   ```

3. Verify bootnode configuration

## Performance Tuning

### Block Time Adjustment

To change block time, update the `period` field in `genesis.json`:

```json
"clique": {
  "period": 5,  // Block time in seconds
  "epoch": 30000
}
```

### Gas Limit Adjustment

Update `gasLimit` in `genesis.json`:

```json
"gasLimit": "0x8000000"  // 134,217,728 in hex
```

### Mining Threads

Adjust `--miner.threads` in `docker-compose.yml` based on CPU cores available.

