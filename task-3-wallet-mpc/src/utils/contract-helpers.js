const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");

/**
 * Load contract instances from deployment files
 */
async function loadContracts(provider, config) {
    const contracts = {};

    // Load Task 1 deployment (SRC Token, Mock Bridge)
    const task1DeploymentPath = path.join(__dirname, "../../../task-1-chain-setup/deployments/deployment.json");
    let task1Deployment = null;
    
    if (fs.existsSync(task1DeploymentPath)) {
        task1Deployment = JSON.parse(fs.readFileSync(task1DeploymentPath, "utf8"));
    }

    // Load Task 2 deployment (TradeAsset, Marketplace)
    const task2DeploymentPath = path.join(__dirname, "../../../task-2-smart-contracts/deployments/deployment.json");
    let task2Deployment = null;
    
    if (fs.existsSync(task2DeploymentPath)) {
        task2Deployment = JSON.parse(fs.readFileSync(task2DeploymentPath, "utf8"));
    }

    // Load SRC Token
    if (task1Deployment?.contracts?.srcToken) {
        const srcTokenArtifact = JSON.parse(
            fs.readFileSync(
                path.join(__dirname, "../../../task-1-chain-setup/artifacts/contracts/SRCToken.sol/SRCToken.json"),
                "utf8"
            )
        );
        contracts.srcToken = new ethers.Contract(
            task1Deployment.contracts.srcToken,
            srcTokenArtifact.abi,
            provider
        );
        console.log(`  ✓ SRC Token loaded: ${task1Deployment.contracts.srcToken}`);
    }

    // Load TradeAsset
    if (task2Deployment?.contracts?.tradeAsset) {
        const tradeAssetArtifact = JSON.parse(
            fs.readFileSync(
                path.join(__dirname, "../../../task-2-smart-contracts/artifacts/contracts/TradeAsset.sol/TradeAsset.json"),
                "utf8"
            )
        );
        contracts.tradeAsset = new ethers.Contract(
            task2Deployment.contracts.tradeAsset,
            tradeAssetArtifact.abi,
            provider
        );
        console.log(`  ✓ TradeAsset loaded: ${task2Deployment.contracts.tradeAsset}`);
    }

    // Load Marketplace
    if (task2Deployment?.contracts?.marketplace) {
        const marketplaceArtifact = JSON.parse(
            fs.readFileSync(
                path.join(__dirname, "../../../task-2-smart-contracts/artifacts/contracts/Marketplace.sol/Marketplace.json"),
                "utf8"
            )
        );
        contracts.marketplace = new ethers.Contract(
            task2Deployment.contracts.marketplace,
            marketplaceArtifact.abi,
            provider
        );
        console.log(`  ✓ Marketplace loaded: ${task2Deployment.contracts.marketplace}`);
    }

    return contracts;
}

module.exports = {
    loadContracts
};

