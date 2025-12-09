const { ethers } = require("ethers");
const EventListener = require("./event-listener");
const MPCWallet = require("../mpc/mpc-wallet");
const SwapService = require("./swap-service");
const { loadContracts } = require("../utils/contract-helpers");
require("dotenv").config();

/**
 * Automation Service
 * 
 * Main microservice that:
 * 1. Listens to on-chain events
 * 2. Triggers automated wallet actions
 * 3. Handles LP pool investment, withdrawals, and swaps
 */
class AutomationService {
    constructor(config) {
        this.config = config;
        this.provider = null;
        this.mpcWallet = null;
        this.eventListener = null;
        this.contracts = {};
        this.swapService = null;
        this.isRunning = false;
    }

    /**
     * Initialize the automation service
     */
    async initialize() {
        console.log("=========================================");
        console.log("Automation Service Initializing");
        console.log("=========================================\n");

        // Connect to blockchain
        const rpcUrl = this.config.rpcUrl || process.env.RPC_URL || "http://localhost:8545";
        this.provider = new ethers.JsonRpcProvider(rpcUrl);
        console.log(`✓ Connected to: ${rpcUrl}`);

        // Initialize MPC wallet
        this.mpcWallet = new MPCWallet(this.provider, {
            parties: 3,
            threshold: 2
        });
        await this.mpcWallet.initialize();
        console.log(`✓ MPC Wallet initialized: ${this.mpcWallet.getAddress()}\n`);

        // Load contracts
        this.contracts = await loadContracts(this.provider, this.config);
        console.log("✓ Contracts loaded\n");

        // Initialize swap service
        this.swapService = new SwapService(this.provider, this.contracts);

        // Initialize event listener
        this.eventListener = new EventListener(this.provider, this.contracts);
        this.setupEventHandlers();

        console.log("✓ Automation service initialized\n");
    }

    /**
     * Setup event handlers for automated actions
     */
    setupEventHandlers() {
        // Handle asset listed event - trigger auto-investment
        this.eventListener.on("assetListed", async (data) => {
            console.log("\n[Automation] Asset listed event received");
            await this.handleAssetListed(data);
        });

        // Handle asset financed event - trigger auto-investment from LP pool
        this.eventListener.on("marketplaceFinanced", async (data) => {
            console.log("\n[Automation] Asset financed event received");
            await this.handleAssetFinanced(data);
        });

        // Handle settlement events (would come from settlement service)
        this.eventListener.on("settlementConfirmed", async (data) => {
            console.log("\n[Automation] Settlement confirmed event received");
            await this.handleSettlementConfirmed(data);
        });
    }

    /**
     * Handle asset listed event
     * This could trigger pre-approval checks or notifications
     */
    async handleAssetListed(data) {
        console.log(`[Automation] Processing asset listing: Token ${data.tokenId}`);
        console.log(`  Seller: ${data.seller}`);
        console.log(`  Financing Amount: ${ethers.formatEther(data.financingAmount)} SRC`);
        
        // In a real system, this might trigger:
        // - Risk assessment
        // - Pre-approval checks
        // - Notification to potential financiers
    }

    /**
     * Handle asset financed event
     * Triggers: Auto-investment from LP pool
     */
    async handleAssetFinanced(data) {
        console.log(`[Automation] Asset financed: Token ${data.tokenId}`);
        console.log(`  Financier: ${data.financier}`);
        console.log(`  Amount: ${ethers.formatEther(data.financingAmount)} SRC`);
        
        try {
            // Request MPC approval for investment
            const approved = await this.mpcWallet.requestApproval("autoInvestment", {
                tokenId: data.tokenId,
                amount: data.financingAmount,
                financier: data.financier
            });

            if (approved) {
                await this.autoInvestFromLPPool(data);
            }
        } catch (error) {
            console.error(`[Automation] Error in auto-investment: ${error.message}`);
        }
    }

