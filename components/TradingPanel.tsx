import React, { useState, useEffect } from 'react';
import { CarbonCredit, OrderType } from '../types';
import { Loader2, CheckCircle, XCircle, X } from 'lucide-react';
import { useUser } from '../context/UserContext';
import { AdvancedChart } from './AdvancedChart';
import { OrderBook } from './OrderBook';
import { ImpactLabel } from './ImpactLabel';
import { useMarket } from '../context/MarketContext'; // Import useMarket

interface TradingPanelProps {
    credit: CarbonCredit;
    onClose: () => void;
}

export const TradingPanel: React.FC<TradingPanelProps> = ({ credit, onClose }) => {
    const { executeTrade, portfolio, balance } = useUser();
    const { getById } = useMarket(); // Use useMarket to get current credit details

    const [activeTab, setActiveTab] = useState<'chart' | 'trade' | 'details' | 'impact'>('chart');
    
    // Trade State
    const [side, setSide] = useState<'buy' | 'sell'>('buy');
    const [orderType, setOrderType] = useState<OrderType>('market');
    const [limitPrice, setLimitPrice] = useState<string>(credit.price.toFixed(2));
    const [quantity, setQuantity] = useState<string>('1');
    const [isSubmitting, setIsLoading] = useState(false);
    const [orderStatus, setOrderStatus] = useState<'idle' | 'success' | 'error'>('idle');
    const [validationError, setValidationError] = useState<{ quantity?: string; limitPrice?: string; general?: string } | null>(null); // New state for validation errors

    useEffect(() => {
        setLimitPrice(credit.price.toFixed(2));
        setOrderStatus('idle');
        setValidationError(null); // Clear errors on credit change
        // Removed: setActiveTab('chart'); // THIS WAS CAUSING THE RAPID RESET
        setQuantity('1'); // Reset quantity
        setSide('buy'); // Reset side to buy
    }, [credit.id, credit.price]);

    const handleOrder = async () => {
        setValidationError(null); // Clear previous errors
        let errors: { quantity?: string; limitPrice?: string; general?: string } = {};
        
        const qty = parseFloat(quantity);
        const price = parseFloat(limitPrice); // Use parseFloat for potential decimal limit prices

        // 1. Validate Quantity
        if (isNaN(qty) || qty <= 0) {
            errors.quantity = 'Please enter a valid positive quantity (e.g., 100.5).';
        }

        // 2. Validate Limit Price (if applicable)
        if (orderType === 'limit' && (isNaN(price) || price <= 0)) {
            errors.limitPrice = 'Please enter a valid positive limit price.';
        }

        if (Object.keys(errors).length > 0) {
            setValidationError(errors);
            return;
        }

        const currentCreditInPortfolio = portfolio.find(item => item.creditId === credit.id);
        const availableToSell = currentCreditInPortfolio?.quantity || 0;
        
        const marketPrice = credit.price; // Use the most current market price for calculations
        const effectivePrice = orderType === 'market' ? marketPrice : price;
        const totalCost = qty * effectivePrice;
        const fee = totalCost * 0.01; // 1% fee
        const totalWithFee = totalCost + fee;

        // 3. Validate for Sell orders
        if (side === 'sell') {
            if (!currentCreditInPortfolio || qty > availableToSell) {
                errors.general = `Insufficient holdings. Available: ${availableToSell.toFixed(2)} tCO₂e`;
            }
        } 
        // 4. Validate for Buy orders
        else { // side === 'buy'
            if (balance < totalWithFee) {
                errors.general = `Insufficient balance. Requires $${totalWithFee.toFixed(2)} (incl. fees).`;
            }
        }
        
        if (Object.keys(errors).length > 0) {
            setValidationError(errors);
            return;
        }

        setIsLoading(true);
        const tradePrice = orderType === 'market' ? marketPrice : price; // Use current market price for market orders
        const success = await executeTrade(credit, side, qty, tradePrice);
        
        setIsLoading(false);
        setOrderStatus(success ? 'success' : 'error');
        if (!success) {
            setValidationError({ general: 'Transaction failed. Please try again or check your balance/holdings.' });
        }
        setTimeout(() => setOrderStatus('idle'), 3000);
    };

    // Calculate estimated total for display
    const currentPriceForEstimate = orderType === 'market' ? credit.price : parseFloat(limitPrice) || 0;
    const estimatedTotal = (parseFloat(quantity) || 0) * currentPriceForEstimate;

    const renderButtonContent = () => {
        if (isSubmitting) {
            return <Loader2 className="animate-spin w-5 h-5 mx-auto" aria-hidden="true" />;
        }
        if (orderStatus === 'success') {
            return (
                <div className="flex items-center justify-center gap-2">
                    <CheckCircle className="w-5 h-5" aria-hidden="true" />
                    <span>Order Executed</span>
                </div>
            );
        }
        if (orderStatus === 'error') {
            return (
                <div className="flex items-center justify-center gap-2">
                    <XCircle className="w-5 h-5" aria-hidden="true" />
                    <span>Execution Failed</span>
                </div>
            );
        }
        return `Execute ${side === 'buy' ? 'Buy' : 'Sell'}`;
    };

    const getButtonClassName = () => {
        if (orderStatus === 'success') return 'bg-emerald-600';
        if (orderStatus === 'error') return 'bg-rose-700';
        if (isSubmitting) return `opacity-70 ${side === 'buy' ? 'bg-carbora-green-600' : 'bg-rose-600'}`; // Changed to carbora-green
        
        return side === 'buy' ? 'bg-carbora-green-600 hover:bg-carbora-green-700 btn-primary-green' : 'bg-rose-600 hover:bg-rose-700 btn-primary-green'; // Changed to carbora-green and btn-primary-green
    };

    const isBaseInputInvalid = parseFloat(quantity) <= 0 || !quantity.trim() ||
                               (orderType === 'limit' && (parseFloat(limitPrice) <= 0 || !limitPrice.trim()));

    const isButtonDisabled = isSubmitting || orderStatus === 'success' || orderStatus === 'error' || 
                             isBaseInputInvalid || 
                             (validationError && (validationError.quantity || validationError.limitPrice || validationError.general));
    
    return (
        <div className="trading-card flex flex-col h-full"> {/* Applied trading-card */}
            <div className="bg-charcoal-700 p-4 border-b border-charcoal-700 flex justify-between items-center rounded-t-2xl"> {/* Rounded top edges */}
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-charcoal-800 border border-charcoal-600 rounded-lg flex items-center justify-center font-bold text-stone-300">
                        {credit.ticker.substring(0, 2)}
                    </div>
                    <div>
                        <h2 className="text-md font-bold text-stone-100">{credit.name}</h2>
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-stone-300">${credit.price.toFixed(2)}</span>
                            <span className={`text-xs font-bold ${credit.change >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                                {credit.change >= 0 ? '+' : ''}{credit.changePercent}%
                            </span>
                        </div>
                    </div>
                </div>
                 <button onClick={onClose} className="p-2 hover:bg-charcoal-600 rounded-full transition-colors" aria-label="Close trading panel">
                     <X className="w-4 h-4 text-stone-400" />
                 </button>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col">
                <div className="p-4 border-b border-charcoal-700">
                     <div className="grid grid-cols-2 gap-2 p-1 bg-charcoal-700 border border-charcoal-600 rounded-lg">
                        <button 
                            onClick={() => { setSide('buy'); setValidationError(null); }} 
                            className={`py-2 rounded-md text-sm font-bold transition-all ${
                                side === 'buy' ? 'bg-carbora-green-600 text-white hover:bg-carbora-green-700' : 'text-stone-300 hover:bg-charcoal-600'
                            }`}
                            aria-pressed={side === 'buy'}
                        >
                            Buy
                        </button>
                        <button 
                            onClick={() => { setSide('sell'); setValidationError(null); }} 
                            className={`py-2 rounded-md text-sm font-bold transition-all ${
                                side === 'sell' ? 'bg-rose-600 text-white hover:bg-rose-700' : 'text-stone-300 hover:bg-charcoal-600'
                            }`}
                            aria-pressed={side === 'sell'}
                        >
                            Sell
                        </button>
                    </div>
                </div>

                {activeTab === 'chart' && (
                    <div className="flex-1 p-2 min-h-0">
                        <AdvancedChart data={credit.candles} />
                    </div>
                )}

                {activeTab === 'trade' && (
                    <div className="flex-1 flex flex-col min-h-0">
                        <div className="p-4 space-y-4 overflow-y-auto custom-scrollbar">
                            <div className="space-y-1">
                                <label htmlFor="quantity-input" className="text-xs font-semibold text-stone-400">Quantity (tCO₂e)</label>
                                <input 
                                    id="quantity-input"
                                    type="number" 
                                    step="any" // Allows decimal inputs
                                    min="0.000001" // Ensures positive value
                                    value={quantity} 
                                    onChange={e => {
                                        setQuantity(e.target.value);
                                        setValidationError(prev => ({ ...prev, quantity: undefined })); // Clear specific error on change
                                    }} 
                                    className={`w-full bg-charcoal-700 border ${validationError?.quantity ? 'border-rose-600' : 'border-charcoal-600'} rounded-lg p-2.5 text-md font-bold text-stone-100 outline-none focus:ring-2 focus:ring-carbora-green-300/50 placeholder-stone-500`} 
                                    placeholder="e.g., 100.5"
                                    aria-invalid={!!validationError?.quantity}
                                    aria-describedby={validationError?.quantity ? "quantity-error" : undefined}
                                />
                                {validationError?.quantity && (
                                    <p id="quantity-error" className="text-rose-600 bg-rose-900/20 border border-rose-800 p-2 rounded-md text-sm mt-1">{validationError.quantity}</p>
                                )}
                            </div>
                            <div className="space-y-1">
                                <label htmlFor="order-type-select" className="text-xs font-semibold text-stone-400">Order Type</label>
                                <select 
                                    id="order-type-select"
                                    value={orderType} 
                                    onChange={e => {
                                        setOrderType(e.target.value as OrderType);
                                        setValidationError(null); // Clear error on change
                                    }} 
                                    className="w-full bg-charcoal-700 border border-charcoal-600 rounded-lg p-2.5 text-sm font-bold text-stone-100 outline-none focus:ring-2 focus:ring-carbora-green-300/50"
                                >
                                    <option value="market">Market Price (~${credit.price.toFixed(2)})</option>
                                    <option value="limit">Limit Order</option>
                                </select>
                            </div>
                            {orderType === 'limit' && (
                                <div className="space-y-1 animate-in fade-in duration-200">
                                    <label htmlFor="limit-price-input" className="text-xs font-semibold text-stone-400">Limit Price ($)</label>
                                    <input 
                                        id="limit-price-input"
                                        type="number" 
                                        step="any" // Allows decimal inputs
                                        min="0.000001" // Ensures positive value
                                        value={limitPrice} 
                                        onChange={e => {
                                            setLimitPrice(e.target.value);
                                            setValidationError(prev => ({ ...prev, limitPrice: undefined })); // Clear specific error on change
                                        }} 
                                        className={`w-full bg-charcoal-700 border ${validationError?.limitPrice ? 'border-rose-600' : 'border-charcoal-600'} rounded-lg p-2.5 text-md font-bold text-stone-100 outline-none focus:ring-2 focus:ring-carbora-green-300/50 placeholder-stone-500`} 
                                        placeholder="e.g., 12.34"
                                        aria-invalid={!!validationError?.limitPrice}
                                        aria-describedby={validationError?.limitPrice ? "limit-price-error" : undefined}
                                    />
                                    {validationError?.limitPrice && (
                                        <p id="limit-price-error" className="text-rose-600 bg-rose-900/20 border border-rose-800 p-2 rounded-md text-sm mt-1">{validationError.limitPrice}</p>
                                    )}
                                </div>
                            )}
                            {validationError?.general && ( // Changed to validationError?.general
                                <p id="trade-error" className="text-rose-600 bg-rose-900/20 border border-rose-800 p-2 rounded-md text-sm text-center mt-3">{validationError.general}</p>
                            )}
                        </div>

                        <div className="p-4 border-t border-charcoal-700 bg-charcoal-700">
                            <div className="flex justify-between text-sm mb-3">
                                <span className="text-stone-400">Est. Total</span>
                                <span className="font-bold text-stone-100">${estimatedTotal.toFixed(2)}</span>
                            </div>
                            <button 
                                onClick={handleOrder}
                                disabled={isButtonDisabled}
                                className={`w-full py-3 rounded-lg text-white font-bold text-sm shadow-sm transition-all ${getButtonClassName()}`}
                                aria-live="polite"
                            >
                                {renderButtonContent()}
                            </button>
                        </div>
                    </div>
                )}
                
                {activeTab === 'details' && (
                    <div className="p-6 space-y-6 overflow-y-auto custom-scrollbar">
                        <div className="space-y-1">
                            <p className="text-xs font-bold text-stone-400 uppercase">Description</p>
                            <p className="text-sm text-stone-200 leading-relaxed">{credit.description}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1">
                                <p className="text-xs font-bold text-stone-400 uppercase">Registry</p>
                                <p className="font-semibold text-stone-100">{credit.details.registryName}</p>
                            </div>
                            <div className="space-y-1">
                                <p className="text-xs font-bold text-stone-400 uppercase">Vintage</p>
                                <p className="font-semibold text-stone-100">{credit.vintage}</p>
                            </div>
                            <div className="space-y-1">
                                <p className="text-xs font-bold text-stone-400 uppercase">Methodology</p>
                                <p className="font-semibold text-stone-100">{credit.details.methodology}</p>
                            </div>
                            <div className="space-y-1">
                                <p className="text-xs font-bold text-stone-400 uppercase">Developer</p>
                                <p className="font-semibold text-stone-100">{credit.details.developer}</p>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'impact' && (
                    <div className="p-4 overflow-y-auto bg-charcoal-800 flex-1">
                        <ImpactLabel score={credit.iqs} />
                    </div>
                )}
            </div>
             {/* Tab navigation for details */}
            <div className="p-4 border-t border-charcoal-700 bg-charcoal-700 rounded-b-2xl"> {/* Rounded bottom edges */}
                <div className="flex bg-charcoal-800 border border-charcoal-700 rounded-lg p-1">
                    <button 
                        onClick={() => setActiveTab('chart')} 
                        className={`flex-1 py-2 rounded-md text-sm font-bold transition-all ${
                            activeTab === 'chart' ? 'bg-carbora-green-500 text-white hover:bg-carbora-green-600' : 'text-stone-300 hover:bg-charcoal-600'
                        }`}
                        aria-selected={activeTab === 'chart'}
                        role="tab"
                    >
                        Chart
                    </button>
                    <button 
                        onClick={() => setActiveTab('trade')} 
                        className={`flex-1 py-2 rounded-md text-sm font-bold transition-all ${
                            activeTab === 'trade' ? 'bg-carbora-green-500 text-white hover:bg-carbora-green-600' : 'text-stone-300 hover:bg-charcoal-600'
                        }`}
                        aria-selected={activeTab === 'trade'}
                        role="tab"
                    >
                        Trade
                    </button>
                    <button 
                        onClick={() => setActiveTab('details')} 
                        className={`flex-1 py-2 rounded-md text-sm font-bold transition-all ${
                            activeTab === 'details' ? 'bg-carbora-green-500 text-white hover:bg-carbora-green-600' : 'text-stone-300 hover:bg-charcoal-600'
                        }`}
                        aria-selected={activeTab === 'details'}
                        role="tab"
                    >
                        Details
                    </button>
                    <button 
                        onClick={() => setActiveTab('impact')} 
                        className={`flex-1 py-2 rounded-md text-sm font-bold transition-all ${
                            activeTab === 'impact' ? 'bg-carbora-green-500 text-white hover:bg-carbora-green-600' : 'text-stone-300 hover:bg-charcoal-600'
                        }`}
                        aria-selected={activeTab === 'impact'}
                        role="tab"
                    >
                        Impact
                    </button>
                </div>
            </div>
        </div>
    );
};