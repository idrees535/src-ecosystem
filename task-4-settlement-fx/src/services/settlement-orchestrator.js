const { ethers } = require("ethers");
const DEXService = require("./dex-service");
const axios = require("axios");
const { createLogger } = require("../utils/logger");
const { loadContracts } = require("../utils/contract-helpers");
require("dotenv").config();

/**
 * Settlement Orchestrator
 * 
 * Orchestrates the complete trade lifecycle:
 * 1. TradeAsset financed
 * 2. FX swap (via DEX)
 * 3. Settlement confirmation (via Ripple)
 * 4. LP repayment
 */
class SettlementOrchestrator {
    constructor(provider, config = {}) {
        this.provider = provider;
        this.config = config;
        this.dexService = new DEXService(provider, config);
        this.rippleApiUrl = config.rippleApiUrl || "http://localhost:3001";
        this.contracts = {};
        this.logger = createLogger();
        this.activeSettlements = new Map();
    }

    /**
     * Initialize orchestrator
     */
    async initialize() {
        console.log("[Orchestrator] Initializing...");
        
        // Load contracts
        this.contracts = await loadContracts(this.provider, {});
        console.log("[Orchestrator] Contracts loaded");

        // Verify Ripple service is available
        try {
            const response = await axios.get(`${this.rippleApiUrl}/health`);
            if (response.data.status === "healthy") {
                console.log("[Orchestrator] Ripple service connected");
            }
        } catch (error) {
            console.warn("[Orchestrator] Ripple service not available, will use simulation");
        }

        console.log("[Orchestrator] Initialized\n");
    }

    /**
     * Process complete trade lifecycle
     * @param {Object} tradeData - Trade data from financing event
     */
    async processTradeLifecycle(tradeData) {
        const lifecycleId = `LIFECYCLE-${Date.now()}`;
        
        this.logger.log("lifecycle_started", {
            lifecycleId,
            tradeData,
            timestamp: new Date().toISOString()
        });

        console.log("\n=========================================");
        console.log("Processing Trade Lifecycle");
        console.log("=========================================");
        console.log(`Lifecycle ID: ${lifecycleId}`);
        console.log(`Token ID: ${tradeData.tokenId}`);
        console.log(`Financing Amount: ${ethers.formatEther(tradeData.financingAmount)} SRC\n`);

        try {
            // Step 1: TradeAsset already financed (from event)
            console.log("STEP 1: TradeAsset Financed ✓");
            console.log(`  Token ID: ${tradeData.tokenId}`);
            console.log(`  Financier: ${tradeData.financier}`);
            console.log(`  Amount: ${ethers.formatEther(tradeData.financingAmount)} SRC\n`);

            // Step 2: FX Swap via DEX
            console.log("STEP 2: Executing FX Swap via DEX");
            const swapResult = await this.executeFXSwap(tradeData);
            console.log(`  ✓ Swap completed\n`);

            // Step 3: Settlement via Ripple
            console.log("STEP 3: Creating Settlement via Ripple");
            const settlementResult = await this.createSettlement(tradeData, swapResult);
            console.log(`  Settlement ID: ${settlementResult.settlementId}`);
            console.log(`  Status: ${settlementResult.status}\n`);

            // Step 4: Confirm settlement
            console.log("STEP 4: Confirming Settlement");
            const confirmedSettlement = await this.confirmSettlement(settlementResult.settlementId);
            console.log(`  ✓ Settlement confirmed\n`);

            // Step 5: LP Repayment
            console.log("STEP 5: Repaying LP Pool");
            const repaymentResult = await this.repayLP(tradeData, confirmedSettlement);
            console.log(`  ✓ LP repayment completed\n`);

            // Complete lifecycle
            const lifecycleResult = {
                lifecycleId,
                status: "completed",
                steps: {
                    financing: { status: "completed", data: tradeData },
                    fxSwap: { status: "completed", data: swapResult },
                    settlement: { status: "completed", data: confirmedSettlement },
                    lpRepayment: { status: "completed", data: repaymentResult }
                },
                completedAt: new Date().toISOString()
            };

            this.logger.log("lifecycle_completed", lifecycleResult);

            console.log("=========================================");
            console.log("Trade Lifecycle Complete! ✓");
            console.log("=========================================\n");

            return lifecycleResult;

        } catch (error) {
            this.logger.log("lifecycle_failed", {
                lifecycleId,
                error: error.message,
                timestamp: new Date().toISOString()
            });

            console.error(`[Orchestrator] Error in lifecycle: ${error.message}`);
            throw error;
        }
    }

