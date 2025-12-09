const DIDService = require("./did-service");

/**
 * KYC/KYB Service
 * 
 * Checks KYC (Know Your Customer) and KYB (Know Your Business) compliance flags
 */
class KYCKYBService {
    constructor(didService) {
        this.didService = didService;
    }

    /**
     * Check KYC status for a wallet address
     * @param {string} walletAddress - Ethereum wallet address
     * @returns {Object} KYC check result
     */
    checkKYC(walletAddress) {
        const didDoc = this.didService.getDIDByWallet(walletAddress);

        if (!didDoc) {
            return {
                passed: false,
                reason: "DID_NOT_FOUND",
                message: "Wallet address not found in DID registry",
                kyc: null
            };
        }

        const kyc = didDoc.kyc || {};

        // Check if KYC is verified and active
        const isVerified = kyc.verified === true;
        const isActive = kyc.status === true;
        const isExpired = this.isExpired(kyc.expiresAt);

        if (!isVerified || !isActive || isExpired) {
            return {
                passed: false,
                reason: isExpired ? "KYC_EXPIRED" : "KYC_NOT_VERIFIED",
                message: isExpired 
                    ? "KYC verification has expired" 
                    : "KYC verification not completed or inactive",
                kyc: kyc
            };
        }

        return {
            passed: true,
            reason: "KYC_VERIFIED",
            message: "KYC verification passed",
            kyc: kyc,
            level: kyc.level
        };
    }

    /**
     * Check KYB status for a wallet address
     * @param {string} walletAddress - Ethereum wallet address
     * @returns {Object} KYB check result
     */
    checkKYB(walletAddress) {
        const didDoc = this.didService.getDIDByWallet(walletAddress);

        if (!didDoc) {
            return {
                passed: false,
                reason: "DID_NOT_FOUND",
                message: "Wallet address not found in DID registry",
                kyb: null
            };
        }

        const kyb = didDoc.kyb || {};

        // Check if KYB is verified and active
        const isVerified = kyb.verified === true;
        const isActive = kyb.status === true;
        const isExpired = this.isExpired(kyb.expiresAt);

        if (!isVerified || !isActive || isExpired) {
            return {
                passed: false,
                reason: isExpired ? "KYB_EXPIRED" : "KYB_NOT_VERIFIED",
                message: isExpired 
                    ? "KYB verification has expired" 
                    : "KYB verification not completed or inactive",
                kyb: kyb
            };
        }

        return {
            passed: true,
            reason: "KYB_VERIFIED",
            message: "KYB verification passed",
            kyb: kyb,
            entityType: kyb.entityType
        };
    }

    /**
     * Check if a date is expired
     * @param {string|null} expiresAt - ISO date string
     * @returns {boolean} True if expired
     */
    isExpired(expiresAt) {
        if (!expiresAt) {
            return true; // No expiration date means expired
        }

        const expirationDate = new Date(expiresAt);
        const now = new Date();
        return expirationDate < now;
    }

    /**
     * Check both KYC and KYB for a wallet
     * @param {string} walletAddress - Ethereum wallet address
     * @param {boolean} requireKYB - Whether KYB is required (default: false)
     * @returns {Object} Combined check result
     */
    checkCompliance(walletAddress, requireKYB = false) {
        const kycResult = this.checkKYC(walletAddress);
        const kybResult = requireKYB ? this.checkKYB(walletAddress) : { passed: true };

        const passed = kycResult.passed && kybResult.passed;

        return {
            passed,
            walletAddress,
            kyc: kycResult,
            kyb: kybResult,
            reason: passed ? "COMPLIANCE_PASSED" : "COMPLIANCE_FAILED",
            message: passed 
                ? "Compliance checks passed" 
                : `Compliance failed: ${!kycResult.passed ? kycResult.reason : kybResult.reason}`
        };
    }
}

module.exports = KYCKYBService;

