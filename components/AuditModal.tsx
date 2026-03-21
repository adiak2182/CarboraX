import React from 'react';
import { X, BrainCircuit, Sparkles, FileText, ExternalLink, ShieldCheck } from 'lucide-react';
import { AIResponse } from '../services/geminiService';

interface AuditModalProps {
    audit: AIResponse;
    onClose: () => void;
}

export const AuditModal: React.FC<AuditModalProps> = ({ audit, onClose }) => {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal-900/70 backdrop-blur-md animate-in fade-in duration-300" role="dialog" aria-modal="true" aria-labelledby="audit-modal-title">
            <div className="trading-card w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col"> {/* Applied trading-card */}
                {/* Header */}
                <div className="p-6 border-b border-charcoal-700 flex justify-between items-center bg-charcoal-700 rounded-t-2xl">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-carbora-green-500 rounded-xl text-white shadow-lg shadow-carbora-green-500/20">
                            <BrainCircuit className="w-6 h-6" aria-hidden="true" />
                        </div>
                        <div>
                            <h3 id="audit-modal-title" className="text-xl font-bold text-stone-100">AI Portfolio Audit</h3>
                            <p className="text-xs font-medium text-carbora-green-400 flex items-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                                Analysis by CarboraX AI
                            </p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-charcoal-600 rounded-full transition-colors text-stone-400 hover:text-stone-300" aria-label="Close audit modal">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                    <div className="prose prose-invert prose-sm max-w-none text-stone-200"> {/* Added text-stone-200 for base text */}
                        {/* Custom markdown rendering for better structure */}
                        {audit.text.split('\n').map((line, i) => {
                            if (line.startsWith('**')) {
                                return <h4 key={i} className="text-lg font-bold text-stone-100 mt-6 first:mt-0">{line.replace(/\*\*/g, '')}</h4>;
                            }
                            if (line.trim().startsWith('-')) {
                                return <li key={i} className="ml-4 text-stone-200 my-1">{line.trim().substring(1).trim()}</li>;
                            }
                            return <p key={i} className="my-2 leading-relaxed text-stone-200">{line}</p>;
                        })}
                    </div>

                    {audit.sources.length > 0 && (
                        <div className="mt-8 pt-6 border-t border-charcoal-700">
                            <h5 className="text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-3">Grounding Sources</h5>
                            <div className="flex flex-wrap gap-2">
                                {audit.sources.map((source, idx) => (
                                    <a 
                                        key={idx} 
                                        href={source.uri} 
                                        target="_blank" 
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-2 bg-charcoal-700 border border-charcoal-600 px-3 py-1.5 rounded-lg text-xs text-stone-300 hover:text-carbora-green-400 hover:border-carbora-green-400 transition-all"
                                        aria-label={`Source: ${source.title}`}
                                    >
                                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                        {source.title}
                                    </a>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-6 bg-charcoal-700 border-t border-charcoal-600 flex items-center justify-between rounded-b-2xl">
                    <div className="flex items-center gap-2 text-[10px] text-stone-400">
                        <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                        Verified Market Analysis
                    </div>
                    <div className="flex gap-3">
                         <button 
                            onClick={onClose}
                            className="px-5 py-2 bg-charcoal-600 text-stone-300 border border-charcoal-700 rounded-lg text-sm font-semibold hover:bg-charcoal-500 transition-colors"
                        >
                            Close
                        </button>
                        <button 
                            className="px-5 py-2 bg-carbora-green-500 text-white rounded-lg text-sm font-semibold btn-primary-green"
                            aria-label="Apply AI recommended strategy"
                        >
                            Apply Strategy
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};