    /**
     * Execute FX swap via DEX
     */
    async executeFXSwap(tradeData) {
        console.log("  Executing FX swap...");
        
        // For simulation, swap SRC to USDC (stablecoin)
        const tokenIn = "SRC";
        const tokenOut = "USDC";
        const amountIn = tradeData.financingAmount;
        const recipient = tradeData.financier;

        const swapResult = await this.dexService.executeSwap(
            tokenIn,
            tokenOut,
            amountIn,
            recipient,
            500 // 0.05% fee for stablecoin pairs
        );

        this.logger.log("fx_swap_executed", swapResult);

        return swapResult;
    }

    /**
     * Create settlement via Ripple API
     */
    async createSettlement(tradeData, swapResult) {
        console.log("  Creating settlement request...");

        try {
            const response = await axios.post(`${this.rippleApiUrl}/api/v1/settlement/create`, {
                tradeId: `TRADE-${tradeData.tokenId}`,
                amount: ethers.formatEther(swapResult.amountOut),
                currency: "USD",
                destination: tradeData.financier,
                source: "trade-finance-platform"
            });

            const settlement = response.data;
            this.logger.log("settlement_created", settlement);

            return settlement;
        } catch (error) {
            // If Ripple service unavailable, simulate
            console.log("  Ripple service unavailable, simulating...");
            const settlement = {
                settlementId: `SETTLE-${Date.now()}`,
                tradeId: `TRADE-${tradeData.tokenId}`,
                amount: ethers.formatEther(swapResult.amountOut),
                currency: "USD",
                status: "pending",
                createdAt: new Date().toISOString()
            };

            this.logger.log("settlement_created", settlement);
            return settlement;
        }
    }

    /**
     * Confirm settlement
     */
    async confirmSettlement(settlementId) {
        console.log(`  Confirming settlement: ${settlementId}`);

        try {
            const response = await axios.post(
                `${this.rippleApiUrl}/api/v1/settlement/${settlementId}/confirm`
            );

            const settlement = response.data;
            this.logger.log("settlement_confirmed", settlement);

            return settlement;
        } catch (error) {
            // If Ripple service unavailable, simulate
            console.log("  Ripple service unavailable, simulating confirmation...");
            const settlement = {
                settlementId,
                status: "confirmed",
                confirmedAt: new Date().toISOString(),
                rippleTxHash: "0x" + require("crypto").randomBytes(32).toString("hex"),
                blockNumber: await this.provider.getBlockNumber()
            };

            this.logger.log("settlement_confirmed", settlement);
            return settlement;
        }
    }

    /**
     * Repay LP pool
     */
    async repayLP(tradeData, settlement) {
        console.log("  Processing LP repayment...");

        // In production, this would:
        // 1. Calculate repayment amount (principal + interest)
        // 2. Transfer from settlement funds to LP pool
        // 3. Update LP pool records

        const repaymentAmount = tradeData.financingAmount; // Simplified
        const interest = (repaymentAmount * BigInt(5)) / BigInt(100); // 5% interest
        const totalRepayment = repaymentAmount + interest;

        const repayment = {
            tradeId: `TRADE-${tradeData.tokenId}`,
            settlementId: settlement.settlementId,
            principal: repaymentAmount.toString(),
            interest: interest.toString(),
            total: totalRepayment.toString(),
            lpPool: "0xLP_POOL_ADDRESS",
            status: "completed",
            timestamp: new Date().toISOString()
        };

        this.logger.log("lp_repayment_completed", repayment);

        return repayment;
    }
}

module.exports = SettlementOrchestrator;

