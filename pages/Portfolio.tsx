import React, { useState, useMemo } from 'react';
import { ShieldCheck, Download, ExternalLink, ArrowRight, PieChart, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useUser } from '../context/UserContext';
import { useMarket } from '../context/MarketContext';
import { ProjectType, BlockchainCertificate } from '../types';
import { CertificateModal } from '../components/CertificateModal';
import { useNavigate } from 'react-router-dom';
import { AreaChart, Area, Tooltip, ResponsiveContainer, XAxis, YAxis, CartesianGrid } from 'recharts';

export const Portfolio: React.FC = () => {
    const { portfolio, certificates, balance } = useUser();
    const { credits } = useMarket();
    const [selectedCert, setSelectedCert] = useState<BlockchainCertificate | null>(null);
    const navigate = useNavigate();

    const holdings = portfolio.map(item => {
        const credit = credits.find(c => c.id === item.creditId);
        const cert = certificates.find(c => c.assetId === item.creditId);
        return {
            ...item,
            currentPrice: credit ? credit.price : item.avgBuyPrice, 
            type: credit ? credit.type : ProjectType.FORESTRY,
            currentValue: (credit ? credit.price : item.avgBuyPrice) * item.quantity,
            cert
        };
    });

    const totalInvested = holdings.reduce((acc, h) => acc + (h.avgBuyPrice * h.quantity), 0);
    const totalCurrentValue = holdings.reduce((acc, h) => acc + h.currentValue, 0);
    const totalUnrealizedPnL = totalCurrentValue - totalInvested;
    const pnlPercentage = totalInvested > 0 ? (totalUnrealizedPnL / totalInvested) * 100 : 0;

    // Generate mock historical portfolio data
    const portfolioValueHistory = useMemo(() => {
        const history: { name: string, value: number }[] = [];
        const numDays = 30; // Last 30 days
        let currentValue = totalCurrentValue;

        for (let i = numDays - 1; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const formattedDate = `${date.getMonth() + 1}/${date.getDate()}`;
            
            // Simple simulation: inverse of overall PnL trend plus some noise
            const dailyChangeFactor = 1 + (pnlPercentage / 100 / numDays) * (Math.random() * 0.8 + 0.6); // Base change + noise
            currentValue = currentValue / dailyChangeFactor; 
            
            history.push({ name: formattedDate, value: parseFloat(currentValue.toFixed(2)) });
        }
        return history.reverse(); // Ensure chronological order
    }, [totalCurrentValue, pnlPercentage]);


    return (
        <div className="space-y-8">
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-bold text-stone-100">Portfolio</h1>
                    <p className="text-stone-400 text-sm">Manage your carbon asset holdings.</p>
                </div>
                <div className="bg-charcoal-800 border border-charcoal-700 px-4 py-2 rounded-xl text-sm font-bold text-stone-100">
                    USD Balance: <span className="text-carbora-green-600 font-bold">${balance.toFixed(2)}</span>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="trading-card p-6">
                    <p className="text-xs font-bold text-stone-400 uppercase mb-2">Market Value</p>
                    <h3 className="text-2xl font-bold text-stone-100">${totalCurrentValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h3>
                </div>
                <div className="trading-card p-6">
                    <p className="text-xs font-bold text-stone-400 uppercase mb-2">Total Invested</p>
                    <h3 className="text-2xl font-bold text-stone-100">${totalInvested.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h3>
                </div>
                <div className={`p-6 trading-card relative overflow-hidden`}>
                    {/* Dynamic Glow for P&L */}
                    <div className={`absolute -top-10 -right-10 w-32 h-32 blur-3xl rounded-full opacity-20 ${
                        totalUnrealizedPnL >= 0 ? 'bg-emerald-500' : 'bg-rose-500'
                    } transition-colors duration-500`}></div>
                    <p className="text-xs font-bold text-stone-400 uppercase mb-2 relative z-10">Profit / Loss</p>
                    <div className="flex items-baseline gap-2 relative z-10">
                        <h3 className={`text-2xl font-bold ${totalUnrealizedPnL >= 0 ? 'text-carbora-green-700' : 'text-rose-700'}`}>
                            {totalUnrealizedPnL >= 0 ? '+' : ''}{totalUnrealizedPnL.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </h3>
                        <span className={`text-sm font-bold flex items-center ${pnlPercentage >= 0 ? 'text-carbora-green-600' : 'text-rose-600'}`}>
                            {pnlPercentage >= 0 ? <ArrowUpRight className="w-4 h-4" aria-hidden="true" /> : <ArrowDownRight className="w-4 h-4" aria-hidden="true" />}
                            {pnlPercentage >= 0 ? '+' : ''}{pnlPercentage.toFixed(2)}%
                        </span>
                    </div>
                </div>
            </div>

            {/* Portfolio Performance Chart */}
            <div className="trading-card p-6">
                <h3 className="text-lg font-bold text-stone-100 mb-4">Portfolio Performance (Last 30 Days)</h3>
                <div className="h-[250px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={portfolioValueHistory}>
                            <defs>
                                <linearGradient id="portfolioChartGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#4CAF50" stopOpacity={0.25}/> {/* carbora-green-500 */}
                                    <stop offset="95%" stopColor="#4CAF50" stopOpacity={0}/> {/* carbora-green-500 */}
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#303030" /> {/* charcoal-700 */}
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#b0b0b0', fontSize: 11}} dy={10} /> {/* stone-400 */}
                            <YAxis 
                                orientation="right" 
                                tickFormatter={(value) => `$${value.toLocaleString()}`} 
                                tick={{fill: '#b0b0b0', fontSize: 11}} 
                                tickLine={false} 
                                axisLine={false} 
                                domain={['dataMin', 'dataMax']}
                            />
                            <Tooltip 
                                contentStyle={{ borderRadius: '8px', border: '1px solid #303030', backgroundColor: '#1A1A1A', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.05)' }}
                                formatter={(value: number) => [`$${value.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, 'Portfolio Value']}
                            />
                            <Area type="monotone" dataKey="value" stroke="#4CAF50" strokeWidth={2} fillOpacity={1} fill="url(#portfolioChartGradient)" /> {/* carbora-green-500 */}
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <div className="trading-card p-0">
                <div className="p-6 border-b border-charcoal-700 flex justify-between items-center">
                    <h3 className="font-bold text-stone-100">Your Holdings</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-charcoal-700 text-xs font-bold text-stone-400 uppercase tracking-wider">
                            <tr>
                                <th className="px-6 py-4">Asset</th>
                                <th className="px-6 py-4 text-right">Qty</th>
                                <th className="px-6 py-4 text-right">Avg. Price</th>
                                <th className="px-6 py-4 text-right">Current Price</th>
                                <th className="px-6 py-4 text-right">P&L</th>
                                <th className="px-6 py-4 text-center">Cert.</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-charcoal-700">
                            {holdings.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-12 text-center text-stone-400 italic">No assets in portfolio.</td>
                                </tr>
                            ) : holdings.map((h, i) => {
                                const pnl = (h.currentPrice - h.avgBuyPrice) * h.quantity;
                                return (
                                    <tr key={i} className="hover:bg-charcoal-700 transition-colors cursor-pointer" onClick={() => navigate('/market', { state: { selectedAssetId: h.creditId } })}>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-lg bg-charcoal-700 flex items-center justify-center font-bold text-stone-300">{h.ticker.substring(0, 2)}</div>
                                                <div>
                                                    <p className="font-bold text-stone-100">{h.ticker}</p>
                                                    <p className="text-xs text-stone-400">{h.name}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right font-medium text-stone-100">{h.quantity}</td>
                                        <td className="px-6 py-4 text-right text-stone-400">${h.avgBuyPrice.toFixed(2)}</td>
                                        <td className="px-6 py-4 text-right font-bold text-stone-100">${h.currentPrice.toFixed(2)}</td>
                                        <td className={`px-6 py-4 text-right font-bold ${pnl >= 0 ? 'text-carbora-green-600' : 'text-rose-600'}`}>
                                            {pnl >= 0 ? '+' : ''}{pnl.toFixed(2)}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            {h.cert ? (
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); setSelectedCert(h.cert!); }}
                                                    className="bg-carbora-green-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold btn-primary-green"
                                                    aria-label={`View certificate for ${h.name}`}
                                                >
                                                    View
                                                </button>
                                            ) : (
                                                <span className="text-stone-400 text-[10px] font-bold uppercase italic">Pending</span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {selectedCert && <CertificateModal cert={selectedCert} onClose={() => setSelectedCert(null)} />}
        </div>
    );
};