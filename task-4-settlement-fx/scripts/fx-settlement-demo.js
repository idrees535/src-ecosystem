const { ethers } = require("ethers");
const DEXService = require("../src/services/dex-service");
const RippleService = require("../src/services/ripple-service");
const axios = require("axios");
require("dotenv").config();

/**
 * FX and Settlement Demo
 * 
 * Demonstrates FX swap and settlement operations separately
 */
async function demonstrateFXSettlement() {
    console.log("=========================================");
    console.log("FX & Settlement Demonstration");
    console.log("=========================================\n");

    const RPC_URL = process.env.RPC_URL || "http://localhost:8545";
    const provider = new ethers.JsonRpcProvider(RPC_URL);

    // Start Ripple service
    console.log("Starting Ripple service...");
    const rippleService = new RippleService({ port: 3001 });
    await rippleService.start();
    console.log("✓ Ripple service started\n");

    // Initialize DEX service
    const dexService = new DEXService(provider);

    try {
        // ============================================
        // FX Swap Demo
        // ============================================
        console.log("FX SWAP DEMONSTRATION");
        console.log("=========================================\n");

        const swapAmount = ethers.parseEther("5000"); // 5,000 SRC
        const tokenIn = "SRC";
        const tokenOut = "USDC";
        const recipient = "0xRecipient1234567890123456789012345678901234";

        console.log("Swap Details:");
        console.log(`  From: ${tokenIn}`);
        console.log(`  To: ${tokenOut}`);
        console.log(`  Amount: ${ethers.formatEther(swapAmount)} ${tokenIn}`);
        console.log(`  Recipient: ${recipient}\n`);

        // Get quote
        console.log("1. Getting swap quote...");
        const quote = await dexService.getQuote(tokenIn, tokenOut, swapAmount);
        console.log(`   Quote received\n`);

        // Execute swap
        console.log("2. Executing swap...");
        const swapResult = await dexService.executeSwap(
            tokenIn,
            tokenOut,
            swapAmount,
            recipient
        );
        console.log(`   ✓ Swap completed\n`);

        // ============================================
        // Settlement Demo
        // ============================================
        console.log("SETTLEMENT DEMONSTRATION");
        console.log("=========================================\n");

        const settlementData = {
            tradeId: "TRADE-001",
            amount: ethers.formatEther(swapResult.amountOut),
            currency: "USD",
            destination: recipient
        };

        console.log("Settlement Details:");
        console.log(`  Trade ID: ${settlementData.tradeId}`);
        console.log(`  Amount: ${settlementData.amount} ${settlementData.currency}`);
        console.log(`  Destination: ${settlementData.destination}\n`);

        // Create settlement
        console.log("1. Creating settlement...");
        const createResponse = await axios.post(
            "http://localhost:3001/api/v1/settlement/create",
            settlementData
        );
        const settlement = createResponse.data;
        console.log(`   Settlement ID: ${settlement.settlementId}`);
        console.log(`   Status: ${settlement.status}\n`);

        // Wait a bit
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Confirm settlement
        console.log("2. Confirming settlement...");
        const confirmResponse = await axios.post(
            `http://localhost:3001/api/v1/settlement/${settlement.settlementId}/confirm`
        );
        const confirmedSettlement = confirmResponse.data;
        console.log(`   ✓ Settlement confirmed`);
        console.log(`   Ripple TX Hash: ${confirmedSettlement.rippleTxHash}`);
        console.log(`   Block Number: ${confirmedSettlement.blockNumber}\n`);

        // ============================================
        // Summary
        // ============================================
        console.log("=========================================");
        console.log("FX & Settlement Complete! ✓");
        console.log("=========================================\n");

        console.log("Summary:");
        console.log("  FX Swap:");
        console.log(`    Input: ${ethers.formatEther(swapAmount)} ${tokenIn}`);
        console.log(`    Output: ${ethers.formatEther(swapResult.amountOut)} ${tokenOut}`);
        console.log(`    TX Hash: ${swapResult.transaction.hash}\n`);

        console.log("  Settlement:");
        console.log(`    Settlement ID: ${confirmedSettlement.settlementId}`);
        console.log(`    Amount: ${confirmedSettlement.amount} ${confirmedSettlement.currency}`);
        console.log(`    Status: ${confirmedSettlement.status}`);
        console.log(`    Ripple TX: ${confirmedSettlement.rippleTxHash}\n`);

        // Stop Ripple service
        rippleService.stop();

    } catch (error) {
        console.error("Error:", error.message);
        if (error.response) {
            console.error("Response:", error.response.data);
        }
        rippleService.stop();
        process.exit(1);
    }
}

demonstrateFXSettlement()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });

