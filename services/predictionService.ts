

import { MarketPrediction, PricePoint } from '../types';

// Simple string hash function to seed the prediction based on asset ID
const getHash = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = (hash << 5) - hash + char;
        hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
};

// Seeded random for consistent forecasts
const seededRandom = (seed: number) => {
    const x = Math.sin(seed) * 10000;
    return x - Math.floor(x);
};

export const getPrediction = (assetId: string, currentPrice: number): MarketPrediction => {
    const seed = getHash(assetId);
    
    // Determine Volatility based on asset ID hash
    const volatilityBase = (seed % 5) + 1; // 1-5%
    
    // Determine trend consistently
    const trendSeed = seededRandom(seed);
    const isBullish = trendSeed > 0.4; // 60% chance bullish
    
    const rangeLow = currentPrice * (1 - (volatilityBase * 0.01));
    const rangeHigh = currentPrice * (1 + (volatilityBase * 0.015));
    
    // Generate Forecast Path
    const path: PricePoint[] = [];
    let p = currentPrice;
    const steps = 24; // 24 hours
    const drift = isBullish ? 0.001 : -0.0005;

    for (let i = 0; i <= steps; i++) {
        // Use a varying seed for each step to look random but be deterministic
        const stepRandom = seededRandom(seed + i * 100);
        const change = p * (stepRandom * 0.01 - 0.004) + (p * drift);
        p += change;
        path.push({
            time: `${i}h`,
            price: Number(p.toFixed(2))
        });
    }

    // Scores
    const sentimentScore = isBullish 
        ? 65 + Math.floor(seededRandom(seed + 1) * 20) 
        : 30 + Math.floor(seededRandom(seed + 1) * 20);

    const confidence = 70 + Math.floor(seededRandom(seed + 2) * 20);

    return {
        forecastRangeLow: Number(rangeLow.toFixed(2)),
        forecastRangeHigh: Number(rangeHigh.toFixed(2)),
        sentimentScore,
        confidence,
        trend: isBullish ? 'bullish' : 'bearish',
        volatility: volatilityBase > 3 ? 'high' : 'medium',
        predictedPath: path
    };
};