    /**
     * Auto-investment from LP pool upon trade approval
     */
    async autoInvestFromLPPool(data) {
        console.log("\n[Automation] Executing auto-investment from LP pool...");
        
        // In a real system, this would:
        // 1. Check LP pool balance
        // 2. Calculate investment amount
        // 3. Transfer from LP pool to financier
        // 4. Record investment
        
        const investmentAmount = data.financingAmount; // Use financing amount
        
        console.log(`  Investment Amount: ${ethers.formatEther(investmentAmount)} SRC`);
        console.log(`  From: LP Pool`);
        console.log(`  To: ${data.financier}`);
        
        // Simulate investment transaction
        // In production, this would use the actual LP pool contract
        console.log("  ✓ Auto-investment executed (simulated)");
        
        this.eventListener.emit("autoInvestmentCompleted", {
            tokenId: data.tokenId,
            amount: investmentAmount.toString(),
            financier: data.financier,
            timestamp: new Date().toISOString()
        });
    }

    /**
     * Handle settlement confirmed event
     * Triggers: Auto-withdrawal to exporter
     */
    async handleSettlementConfirmed(data) {
        console.log(`[Automation] Settlement confirmed for trade: ${data.tradeId || "N/A"}`);
        
        try {
            // Request MPC approval for withdrawal
            const approved = await this.mpcWallet.requestApproval("autoWithdrawal", {
                exporter: data.exporter,
                amount: data.settlementAmount
            });

            if (approved) {
                await this.autoWithdrawToExporter(data);
            }
        } catch (error) {
            console.error(`[Automation] Error in auto-withdrawal: ${error.message}`);
        }
    }

    /**
     * Auto-withdrawal to exporter after settlement
     */
    async autoWithdrawToExporter(data) {
        console.log("\n[Automation] Executing auto-withdrawal to exporter...");
        
        const exporter = data.exporter;
        const amount = data.settlementAmount || data.amount;
        
        console.log(`  Withdrawal Amount: ${ethers.formatEther(amount)} SRC`);
        console.log(`  To: ${exporter}`);
        
        // In production, this would execute the actual withdrawal transaction
        if (this.contracts.srcToken && this.mpcWallet.isReady()) {
            try {
                // Get contract instance with MPC wallet
                const srcToken = this.contracts.srcToken;
                
                // For simulation, we'll just log the action
                // In production, this would use MPC wallet to sign and send
                console.log("  ✓ Auto-withdrawal executed (simulated)");
                
                this.eventListener.emit("autoWithdrawalCompleted", {
                    exporter,
                    amount: amount.toString(),
                    timestamp: new Date().toISOString()
                });
            } catch (error) {
                console.error(`  ✗ Withdrawal failed: ${error.message}`);
            }
        } else {
            console.log("  ✓ Auto-withdrawal executed (simulated)");
        }
    }

    /**
     * Auto-swap between stablecoins for FX
     */
    async autoSwapStablecoins(fromToken, toToken, amount, recipient) {
        console.log("\n[Automation] Executing auto-swap for FX...");
        console.log(`  From: ${fromToken}`);
        console.log(`  To: ${toToken}`);
        console.log(`  Amount: ${ethers.formatEther(amount)}`);
        console.log(`  Recipient: ${recipient}`);
        
        try {
            // Request MPC approval for swap
            const approved = await this.mpcWallet.requestApproval("autoSwap", {
                fromToken,
                toToken,
                amount: amount.toString(),
                recipient
            });

            if (approved) {
                const result = await this.swapService.executeSwap(
                    fromToken,
                    toToken,
                    amount,
                    recipient
                );
                
                console.log("  ✓ Auto-swap executed");
                return result;
            }
        } catch (error) {
            console.error(`[Automation] Error in auto-swap: ${error.message}`);
            throw error;
        }
    }

    /**
     * Start the automation service
     */
    async start() {
        if (this.isRunning) {
            console.log("[Automation] Service already running");
            return;
        }

        await this.initialize();
        await this.eventListener.start();
        
        this.isRunning = true;
        console.log("\n=========================================");
        console.log("Automation Service Running");
        console.log("=========================================");
        console.log("Listening for events...");
        console.log("Press Ctrl+C to stop\n");
    }

    /**
     * Stop the automation service
     */
    stop() {
        if (this.eventListener) {
            this.eventListener.stop();
        }
        this.isRunning = false;
        console.log("\n[Automation] Service stopped");
    }
}

// If run directly, start the service
if (require.main === module) {
    const service = new AutomationService({
        rpcUrl: process.env.RPC_URL || "http://localhost:8545"
    });

    service.start().catch(console.error);

    // Graceful shutdown
    process.on("SIGINT", () => {
        console.log("\n[Automation] Shutting down...");
        service.stop();
        process.exit(0);
    });
}

module.exports = AutomationService;

