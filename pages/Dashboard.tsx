import React, { useState } from 'react';
import { ArrowUpRight, Leaf, DollarSign, BarChart3, Globe, TrendingUp, ShieldCheck, Zap, ArrowDownRight } from 'lucide-react';
import { AreaChart, Area, Tooltip, ResponsiveContainer, XAxis, YAxis, CartesianGrid } from 'recharts';
import { useMarket } from '../context/MarketContext';
import { useUser } from '../context/UserContext';
import { useNavigate } from 'react-router-dom';
import { WalletModal } from '../components/WalletModal';

const data = [
  { name: 'Mon', value: 4200 }, { name: 'Tue', value: 3800 }, { name: 'Wed', value: 5200 },
  { name: 'Thu', value: 4600 }, { name: 'Fri', value: 5800 }, { name: 'Sat', value: 6100 },
  { name: 'Sun', value: 6490 },
];

export const Dashboard: React.FC = () => {
  const { credits, marketIndex, marketChangePercent } = useMarket();
  const { balance, portfolio, totalImpactTonnes } = useUser();
  const navigate = useNavigate();
  const [showDeposit, setShowDeposit] = useState(false);

  const portfolioValue = portfolio.reduce((acc, item) => {
      const currentPrice = credits.find(c => c.id === item.creditId)?.price || 0;
      return acc + (item.quantity * currentPrice);
  }, 0);
  const totalNetWorth = balance + portfolioValue;

  const topMovers = [...credits]
    .sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent))
    .slice(0, 4);

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-stone-100">Dashboard</h1>
          <p className="text-stone-400 text-sm">Welcome back, John.</p>
        </div>
        <div className="flex gap-2">
            <button 
              onClick={() => navigate('/market')}
              className="bg-charcoal-800 border border-charcoal-700 text-stone-300 px-4 py-2 rounded-lg text-sm font-semibold hover:border-charcoal-600 hover:bg-charcoal-700 transition-all active:scale-95"
              aria-label="Go to market page"
            >
              Go to Market
            </button>
            <button 
              onClick={() => setShowDeposit(true)}
              className="bg-carbora-green-600 text-white px-4 py-2 rounded-lg text-sm font-semibold btn-primary-green flex items-center gap-2"
              aria-label="Deposit funds"
            >
              <DollarSign className="w-4 h-4" aria-hidden="true" />
              Deposit
            </button>
        </div>
      </div>

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="trading-card p-6">
          <p className="text-xs font-bold text-stone-400 uppercase mb-2">Portfolio Value</p>
          <h3 className="text-3xl font-bold text-stone-100">${totalNetWorth.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h3>
        </div>
        <div className="trading-card p-6">
          <p className="text-xs font-bold text-stone-400 uppercase mb-2">Total Impact</p>
          <h3 className="text-3xl font-bold text-stone-100">{totalImpactTonnes.toLocaleString()} <span className="text-lg text-stone-400">tCO₂e</span></h3>
        </div>
        <div className="trading-card relative overflow-hidden p-6">
             {/* Dynamic Glow */}
            <div className={`absolute -top-10 -right-10 w-32 h-32 blur-3xl rounded-full opacity-20 ${
                marketChangePercent >= 0 ? 'bg-emerald-500' : 'bg-rose-500'
            } transition-colors duration-500`}></div>

            <p className="text-xs font-bold text-stone-400 uppercase mb-2 relative z-10">Market Index</p>
            <div className="flex items-baseline gap-2 relative z-10">
                <h3 className="text-3xl font-bold text-stone-100">{marketIndex.toFixed(2)}</h3>
                <div className={`text-xl font-bold flex items-center ${marketChangePercent >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {marketChangePercent >= 0 ? <ArrowUpRight className="w-5 h-5" aria-hidden="true" /> : <ArrowDownRight className="w-5 h-5" aria-hidden="true" />}
                    {marketChangePercent >= 0 ? '+' : ''}{marketChangePercent.toFixed(2)}%
                </div>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Performance Chart Card */}
        <div className="lg:col-span-2 trading-card p-6">
          <h3 className="text-lg font-bold text-stone-100 mb-4">Portfolio Performance</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4CAF50" stopOpacity={0.25}/> {/* carbora-green-500 */}
                    <stop offset="95%" stopColor="#4CAF50" stopOpacity={0}/> {/* carbora-green-500 */}
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#303030" /> {/* charcoal-700 */}
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#b0b0b0', fontSize: 11}} dy={10} /> {/* stone-400 */}
                <YAxis hide />
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: '1px solid #303030', backgroundColor: '#1A1A1A', color: '#fcfcfc', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.05)' }}
                  labelStyle={{ color: '#b0b0b0' }}
                  itemStyle={{ color: '#d1d1d1' }}
                />
                <Area type="monotone" dataKey="value" stroke="#4CAF50" strokeWidth={2} fillOpacity={1} fill="url(#chartGradient)" /> {/* carbora-green-500 */}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Hot Markets Card */}
        <div className="trading-card p-6 flex flex-col">
          <h3 className="text-lg font-bold text-stone-100 mb-4">Top Movers</h3>
          <div className="space-y-4 flex-1">
            {topMovers.map(credit => (
              <div 
                key={credit.id}
                onClick={() => navigate('/market', { state: { selectedAssetId: credit.id } })}
                className="flex items-center justify-between p-3 rounded-lg hover:bg-charcoal-700 cursor-pointer transition-all group"
                role="button"
                aria-label={`View details for ${credit.name}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-md bg-charcoal-700 group-hover:bg-charcoal-600 flex items-center justify-center font-bold text-stone-300 transition-colors">
                    {credit.ticker.substring(0, 2)}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-stone-100">{credit.ticker}</p>
                    <p className="text-xs text-stone-400">{credit.name}</p>
                  </div>
                </div>
                <div className={`text-sm font-bold ${credit.change >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {credit.change >= 0 ? '+' : ''}{credit.changePercent}%
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showDeposit && <WalletModal type="deposit" onClose={() => setShowDeposit(false)} />}
    </div>
  );
};