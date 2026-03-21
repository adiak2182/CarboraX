import React from 'react';
import { OrderBook as IOrderBook } from '../types';

interface OrderBookProps {
    book: IOrderBook;
}

export const OrderBook: React.FC<OrderBookProps> = ({ book }) => {
    const maxTotal = Math.max(
        ...book.bids.map(b => b.total),
        ...book.asks.map(a => a.total)
    );

    return (
        <div className="trading-card p-0 overflow-hidden flex flex-col h-full font-mono text-xs"> {/* Applied trading-card */}
            <div className="p-2 border-b border-charcoal-600 bg-charcoal-700 text-stone-300 font-bold flex justify-between">
                <span>Order Book</span>
                <span className="text-stone-400">Spread: {book.spread.toFixed(2)}</span>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar">
                {/* Asks (Sell Orders) - Red - Listed Reverse */}
                <div className="flex flex-col-reverse">
                    {book.asks.slice(0, 8).map((ask, i) => (
                        <div key={i} className="flex justify-between items-center px-2 py-1 relative hover:bg-charcoal-700">
                            {/* Depth Bar */}
                            <div 
                                className="absolute top-0 right-0 bottom-0 bg-rose-500/10 transition-all"
                                style={{ width: `${(ask.total / maxTotal) * 100}%` }}
                            />
                            <span className="text-rose-400 font-bold relative z-10">{ask.price.toFixed(2)}</span>
                            <span className="text-stone-100 relative z-10">{ask.size}</span>
                        </div>
                    ))}
                </div>

                {/* Spread Divider */}
                <div className="py-2 text-center text-stone-100 border-y border-charcoal-600 bg-charcoal-700 font-bold">
                    {book.bids[0]?.price.toFixed(2)}
                </div>

                {/* Bids (Buy Orders) - Green */}
                <div>
                    {book.bids.slice(0, 8).map((bid, i) => (
                        <div key={i} className="flex justify-between items-center px-2 py-1 relative hover:bg-charcoal-700">
                             {/* Depth Bar */}
                             <div 
                                className="absolute top-0 right-0 bottom-0 bg-carbora-green-500/10 transition-all"
                                style={{ width: `${(bid.total / maxTotal) * 100}%` }}
                            />
                            <span className="text-carbora-green-400 font-bold relative z-10">{bid.price.toFixed(2)}</span>
                            <span className="text-stone-100 relative z-10">{bid.size}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};