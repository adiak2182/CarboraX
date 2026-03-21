

import { BlockchainCertificate, CarbonCredit } from "../types";

const generateHash = () => {
    return '0x' + Array(64).fill(0).map(() => Math.floor(Math.random() * 16).toString(16)).join('');
};

let currentBlock = 18452000;

export const mintCertificate = (asset: CarbonCredit, quantity: number, owner: string): BlockchainCertificate => {
    currentBlock += 1;
    return {
        id: `cert-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        txHash: generateHash(),
        blockNumber: currentBlock,
        assetId: asset.id,
        assetName: asset.name,
        ticker: asset.ticker,
        quantity: quantity,
        vintage: asset.vintage,
        owner: owner,
        timestamp: new Date().toISOString(),
        status: 'active'
    };
};

export const verifyCertificate = (hash: string): boolean => {
    // Simulates checking the blockchain
    return hash.startsWith('0x') && hash.length === 66;
};