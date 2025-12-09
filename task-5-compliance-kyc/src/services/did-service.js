const fs = require("fs");
const path = require("path");

/**
 * DID Service
 * 
 * Verifies wallet addresses via DID (Decentralized Identifier) documents
 * In production, this would query a DID registry or blockchain-based DID resolver
 */
class DIDService {
    constructor(didRegistryPath = null) {
        this.didRegistryPath = didRegistryPath || path.join(__dirname, "../../data/did-registry.json");
        this.didRegistry = this.loadDIDRegistry();
        this.cache = new Map(); // Cache for quick lookups
        this.buildCache();
    }

    /**
     * Load DID registry from file
     */
    loadDIDRegistry() {
        try {
            if (fs.existsSync(this.didRegistryPath)) {
                const data = fs.readFileSync(this.didRegistryPath, "utf8");
                return JSON.parse(data);
            } else {
                console.warn(`[DID Service] Registry file not found: ${this.didRegistryPath}`);
                return { didDocuments: [] };
            }
        } catch (error) {
            console.error(`[DID Service] Error loading registry: ${error.message}`);
            return { didDocuments: [] };
        }
    }

    /**
     * Build cache for quick wallet address lookups
     */
    buildCache() {
        if (this.didRegistry.didDocuments) {
            this.didRegistry.didDocuments.forEach(doc => {
                if (doc.walletAddress) {
                    this.cache.set(doc.walletAddress.toLowerCase(), doc);
                }
            });
        }
    }

    /**
     * Get DID document by wallet address
     * @param {string} walletAddress - Ethereum wallet address
     * @returns {Object|null} DID document or null if not found
     */
    getDIDByWallet(walletAddress) {
        if (!walletAddress) {
            return null;
        }

        const normalizedAddress = walletAddress.toLowerCase();
        const cached = this.cache.get(normalizedAddress);
        
        if (cached) {
            return cached;
        }

        // Search in registry
        const doc = this.didRegistry.didDocuments?.find(
            d => d.walletAddress?.toLowerCase() === normalizedAddress
        );

        if (doc) {
            this.cache.set(normalizedAddress, doc);
        }

        return doc || null;
    }

    /**
     * Get DID document by DID
     * @param {string} did - Decentralized Identifier
     * @returns {Object|null} DID document or null if not found
     */
    getDIDByDID(did) {
        return this.didRegistry.didDocuments?.find(d => d.did === did) || null;
    }

    /**
     * Verify wallet address has valid DID
     * @param {string} walletAddress - Ethereum wallet address
     * @returns {boolean} True if DID exists and is valid
     */
    verifyWallet(walletAddress) {
        const didDoc = this.getDIDByWallet(walletAddress);
        return didDoc !== null;
    }

    /**
     * Get all DID documents
     */
    getAllDIDs() {
        return this.didRegistry.didDocuments || [];
    }

    /**
     * Reload registry (useful for updates)
     */
    reload() {
        this.didRegistry = this.loadDIDRegistry();
        this.cache.clear();
        this.buildCache();
    }
}

module.exports = DIDService;

