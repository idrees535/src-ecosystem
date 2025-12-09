const { ethers } = require("ethers");
const DIDService = require("../src/services/did-service");
const KYCKYBService = require("../src/services/kyc-kyb-service");
const ComplianceMiddleware = require("../src/services/compliance-middleware");
require("dotenv").config();

/**
 * Compliance Demonstration
 * 
 * Demonstrates:
 * 1. DID verification
 * 2. KYC/KYB checks
 * 3. Compliance blocking/allowing operations
 */
async function demonstrateCompliance() {
    console.log("=========================================");
    console.log("Compliance & KYC-KYB Demonstration");
    console.log("=========================================\n");

    const RPC_URL = process.env.RPC_URL || "http://localhost:8545";
    const provider = new ethers.JsonRpcProvider(RPC_URL);

    // Initialize services
    const didService = new DIDService();
    const kycKybService = new KYCKYBService(didService);

    // Test addresses from DID registry
    const testAddresses = [
        "0xDAeF06C0f7824467d497612F1B0F81FECc47AeAe", // Verified (KYC: true)
        "0x53BbA67e44Aa6A8b3145b1c7fcfdb1D42a3c726a", // Verified (KYC: true)
        "0xEBa385aF942f897266Dbd1cDCEF095D761fCb175", // Unverified (KYC: false)
        "0xUnknown1234567890123456789012345678901234"  // Not in registry
    ];

    // ============================================
    // Test 1: DID Verification
    // ============================================
    console.log("TEST 1: DID Verification");
    console.log("=========================================\n");

    testAddresses.forEach(address => {
        const didDoc = didService.getDIDByWallet(address);
        if (didDoc) {
            console.log(`✓ ${address}`);
            console.log(`  DID: ${didDoc.did}`);
            console.log(`  Name: ${didDoc.metadata?.name || "N/A"}`);
        } else {
            console.log(`✗ ${address}`);
            console.log(`  DID: Not found in registry`);
        }
        console.log("");
    });

    // ============================================
    // Test 2: KYC Checks
    // ============================================
    console.log("TEST 2: KYC Compliance Checks");
    console.log("=========================================\n");

    testAddresses.forEach(address => {
        const kycResult = kycKybService.checkKYC(address);
        console.log(`Address: ${address}`);
        console.log(`  Status: ${kycResult.passed ? "✓ PASSED" : "✗ FAILED"}`);
        console.log(`  Reason: ${kycResult.reason}`);
        console.log(`  Message: ${kycResult.message}`);
        if (kycResult.kyc) {
            console.log(`  KYC Level: ${kycResult.kyc.level || "N/A"}`);
        }
        console.log("");
    });

    // ============================================
    // Test 3: Tokenization Compliance
    // ============================================
    console.log("TEST 3: Tokenization Compliance");
    console.log("=========================================\n");

    const tokenizationTests = [
        {
            issuer: "0xDAeF06C0f7824467d497612F1B0F81FECc47AeAe",
            description: "Verified exporter (should ALLOW)"
        },
        {
            issuer: "0xEBa385aF942f897266Dbd1cDCEF095D761fCb175",
            description: "Unverified user (should BLOCK)"
        }
    ];

    for (const test of tokenizationTests) {
        console.log(`Testing: ${test.description}`);
        console.log(`  Issuer: ${test.issuer}`);
        
        const compliance = kycKybService.checkCompliance(test.issuer, false);
        
        if (compliance.passed) {
            console.log(`  Result: ✓ ALLOWED - Tokenization can proceed`);
        } else {
            console.log(`  Result: ✗ BLOCKED - Tokenization blocked`);
            console.log(`  Reason: ${compliance.message}`);
        }
        console.log("");
    }

    // ============================================
    // Test 4: Settlement Compliance
    // ============================================
    console.log("TEST 4: Settlement Compliance");
    console.log("=========================================\n");

    const settlementTests = [
        {
            seller: "0xDAeF06C0f7824467d497612F1B0F81FECc47AeAe",
            financier: "0x53BbA67e44Aa6A8b3145b1c7fcfdb1D42a3c726a",
            description: "Both verified (should ALLOW)"
        },
        {
            seller: "0xDAeF06C0f7824467d497612F1B0F81FECc47AeAe",
            financier: "0xEBa385aF942f897266Dbd1cDCEF095D761fCb175",
            description: "Financier unverified (should BLOCK)"
        }
    ];

    for (const test of settlementTests) {
        console.log(`Testing: ${test.description}`);
        console.log(`  Seller: ${test.seller}`);
        console.log(`  Financier: ${test.financier}`);
        
        const sellerCompliance = kycKybService.checkCompliance(test.seller, false);
        const financierCompliance = kycKybService.checkCompliance(test.financier, false);
        
        const bothPassed = sellerCompliance.passed && financierCompliance.passed;
        
        if (bothPassed) {
            console.log(`  Result: ✓ ALLOWED - Settlement can proceed`);
        } else {
            console.log(`  Result: ✗ BLOCKED - Settlement blocked`);
            if (!sellerCompliance.passed) {
                console.log(`    Seller issue: ${sellerCompliance.message}`);
            }
            if (!financierCompliance.passed) {
                console.log(`    Financier issue: ${financierCompliance.message}`);
            }
        }
        console.log("");
    }

    // ============================================
    // Test 5: Middleware Integration
    // ============================================
    console.log("TEST 5: Middleware Integration");
    console.log("=========================================\n");

    console.log("Initializing Compliance Middleware...");
    const middleware = new ComplianceMiddleware(provider);
    
    // Set up event handlers
    middleware.on("operationAllowed", (data) => {
        console.log(`[Middleware] ✓ Operation ALLOWED: ${data.type}`);
        console.log(`  Wallet: ${data.walletAddress || `${data.seller} / ${data.financier}`}`);
    });

    middleware.on("operationBlocked", (data) => {
        console.log(`[Middleware] ✗ Operation BLOCKED: ${data.type}`);
        console.log(`  Wallet: ${data.walletAddress || `${data.seller} / ${data.financier}`}`);
        console.log(`  Reason: ${data.reason}`);
    });

    await middleware.initialize();

    // Simulate tokenization check
    console.log("\nSimulating tokenization compliance check...");
    await middleware.checkTokenization(
        "0xDAeF06C0f7824467d497612F1B0F81FECc47AeAe",
        { tokenId: 1, issuer: "0xDAeF06C0f7824467d497612F1B0F81FECc47AeAe" }
    );

    await middleware.checkTokenization(
        "0xEBa385aF942f897266Dbd1cDCEF095D761fCb175",
        { tokenId: 2, issuer: "0xEBa385aF942f897266Dbd1cDCEF095D761fCb175" }
    );

    // Simulate settlement check
    console.log("\nSimulating settlement compliance check...");
    await middleware.checkSettlement(
        "0xDAeF06C0f7824467d497612F1B0F81FECc47AeAe",
        "0x53BbA67e44Aa6A8b3145b1c7fcfdb1D42a3c726a",
        { tokenId: 1, seller: "0xDAeF06C0f7824467d497612F1B0F81FECc47AeAe", financier: "0x53BbA67e44Aa6A8b3145b1c7fcfdb1D42a3c726a" }
    );

    // Display statistics
    console.log("\n=========================================");
    console.log("Compliance Statistics");
    console.log("=========================================");
    const stats = middleware.getStats();
    console.log(`Total Operations Checked: ${stats.totalChecked}`);
    console.log(`Allowed: ${stats.allowed}`);
    console.log(`Blocked: ${stats.blocked}`);
    console.log("");

    console.log("=========================================");
    console.log("Compliance Demonstration Complete! ✓");
    console.log("=========================================\n");
}

demonstrateCompliance()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("Error:", error);
        process.exit(1);
    });

