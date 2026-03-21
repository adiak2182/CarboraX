import React, { useState, useEffect, useRef } from 'react';
import { ProjectType, CarbonCredit, ExchangeSource } from '../types';
import { Search, SlidersHorizontal, ArrowUpRight, ArrowDownRight, Wind, Sun, TreeDeciduous, Droplets, Globe, Filter, X, Star, Link, Plus, Minus, Zap } from 'lucide-react';
import { TradingPanel } from '../components/TradingPanel';
import { useMarket } from '../context/MarketContext';
import { useUser } from '../context/UserContext';
import { Sparkline } from '../components/Sparkline';
import { useLocation } from 'react-router-dom';
import { AddToPortfolioModal } from '../components/AddToPortfolioModal';

const TypeIcon = ({ type }: { type: ProjectType }) => {
    switch (type) {
        case ProjectType.FORESTRY: return <TreeDeciduous className="w-4 h-4 text-carbora-green-600" aria-hidden="true" />;
        case ProjectType.RENEWABLE_ENERGY: return <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />;
        case ProjectType.BLUE_CARBON: return <Droplets className="w-4 h-4 text-blue-400" aria-hidden="true" />;
        case ProjectType.METHANE_CAPTURE: return <Wind className="w-4 h-4 text-stone-400" aria-hidden="true" />;
        default: return <Globe className="w-4 h-4 text-stone-400" aria-hidden="true" />;
    }
}

