const { ethers } = require("ethers");
const AutomationService = require("../src/services/automation-service");
require("dotenv").config();

/**
 * Integration Demo Script
 * 
 * This script demonstrates the complete integration:
 * 1. Starts the automation service
 * 2. Listens to real blockchain events
 * 3. Triggers automated actions when events occur
 * 
 * To test:
 * 1. Run this script
 * 2. In another terminal, run the Task 2 example flow to trigger events
 * 3. Watch this script react to the events
 */
async function runIntegrationDemo() {
    console.log("=========================================");
    console.log("MPC Wallet Automation - Integration Demo");
    console.log("=========================================\n");
    console.log("This service will:");
    console.log("  1. Listen to blockchain events");
    console.log("  2. Trigger automated actions");
    console.log("  3. Execute via MPC wallet\n");
    console.log("To trigger events, run in another terminal:");
    console.log("  cd ../task-2-smart-contracts");
    console.log("  PRIVATE_KEY=<key> npm run example-flow\n");
    console.log("Waiting for events...\n");

    const service = new AutomationService({
        rpcUrl: process.env.RPC_URL || "http://localhost:8545"
    });

    // Start the service
    await service.start();

    // Keep running
    console.log("Service is running. Press Ctrl+C to stop.\n");
}

// Handle graceful shutdown
process.on("SIGINT", () => {
    console.log("\n[Integration Demo] Shutting down...");
    process.exit(0);
});

runIntegrationDemo().catch((error) => {
    console.error("Error:", error);
    process.exit(1);
});

