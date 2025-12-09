const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");

// Configuration
const RPC_URL = process.env.RPC_URL || "http://localhost:8545";
const PRIVATE_KEY = process.env.PRIVATE_KEY || process.exit(1);
const DEPLOYMENT_FILE = path.join(__dirname, "../deployments/deployment.json");

/**
 * Example Flow: Complete Tokenization and Financing Workflow
 * 
 * This script demonstrates:
 * 1. Minting a TradeAsset for an invoice
 * 2. Listing it for financing
 * 3. Transferring ownership via financing smart contract
 */
async function runExampleFlow() {
    console.log("=========================================");
    console.log("Trade Asset Tokenization Flow Example");
    console.log("=========================================\n");

    // Connect to network
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const wallet = new ethers.Wallet(PRIVATE_KEY, provider);

    console.log(`Connected to: ${RPC_URL}`);
    console.log(`Account: ${wallet.address}\n`);

    // Load deployment info
    if (!fs.existsSync(DEPLOYMENT_FILE)) {
        throw new Error("Deployment file not found. Please deploy contracts first.");
    }

    const deployment = JSON.parse(fs.readFileSync(DEPLOYMENT_FILE, "utf8"));
    const { tradeAsset, marketplace, srcToken } = deployment.contracts;

    console.log("Contract Addresses:");
    console.log(`  TradeAsset: ${tradeAsset}`);
    console.log(`  Marketplace: ${marketplace}`);
    console.log(`  SRC Token: ${srcToken}\n`);

    // Load contract ABIs
    const tradeAssetArtifact = JSON.parse(
        fs.readFileSync(path.join(__dirname, "../artifacts/contracts/TradeAsset.sol/TradeAsset.json"), "utf8")
    );
    const marketplaceArtifact = JSON.parse(
        fs.readFileSync(path.join(__dirname, "../artifacts/contracts/Marketplace.sol/Marketplace.json"), "utf8")
    );
    const srcTokenArtifactPath = path.join(__dirname, "../../task-1-chain-setup/artifacts/contracts/SRCToken.sol/SRCToken.json");
    if (!fs.existsSync(srcTokenArtifactPath)) {
        throw new Error(`SRC Token artifact not found at ${srcTokenArtifactPath}`);
    }
    const srcTokenArtifact = JSON.parse(fs.readFileSync(srcTokenArtifactPath, "utf8"));

    // Create contract instances
    const tradeAssetContract = new ethers.Contract(tradeAsset, tradeAssetArtifact.abi, wallet);
    const marketplaceContract = new ethers.Contract(marketplace, marketplaceArtifact.abi, wallet);
    const srcTokenContract = new ethers.Contract(srcToken, srcTokenArtifact.abi, wallet);

    // Create a second wallet to act as financier
    const financierWallet = ethers.Wallet.createRandom().connect(provider);
    console.log(`Financier address: ${financierWallet.address}\n`);

    try {
        // ============================================
        // STEP 1: Mint a TradeAsset for an Invoice
        // ============================================
        console.log("STEP 1: Minting TradeAsset for Invoice");
        console.log("----------------------------------------");

        const invoiceValue = ethers.parseEther("10000"); // 10,000 SRC tokens
        const documentHash = "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco"; // Example IPFS hash
        const tokenURI = "https://ipfs.io/ipfs/QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco";

        console.log(`  Invoice Value: ${ethers.formatEther(invoiceValue)} SRC`);
        console.log(`  Document Hash: ${documentHash}`);
        console.log(`  Minting to: ${wallet.address}...`);

        const mintTx = await tradeAssetContract.mintInvoice(
            wallet.address,
            documentHash,
            invoiceValue,
            tokenURI
        );
        console.log(`  Transaction hash: ${mintTx.hash}`);
        await mintTx.wait();

        // Get the token ID
        const totalSupply = await tradeAssetContract.totalSupply();
        const tokenId = Number(totalSupply);
        console.log(`✓ Invoice NFT minted! Token ID: ${tokenId}\n`);

        // Get asset metadata
        const metadata = await tradeAssetContract.getAssetMetadata(tokenId);
        console.log("  Asset Metadata:");
        console.log(`    Document Type: ${Number(metadata.docType) === 0 ? "INVOICE" : "OTHER"}`);
        console.log(`    Value: ${ethers.formatEther(metadata.value)} SRC`);
        console.log(`    Issuer: ${metadata.issuer}`);
        console.log(`    Issue Date: ${new Date(Number(metadata.issueDate) * 1000).toISOString()}`);
        console.log(`    Is Financed: ${metadata.isFinanced}\n`);

        // ============================================
        // STEP 2: List the Asset for Financing
        // ============================================
        console.log("STEP 2: Listing Asset for Financing");
        console.log("----------------------------------------");

        const askingPrice = invoiceValue; // Full invoice value
        const financingAmount = ethers.parseEther("8000"); // 80% financing (8,000 SRC)
        const interestRate = 500; // 5% annual interest (500 basis points)

        console.log(`  Asking Price: ${ethers.formatEther(askingPrice)} SRC`);
        console.log(`  Financing Amount: ${ethers.formatEther(financingAmount)} SRC`);
        console.log(`  Interest Rate: ${interestRate / 100}% per annum`);
        console.log(`  Listing asset...`);

        // Approve marketplace to transfer NFT (required for financing)
        const approveTx = await tradeAssetContract.approve(marketplace, tokenId);
        await approveTx.wait();
        console.log(`  ✓ Approved marketplace to transfer NFT`);

        const listTx = await marketplaceContract.listAsset(
            tokenId,
            askingPrice,
            financingAmount,
            interestRate
        );
        console.log(`  Transaction hash: ${listTx.hash}`);
        await listTx.wait();
        console.log(`✓ Asset listed for financing!\n`);

        // Get listing details
        const listing = await marketplaceContract.getListing(tokenId);
        console.log("  Listing Details:");
        console.log(`    Status: ${Number(listing.status) === 0 ? "ACTIVE" : "OTHER"}`);
        console.log(`    Seller: ${listing.seller}`);
        console.log(`    Asking Price: ${ethers.formatEther(listing.askingPrice)} SRC`);
        console.log(`    Financing Amount: ${ethers.formatEther(listing.financingAmount)} SRC`);
        console.log(`    Interest Rate: ${Number(listing.interestRate) / 100}%\n`);

        // ============================================
        // STEP 3: Finance the Asset (Transfer Ownership)
        // ============================================
        console.log("STEP 3: Financing the Asset");
        console.log("----------------------------------------");

        // First, we need to fund the financier with native ETH (for gas) and SRC tokens
        console.log(`  Funding financier with native ETH and SRC tokens...`);
        
        // Fund with native ETH for gas
        const ethFundAmount = ethers.parseEther("1"); // 1 ETH for gas
        const ethFundTx = await wallet.sendTransaction({
            to: financierWallet.address,
            value: ethFundAmount
        });
        await ethFundTx.wait();
        console.log(`  ✓ Financier funded with ${ethers.formatEther(ethFundAmount)} ETH for gas`);
        
        // Fund with SRC tokens
        const fundAmount = financingAmount + ethers.parseEther("1000"); // Extra for fees
        const fundTx = await srcTokenContract.transfer(financierWallet.address, fundAmount);
        await fundTx.wait();
        console.log(`  ✓ Financier funded with ${ethers.formatEther(fundAmount)} SRC`);

        // Check financier's balance
        const financierBalance = await srcTokenContract.balanceOf(financierWallet.address);
        console.log(`  Financier balance: ${ethers.formatEther(financierBalance)} SRC`);

        // Create financier's contract instance
        const marketplaceFinancier = marketplaceContract.connect(financierWallet);
        const srcTokenFinancier = srcTokenContract.connect(financierWallet);

        // Approve marketplace to spend SRC tokens
        console.log(`  Approving marketplace to spend SRC tokens...`);
        const approveSrcTx = await srcTokenFinancier.approve(marketplace, financingAmount);
        await approveSrcTx.wait();
        console.log(`  ✓ Approved marketplace`);

        // Finance the asset
        console.log(`  Financing asset (this will transfer ownership)...`);
        const financeTx = await marketplaceFinancier.financeAsset(tokenId);
        console.log(`  Transaction hash: ${financeTx.hash}`);
        await financeTx.wait();
        console.log(`✓ Asset financed! Ownership transferred to financier.\n`);

        // Verify ownership transfer
        const newOwner = await tradeAssetContract.ownerOf(tokenId);
        console.log("  Ownership Verification:");
        console.log(`    Previous Owner: ${wallet.address}`);
        console.log(`    New Owner: ${newOwner}`);
        console.log(`    Ownership Transferred: ${newOwner === financierWallet.address ? "✓ YES" : "✗ NO"}\n`);

        // Check updated listing
        const updatedListing = await marketplaceContract.getListing(tokenId);
        console.log("  Updated Listing:");
        console.log(`    Status: ${Number(updatedListing.status) === 1 ? "FINANCED" : "OTHER"}`);
        console.log(`    Financier: ${updatedListing.financier}`);
        console.log(`    Financing Date: ${new Date(Number(updatedListing.financingDate) * 1000).toISOString()}\n`);

        // Check updated asset metadata
        const updatedMetadata = await tradeAssetContract.getAssetMetadata(tokenId);
        console.log("  Updated Asset Metadata:");
        console.log(`    Is Financed: ${updatedMetadata.isFinanced}`);
        console.log(`    Financier: ${updatedMetadata.financier}\n`);

        // Check balances
        const sellerBalance = await srcTokenContract.balanceOf(wallet.address);
        const financierBalanceAfter = await srcTokenContract.balanceOf(financierWallet.address);
        const marketplaceFee = (financingAmount * BigInt(100)) / BigInt(10000); // 1% fee
        const sellerReceived = financingAmount - marketplaceFee;

        console.log("  Financial Summary:");
        console.log(`    Seller received: ${ethers.formatEther(sellerReceived)} SRC`);
        console.log(`    Marketplace fee: ${ethers.formatEther(marketplaceFee)} SRC`);
        console.log(`    Seller balance: ${ethers.formatEther(sellerBalance)} SRC`);
        console.log(`    Financier balance: ${ethers.formatEther(financierBalanceAfter)} SRC\n`);

        // ============================================
        // Summary
        // ============================================
        console.log("=========================================");
        console.log("Flow Complete! ✓");
        console.log("=========================================");
        console.log("\nSummary:");
        console.log(`  1. ✓ Minted Invoice NFT (Token ID: ${tokenId})`);
        console.log(`  2. ✓ Listed asset for financing`);
        console.log(`  3. ✓ Financed asset - ownership transferred`);
        console.log(`\nToken ID: ${tokenId}`);
        console.log(`Final Owner: ${newOwner}`);
        console.log(`Financing Amount: ${ethers.formatEther(financingAmount)} SRC`);
        console.log("");

    } catch (error) {
        console.error("\n❌ Error in flow:", error.message);
        if (error.transaction) {
            console.error(`Transaction hash: ${error.transaction.hash}`);
        }
        throw error;
    }
}

runExampleFlow()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });

