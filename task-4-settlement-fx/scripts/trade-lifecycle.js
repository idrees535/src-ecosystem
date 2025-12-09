const { ethers } = require("ethers");
const SettlementOrchestrator = require("../src/services/settlement-orchestrator");
require("dotenv").config();

/**
 * Trade Lifecycle Demonstration
 * 
 * Demonstrates complete trade lifecycle:
 * 1. TradeAsset financed
 * 2. FX swap via DEX
 * 3. Settlement confirmation via Ripple
 * 4. LP repayment
 */
async function demonstrateTradeLifecycle() {
    console.log("=========================================");
    console.log("Trade Lifecycle Demonstration");
    console.log("=========================================\n");

    const RPC_URL = process.env.RPC_URL || "http://localhost:8545";
    const provider = new ethers.JsonRpcProvider(RPC_URL);

    // Initialize orchestrator
    const orchestrator = new SettlementOrchestrator(provider, {
        rippleApiUrl: process.env.RIPPLE_API_URL || "http://localhost:3001"
    });

    await orchestrator.initialize();

    // Simulate trade data from financing event
    const tradeData = {
        tokenId: 3, // From Task 2 example flow
        financier: "0x53BbA67e44Aa6A8b3145b1c7fcfdb1D42a3c726a",
        financingAmount: ethers.parseEther("8000"), // 8,000 SRC
        seller: "0xDAeF06C0f7824467d497612F1B0F81FECc47AeAe",
        interestRate: 500, // 5%
        blockNumber: await provider.getBlockNumber(),
        transactionHash: "0x" + require("crypto").randomBytes(32).toString("hex")
    };

    console.log("Starting trade lifecycle with:");
    console.log(`  Token ID: ${tradeData.tokenId}`);
    console.log(`  Financing Amount: ${ethers.formatEther(tradeData.financingAmount)} SRC`);
    console.log(`  Financier: ${tradeData.financier}\n`);

    try {
        // Process complete lifecycle
        const result = await orchestrator.processTradeLifecycle(tradeData);

        // Helper to serialize BigInt values
        const serializeBigInts = (obj) => {
            if (obj === null || obj === undefined) return obj;
            if (typeof obj === "bigint") return obj.toString();
            if (Array.isArray(obj)) return obj.map(serializeBigInts);
            if (typeof obj === "object") {
                const result = {};
                for (const key in obj) {
                    if (obj.hasOwnProperty(key)) {
                        result[key] = serializeBigInts(obj[key]);
                    }
                }
                return result;
            }
            return obj;
        };

        // Display results
        console.log("\n=========================================");
        console.log("Lifecycle Results");
        console.log("=========================================");
        console.log(JSON.stringify(serializeBigInts(result), null, 2));
        console.log("\n");

        // Display event logs
        console.log("=========================================");
        console.log("Event Logs Generated");
        console.log("=========================================");
        const logger = orchestrator.logger;
        const report = logger.generateReport();
        console.log(JSON.stringify(serializeBigInts(report), null, 2));
        console.log("\n");

        console.log("✓ Trade lifecycle demonstration complete!");
        console.log(`\nEvent logs saved to: ${logger.logDir}/`);

    } catch (error) {
        console.error("Error in trade lifecycle:", error);
        process.exit(1);
    }
}

demonstrateTradeLifecycle()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });

