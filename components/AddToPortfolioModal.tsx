import React, { useState } from 'react';
import { X, Plus, Loader2 } from 'lucide-react';
import { useUser } from '../context/UserContext';
import { CarbonCredit } from '../types';

interface AddToPortfolioModalProps {
    credit: CarbonCredit;
    onClose: () => void;
}

export const AddToPortfolioModal: React.FC<AddToPortfolioModalProps> = ({ credit, onClose }) => {
    const { addToPortfolio } = useUser();
    const [quantity, setQuantity] = useState('');
    const [avgBuyPrice, setAvgBuyPrice] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [validationError, setValidationError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setValidationError(null); // Clear previous errors

        const qty = parseFloat(quantity);
        const price = parseFloat(avgBuyPrice);

        if (isNaN(qty) || qty <= 0) {
            setValidationError('Please enter a valid positive quantity.');
            return;
        }

        if (isNaN(price) || price <= 0) { // Price should also be positive
            setValidationError('Please enter a valid positive average buy price.');
            return;
        }

        setIsLoading(true);
        await new Promise(resolve => setTimeout(resolve, 500)); // Simulate async
        
        addToPortfolio(credit, qty, price);
        
        setIsLoading(false);
        onClose();
    };

    const isSubmitDisabled = isLoading || !quantity || !avgBuyPrice || parseFloat(quantity) <= 0 || parseFloat(avgBuyPrice) <= 0;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal-900/70 backdrop-blur-sm animate-in fade-in duration-200" role="dialog" aria-modal="true" aria-labelledby="add-modal-title">
            <div className="bg-charcoal-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden scale-100 animate-in zoom-in-95 duration-200 border border-charcoal-700">
                <div className="p-6 border-b border-charcoal-700 flex justify-between items-center bg-charcoal-700">
                    <div>
                        <h3 id="add-modal-title" className="text-lg font-bold text-stone-100">Add to Portfolio</h3>
                        <p className="text-sm text-stone-400">{credit.name} ({credit.ticker})</p> {/* Added ticker */}
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-charcoal-700 rounded-full transition-colors" aria-label="Close add to portfolio modal">
                        <X className="w-5 h-5 text-stone-400" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label htmlFor="quantity-input" className="text-xs font-semibold text-stone-400">Quantity (tCO₂e)</label>
                        <input 
                            id="quantity-input"
                            type="number" 
                            autoFocus
                            value={quantity}
                            onChange={e => {
                                setQuantity(e.target.value);
                                setValidationError(null); // Clear error on change
                            }}
                            className="w-full mt-1 bg-charcoal-700 border border-charcoal-600 rounded-lg p-2.5 text-md font-bold text-stone-100 outline-none focus:ring-2 focus:ring-carbora-green-300/50 placeholder-stone-500"
                            placeholder="e.g., 100"
                            aria-invalid={validationError !== null}
                            aria-describedby={validationError ? "quantity-error" : undefined}
                        />
                    </div>
                    <div>
                        <label htmlFor="avg-price-input" className="text-xs font-semibold text-stone-400">Average Buy Price ($)</label>
                        <input 
                            id="avg-price-input"
                            type="number" 
                            value={avgBuyPrice}
                            onChange={e => {
                                setAvgBuyPrice(e.target.value);
                                setValidationError(null); // Clear error on change
                            }}
                            className="w-full mt-1 bg-charcoal-700 border border-charcoal-600 rounded-lg p-2.5 text-md font-bold text-stone-100 outline-none focus:ring-2 focus:ring-carbora-green-300/50 placeholder-stone-500"
                            placeholder={`e.g., ${credit.price.toFixed(2)}`}
                            aria-invalid={validationError !== null}
                            aria-describedby={validationError ? "avg-price-error" : undefined}
                        />
                    </div>
                    {validationError && (
                        <p id="add-error" className="text-rose-600 bg-rose-900/20 border border-rose-800 p-2 rounded-md text-sm text-center -mt-2">{validationError}</p>
                    )}
                    <button 
                        type="submit"
                        disabled={isSubmitDisabled}
                        className="w-full py-3 bg-carbora-green-500 disabled:opacity-50 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-carbora-green-500/20 btn-primary-green"
                        aria-live="polite"
                    >
                        {isLoading ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> : (
                            <>
                                <Plus className="w-5 h-5" aria-hidden="true" />
                                Confirm Addition
                            </>
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
};