import React, { useState } from 'react';
import { X, CreditCard, ArrowRight, Loader2 } from 'lucide-react';
import { useUser } from '../context/UserContext';

interface WalletModalProps {
    onClose: () => void;
    type: 'deposit' | 'withdraw';
}

export const WalletModal: React.FC<WalletModalProps> = ({ onClose, type }) => {
    const { deposit, withdraw, balance } = useUser();
    const [amount, setAmount] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [validationError, setValidationError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setValidationError(null); // Clear previous errors
        const val = parseFloat(amount);

        if (isNaN(val) || val <= 0) {
            setValidationError('Please enter a valid positive amount.');
            return;
        }

        if (type === 'withdraw' && val > balance) {
            setValidationError('Insufficient funds for withdrawal.');
            return;
        }

        setIsLoading(true);
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        if (type === 'deposit') {
            deposit(val);
        } else {
            withdraw(val);
        }
        
        setIsLoading(false);
        onClose();
    };

    const isSubmitDisabled = isLoading || !amount || parseFloat(amount) <= 0 || (type === 'withdraw' && parseFloat(amount) > balance);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal-900/70 backdrop-blur-sm animate-in fade-in duration-200" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="bg-charcoal-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden scale-100 animate-in zoom-in-95 duration-200 border border-charcoal-700">
                <div className="p-6 border-b border-charcoal-700 flex justify-between items-center bg-charcoal-700">
                    <h3 id="modal-title" className="text-lg font-bold text-stone-100 capitalize">{type} Funds</h3>
                    <button onClick={onClose} className="p-2 hover:bg-charcoal-600 rounded-full transition-colors" aria-label="Close modal">
                        <X className="w-5 h-5 text-stone-400" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    <div className="bg-charcoal-700 rounded-xl p-4 border border-charcoal-600">
                         <div className="flex justify-between text-sm mb-2">
                             <span className="text-stone-400 font-medium">Current Balance</span>
                             <span className="font-mono font-bold text-stone-100">${balance.toFixed(2)}</span>
                         </div>
                         <div className="relative">
                             <span className="absolute left-0 top-1/2 -translate-y-1/2 text-2xl font-bold text-stone-400">$</span>
                             <input 
                                type="number" 
                                autoFocus
                                value={amount}
                                onChange={e => {
                                    setAmount(e.target.value);
                                    setValidationError(null); // Clear error on change
                                }}
                                className="w-full bg-transparent pl-7 text-3xl font-bold text-stone-100 focus:outline-none placeholder-stone-500"
                                placeholder="0.00"
                                aria-label="Amount to deposit or withdraw"
                                aria-invalid={validationError !== null}
                                aria-describedby={validationError ? "amount-error" : undefined}
                             />
                         </div>
                    </div>
                    {validationError && (
                        <p id="amount-error" className="text-rose-600 bg-rose-900/20 border border-rose-800 p-2 rounded-md text-sm text-center -mt-4">{validationError}</p>
                    )}

                    <div className="space-y-3">
                        <label className="text-xs font-semibold text-stone-400 uppercase tracking-wider">Payment Method</label>
                        <div className="flex items-center gap-3 p-3 border border-charcoal-700 rounded-xl cursor-pointer hover:border-carbora-green-500 hover:bg-carbora-green-500/10 transition-all group">
                             <div className="w-10 h-10 bg-charcoal-700 rounded-lg flex items-center justify-center group-hover:bg-charcoal-800">
                                 <CreditCard className="w-5 h-5 text-stone-400 group-hover:text-carbora-green-500" aria-hidden="true" />
                             </div>
                             <div className="flex-1">
                                 <p className="text-sm font-bold text-stone-100">Chase Bank •••• 4242</p>
                                 <p className="text-xs text-stone-400">Instant Transfer</p>
                             </div>
                             <div className="w-4 h-4 rounded-full border border-stone-400 group-hover:border-carbora-green-500 group-hover:bg-carbora-green-500"></div>
                        </div>
                    </div>

                    <button 
                        type="submit"
                        disabled={isSubmitDisabled}
                        className="w-full py-3 bg-carbora-green-500 disabled:opacity-50 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-carbora-green-500/20 btn-primary-green"
                        aria-live="polite"
                    >
                        {isLoading ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> : (
                            <>
                                {type === 'deposit' ? 'Add Funds' : 'Withdraw Funds'} 
                                <ArrowRight className="w-5 h-5" aria-hidden="true" />
                            </>
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
};