const TypeBadge = ({ type }: { type: ProjectType }) => {
    let colorClass = "bg-charcoal-600 text-stone-300";
    if (type === ProjectType.FORESTRY) colorClass = "bg-carbora-green-800/20 text-carbora-green-300 border border-carbora-green-700/50";
    if (type === ProjectType.RENEWABLE_ENERGY) colorClass = "bg-amber-800/20 text-amber-300 border border-amber-700/50";
    if (type === ProjectType.BLUE_CARBON) colorClass = "bg-blue-800/20 text-blue-300 border border-blue-700/50";

    return (
        <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold ${colorClass}`}>
            <TypeIcon type={type} />
            {type}
        </span>
    );
}

const SourceBadge = ({ source }: { source: ExchangeSource }) => {
    return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold bg-charcoal-700 text-stone-400">
            {source}
        </span>
    );
}

const MarketRow = React.memo(({ 
    credit, 
    isSelected, 
    onSelect, 
    onToggleWatchlist, 
    onAddToPortfolio, 
    isWatchlisted,
    indicator 
}: { 
    credit: CarbonCredit, 
    isSelected: boolean, 
    onSelect: (id: string) => void, 
    onToggleWatchlist: (id: string) => void, 
    onAddToPortfolio: (credit: CarbonCredit) => void,
    isWatchlisted: boolean,
    indicator?: { direction: 'up' | 'down', timestamp: number }
}) => {
    return (
        <tr 
            className={`
               group transition-colors duration-200 
               ${isSelected ? 'bg-charcoal-700' : 'hover:bg-charcoal-700'}
            `}
        >
           <td className="px-6 py-3">
               <div className="flex items-center gap-3">
                   <div className="w-10 h-10 rounded-lg bg-charcoal-700 group-hover:bg-charcoal-600 flex items-center justify-center font-bold text-stone-300 transition-colors">
                       {credit.ticker.substring(0, 2)}
                   </div>
                   <div>
                       <p className="font-bold text-stone-100 text-sm">{credit.name}</p>
                       <p className="text-xs text-stone-400">{credit.ticker}</p>
                   </div>
               </div>
           </td>
           <td className="px-6 py-3 hidden md:table-cell">
               <TypeBadge type={credit.type} />
           </td>
           <td className="px-6 py-3 text-right relative">
               <p className="font-mono font-semibold text-sm text-stone-100">${credit.price.toFixed(2)}</p>
               <p className={`font-mono text-xs ${credit.change >= 0 ? 'text-emerald-600' : 'text-rose-600'} flex items-center justify-end gap-1`}>
                   {credit.change >= 0 ? '+' : ''}{credit.changePercent.toFixed(2)}%
                   {indicator && (
                       <span 
                           key={indicator.timestamp} // Force re-render for animation
                           className={`absolute right-1 top-1/2 -translate-y-1/2 text-lg font-bold ${
                               indicator.direction === 'up' ? 'text-emerald-400 price-flash-up' : 'text-rose-400 price-flash-down'
                           }`}
                       >
                           {indicator.direction === 'up' ? '▲' : '▼'}
                       </span>
                   )}
               </p>
           </td>
           <td className="px-6 py-3 text-right">
               <div className="flex items-center justify-end gap-2">
                   <button 
                       onClick={() => onToggleWatchlist(credit.id)} 
                       className="p-2 rounded-full hover:bg-charcoal-700 transition-colors"
                       title={isWatchlisted ? "Remove from Watchlist" : "Add to Watchlist"}
                       aria-label={isWatchlisted ? "Remove from Watchlist" : "Add to Watchlist"}
                   >
                       <Star className={`w-5 h-5 transition-all ${isWatchlisted ? 'fill-yellow-400 text-yellow-500' : 'text-stone-400 hover:text-stone-300'}`} />
                   </button>
                   <button 
                       onClick={() => onAddToPortfolio(credit)}
                       className="p-2 rounded-full hover:bg-charcoal-700 transition-colors"
                       title="Add to Portfolio"
                       aria-label="Add to Portfolio"
                   >
                       <Plus className="w-5 h-5 text-stone-400" />
                   </button>
                   <button
                       onClick={() => onSelect(credit.id)}
                       className="bg-carbora-green-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold btn-primary-green"
                       aria-label={`Trade ${credit.name}`}
                   >
                       Trade
                   </button>
               </div>
           </td>
        </tr>
    );
});

export const Market: React.FC = () => {
    const { credits } = useMarket();
    const { watchlist, toggleWatchlist } = useUser();
    const [selectedCreditId, setSelectedCreditId] = useState<string | null>(null);
    const [addModalCredit, setAddModalCredit] = useState<CarbonCredit | null>(null);
    const [filter, setFilter] = useState('All');
    const [search, setSearch] = useState('');
    const location = useLocation();

    // State to manage dynamic price change indicators
    const [priceTickIndicators, setPriceTickIndicators] = useState<Record<string, { direction: 'up' | 'down', timestamp: number }>>({});
    const prevCreditsRef = useRef<Map<string, number>>(new Map());

    useEffect(() => {
        if (prevCreditsRef.current.size === 0) {
            prevCreditsRef.current = new Map(credits.map(c => [c.id, c.price]));
            return;
        }

        const newIndicators: typeof priceTickIndicators = {};
        credits.forEach(credit => {
            const prevPrice = prevCreditsRef.current.get(credit.id);
            if (prevPrice !== undefined) {
                if (credit.price > prevPrice) newIndicators[credit.id] = { direction: 'up', timestamp: Date.now() };
                else if (credit.price < prevPrice) newIndicators[credit.id] = { direction: 'down', timestamp: Date.now() };
            }
        });
        setPriceTickIndicators(newIndicators);

        prevCreditsRef.current = new Map(credits.map(c => [c.id, c.price]));
    }, [credits]);


    useEffect(() => {
        if (location.state && location.state.selectedAssetId) {
            setSelectedCreditId(location.state.selectedAssetId);
        }
    }, [location.state]);

    const filteredCredits = React.useMemo(() => {
        return credits.filter(c => {
            const matchesType = filter === 'All' 
                ? true 
                : filter === 'Watchlist' 
                    ? watchlist.includes(c.id)
                    : c.type === filter;
            
            const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase()) || c.ticker.toLowerCase().includes(search.toLowerCase());
            return matchesType && matchesSearch;
        });
    }, [credits, filter, search, watchlist]);

    const selectedCredit = React.useMemo(() => {
        return selectedCreditId ? credits.find(c => c.id === selectedCreditId) || null : null;
    }, [selectedCreditId, credits]);

    return (
        <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-144px)]">
            {/* Asset List Container */}
            <div className={`flex-1 flex flex-col transition-all duration-300 ${selectedCredit ? 'hidden lg:flex' : 'w-full'}`}>
                <div className="mb-4 flex-shrink-0">
                    <div className="flex flex-col sm:flex-row gap-4">
                        <div className="relative flex-1 group">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" aria-hidden="true" />
                            <input 
                                type="text"
                                placeholder="Search by name or ticker..."
                                className="w-full pl-10 pr-4 py-2 bg-charcoal-800 border border-charcoal-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-carbora-green-300 transition-all text-sm shadow-sm text-stone-100 placeholder-stone-400"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                aria-label="Search carbon credits"
                            />
                        </div>
                        <select 
                            value={filter} 
                            onChange={(e) => setFilter(e.target.value)} 
                            className="bg-charcoal-800 border border-charcoal-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-carbora-green-300 shadow-sm px-3 text-stone-100"
                            aria-label="Filter by project type"
                        >
                            <option value="All">All Project Types</option>
                            <option value="Watchlist">My Watchlist</option>
                            {Object.values(ProjectType).map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                    </div>
                </div>

                {/* Main Table */}
                <div className="flex-1 overflow-y-auto custom-scrollbar trading-card p-0"> {/* Removed specific bg/border/shadow here, trading-card handles it */}
                    <table className="w-full text-left">
                         <thead className="sticky top-0 bg-charcoal-700/80 backdrop-blur-sm z-[1]">
                             <tr>
                                 <th className="px-6 py-3 text-xs font-semibold text-stone-400 uppercase tracking-wider">Asset</th>
                                 <th className="px-6 py-3 text-xs font-semibold text-stone-400 uppercase tracking-wider hidden md:table-cell">Type</th>
                                 <th className="px-6 py-3 text-xs font-semibold text-stone-400 uppercase tracking-wider text-right">Price</th>
                                 <th className="px-6 py-3 text-xs font-semibold text-stone-400 uppercase tracking-wider text-right">Actions</th>
                             </tr>
                         </thead>
                         <tbody className="divide-y divide-charcoal-700">
                             {filteredCredits.map((credit) => (
                                 <MarketRow 
                                     key={credit.id}
                                     credit={credit}
                                     isSelected={selectedCreditId === credit.id}
                                     onSelect={setSelectedCreditId}
                                     onToggleWatchlist={toggleWatchlist}
                                     onAddToPortfolio={setAddModalCredit}
                                     isWatchlisted={watchlist.includes(credit.id)}
                                     indicator={priceTickIndicators[credit.id]}
                                 />
                             ))}
                         </tbody>
                    </table>
                </div>
            </div>

            {/* Trading Inspector */}
            {selectedCredit && (
                <div className="w-full lg:w-2/5 xl:w-1/3 animate-in slide-in-from-right-10 duration-300">
                    <div className="lg:sticky lg:top-0 h-full">
                        <TradingPanel credit={selectedCredit} onClose={() => setSelectedCreditId(null)} />
                    </div>
                </div>
            )}
            
            {addModalCredit && (
                <AddToPortfolioModal
                    credit={addModalCredit}
                    onClose={() => setAddModalCredit(null)}
                />
            )}
        </div>
    );
};