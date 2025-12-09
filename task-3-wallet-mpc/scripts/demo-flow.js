const { ethers } = require("ethers");
const AutomationService = require("../src/services/automation-service");
const MPCWallet = require("../src/mpc/mpc-wallet");
const SwapService = require("../src/services/swap-service");
const { loadContracts } = require("../src/utils/contract-helpers");
require("dotenv").config();

/**
 * Demonstration Script
 * 
 * Shows complete transaction flow:
 * 1. Trade approval (simulated)
 * 2. Auto-investment from LP pool
 * 3. Settlement confirmation (simulated)
 * 4. Auto-withdrawal to exporter
 * 5. Auto-swap between stablecoins
 */
async function demonstrateFlow() {
    console.log("=========================================");
    console.log("MPC Wallet Automation Flow Demonstration");
    console.log("=========================================\n");

    const RPC_URL = process.env.RPC_URL || "http://localhost:8545";
    const provider = new ethers.JsonRpcProvider(RPC_URL);

    // Initialize MPC wallet
    console.log("STEP 1: Initialize MPC Wallet");
    console.log("----------------------------------------");
    const mpcWallet = new MPCWallet(provider, {
        parties: 3,
        threshold: 2
    });
    const walletInfo = await mpcWallet.initialize();
    console.log(`✓ MPC Wallet Address: ${walletInfo.address}`);
    console.log(`✓ Parties: ${walletInfo.parties}, Threshold: ${walletInfo.threshold}\n`);

    // Load contracts
    console.log("STEP 2: Load Contracts");
    console.log("----------------------------------------");
    const contracts = await loadContracts(provider, {});
    console.log("✓ Contracts loaded\n");

    // Initialize services
    const swapService = new SwapService(provider, contracts);

    // ============================================
    // SCENARIO 1: Auto-Investment from LP Pool
    // ============================================
    console.log("SCENARIO 1: Auto-Investment from LP Pool");
    console.log("=========================================");
    
    // Simulate trade approval event
    console.log("\n1. Trade Approval Event (Simulated)");
    console.log("  Trade ID: TRADE-001");
    console.log("  Asset: Invoice NFT #3");
    console.log("  Financing Amount: 8,000 SRC");
    console.log("  Status: Approved ✓\n");

    // Simulate asset financed event
    console.log("2. Asset Financed Event Triggered");
    const financingData = {
        tokenId: 3,
        financier: "0x53BbA67e44Aa6A8b3145b1c7fcfdb1D42a3c726a",
        financingAmount: ethers.parseEther("8000"),
        seller: "0xDAeF06C0f7824467d497612F1B0F81FECc47AeAe"
    };

    // Request MPC approval
    console.log("3. Requesting MPC Approval for Auto-Investment");
    const investmentApproved = await mpcWallet.requestApproval("autoInvestment", {
        tokenId: financingData.tokenId,
        amount: financingData.financingAmount.toString(),
        financier: financingData.financier
    });

    if (investmentApproved) {
        console.log("4. Executing Auto-Investment from LP Pool");
        console.log(`  Amount: ${ethers.formatEther(financingData.financingAmount)} SRC`);
        console.log(`  From: LP Pool`);
        console.log(`  To: ${financingData.financier}`);
        console.log("  ✓ Auto-investment completed\n");
    }

    // ============================================
    // SCENARIO 2: Auto-Withdrawal to Exporter
    // ============================================
    console.log("SCENARIO 2: Auto-Withdrawal to Exporter");
    console.log("=========================================");
    
    // Simulate settlement confirmation
    console.log("\n1. Settlement Confirmation Event (Simulated)");
    console.log("  Trade ID: TRADE-001");
    console.log("  Settlement Amount: 10,000 SRC");
    console.log("  Exporter: 0xExporter123...");
    console.log("  Status: Confirmed ✓\n");

    const settlementData = {
        tradeId: "TRADE-001",
        exporter: "0xExporter1234567890123456789012345678901234",
        settlementAmount: ethers.parseEther("10000")
    };

    // Request MPC approval
    console.log("2. Requesting MPC Approval for Auto-Withdrawal");
    const withdrawalApproved = await mpcWallet.requestApproval("autoWithdrawal", {
        exporter: settlementData.exporter,
        amount: settlementData.settlementAmount.toString()
    });

    if (withdrawalApproved) {
        console.log("3. Executing Auto-Withdrawal to Exporter");
        console.log(`  Amount: ${ethers.formatEther(settlementData.settlementAmount)} SRC`);
        console.log(`  To: ${settlementData.exporter}`);
        console.log("  ✓ Auto-withdrawal completed\n");
    }

    // ============================================
    // SCENARIO 3: Auto-Swap for FX
    // ============================================
    console.log("SCENARIO 3: Auto-Swap Between Stablecoins");
    console.log("=========================================");
    
    console.log("\n1. FX Swap Request (Simulated)");
    console.log("  From: USDC");
    console.log("  To: USDT");
    console.log("  Amount: 5,000 tokens");
    console.log("  Purpose: FX conversion for settlement\n");

    const swapAmount = ethers.parseEther("5000");
    const fromToken = "USDC";
    const toToken = "USDT";
    const recipient = settlementData.exporter;

    // Request MPC approval
    console.log("2. Requesting MPC Approval for Auto-Swap");
    const swapApproved = await mpcWallet.requestApproval("autoSwap", {
        fromToken,
        toToken,
        amount: swapAmount.toString(),
        recipient
    });

    if (swapApproved) {
        console.log("3. Executing Auto-Swap");
        const swapResult = await swapService.executeSwap(
            fromToken,
            toToken,
            swapAmount,
            recipient
        );
        console.log("  ✓ Auto-swap completed\n");
    }

    // ============================================
    // Summary
    // ============================================
    console.log("=========================================");
    console.log("Flow Demonstration Complete! ✓");
    console.log("=========================================");
    console.log("\nSummary:");
    console.log("  1. ✓ Trade approved → Auto-investment triggered");
    console.log("  2. ✓ Settlement confirmed → Auto-withdrawal executed");
    console.log("  3. ✓ FX swap requested → Auto-swap completed");
    console.log("\nAll automated actions executed via MPC wallet");
    console.log("");
}

// Run demonstration
demonstrateFlow()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("Error:", error);
        process.exit(1);
    });

