const express = require("express");
const crypto = require("crypto");

/**
 * Ripple Settlement Service
 * 
 * Simulated Ripple API for settlement operations
 * In production, this would integrate with actual RippleNet
 */
class RippleService {
    constructor(config = {}) {
        this.app = express();
        this.app.use(express.json());
        this.port = config.port || 3001;
        this.settlements = new Map(); // Track settlements
        this.setupRoutes();
    }

    /**
     * Setup API routes
     */
    setupRoutes() {
        // Health check
        this.app.get("/health", (req, res) => {
            res.json({ status: "healthy", service: "ripple-settlement" });
        });

        // Create settlement
        this.app.post("/api/v1/settlement/create", (req, res) => {
            const { tradeId, amount, currency, destination, source } = req.body;
            
            if (!tradeId || !amount || !destination) {
                return res.status(400).json({
                    error: "Missing required fields: tradeId, amount, destination"
                });
            }

            const settlementId = this.createSettlement({
                tradeId,
                amount,
                currency: currency || "USD",
                destination,
                source: source || "trade-finance-platform",
                status: "pending"
            });

            res.json({
                settlementId,
                status: "pending",
                message: "Settlement created successfully"
            });
        });

        // Get settlement status
        this.app.get("/api/v1/settlement/:settlementId", (req, res) => {
            const { settlementId } = req.params;
            const settlement = this.settlements.get(settlementId);

            if (!settlement) {
                return res.status(404).json({ error: "Settlement not found" });
            }

            res.json(settlement);
        });

        // Confirm settlement
        this.app.post("/api/v1/settlement/:settlementId/confirm", (req, res) => {
            const { settlementId } = req.params;
            const settlement = this.settlements.get(settlementId);

            if (!settlement) {
                return res.status(404).json({ error: "Settlement not found" });
            }

            if (settlement.status === "confirmed") {
                return res.json({
                    ...settlement,
                    message: "Settlement already confirmed"
                });
            }

            // Simulate settlement confirmation
            settlement.status = "confirmed";
            settlement.confirmedAt = new Date().toISOString();
            settlement.rippleTxHash = "0x" + crypto.randomBytes(32).toString("hex");
            settlement.blockNumber = Math.floor(Math.random() * 1000000);

            res.json({
                ...settlement,
                message: "Settlement confirmed successfully"
            });
        });

        // List settlements
        this.app.get("/api/v1/settlements", (req, res) => {
            const settlements = Array.from(this.settlements.values());
            res.json({ settlements, count: settlements.length });
        });
    }

    /**
     * Create a new settlement
     */
    createSettlement(data) {
        const settlementId = `SETTLE-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
        
        const settlement = {
            settlementId,
            ...data,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        this.settlements.set(settlementId, settlement);
        return settlementId;
    }

    /**
     * Start the Ripple service server
     */
    start() {
        return new Promise((resolve) => {
            this.server = this.app.listen(this.port, () => {
                console.log(`[Ripple Service] Server running on http://localhost:${this.port}`);
                console.log(`[Ripple Service] Health check: http://localhost:${this.port}/health`);
                resolve();
            });
        });
    }

    /**
     * Stop the server
     */
    stop() {
        if (this.server) {
            this.server.close();
            console.log("[Ripple Service] Server stopped");
        }
    }

    /**
     * Get settlement by ID
     */
    getSettlement(settlementId) {
        return this.settlements.get(settlementId);
    }
}

// If run directly, start the server
if (require.main === module) {
    const service = new RippleService({ port: 3001 });
    service.start().catch(console.error);

    process.on("SIGINT", () => {
        console.log("\n[Ripple Service] Shutting down...");
        service.stop();
        process.exit(0);
    });
}

module.exports = RippleService;

