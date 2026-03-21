

import React, { createContext, useContext, useState, ReactNode, useCallback, useEffect } from 'react';
import { UserContextType, PortfolioItem, Transaction, Notification, CarbonCredit, ActiveOrder, PriceAlert, BlockchainCertificate } from '../types';
import { mintCertificate } from '../services/blockchainService';

const STORAGE_KEY = 'carbora_user_data';

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    // Load initial state from localStorage
    const getInitialState = () => {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            try {
                return JSON.parse(saved);
            } catch (e) {
                console.error('Failed to parse saved user data', e);
            }
        }
        return null;
    };

    const initialState = getInitialState();

    const [balance, setBalance] = useState(initialState?.balance ?? 12450.00);
    const [portfolio, setPortfolio] = useState<PortfolioItem[]>(initialState?.portfolio ?? [
        { creditId: '1', ticker: 'AMZ-23', name: 'Amazon Basin Forestry', quantity: 250, avgBuyPrice: 12.50 },
        { creditId: '2', ticker: 'GSP-24', name: 'Gujarat Solar Park', quantity: 300, avgBuyPrice: 8.50 },
    ]);
    const [transactions, setTransactions] = useState<Transaction[]>(initialState?.transactions ?? [
        { id: 'tx-1', type: 'deposit', total: 15000, date: new Date(Date.now() - 86400000 * 5).toISOString(), status: 'executed' },
        { id: 'tx-2', type: 'buy', assetId: '1', assetTicker: 'AMZ-23', assetName: 'Amazon Basin Forestry', quantity: 250, price: 12.50, total: 3125, date: new Date(Date.now() - 86400000 * 3).toISOString(), status: 'executed', txHash: '0x8f2d...' },
    ]);
    const [certificates, setCertificates] = useState<BlockchainCertificate[]>(initialState?.certificates ?? []);
    const [activeOrders, setActiveOrders] = useState<ActiveOrder[]>(initialState?.activeOrders ?? []);
    const [priceAlerts, setPriceAlerts] = useState<PriceAlert[]>(initialState?.priceAlerts ?? []);
    
    const [watchlist, setWatchlist] = useState<string[]>(initialState?.watchlist ?? ['1', '3']);
    const [notifications, setNotifications] = useState<Notification[]>(initialState?.notifications ?? [
        { id: '1', title: 'Welcome to CarboraX', message: 'Blockchain verification enabled.', type: 'info', read: false, timestamp: Date.now() }
    ]);

    // Save state to localStorage whenever it changes
    useEffect(() => {
        const stateToSave = {
            balance,
            portfolio,
            transactions,
            certificates,
            activeOrders,
            priceAlerts,
            watchlist,
            notifications
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    }, [balance, portfolio, transactions, certificates, activeOrders, priceAlerts, watchlist, notifications]);

    // Derived Impact: 1 Credit = 1 Tonne CO2e (Standard)
    const totalImpactTonnes = portfolio.reduce((acc, item) => acc + item.quantity, 0);

    const addNotification = useCallback((title: string, message: string, type: 'success' | 'info' | 'error' | 'warning' = 'info') => {
        const newNotif: Notification = {
            id: Date.now().toString() + Math.random(),
            title,
            message,
            type,
            read: false,
            timestamp: Date.now()
        };
        setNotifications(prev => [newNotif, ...prev]);
    }, []);

    const deposit = (amount: number) => {
        setBalance(prev => prev + amount);
        const tx: Transaction = {
            id: Date.now().toString(),
            type: 'deposit',
            total: amount,
            date: new Date().toISOString(),
            status: 'executed'
        };
        setTransactions(prev => [tx, ...prev]);
        addNotification('Deposit Successful', `Successfully deposited $${amount.toFixed(2)}`, 'success');
    };

    const withdraw = (amount: number) => {
        if (balance >= amount) {
            setBalance(prev => prev - amount);
            const tx: Transaction = {
                id: Date.now().toString(),
                type: 'withdraw',
                total: amount,
                date: new Date().toISOString(),
                status: 'executed'
            };
            setTransactions(prev => [tx, ...prev]);
            addNotification('Withdrawal Processed', `Successfully withdrew $${amount.toFixed(2)}`, 'info');
        } else {
            addNotification('Withdrawal Failed', 'Insufficient funds.', 'error');
        }
    };

    const executeTrade = async (asset: CarbonCredit, type: 'buy' | 'sell', quantity: number, price: number): Promise<boolean> => {
        const totalCost = quantity * price;
        const fee = totalCost * 0.01; 
        const totalWithFee = totalCost + fee;

        let txHash: string | undefined;

        if (type === 'buy') {
            if (balance < totalWithFee) {
                addNotification('Trade Failed', `Insufficient balance.`, 'error');
                return false;
            }

            setBalance(prev => prev - totalWithFee);
            
            // MINT CERTIFICATE
            const cert = mintCertificate(asset, quantity, '0xUserWallet...4242');
            setCertificates(prev => [cert, ...prev]);
            txHash = cert.txHash;

            addToPortfolio(asset, quantity, price);

            addNotification('Buy Order Executed', `Bought ${quantity} ${asset.ticker}. Certificate minted on chain.`, 'success');
        } else {
            const holding = portfolio.find(p => p.creditId === asset.id);
            if (!holding || holding.quantity < quantity) {
                addNotification('Trade Failed', `Insufficient holdings.`, 'error');
                return false;
            }

            const netProceeds = totalCost - fee;
            setBalance(prev => prev + netProceeds);

            setPortfolio(prev => {
                const existing = prev.find(p => p.creditId === asset.id)!;
                if (existing.quantity === quantity) {
                    return prev.filter(p => p.creditId !== asset.id);
                } else {
                    return prev.map(p => p.creditId === asset.id ? { ...p, quantity: existing.quantity - quantity } : p);
                }
            });
            addNotification('Sell Order Executed', `Sold ${quantity} ${asset.ticker} @ $${price.toFixed(2)}`, 'success');
        }

        const tx: Transaction = {
            id: Date.now().toString(),
            type,
            assetId: asset.id,
            assetTicker: asset.ticker,
            assetName: asset.name,
            quantity,
            price,
            total: totalCost,
            date: new Date().toISOString(),
            status: 'executed',
            txHash
        };
        setTransactions(prev => [tx, ...prev]);
        return true;
    };

    const addToPortfolio = (asset: CarbonCredit, quantity: number, avgBuyPrice: number) => {
        setPortfolio(prev => {
            const existing = prev.find(p => p.creditId === asset.id);
            if (existing) {
                const totalValue = (existing.quantity * existing.avgBuyPrice) + (quantity * avgBuyPrice);
                const newQty = existing.quantity + quantity;
                const newAvgPrice = totalValue / newQty;
                return prev.map(p => p.creditId === asset.id ? { ...p, quantity: newQty, avgBuyPrice: newAvgPrice } : p);
            } else {
                return [...prev, { creditId: asset.id, ticker: asset.ticker, name: asset.name, quantity, avgBuyPrice }];
            }
        });
        addNotification('Portfolio Updated', `Added ${quantity} ${asset.ticker} to your holdings.`, 'success');
    };

    const placeOrder = (order: Omit<ActiveOrder, 'id' | 'status' | 'date'>) => {
        const newOrder: ActiveOrder = {
            ...order,
            id: Date.now().toString(),
            status: 'active',
            date: new Date().toISOString()
        };
        setActiveOrders(prev => [...prev, newOrder]);
        addNotification('Order Placed', `${order.type.toUpperCase()} order for ${order.quantity} ${order.assetTicker} queued.`, 'info');
    };

    const cancelOrder = (id: string) => {
        setActiveOrders(prev => prev.filter(o => o.id !== id));
        addNotification('Order Cancelled', 'The order was successfully removed.', 'info');
    };

    const addPriceAlert = (alert: Omit<PriceAlert, 'id'>) => {
        const newAlert: PriceAlert = { ...alert, id: Date.now().toString() };
        setPriceAlerts(prev => [...prev, newAlert]);
        addNotification('Alert Set', `Alert set for ${alert.assetTicker} ${alert.condition} $${alert.targetPrice}`, 'success');
    };

    const removePriceAlert = (id: string) => {
        setPriceAlerts(prev => prev.filter(a => a.id !== id));
    };

    const toggleWatchlist = (assetId: string) => {
        setWatchlist(prev => {
            if (prev.includes(assetId)) {
                return prev.filter(id => id !== assetId);
            }
            return [...prev, assetId];
        });
    };

    const markNotificationRead = (id: string) => {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    };

    const clearNotifications = () => {
        setNotifications([]);
    };

    const resetData = () => {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem('carbora_market_data');
        window.location.reload();
    };

    const retireCertificate = (id: string, reason: string) => {
        setCertificates(prev => prev.map(c => c.id === id ? { ...c, status: 'retired', retirementReason: reason } : c));
        addNotification('Asset Retired', 'Certificate successfully retired on blockchain.', 'success');
    };

    return (
        <UserContext.Provider value={{ 
            balance, portfolio, transactions, activeOrders, priceAlerts, watchlist, notifications, certificates,
            totalImpactTonnes,
            deposit, withdraw, executeTrade, addToPortfolio,
            placeOrder, cancelOrder, addPriceAlert, removePriceAlert,
            toggleWatchlist, markNotificationRead, clearNotifications, retireCertificate,
            addNotification, resetData
        }}>
            {children}
        </UserContext.Provider>
    );
};

export const useUser = () => {
    const context = useContext(UserContext);
    if (context === undefined) {
        throw new Error('useUser must be used within a UserProvider');
    }
    return context;
};