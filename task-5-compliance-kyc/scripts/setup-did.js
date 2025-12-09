const DIDService = require("../src/services/did-service");

/**
 * Setup DID Registry
 * 
 * Displays DID registry information
 */
async function setupDID() {
    console.log("=========================================");
    console.log("DID Registry Setup");
    console.log("=========================================\n");

    const didService = new DIDService();
    const allDIDs = didService.getAllDIDs();

    console.log(`Total DID Documents: ${allDIDs.length}\n`);

    allDIDs.forEach((doc, index) => {
        console.log(`DID ${index + 1}:`);
        console.log(`  DID: ${doc.did}`);
        console.log(`  Wallet: ${doc.walletAddress}`);
        console.log(`  Name: ${doc.metadata?.name || "N/A"}`);
        console.log(`  KYC Status: ${doc.kyc?.status ? "✓ Verified" : "✗ Not Verified"}`);
        console.log(`  KYB Status: ${doc.kyb?.status ? "✓ Verified" : "✗ Not Verified"}`);
        console.log("");
    });

    console.log("✓ DID Registry loaded successfully");
    console.log("\nTo add more DIDs, edit: data/did-registry.json\n");
}

setupDID()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });

