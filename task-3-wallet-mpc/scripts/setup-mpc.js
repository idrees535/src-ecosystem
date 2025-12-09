const { ethers } = require("ethers");
const MPCWallet = require("../src/mpc/mpc-wallet");
require("dotenv").config();

/**
 * MPC Wallet Setup Script
 * 
 * Initializes and configures the MPC wallet
 */
async function setupMPC() {
    console.log("=========================================");
    console.log("MPC Wallet Setup");
    console.log("=========================================\n");

    const RPC_URL = process.env.RPC_URL || "http://localhost:8545";
    const provider = new ethers.JsonRpcProvider(RPC_URL);

    console.log(`Connecting to: ${RPC_URL}`);

    // Initialize MPC wallet
    const mpcWallet = new MPCWallet(provider, {
        parties: 3,
        threshold: 2
    });

    const walletInfo = await mpcWallet.initialize();

    console.log("\n✓ MPC Wallet Setup Complete!");
    console.log("\nWallet Information:");
    console.log(`  Address: ${walletInfo.address}`);
    console.log(`  Parties: ${walletInfo.parties}`);
    console.log(`  Threshold: ${walletInfo.threshold}`);
    console.log("\nNote: In production, key shares would be distributed");
    console.log("      across multiple parties for security.\n");
}

setupMPC()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });

