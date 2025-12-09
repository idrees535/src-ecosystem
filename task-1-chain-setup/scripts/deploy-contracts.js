const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");

// Configuration
const RPC_URL = process.env.RPC_URL || "http://localhost:8545";
const PRIVATE_KEY = process.env.PRIVATE_KEY || "0x0000000000000000000000000000000000000000000000000000000000000001";
const INITIAL_SUPPLY = ethers.parseEther("1000000"); // 1M SRC tokens

async function deployContracts() {
    console.log("=========================================");
    console.log("Deploying Contracts to XDC Subnet");
    console.log("=========================================\n");

    // Connect to network
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const wallet = new ethers.Wallet(PRIVATE_KEY, provider);

    console.log(`Connected to: ${RPC_URL}`);
    console.log(`Deployer address: ${wallet.address}\n`);

    // Check balance
    const balance = await provider.getBalance(wallet.address);
    console.log(`Deployer balance: ${ethers.formatEther(balance)} ETH\n`);

    if (balance === 0n) {
        console.log("⚠️  Warning: Deployer has zero balance. Please fund the account or use a funded private key.\n");
        console.log("You can get funds by:");
        console.log("1. Using one of the pre-funded accounts from genesis.json");
        console.log("2. Or mining blocks to get rewards\n");
    }

    // Load compiled contract artifacts
    const srcTokenArtifactPath = path.join(__dirname, "../artifacts/contracts/SRCToken.sol/SRCToken.json");
    const mockBridgeArtifactPath = path.join(__dirname, "../artifacts/contracts/MockBridge.sol/MockBridge.json");

    if (!fs.existsSync(srcTokenArtifactPath)) {
        throw new Error("SRCToken artifact not found. Please run 'npm run compile' first.");
    }

    if (!fs.existsSync(mockBridgeArtifactPath)) {
        throw new Error("MockBridge artifact not found. Please run 'npm run compile' first.");
    }

    const srcTokenArtifact = JSON.parse(fs.readFileSync(srcTokenArtifactPath, "utf8"));
    const mockBridgeArtifact = JSON.parse(fs.readFileSync(mockBridgeArtifactPath, "utf8"));

    console.log("Deploying SRC Token...");
    const SRCTokenFactory = new ethers.ContractFactory(
        srcTokenArtifact.abi,
        srcTokenArtifact.bytecode,
        wallet
    );

    const srcToken = await SRCTokenFactory.deploy(INITIAL_SUPPLY);
    const deployTx = srcToken.deploymentTransaction();
    console.log(`  Transaction hash: ${deployTx.hash}`);
    console.log("  Waiting for transaction to be mined...");
    await deployTx.wait();
    await srcToken.waitForDeployment();
    const srcTokenAddress = await srcToken.getAddress();
    console.log(`✓ SRC Token deployed at: ${srcTokenAddress}\n`);

    console.log("Deploying Mock Bridge...");
    const MockBridgeFactory = new ethers.ContractFactory(
        mockBridgeArtifact.abi,
        mockBridgeArtifact.bytecode,
        wallet
    );

    const mockBridge = await MockBridgeFactory.deploy(srcTokenAddress);
    const bridgeDeployTx = mockBridge.deploymentTransaction();
    console.log(`  Transaction hash: ${bridgeDeployTx.hash}`);
    console.log("  Waiting for transaction to be mined...");
    await bridgeDeployTx.wait();
    await mockBridge.waitForDeployment();
    const bridgeAddress = await mockBridge.getAddress();
    console.log(`✓ Mock Bridge deployed at: ${bridgeAddress}\n`);

    // Configure roles
    console.log("Configuring roles...");
    try {
        const grantTx = await srcToken.grantBridgeContract(bridgeAddress);
        console.log(`  Transaction hash: ${grantTx.hash}`);
        await grantTx.wait();
        console.log("✓ Bridge contract role granted\n");
    } catch (error) {
        console.log(`⚠️  Warning: Could not grant bridge role: ${error.message}\n`);
    }

    // Get network info
    const network = await provider.getNetwork();
    const blockNumber = await provider.getBlockNumber();

    // Save deployment addresses
    const deploymentInfo = {
        network: "XDC Subnet",
        chainId: Number(network.chainId),
        rpcUrl: RPC_URL,
        blockNumber: blockNumber,
        contracts: {
            srcToken: srcTokenAddress,
            mockBridge: bridgeAddress
        },
        deployer: wallet.address,
        timestamp: new Date().toISOString(),
        transactions: {
            srcToken: srcToken.deploymentTransaction().hash,
            mockBridge: mockBridge.deploymentTransaction().hash
        }
    };

    const deploymentPath = path.join(__dirname, "../deployments/deployment.json");
    fs.mkdirSync(path.dirname(deploymentPath), { recursive: true });
    fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));
    console.log(`✓ Deployment info saved to: ${deploymentPath}\n`);

    console.log("=========================================");
    console.log("Deployment Complete!");
    console.log("=========================================");
    console.log("\nContract Addresses:");
    console.log(`  SRC Token:  ${srcTokenAddress}`);
    console.log(`  Mock Bridge: ${bridgeAddress}`);
    console.log(`\nNetwork: Chain ID ${network.chainId}`);
    console.log(`Block Number: ${blockNumber}`);
    console.log("\nYou can now use these contracts for:");
    console.log("  - Token transfers");
    console.log("  - Bridge operations");
    console.log("  - Gas fee collection");
    console.log("");
}

deployContracts()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });

