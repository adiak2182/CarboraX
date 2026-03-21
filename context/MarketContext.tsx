import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { CarbonCredit, MarketContextType } from '../types';
import { INITIAL_MARKET_DATA, simulateMarketTick, calculateIndex } from '../services/marketData';

const STORAGE_KEY = 'carbora_market_data';

const MarketContext = createContext<MarketContextType | undefined>(undefined);

export const MarketProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    // Load initial state from localStorage
    const getInitialState = () => {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            try {
                return JSON.parse(saved);
            } catch (e) {
                console.error('Failed to parse saved market data', e);
            }
        }
        return null;
    };

    const initialState = getInitialState();

    const [credits, setCredits] = useState<CarbonCredit[]>(initialState?.credits ?? INITIAL_MARKET_DATA);
    const [marketIndex, setMarketIndex] = useState(initialState?.marketIndex ?? 0);
    const [marketChangePercent, setMarketChangePercent] = useState(initialState?.marketChangePercent ?? 0);
    const [initialIndex, setInitialIndex] = useState(initialState?.initialIndex ?? 0);

    // Initial Calculation if no saved state
    useEffect(() => {
        if (!initialState) {
            const idx = calculateIndex(INITIAL_MARKET_DATA);
            setMarketIndex(idx);
            setInitialIndex(idx);
        }
    }, [initialState]);

    const [globalFeed, setGlobalFeed] = useState<{ name: string, price: number, change: number }[]>([]);

    // Global Market Feed (Carbon Indices)
    useEffect(() => {
        const fetchGlobalData = () => {
            const feed = [
                { name: 'EU ETS', price: 74.20, change: 1.2, currencySymbol: '€' },
                { name: 'CORSIA Credits', price: 18.50, change: -0.6, currencySymbol: '$' },
                { name: 'Nature-Based Credits (Verra)', price: 7.80, change: -2.1, currencySymbol: '$' },
                { name: 'Renewable Energy Credits', price: 2.10, change: 0.5, currencySymbol: '$' },
                { name: 'Direct Air Capture Credits', price: 210.00, change: 0.0, currencySymbol: '$' },
                { name: 'Gold Standard Credits', price: 9.40, change: 0.9, currencySymbol: '$' },
            ];
            setGlobalFeed(feed);
        };

        fetchGlobalData();
        // Keep the interval if we want to refresh (though data is static for now)
        const interval = setInterval(fetchGlobalData, 60000); 
        return () => clearInterval(interval);
    }, []);

    // Market Tick Loop
    useEffect(() => {
        const interval = setInterval(() => {
            setCredits(currentCredits => {
                const updatedCredits = simulateMarketTick(currentCredits);
                
                // Update Index Stats
                const newIndex = calculateIndex(updatedCredits);
                setMarketIndex(newIndex);
                
                // Calculate market trend
                if (initialIndex > 0) {
                    const change = ((newIndex - initialIndex) / initialIndex) * 100;
                    setMarketChangePercent(change);
                }

                return updatedCredits;
            });
        }, 3000); // Update every 3 seconds

        return () => clearInterval(interval);
    }, [initialIndex]);

    // Save state to localStorage whenever it changes
    useEffect(() => {
        const stateToSave = {
            credits,
            marketIndex,
            marketChangePercent,
            initialIndex
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    }, [credits, marketIndex, marketChangePercent, initialIndex]);

    const getById = React.useCallback((id: string) => credits.find(c => c.id === id), [credits]);

    const contextValue = React.useMemo(() => ({
        credits,
        marketIndex,
        marketChangePercent,
        globalFeed,
        isLoading: false,
        getById
    }), [credits, marketIndex, marketChangePercent, globalFeed, getById]);

    return (
        <MarketContext.Provider value={contextValue}>
            {children}
        </MarketContext.Provider>
    );
};

export const useMarket = () => {
    const context = useContext(MarketContext);
    if (context === undefined) {
        throw new Error('useMarket must be used within a MarketProvider');
    }
    return context;
};