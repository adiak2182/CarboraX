


import { CarbonCredit, ProjectType, PricePoint, Candle, OrderBook, OrderBookEntry, ImpactQualityScore, ProjectDetails, RiskFactor, CoBenefit, ExchangeSource } from '../types';

// --- Deterministic Random Helper ---
// Using a simple LCG to ensure the "random" market data looks the same on every reload
let seedState = 123456;
const seededRandom = () => {
    seedState = (seedState * 9301 + 49297) % 233280;
    return seedState / 233280;
};

const resetSeed = () => {
    seedState = 123456;
}

// --- Generators ---

const generateCandles = (basePrice: number, count: number = 730): Candle[] => {
    const candles: Candle[] = [];
    let currentPrice = basePrice;

    for (let i = 0; i < count; i++) {
        const volatility = currentPrice * 0.02; // 2% daily range
        const change = (seededRandom() - 0.5) * volatility;
        
        const open = currentPrice;
        const close = currentPrice + change;
        const high = Math.max(open, close) + seededRandom() * volatility * 0.5;
        const low = Math.min(open, close) - seededRandom() * volatility * 0.5;
        const volume = Math.floor(seededRandom() * 50000) + 10000;

        // Time: Generate backwards
        const date = new Date(Date.now() - (count - 1 - i) * 24 * 3600000);
        const time = date.toLocaleDateString();

        candles.push({
            date,
            time,
            open: Number(open.toFixed(2)),
            high: Number(high.toFixed(2)),
            low: Number(low.toFixed(2)),
            close: Number(close.toFixed(2)),
            volume
        });

        currentPrice = close;
    }
    return candles;
};

const generateOrderBook = (currentPrice: number): OrderBook => {
    const bids: OrderBookEntry[] = [];
    const asks: OrderBookEntry[] = [];
    
    // Generate Bids (Lower than price)
    let bidPrice = currentPrice - 0.05;
    let bidTotal = 0;
    for(let i=0; i<10; i++) {
        const size = Math.floor(seededRandom() * 500) + 50;
        bidTotal += size;
        bids.push({ price: Number(bidPrice.toFixed(2)), size, total: bidTotal });
        bidPrice -= (seededRandom() * 0.1);
    }

    // Generate Asks (Higher than price)
    let askPrice = currentPrice + 0.05;
    let askTotal = 0;
    for(let i=0; i<10; i++) {
        const size = Math.floor(seededRandom() * 500) + 50;
        askTotal += size;
        asks.push({ price: Number(askPrice.toFixed(2)), size, total: askTotal });
        askPrice += (seededRandom() * 0.1);
    }

    return { bids, asks, spread: Number((asks[0].price - bids[0].price).toFixed(2)) };
};

const candlesToPoints = (candles: Candle[]): PricePoint[] => {
    return candles.map(c => ({ time: c.time, price: c.close }));
};

// --- Indicators ---

export const calculateSMA = (data: Candle[], period: number) => {
    return data.map((_, idx, arr) => {
        if (idx < period - 1) return null;
        const slice = arr.slice(idx - period + 1, idx + 1);
        const sum = slice.reduce((acc, curr) => acc + curr.close, 0);
        return sum / period;
    });
};

export const calculateRSI = (data: Candle[], period: number = 14) => {
    if (data.length <= period) {
        return new Array(data.length).fill(null);
    }

    const rsiData: (number | null)[] = new Array(period).fill(null);

    let gains = 0;
    let losses = 0;

    // 1. Calculate Initial Average (Simple Average)
    for (let i = 1; i <= period; i++) {
        const change = data[i].close - data[i - 1].close;
        if (change > 0) gains += change;
        else losses += Math.abs(change);
    }

    let avgGain = gains / period;
    let avgLoss = losses / period;

    // Calculate first RSI
    let rs = avgGain / (avgLoss || 1); // Avoid div by zero
    rsiData.push(100 - (100 / (1 + rs)));

    // 2. Calculate Smoothed Averages (Wilder's Smoothing)
    for (let i = period + 1; i < data.length; i++) {
        const change = data[i].close - data[i - 1].close;
        const gain = change > 0 ? change : 0;
        const loss = change < 0 ? Math.abs(change) : 0;

        avgGain = ((avgGain * (period - 1)) + gain) / period;
        avgLoss = ((avgLoss * (period - 1)) + loss) / period;

        rs = avgGain / (avgLoss || 1);
        rsiData.push(100 - (100 / (1 + rs)));
    }

    return rsiData;
};

export const calculateBollinger = (data: Candle[], period: number = 20, multiplier: number = 2) => {
    const sma = calculateSMA(data, period);
    return data.map((val, idx) => {
        if (!sma[idx]) return null;
        
        // Std Dev
        const slice = data.slice(idx - period + 1, idx + 1);
        const mean = sma[idx]!;
        const squaredDiffs = slice.map(c => Math.pow(c.close - mean, 2));
        const variance = squaredDiffs.reduce((a, b) => a + b, 0) / period;
        const stdDev = Math.sqrt(variance);

        return {
            upper: mean + (stdDev * multiplier),
            middle: mean,
            lower: mean - (stdDev * multiplier)
        };
    });
};

