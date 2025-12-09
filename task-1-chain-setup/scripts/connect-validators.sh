#!/bin/bash

# Script to connect validators as peers

echo "Connecting validators..."

# Get validator-1 enode
VALIDATOR1_ENODE=$(docker exec xdc-subnet-validator-1 geth --exec "admin.nodeInfo.enode" attach /data/geth.ipc 2>/dev/null | tr -d '"' | sed 's/@127.0.0.1/@172.20.0.10/')

echo "Validator-1 enode: $VALIDATOR1_ENODE"

# Connect validator-2 to validator-1
RESULT=$(curl -s -X POST http://localhost:8547 \
  -H "Content-Type: application/json" \
  -d "{\"jsonrpc\":\"2.0\",\"method\":\"admin_addPeer\",\"params\":[\"$VALIDATOR1_ENODE\"],\"id\":1}")

if echo "$RESULT" | grep -q '"result":true'; then
    echo "✓ Validators connected successfully"
else
    echo "✗ Failed to connect validators"
    echo "$RESULT"
fi

# Verify connection
sleep 2
PEERS=$(curl -s -X POST http://localhost:8547 \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"admin_peers","params":[],"id":1}' | \
  python3 -c "import sys, json; print(len(json.load(sys.stdin).get('result', [])))" 2>/dev/null)

echo "Validator-2 peer count: $PEERS"

