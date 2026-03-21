import React, { useState } from 'react';
import { BrainCircuit, Sparkles, Loader2, ExternalLink, FileText } from 'lucide-react';
import { chatWithAdvisor, AIResponse } from '../services/geminiService';

const StructuredResponse: React.FC<{ text: string }> = ({ text }) => {
    const lines = text.split('\n');
    const elements: React.ReactElement[] = [];
    let listItems: string[] = [];

    const flushList = () => {
        if (listItems.length > 0) {
            elements.push(
                <ul key={`ul-${elements.length}`} className="list-disc list-inside pl-0 space-y-1 my-2"> {/* list-inside for better alignment */}
                    {listItems.map((item, index) => (
                        <li key={index} className="text-stone-200">{item.replace(/^[•→-]\s*/, '')}</li>
                    ))}
                </ul>
            );
            listItems = [];
        }
    };

    lines.forEach((line, i) => {
        if (line.startsWith('**')) { // Check for markdown bold titles
            flushList();
            elements.push(<h4 key={i} className="text-lg font-bold text-stone-100 mt-6 first:mt-0">{line.replace(/\*\*/g, '')}</h4>);
        } else if (/^\d+\.\s/.test(line)) { // Numbered lists
            flushList();
            elements.push(<h4 key={i} className="font-bold text-stone-100 mt-4 mb-2 text-sm">{line}</h4>);
        } else if (line.trim().startsWith('-') || line.trim().startsWith('•') || line.trim().startsWith('→')) { // Bullet lists
            listItems.push(line.trim());
        } else if (line.includes(':') && !line.startsWith('http')) { // Key-value pairs
             flushList();
             const parts = line.split(/:(.*)/s);
             if(parts.length > 1 && parts[0].trim() !== '') {
                 elements.push(
                     <p key={i} className="my-1 text-sm">
                         <strong className="font-semibold text-stone-100">{parts[0].trim()}:</strong>
                         <span> {parts[1].trim()}</span>
                     </p>
                 );
             } else {
                 elements.push(<p key={i} className="my-2 leading-relaxed text-sm text-stone-200">{line}</p>);
             }
        }
        else {
            flushList();
            if (line.trim()) {
                elements.push(<p key={i} className="my-2 leading-relaxed text-sm text-stone-200">{line}</p>);
            }
        }
    });

    flushList();
    return <div className="prose prose-invert prose-sm max-w-none">{elements}</div>; // Wrap in prose
};

export const CredoCarbonAI: React.FC = () => {
    const [query, setQuery] = useState('');
    const [response, setResponse] = useState<AIResponse | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const examplePrompts = [
        "Analyze Verra project VCS-1992, a blue carbon mangrove restoration in Sumatra.",
        "What are the risks associated with Gold Standard project GS-8821 for clean water in Kenya?",
        "Provide a buy/sell recommendation for AMZ-23, a 2023 vintage forestry project in Brazil, currently priced at $14.50."
    ];

    const handleAnalyze = async () => {
        if (!query.trim()) return;
        setIsLoading(true);
        setResponse(null);
        setError(null);
        try {
            const result = await chatWithAdvisor(query); // chatWithAdvisor now uses gemini-3-pro-preview with thinkingBudget
            setResponse(result);
        } catch (err) {
            setError('An error occurred while fetching the analysis. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-stone-100">CarboraX AI Assistant</h1>
                <p className="text-stone-400 text-sm">Institutional-grade carbon market intelligence and decision support.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                <div className="lg:col-span-1 trading-card p-6 space-y-6 lg:sticky lg:top-8"> {/* Applied trading-card */}
                    <div>
                        <label htmlFor="ai-query" className="text-sm font-bold text-stone-100 mb-2 block">
                            Enter Credit Details for Analysis
                        </label>
                        <textarea
                            id="ai-query"
                            rows={8}
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Provide project name, registry, vintage, price, etc."
                            className="w-full bg-charcoal-700 border border-charcoal-600 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-carbora-green-300 transition-all placeholder-stone-400 text-stone-100"
                            aria-label="AI analysis query input"
                        />
                    </div>

                    <div>
                        <h4 className="text-xs font-bold text-stone-400 uppercase mb-2">Examples</h4>
                        <div className="space-y-2">
                            {examplePrompts.map((prompt, i) => (
                                <button
                                    key={i}
                                    onClick={() => setQuery(prompt)}
                                    className="w-full text-left text-xs text-stone-300 hover:text-carbora-green-400 hover:bg-charcoal-700 p-2 rounded-md transition-colors"
                                    aria-label={`Use example prompt: ${prompt}`}
                                >
                                    {prompt}
                                </button>
                            ))}
                        </div>
                    </div>

                    <button
                        onClick={handleAnalyze}
                        disabled={isLoading || !query.trim()}
                        className="w-full bg-carbora-green-500 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50 btn-primary-green"
                        aria-live="polite"
                    >
                        {isLoading ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> : <Sparkles className="w-5 h-5" aria-hidden="true" />}
                        {isLoading ? 'Analyzing...' : 'Generate Analysis'}
                    </button>
                </div>

                <div className="lg:col-span-2 trading-card min-h-[600px] flex flex-col"> {/* Applied trading-card */}
                    <div className="p-6 border-b border-charcoal-700 flex items-center gap-3 bg-charcoal-700 rounded-t-2xl">
                        <div className="p-2 bg-carbora-green-500/10 rounded-lg text-carbora-green-600">
                            <BrainCircuit className="w-5 h-5" aria-hidden="true" />
                        </div>
                        <h2 className="text-lg font-bold text-stone-100">Analysis Report</h2>
                    </div>

                    <div className="flex-1 p-8 overflow-y-auto custom-scrollbar">
                        {isLoading && (
                            <div className="flex flex-col items-center justify-center h-full text-stone-400">
                                <Loader2 className="w-12 h-12 animate-spin mb-4" aria-hidden="true" />
                                <p className="font-semibold">CarboraX AI is processing your request...</p>
                                <p className="text-xs">This may take a moment.</p>
                            </div>
                        )}
                        {error && (
                            <div className="text-center text-rose-600 p-8 bg-rose-900/20 border border-rose-800 rounded-lg">
                                <p className="font-bold">Analysis Failed</p>
                                <p className="text-sm">{error}</p>
                            </div>
                        )}
                        {!isLoading && !response && (
                             <div className="flex flex-col items-center justify-center h-full text-stone-400 text-center">
                                <FileText className="w-12 h-12 mb-4 text-charcoal-600" aria-hidden="true" />
                                <p className="font-semibold">Your detailed analysis will appear here.</p>
                                <p className="text-xs max-w-xs mt-2">Use the panel on the left to input details about a carbon credit and generate a report.</p>
                            </div>
                        )}
                        {response && (
                            <div>
                                <StructuredResponse text={response.text} />
                                {response.sources && response.sources.length > 0 && (
                                    <div className="mt-8 pt-6 border-t border-charcoal-700">
                                        <h5 className="text-sm font-bold text-stone-100 mb-3">Data Sources</h5>
                                        <div className="flex flex-wrap gap-2">
                                            {response.sources.map((source, idx) => (
                                                <a
                                                    key={idx}
                                                    href={source.uri}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="flex items-center gap-1.5 bg-charcoal-700 hover:bg-charcoal-600 text-stone-300 px-3 py-1 rounded-full text-xs font-medium transition-colors"
                                                    aria-label={`Source: ${source.title}`}
                                                >
                                                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                                    <span className="truncate">{source.title}</span>
                                                </a>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};