// --- Initial Data Construction ---

const createAsset = (
    id: string, source: ExchangeSource, extId: string, name: string, ticker: string, type: ProjectType, price: number, vintage: number, desc: string, loc: string, cert: string,
    // New Params
    iqs: ImpactQualityScore,
    details: ProjectDetails,
    risks: RiskFactor[],
    coBenefits: CoBenefit[]
): CarbonCredit => {
    const candles = generateCandles(price, 730);
    const lastCandle = candles[candles.length - 1];
    const finalPrice = lastCandle.close;
    const prevPrice = candles[0].open;
    const change = finalPrice - prevPrice;
    const changePercent = (change / prevPrice) * 100;

    return {
        id, externalId: extId, sourceExchange: source, name, ticker, type, vintage, 
        price: finalPrice, 
        change: Number(change.toFixed(2)), 
        changePercent: Number(changePercent.toFixed(2)), 
        volume: lastCandle.volume,
        description: desc, location: loc, certification: cert,
        chartData: candlesToPoints(candles),
        candles: candles,
        orderBook: generateOrderBook(finalPrice),
        iqs, details, risks, coBenefits
    };
};

// --- Mock Data Population ---
// Reset seed before generation to ensure consistent results across reloads
resetSeed();

export const INITIAL_MARKET_DATA: CarbonCredit[] = [
    createAsset(
        '1', ExchangeSource.CBL, 'CBL-GEO-001', 'Amazon Basin Forestry', 'AMZ-23', ProjectType.FORESTRY, 14.50, 2023, 
        'REDD+ project avoiding deforestation in the Brazilian Amazon. High community involvement.', 
        'Brazil', 'Verra VCS',
        { total: 88, permanence: 85, additionality: 92, leakage: 78, verification: 95, governance: 90 },
        { registryName: 'Verra', registryId: 'VCS-2342', registryLink: 'https://registry.verra.org/', methodology: 'VM0007', validator: 'Rainforest Alliance', startDate: '2021-03-01', developer: 'Amazonia Protect' },
        [],
        [
            { title: 'Biodiversity', description: 'Protects habitat for 45 endangered species.', icon: 'leaf' },
            { title: 'Local Jobs', description: 'Employs 120 local rangers and guides.', icon: 'briefcase' },
            { title: 'Community', description: 'Funds 2 local schools.', icon: 'users' }
        ]
    ),
    createAsset(
        '2', ExchangeSource.GOLD_STANDARD, 'GS-SOL-5521', 'Gujarat Solar Park', 'GSP-24', ProjectType.RENEWABLE_ENERGY, 8.20, 2024, 
        'Large scale solar power generation displacing coal energy.', 
        'India', 'Gold Standard',
        { total: 94, permanence: 99, additionality: 88, leakage: 95, verification: 95, governance: 92 },
        { registryName: 'Gold Standard', registryId: 'GS-5521', registryLink: 'https://registry.goldstandard.org/', methodology: 'ACM0002', validator: 'SGS', startDate: '2023-01-15', developer: 'Adani Green' },
        [],
        [
            { title: 'Energy Security', description: 'Provides stable power to 50k homes.', icon: 'zap' },
            { title: 'Employment', description: '500+ jobs during construction.', icon: 'briefcase' }
        ]
    ),
    createAsset(
        '3', ExchangeSource.TOUCAN, 'BCT-1992', 'Sumatra Blue Carbon', 'SBC-22', ProjectType.BLUE_CARBON, 22.10, 2022, 
        'Mangrove restoration in coastal Sumatra. Tokenized via Toucan Bridge.', 
        'Indonesia', 'Verra VCS',
        { total: 91, permanence: 88, additionality: 95, leakage: 85, verification: 92, governance: 95 },
        { registryName: 'Verra', registryId: 'VCS-1992', registryLink: 'https://registry.verra.org/', methodology: 'VM0033', validator: 'Epic Sustainability', startDate: '2020-06-10', developer: 'Blue Forest' },
        [], // No risks
        [
            { title: 'Coastal Defense', description: 'Protects villages from storm surges.', icon: 'water' },
            { title: 'Fisheries', description: 'Nursery for commercial fish stocks.', icon: 'bird' },
        ]
    ),
    createAsset(
        '4', ExchangeSource.ACX, 'ACX-WIND-TX', 'Texas Wind Corridor', 'TWC-23', ProjectType.RENEWABLE_ENERGY, 6.50, 2023, 
        'Wind farm project in West Texas. Traded on AirCarbon.', 
        'USA', 'ACR',
        { total: 72, permanence: 98, additionality: 65, leakage: 99, verification: 90, governance: 95 },
        { registryName: 'ACR', registryId: 'ACR-441', registryLink: 'https://acr.org/', methodology: 'ACM0002', validator: 'ERM CVS', startDate: '2022-11-01', developer: 'Lone Star Wind' },
        [
            { level: 'medium', category: 'Methodology', description: 'Baseline assumptions for additionality are under standard review.', source: 'CarbonBrief' }
        ],
        [
             { title: 'Clean Energy', description: 'Displaces grid fossil fuels.', icon: 'zap' }
        ]
    ),
    createAsset(
        '5', ExchangeSource.GOLD_STANDARD, 'GS-H2O-8821', 'Kenya Clean Water', 'KCW-24', ProjectType.COMMUNITY, 11.00, 2024, 
        'Borehole rehabilitation providing clean water.', 
        'Kenya', 'Gold Standard',
        { total: 85, permanence: 80, additionality: 95, leakage: 90, verification: 85, governance: 75 },
        { registryName: 'Gold Standard', registryId: 'GS-8821', registryLink: 'https://registry.goldstandard.org/', methodology: 'VMR0006', validator: 'Earthood', startDate: '2023-08-01', developer: 'Water For All' },
        [
            { level: 'high', category: 'Over-crediting', description: 'Recent independent study suggests usage rates may be overstated by 15%.', source: 'The Guardian' }
        ],
        [
            { title: 'Health', description: 'Reduces waterborne diseases.', icon: 'users' },
            { title: 'Gender Equality', description: 'Reduces time women spend collecting wood.', icon: 'users' }
        ]
    ),
    createAsset(
        '6', ExchangeSource.CBL, 'CBL-WIND-NOR', 'Nordic Wind Farm', 'NWF-22', ProjectType.RENEWABLE_ENERGY, 15.20, 2022, 
        'Offshore wind farm project.', 
        'Norway', 'Gold Standard',
        { total: 96, permanence: 99, additionality: 92, leakage: 99, verification: 98, governance: 98 },
        { registryName: 'Gold Standard', registryId: 'GS-9901', registryLink: 'https://registry.goldstandard.org/', methodology: 'ACM0002', validator: 'DNV', startDate: '2021-05-01', developer: 'NorthSea Power' },
        [],
        [
            { title: 'Innovation', description: 'First floating turbine tech at scale.', icon: 'zap' }
        ]
    ),
    createAsset(
        '7', ExchangeSource.TOUCAN, 'NCT-045', 'Safe Cookstoves Ghana', 'SCG-21', ProjectType.COMMUNITY, 9.40, 2021, 
        'Efficient cookstoves distribution in Ghana. Tokenized via Toucan Bridge.', 
        'Ghana', 'Gold Standard',
        { total: 89, permanence: 90, additionality: 94, leakage: 92, verification: 88, governance: 85 },
        { registryName: 'Gold Standard', registryId: 'GS-3045', registryLink: 'https://registry.goldstandard.org/', methodology: 'TPDDTEC', validator: 'SGS', startDate: '2019-01-01', developer: 'Clean Cooking Alliance' },
        [],
        [
            { title: 'Health', description: 'Reduces indoor air pollution.', icon: 'users' }
        ]
    ),
    createAsset(
        '8', ExchangeSource.ACX, 'ACX-METH-002', 'Landfill Methane Capture', 'LMC-23', ProjectType.METHANE_CAPTURE, 5.80, 2023, 
        'Capturing methane from large municipal landfills.', 
        'Mexico', 'Verra VCS',
        { total: 78, permanence: 99, additionality: 85, leakage: 99, verification: 92, governance: 80 },
        { registryName: 'Verra', registryId: 'VCS-1102', registryLink: 'https://registry.verra.org/', methodology: 'ACM0001', validator: 'AENOR', startDate: '2022-03-01', developer: 'Waste Solutions Ltd' },
        [],
        [
            { title: 'Safety', description: 'Reduces risk of landfill fires/explosions.', icon: 'briefcase' }
        ]
    ),
];

