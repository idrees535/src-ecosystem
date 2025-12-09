const { ethers } = require("ethers");
const EventEmitter = require("events");

/**
 * Event Listener Service
 * 
 * Listens to on-chain events from TradeAsset and Marketplace contracts
 * and emits events for the automation service to handle
 */
class EventListener extends EventEmitter {
    constructor(provider, contracts) {
        super();
        this.provider = provider;
        this.contracts = contracts;
        this.isListening = false;
        this.listeners = [];
    }

    /**
     * Start listening to blockchain events
     */
    async start() {
        if (this.isListening) {
            console.log("[EventListener] Already listening");
            return;
        }

        console.log("[EventListener] Starting event listeners...");

        // Listen to TradeAsset events
        if (this.contracts.tradeAsset) {
            this.listenToTradeAsset();
        }

        // Listen to Marketplace events
        if (this.contracts.marketplace) {
            this.listenToMarketplace();
        }

        this.isListening = true;
        console.log("[EventListener] Event listeners started");
    }

    /**
     * Listen to TradeAsset contract events
     */
    listenToTradeAsset() {
        const tradeAsset = this.contracts.tradeAsset;
        
        // Listen for AssetMinted events
        tradeAsset.on("AssetMinted", (tokenId, issuer, docType, value, documentHash, event) => {
            console.log(`[EventListener] AssetMinted: Token ${tokenId} by ${issuer}`);
            this.emit("assetMinted", {
                tokenId: Number(tokenId),
                issuer,
                docType: Number(docType),
                value: value.toString(),
                documentHash,
                blockNumber: event.blockNumber,
                transactionHash: event.transactionHash
            });
        });

        // Listen for AssetFinanced events
        tradeAsset.on("AssetFinanced", (tokenId, financier, amount, event) => {
            console.log(`[EventListener] AssetFinanced: Token ${tokenId} by ${financier}`);
            this.emit("assetFinanced", {
                tokenId: Number(tokenId),
                financier,
                amount: amount.toString(),
                blockNumber: event.blockNumber,
                transactionHash: event.transactionHash
            });
        });

        console.log("[EventListener] Listening to TradeAsset events");
    }

    /**
     * Listen to Marketplace contract events
     */
    listenToMarketplace() {
        const marketplace = this.contracts.marketplace;
        
        // Listen for AssetListed events
        marketplace.on("AssetListed", (tokenId, seller, askingPrice, financingAmount, interestRate, event) => {
            console.log(`[EventListener] AssetListed: Token ${tokenId} by ${seller}`);
            this.emit("assetListed", {
                tokenId: Number(tokenId),
                seller,
                askingPrice: askingPrice.toString(),
                financingAmount: financingAmount.toString(),
                interestRate: Number(interestRate),
                blockNumber: event.blockNumber,
                transactionHash: event.transactionHash
            });
        });

        // Listen for AssetFinanced events (from marketplace)
        marketplace.on("AssetFinanced", (tokenId, seller, financier, financingAmount, interestRate, event) => {
            console.log(`[EventListener] Marketplace AssetFinanced: Token ${tokenId}`);
            this.emit("marketplaceFinanced", {
                tokenId: Number(tokenId),
                seller,
                financier,
                financingAmount: financingAmount.toString(),
                interestRate: Number(interestRate),
                blockNumber: event.blockNumber,
                transactionHash: event.transactionHash
            });
        });

        console.log("[EventListener] Listening to Marketplace events");
    }

    /**
     * Stop listening to events
     */
    stop() {
        this.listeners.forEach(listener => {
            if (listener.removeAllListeners) {
                listener.removeAllListeners();
            }
        });
        this.listeners = [];
        this.isListening = false;
        console.log("[EventListener] Event listeners stopped");
    }
}

module.exports = EventListener;

