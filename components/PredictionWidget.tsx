import React, { useMemo } from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { BrainCircuit, TrendingUp, TrendingDown, Activity, AlertCircle } from 'lucide-react';
import { getPrediction } from '../services/predictionService';
import { useMarket } from '../context/MarketContext';

interface PredictionWidgetProps {
    assetId: string;
    ticker: string;
}

export const PredictionWidget: React.FC<PredictionWidgetProps> = ({ assetId, ticker }) => {
    const { getById } = useMarket();
    const asset = getById(assetId);
    
    const prediction = useMemo(() => {
        if (!asset) return null;
        return getPrediction(assetId, asset.price);
    }, [assetId, asset?.price]);

    if (!prediction || !asset) return null;

    return (
        <div className="trading-card p-4 flex flex-col h-full text-stone-100 relative overflow-hidden group"> {/* Applied trading-card */}
            {/* Background Glow */}
            <div className={`absolute -top-10 -right-10 w-32 h-32 blur-3xl rounded-full opacity-20 group-hover:opacity-30 transition-opacity ${prediction.trend === 'bullish' ? 'bg-carbora-green-500' : 'bg-rose-500'}`}></div>

            <div className="flex justify-between items-start mb-3 relative z-10">
                <div className="flex items-center gap-2">
                    <BrainCircuit className="w-4 h-4 text-carbora-green-400" aria-hidden="true" />
                    <span className="text-xs font-bold text-carbora-green-300 uppercase tracking-wide">AI Forecast (24h)</span>
                </div>
                <div className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${prediction.trend === 'bullish' ? 'bg-carbora-green-500/10 border-carbora-green-500/30 text-carbora-green-700' : 'bg-rose-500/10 border-rose-500/30 text-rose-700'}`}>
                    {prediction.confidence}% CONFIDENCE
                </div>
            </div>

            <div className="flex items-end gap-3 mb-4 relative z-10">
                <div className="flex-1">
                    <p className="text-[10px] text-stone-400 uppercase font-bold">Target Range</p>
                    <div className="flex items-baseline gap-1">
                        <span className="text-lg font-bold text-stone-100 font-mono">${prediction.forecastRangeLow}</span>
                        <span className="text-stone-400 text-xs">-</span>
                        <span className="text-lg font-bold text-stone-100 font-mono">${prediction.forecastRangeHigh}</span>
                    </div>
                </div>
                <div className="text-right">
                    <div className="flex items-center justify-end gap-1 mb-1">
                        {prediction.trend === 'bullish' ? <TrendingUp className="w-4 h-4 text-carbora-green-500" aria-hidden="true" /> : <TrendingDown className="w-4 h-4 text-rose-500" aria-hidden="true" />}
                        <span className={`text-sm font-bold ${prediction.trend === 'bullish' ? 'text-carbora-green-500' : 'text-rose-500'}`}>
                            {prediction.trend.toUpperCase()}
                        </span>
                    </div>
                    <div className="flex items-center justify-end gap-1 text-[10px] text-stone-400">
                        <Activity className="w-3 h-3" aria-hidden="true" />
                        <span>Vol: {prediction.volatility}</span>
                    </div>
                </div>
            </div>

            {/* Mini Chart */}
            <div className="flex-1 min-h-0 w-full relative z-10">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={prediction.predictedPath}>
                        <defs>
                            <linearGradient id="predColor" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={prediction.trend === 'bullish' ? '#4CAF50' : '#f43f5e'} stopOpacity={0.3}/> {/* carbora-green-500 or rose-500 */}
                                <stop offset="95%" stopColor={prediction.trend === 'bullish' ? '#4CAF50' : '#f43f5e'} stopOpacity={0}/> {/* carbora-green-500 or rose-500 */}
                            </linearGradient>
                        </defs>
                        <Tooltip 
                            contentStyle={{ backgroundColor: '#1A1A1A', borderColor: '#303030', borderRadius: '8px', fontSize: '10px', padding: '4px 8px' }}
                            itemStyle={{ color: '#d1d1d1' }}
                            labelStyle={{ display: 'none' }}
                            formatter={(value: number) => [`$${value}`, 'Fcst']}
                        />
                        <Area 
                            type="monotone" 
                            dataKey="price" 
                            stroke={prediction.trend === 'bullish' ? '#4CAF50' : '#f43f5e'} 
                            strokeWidth={2}
                            fill="url(#predColor)" 
                            dot={false}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
            
            <div className="mt-2 pt-2 border-t border-charcoal-700 flex items-center gap-2">
                 <AlertCircle className="w-3 h-3 text-stone-400" aria-hidden="true" />
                 <p className="text-[9px] text-stone-400 leading-tight">
                     Model based on LSTM analysis of historical volatility. Not financial advice.
                 </p>
            </div>
        </div>
    );
};