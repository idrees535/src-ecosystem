const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");

// Configuration
const RPC_URL = process.env.RPC_URL || "http://localhost:8545";
const PRIVATE_KEY = process.env.PRIVATE_KEY || process.exit(1);
const TASK1_DEPLOYMENT = process.env.TASK1_DEPLOYMENT || "../task-1-chain-setup/deployments/deployment.json";

async function deployContracts() {
    console.log("=========================================");
    console.log("Deploying Task 2 Contracts");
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
        throw new Error("Deployer has zero balance. Please fund the account.");
    }

    // Load Task 1 deployment info to get SRC Token address
    let srcTokenAddress;
    if (fs.existsSync(TASK1_DEPLOYMENT)) {
        const task1Deployment = JSON.parse(fs.readFileSync(TASK1_DEPLOYMENT, "utf8"));
        srcTokenAddress = task1Deployment.contracts.srcToken;
        console.log(`Using SRC Token from Task 1: ${srcTokenAddress}\n`);
    } else {
        throw new Error(`Task 1 deployment file not found at ${TASK1_DEPLOYMENT}`);
    }

    // Load compiled contract artifacts
    const tradeAssetArtifactPath = path.join(__dirname, "../artifacts/contracts/TradeAsset.sol/TradeAsset.json");
    const marketplaceArtifactPath = path.join(__dirname, "../artifacts/contracts/Marketplace.sol/Marketplace.json");

    if (!fs.existsSync(tradeAssetArtifactPath)) {
        throw new Error("TradeAsset artifact not found. Please run 'npm run compile' first.");
    }

    if (!fs.existsSync(marketplaceArtifactPath)) {
        throw new Error("Marketplace artifact not found. Please run 'npm run compile' first.");
    }

    const tradeAssetArtifact = JSON.parse(fs.readFileSync(tradeAssetArtifactPath, "utf8"));
    const marketplaceArtifact = JSON.parse(fs.readFileSync(marketplaceArtifactPath, "utf8"));

    // Deploy TradeAsset
    console.log("Deploying TradeAsset...");
    const TradeAssetFactory = new ethers.ContractFactory(
        tradeAssetArtifact.abi,
        tradeAssetArtifact.bytecode,
        wallet
    );

    const tradeAsset = await TradeAssetFactory.deploy("TradeAsset", "TASSET");
    console.log(`  Transaction hash: ${tradeAsset.deploymentTransaction().hash}`);
    console.log("  Waiting for transaction to be mined...");
    await tradeAsset.deploymentTransaction().wait();
    await tradeAsset.waitForDeployment();
    const tradeAssetAddress = await tradeAsset.getAddress();
    console.log(`✓ TradeAsset deployed at: ${tradeAssetAddress}\n`);

    // Deploy Marketplace
    console.log("Deploying Marketplace...");
    const MarketplaceFactory = new ethers.ContractFactory(
        marketplaceArtifact.abi,
        marketplaceArtifact.bytecode,
        wallet
    );

    const marketplace = await MarketplaceFactory.deploy(
        tradeAssetAddress,
        srcTokenAddress,
        wallet.address // Fee recipient
    );
    console.log(`  Transaction hash: ${marketplace.deploymentTransaction().hash}`);
    console.log("  Waiting for transaction to be mined...");
    await marketplace.deploymentTransaction().wait();
    await marketplace.waitForDeployment();
    const marketplaceAddress = await marketplace.getAddress();
    console.log(`✓ Marketplace deployed at: ${marketplaceAddress}\n`);

    // Configure TradeAsset to allow Marketplace to mark assets as financed
    console.log("Configuring TradeAsset...");
    try {
        const configTx = await tradeAsset.setMarketplace(marketplaceAddress);
        console.log(`  Transaction hash: ${configTx.hash}`);
        await configTx.wait();
        console.log("✓ Marketplace address set in TradeAsset\n");
    } catch (error) {
        console.log(`⚠️  Warning: Could not configure TradeAsset: ${error.message}\n`);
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
            tradeAsset: tradeAssetAddress,
            marketplace: marketplaceAddress,
            srcToken: srcTokenAddress
        },
        deployer: wallet.address,
        timestamp: new Date().toISOString(),
        transactions: {
            tradeAsset: tradeAsset.deploymentTransaction().hash,
            marketplace: marketplace.deploymentTransaction().hash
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
    console.log(`  TradeAsset:  ${tradeAssetAddress}`);
    console.log(`  Marketplace: ${marketplaceAddress}`);
    console.log(`  SRC Token:   ${srcTokenAddress}`);
    console.log(`\nNetwork: Chain ID ${network.chainId}`);
    console.log(`Block Number: ${blockNumber}`);
    console.log("\nYou can now:");
    console.log("  - Mint trade assets (invoices, BL, WR)");
    console.log("  - List assets for financing");
    console.log("  - Finance listed assets");
    console.log("  - Pledge assets as collateral");
    console.log("");
}

deployContracts()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });

