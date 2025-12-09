These are the tasks 

1. Chain Setup & Network Architecture (XDC Subnet / L2)
Goal: Assess infrastructure and protocol-level understanding.
Task:
Set up a private subnet (L2) on top of XDC an EVM chain using available SDK or framework (e.g. XDC Subnet Framework).
Configure nodes, validators, and gas token (SRC Token).
Implement basic bridge (or mock bridge) to XDC mainnet or Ethereum.
Deliverables:
docker-compose or Terraform scripts for node deployment.
Docs on validator setup and network parameters (block time, consensus type).
Logs showing chain deployed and running locally or on testnet.

2. Smart Contract Layer (Token + Tokenization Flow)
Goal: Test Solidity and asset logic understanding.
Task:
Deploy: 
SRC Token (ERC20) with roles for gas fees, liquidity boost pool, brige to other chain etc....
TradeAsset contract (ERC721 or ERC1155) to represent tokenized trade documents (invoice, BL, WR).
Marketplace contract where tokenized assets can be listed, pledged, or financed.
Deliverables:
Solidity contracts with comments.
Example flow showing: 
Minting a TradeAsset for an invoice.
Listing it for financing.
Transferring ownership via financing smart contract.

3. Wallet & MPC Automation
Goal: Check ability to handle crypto custody securely and automate workflows.
Task:
Integrate or simulate an MPC wallet module (using open-source tools like ZenGo-X tss-lib or lit protocol, Safeheron’s MPC SDK).
Demonstrate: 
Auto-investment from LP pool upon trade approval.
Auto-withdrawal to exporter after settlement.
Auto-swap between stablecoins for FX.
Deliverables:
Node.js or Python microservice that triggers these on-chain actions.
Script demonstrating transaction flow from approval → wallet action → event confirmation.

4. Settlement & FX Simulation
Goal: Assess ability to integrate off-chain systems (Ripple rails or DEX).
Task:
Mock or integrate with: 
A DEX (e.g., UniswapV3 on testnet) for stablecoin FX swaps.
A simulated Ripple settlement service via API.
Demonstrate trade lifecycle: 
TradeAsset financed → FX swap → Settlement confirmation → LP repayment.
Deliverables:
Scripts simulating end-to-end FX and settlement.
Event logs and JSON payloads for each step.

5. Compliance & KYC-KYB Hook
Goal: Verify you can integrate our AI-based compliance and DID logic.
Task:
Build a compliance check middleware that: 
Verifies wallet address via dummy DID JSON.
Blocks tokenization or settlement if KYC flag = false.
Deliverables:
Middleware service in Node.js that listens to on-chain events and applies compliance logic before executing functions.

Can you help me complete all these tasks one by one let's start with first one