// Note: Simulation still uses regular random to provide live "noise", but base data is consistent.
export const simulateMarketTick = (credits: CarbonCredit[]): CarbonCredit[] => {
    return credits.map(credit => {
        const volatility = 0.015; 
        const change = credit.price * (Math.random() * volatility - (volatility / 2));
        const newPrice = Math.max(0.1, Number((credit.price + change).toFixed(2)));
        
        const priceChange = newPrice - credit.candles[0].open; 
        const percentChange = (priceChange / credit.candles[0].open) * 100;

        const lastCandle = { ...credit.candles[credit.candles.length - 1] };
        lastCandle.close = newPrice;
        if (newPrice > lastCandle.high) lastCandle.high = newPrice;
        if (newPrice < lastCandle.low) lastCandle.low = newPrice;
        
        const newCandles = [...credit.candles.slice(0, -1), lastCandle];
        const newChartData = [...credit.chartData.slice(0, -1), { time: lastCandle.time, price: newPrice }];

        return {
            ...credit,
            price: newPrice,
            change: Number(priceChange.toFixed(2)),
            changePercent: Number(percentChange.toFixed(2)),
            volume: credit.volume + Math.floor(Math.random() * 50),
            chartData: newChartData,
            candles: newCandles,
            orderBook: generateOrderBook(newPrice) 
        };
    });
};

export const calculateIndex = (credits: CarbonCredit[]): number => {
    return credits.reduce((acc, curr) => acc + curr.price, 0) / credits.length * 100;
};