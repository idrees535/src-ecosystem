const { ethers } = require("ethers");
const EventEmitter = require("events");
const DIDService = require("./did-service");
const KYCKYBService = require("./kyc-kyb-service");
const { loadContracts } = require("../utils/contract-helpers");
require("dotenv").config();

/**
 * Compliance Middleware
 * 
 * Main middleware service that:
 * 1. Listens to on-chain events
 * 2. Applies compliance checks (DID, KYC, KYB)
 * 3. Blocks operations if compliance fails
 */
class ComplianceMiddleware extends EventEmitter {
    constructor(provider, config = {}) {
        super();
        this.provider = provider;
        this.config = config;
        this.didService = new DIDService(config.didRegistryPath);
        this.kycKybService = new KYCKYBService(this.didService);
        this.contracts = {};
        this.isRunning = false;
        this.blockedOperations = [];
        this.allowedOperations = [];
    }

    /**
     * Initialize middleware
     */
    async initialize() {
        console.log("[Compliance Middleware] Initializing...");

        // Load contracts
        this.contracts = await loadContracts(this.provider, {});
        console.log("[Compliance Middleware] Contracts loaded");

        // Verify DID registry
        const didCount = this.didService.getAllDIDs().length;
        console.log(`[Compliance Middleware] DID registry loaded: ${didCount} entries`);

        console.log("[Compliance Middleware] Initialized\n");
    }

    /**
     * Start listening to events
     */
    async start() {
        if (this.isRunning) {
            console.log("[Compliance Middleware] Already running");
            return;
        }

        await this.initialize();

        console.log("[Compliance Middleware] Starting event listeners...");

        // Listen to TradeAsset events
        if (this.contracts.tradeAsset) {
            this.listenToTradeAsset();
        }

        // Listen to Marketplace events
        if (this.contracts.marketplace) {
            this.listenToMarketplace();
        }

        this.isRunning = true;
        console.log("[Compliance Middleware] Event listeners started\n");
        console.log("=========================================");
        console.log("Compliance Middleware Running");
        console.log("=========================================");
        console.log("Monitoring blockchain events...");
        console.log("Applying compliance checks...");
        console.log("Press Ctrl+C to stop\n");
    }

    /**
     * Listen to TradeAsset contract events
     */
    listenToTradeAsset() {
        const tradeAsset = this.contracts.tradeAsset;

        // Listen for AssetMinted (tokenization)
        tradeAsset.on("AssetMinted", async (tokenId, issuer, docType, value, documentHash, event) => {
            console.log(`\n[Compliance] AssetMinted event detected: Token ${tokenId}`);
            await this.checkTokenization(issuer, {
                tokenId: Number(tokenId),
                issuer,
                docType: Number(docType),
                value: value.toString(),
                documentHash,
                blockNumber: event.blockNumber,
                transactionHash: event.transactionHash
            });
        });

        console.log("[Compliance] Listening to TradeAsset events");
    }

    /**
     * Listen to Marketplace contract events
     */
    listenToMarketplace() {
        const marketplace = this.contracts.marketplace;

        // Listen for AssetFinanced (settlement-related)
        marketplace.on("AssetFinanced", async (tokenId, seller, financier, financingAmount, interestRate, event) => {
            console.log(`\n[Compliance] AssetFinanced event detected: Token ${tokenId}`);
            await this.checkSettlement(seller, financier, {
                tokenId: Number(tokenId),
                seller,
                financier,
                financingAmount: financingAmount.toString(),
                interestRate: Number(interestRate),
                blockNumber: event.blockNumber,
                transactionHash: event.transactionHash
            });
        });

        console.log("[Compliance] Listening to Marketplace events");
    }

