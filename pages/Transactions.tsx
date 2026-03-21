import React from 'react';
import { useUser } from '../context/UserContext';
import { ArrowUpRight, ArrowDownRight, Wallet, History, DollarSign } from 'lucide-react';

export const Transactions: React.FC = () => {
    const { transactions, deposit } = useUser(); // Added deposit

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-stone-100">Transaction History</h1>
                    <p className="text-stone-400 text-sm">Record of all your orders and transfers</p>
                </div>
                <div className="flex items-center gap-3"> {/* Grouped history icon and new button */}
                    <div className="p-3 bg-charcoal-800 border border-charcoal-700 rounded-xl shadow-sm">
                        <History className="w-5 h-5 text-stone-400" aria-hidden="true" />
                    </div>
                    <button 
                        onClick={() => deposit(500)} // Example deposit action
                        className="bg-carbora-green-500 text-white px-4 py-2 rounded-lg text-sm font-semibold btn-primary-green flex items-center gap-2"
                        aria-label="Quick deposit $500"
                    >
                        <DollarSign className="w-4 h-4" aria-hidden="true" />
                        Quick Deposit
                    </button>
                </div>
            </div>

            <div className="trading-card p-0"> {/* Applied trading-card style */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-charcoal-700 border-b border-charcoal-700">
                            <tr>
                                <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-wider">Type</th>
                                <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-wider">Asset</th>
                                <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-wider">Date</th>
                                <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-wider text-right">Amount</th>
                                <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-wider text-right">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-charcoal-700">
                            {transactions.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-12 text-center text-stone-400 text-sm">
                                        No transactions found.
                                    </td>
                                </tr>
                            ) : transactions.map((tx) => (
                                <tr key={tx.id} className="hover:bg-charcoal-700 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className={`p-2 rounded-lg ${
                                                tx.type === 'buy' || tx.type === 'deposit' ? 'bg-carbora-green-500/10 text-carbora-green-600' :
                                                tx.type === 'sell' || tx.type === 'withdraw' ? 'bg-rose-500/10 text-rose-600' :
                                                'bg-stone-500/10 text-stone-300'
                                            }`}>
                                                {tx.type === 'buy' || tx.type === 'deposit' ? <ArrowDownRight className="w-4 h-4" aria-hidden="true" /> : <ArrowUpRight className="w-4 h-4" aria-hidden="true" />}
                                            </div>
                                            <span className="font-bold text-stone-100 capitalize text-sm">{tx.type}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        {tx.assetTicker ? (
                                            <div>
                                                <div className="font-bold text-stone-100 text-sm">{tx.assetTicker}</div>
                                                <div className="text-xs text-stone-400">{tx.assetName}</div>
                                            </div>
                                        ) : (
                                            <span className="text-stone-400 text-sm flex items-center gap-2">
                                                <Wallet className="w-3 h-3" aria-hidden="true" /> USD Transfer
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-stone-400 font-mono">
                                        {new Date(tx.date).toLocaleDateString()} <span className="text-xs opacity-60">{new Date(tx.date).toLocaleTimeString()}</span>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className={`font-mono font-bold text-sm ${
                                            tx.type === 'deposit' || tx.type === 'sell' ? 'text-carbora-green-600' : 'text-stone-100'
                                        }`}>
                                            {tx.type === 'deposit' || tx.type === 'sell' ? '+' : '-'}${tx.total.toFixed(2)}
                                        </div>
                                        {tx.quantity && (
                                            <div className="text-xs text-stone-400 font-mono">{tx.quantity} units @ ${tx.price?.toFixed(2)}</div>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-carbora-green-500/10 text-carbora-green-600">
                                            {tx.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};