    /**
     * Check compliance for tokenization operation
     * @param {string} issuer - Wallet address issuing the asset
     * @param {Object} eventData - Event data
     */
    async checkTokenization(issuer, eventData) {
        console.log(`[Compliance] Checking tokenization compliance for: ${issuer}`);

        // Check KYC (required for tokenization)
        const compliance = this.kycKybService.checkCompliance(issuer, false);

        if (!compliance.passed) {
            console.log(`[Compliance] ❌ BLOCKED: Tokenization blocked`);
            console.log(`  Reason: ${compliance.message}`);
            console.log(`  KYC Status: ${compliance.kyc.reason}`);

            this.blockedOperations.push({
                type: "tokenization",
                walletAddress: issuer,
                eventData,
                compliance,
                timestamp: new Date().toISOString()
            });

            this.emit("operationBlocked", {
                type: "tokenization",
                walletAddress: issuer,
                reason: compliance.reason,
                eventData
            });

            return false;
        }

        console.log(`[Compliance] ✓ ALLOWED: Tokenization approved`);
        console.log(`  KYC Status: ${compliance.kyc.reason}`);
        console.log(`  KYC Level: ${compliance.kyc.level || "N/A"}`);

        this.allowedOperations.push({
            type: "tokenization",
            walletAddress: issuer,
            eventData,
            compliance,
            timestamp: new Date().toISOString()
        });

        this.emit("operationAllowed", {
            type: "tokenization",
            walletAddress: issuer,
            compliance,
            eventData
        });

        return true;
    }

    /**
     * Check compliance for settlement operation
     * @param {string} seller - Seller wallet address
     * @param {string} financier - Financier wallet address
     * @param {Object} eventData - Event data
     */
    async checkSettlement(seller, financier, eventData) {
        console.log(`[Compliance] Checking settlement compliance...`);
        console.log(`  Seller: ${seller}`);
        console.log(`  Financier: ${financier}`);

        // Check KYC for both parties
        const sellerCompliance = this.kycKybService.checkCompliance(seller, false);
        const financierCompliance = this.kycKybService.checkCompliance(financier, false);

        const bothPassed = sellerCompliance.passed && financierCompliance.passed;

        if (!bothPassed) {
            console.log(`[Compliance] ❌ BLOCKED: Settlement blocked`);
            if (!sellerCompliance.passed) {
                console.log(`  Seller KYC: ${sellerCompliance.message}`);
            }
            if (!financierCompliance.passed) {
                console.log(`  Financier KYC: ${financierCompliance.message}`);
            }

            this.blockedOperations.push({
                type: "settlement",
                seller,
                financier,
                eventData,
                sellerCompliance,
                financierCompliance,
                timestamp: new Date().toISOString()
            });

            this.emit("operationBlocked", {
                type: "settlement",
                seller,
                financier,
                reason: !sellerCompliance.passed ? sellerCompliance.reason : financierCompliance.reason,
                eventData
            });

            return false;
        }

        console.log(`[Compliance] ✓ ALLOWED: Settlement approved`);
        console.log(`  Seller KYC: ${sellerCompliance.kyc.reason}`);
        console.log(`  Financier KYC: ${financierCompliance.kyc.reason}`);

        this.allowedOperations.push({
            type: "settlement",
            seller,
            financier,
            eventData,
            sellerCompliance,
            financierCompliance,
            timestamp: new Date().toISOString()
        });

        this.emit("operationAllowed", {
            type: "settlement",
            seller,
            financier,
            sellerCompliance,
            financierCompliance,
            eventData
        });

        return true;
    }

    /**
     * Get compliance statistics
     */
    getStats() {
        return {
            totalChecked: this.blockedOperations.length + this.allowedOperations.length,
            blocked: this.blockedOperations.length,
            allowed: this.allowedOperations.length,
            blockedOperations: this.blockedOperations,
            allowedOperations: this.allowedOperations
        };
    }

    /**
     * Stop the middleware
     */
    stop() {
        // Remove all listeners
        if (this.contracts.tradeAsset) {
            this.contracts.tradeAsset.removeAllListeners();
        }
        if (this.contracts.marketplace) {
            this.contracts.marketplace.removeAllListeners();
        }

        this.isRunning = false;
        console.log("\n[Compliance Middleware] Stopped");
    }
}

// If run directly, start the middleware
if (require.main === module) {
    const RPC_URL = process.env.RPC_URL || "http://localhost:8545";
    const provider = new ethers.JsonRpcProvider(RPC_URL);

    const middleware = new ComplianceMiddleware(provider);

    middleware.start().catch(console.error);

    // Graceful shutdown
    process.on("SIGINT", () => {
        console.log("\n[Compliance Middleware] Shutting down...");
        middleware.stop();
        process.exit(0);
    });
}

module.exports = ComplianceMiddleware;

