import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Line, ComposedChart, ReferenceLine, ReferenceDot, Text, Area } from 'recharts';
import { Candle } from '../types';
import { calculateSMA, calculateBollinger, calculateRSI } from '../services/marketData';
import { LineChart } from 'recharts'; // Added LineChart for RSI
import { Minus as LucideLine, Type, Trash2 } from 'lucide-react'; // Icons for drawing tools


interface AdvancedChartProps {
    data: Candle[];
}

interface Trendline {
    id: string;
    start: { x: string, y: number };
    end: { x: string, y: number };
}

interface Annotation {
    id: string;
    x: string;
    y: number;
    text: string;
}

export const AdvancedChart: React.FC<AdvancedChartProps> = ({ data }) => {
    const [timeRange, setTimeRange] = useState('1M');
    const [indicators, setIndicators] = useState({
        sma: true,
        bollinger: false,
        rsi: false
    });

    // Drawing States
    const [drawingMode, setDrawingMode] = useState<'none' | 'trendline' | 'annotation'>('none');
    const [tempTrendlineStart, setTempTrendlineStart] = useState<{ x: string, y: number } | null>(null);
    const [trendlines, setTrendlines] = useState<Trendline[]>([]);
    const [annotations, setAnnotations] = useState<Annotation[]>([]);
    const [currentMouseDataPoint, setCurrentMouseDataPoint] = useState<{ x: string, y: number } | null>(null);

    // Annotation Input States
    const [showAnnotationInput, setShowAnnotationInput] = useState(false);
    const [annotationInputText, setAnnotationInputText] = useState('');
    const [annotationInputPixelPos, setAnnotationInputPixelPos] = useState<{ top: number, left: number } | null>(null);
    const [annotationInputDataPos, setAnnotationInputDataPos] = useState<{ x: string, y: number } | null>(null);
    const annotationInputRef = useRef<HTMLTextAreaElement>(null);
    const chartContainerRef = useRef<HTMLDivElement>(null);

    const filteredData = useMemo(() => {
        if (!data) return [];
        switch (timeRange) {
            case '1W':
                return data.slice(-7);
            case '1M':
                return data.slice(-30);
            case '1Y':
                return data.slice(-365);
            case 'ALL':
            default:
                return data;
        }
    }, [data, timeRange]);

    const chartData = useMemo(() => {
        const sma = calculateSMA(filteredData, 20);
        const bollinger = calculateBollinger(filteredData, 20);
        const rsi = calculateRSI(filteredData, 14);

        return filteredData.map((c, i) => ({
            ...c,
            sma: sma[i],
            bollingerUpper: bollinger[i]?.upper,
            bollingerLower: bollinger[i]?.lower,
            rsi: rsi[i]
        }));
    }, [filteredData]);

    const handleChartMouseMove = useCallback((e: any) => {
        if (e && e.activePayload && e.activePayload.length > 0) {
            const payload = e.activePayload[0].payload;
            setCurrentMouseDataPoint({ x: payload.time, y: payload.close });
        } else {
            setCurrentMouseDataPoint(null);
        }
    }, []);

    const handleChartMouseDown = useCallback((e: React.MouseEvent) => {
        if (!currentMouseDataPoint) return;

        if (drawingMode === 'trendline') {
            setTempTrendlineStart(currentMouseDataPoint);
        } else if (drawingMode === 'annotation') {
            const containerRect = chartContainerRef.current?.getBoundingClientRect();
            if (containerRect) {
                setAnnotationInputPixelPos({
                    top: e.clientY - containerRect.top - 20, // Adjust for input height
                    left: e.clientX - containerRect.left - 50, // Adjust for input width
                });
                setAnnotationInputDataPos(currentMouseDataPoint);
                setShowAnnotationInput(true);
                setAnnotationInputText('');
            }
        }
    }, [drawingMode, currentMouseDataPoint]);

    const handleChartMouseUp = useCallback(() => {
        if (drawingMode === 'trendline' && tempTrendlineStart && currentMouseDataPoint) {
            setTrendlines(prev => [...prev, {
                id: Date.now().toString(),
                start: tempTrendlineStart,
                end: currentMouseDataPoint
            }]);
            setTempTrendlineStart(null);
            setDrawingMode('none');
        }
    }, [drawingMode, tempTrendlineStart, currentMouseDataPoint]);

    const handleAnnotationInputBlur = useCallback(() => {
        if (annotationInputText.trim() && annotationInputDataPos) {
            setAnnotations(prev => [...prev, {
                id: Date.now().toString(),
                x: annotationInputDataPos.x,
                y: annotationInputDataPos.y,
                text: annotationInputText.trim()
            }]);
        }
        setShowAnnotationInput(false);
        setAnnotationInputText('');
        setAnnotationInputPixelPos(null);
        setAnnotationInputDataPos(null);
        setDrawingMode('none');
    }, [annotationInputText, annotationInputDataPos]);

    const handleClearAll = useCallback(() => {
        setTrendlines([]);
        setAnnotations([]);
        setTempTrendlineStart(null);
        setDrawingMode('none');
        setShowAnnotationInput(false);
    }, []);

    const toggleDrawingMode = useCallback((mode: 'trendline' | 'annotation') => {
        setDrawingMode(prev => (prev === mode ? 'none' : mode));
        setShowAnnotationInput(false); // Hide annotation input if switching modes
        setTempTrendlineStart(null); // Clear partial trendline
    }, []);

    useEffect(() => {
        if (showAnnotationInput && annotationInputRef.current) {
            annotationInputRef.current.focus();
        }
    }, [showAnnotationInput]);

    return (
        <div className="flex flex-col h-full bg-charcoal-800 rounded-xl overflow-hidden border border-charcoal-700">
            {/* Toolbar */}
            <div className="flex items-center justify-between gap-2 p-2 border-b border-charcoal-600 bg-charcoal-700">
                <div className="flex items-center gap-1">
                    {(['1W', '1M', '1Y', 'ALL'] as const).map(range => (
                        <button 
                            key={range}
                            onClick={() => setTimeRange(range)}
                            className={`px-2 py-1 text-[10px] font-bold rounded transition-colors ${timeRange === range ? 'bg-carbora-green-500 text-white' : 'bg-charcoal-600 text-stone-300 hover:bg-charcoal-500'}`}
                            aria-pressed={timeRange === range}
                            aria-label={`Set time range to ${range}`}
                        >
                            {range}
                        </button>
                    ))}
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-stone-400 px-2 hidden sm:inline">Indicators:</span>
                    <button 
                        onClick={() => setIndicators(p => ({...p, sma: !p.sma}))}
                        className={`px-2 py-1 text-[10px] font-bold rounded ${indicators.sma ? 'bg-carbora-green-500 text-white' : 'bg-charcoal-600 text-stone-300'}`}
                        aria-pressed={indicators.sma}
                        aria-label="Toggle Simple Moving Average (SMA) indicator"
                    >
                        SMA
                    </button>
                    <button 
                        onClick={() => setIndicators(p => ({...p, bollinger: !p.bollinger}))}
                        className={`px-2 py-1 text-[10px] font-bold rounded ${indicators.bollinger ? 'bg-carbora-green-500 text-white' : 'bg-charcoal-600 text-stone-300'}`}
                        aria-pressed={indicators.bollinger}
                        aria-label="Toggle Bollinger Bands (BB) indicator"
                    >
                        BB
                    </button>
                    <button 
                        onClick={() => setIndicators(p => ({...p, rsi: !p.rsi}))}
                        className={`px-2 py-1 text-[10px] font-bold rounded ${indicators.rsi ? 'bg-carbora-green-500 text-white' : 'bg-charcoal-600 text-stone-300'}`}
                        aria-pressed={indicators.rsi}
                        aria-label="Toggle Relative Strength Index (RSI) indicator"
                    >
                        RSI
                    </button>
                </div>
                <div className="flex items-center gap-1 ml-auto">
                    <button
                        onClick={() => toggleDrawingMode('trendline')}
                        className={`p-1.5 rounded transition-colors ${drawingMode === 'trendline' ? 'bg-carbora-green-500 text-white' : 'bg-charcoal-600 text-stone-300 hover:bg-charcoal-500'}`}
                        title="Draw Trendline"
                        aria-pressed={drawingMode === 'trendline'}
                    >
                        <LucideLine className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                        onClick={() => toggleDrawingMode('annotation')}
                        className={`p-1.5 rounded transition-colors ${drawingMode === 'annotation' ? 'bg-carbora-green-500 text-white' : 'bg-charcoal-600 text-stone-300 hover:bg-charcoal-500'}`}
                        title="Add Annotation"
                        aria-pressed={drawingMode === 'annotation'}
                    >
                        <Type className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                        onClick={handleClearAll}
                        className="p-1.5 rounded bg-rose-500 text-white hover:bg-rose-600 transition-colors"
                        title="Clear All Drawings"
                        aria-label="Clear all drawings"
                    >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                </div>
            </div>

            {/* Main Chart */}
            <div 
                ref={chartContainerRef}
                className={`flex-1 min-h-0 relative ${drawingMode !== 'none' ? 'cursor-crosshair' : ''}`}
                onMouseDown={handleChartMouseDown}
                onMouseUp={handleChartMouseUp}
                role="img"
                aria-label="Interactive stock chart"
            >
                <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }} onMouseMove={handleChartMouseMove}>
                        <defs>
                            <linearGradient id="colorClose" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#4CAF50" stopOpacity={0.3}/> {/* carbora-green-500 */}
                                <stop offset="95%" stopColor="#4CAF50" stopOpacity={0}/> {/* carbora-green-500 */}
                            </linearGradient>
                        </defs>
                        <XAxis dataKey="time" hide />
                        <YAxis domain={['auto', 'auto']} orientation="right" tick={{fill: '#b0b0b0', fontSize: 10}} tickLine={false} axisLine={false} /> {/* stone-400 */}
                        <Tooltip 
                            contentStyle={{ backgroundColor: '#1A1A1A', borderColor: '#303030', color: '#fcfcfc', fontSize: '12px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.05)', borderRadius: '8px' }}
                            itemStyle={{ color: '#d1d1d1' }}
                            labelStyle={{ color: '#b0b0b0' }}
                        />
                        
                        {/* Bollinger Bands Area */}
                        {indicators.bollinger && (
                            <>
                                <Area type="monotone" dataKey="bollingerUpper" stroke="none" fill="#6366f1" fillOpacity={0.1} />
                                <Area type="monotone" dataKey="bollingerLower" stroke="none" fill="#6366f1" fillOpacity={0.1} />
                                <Line type="monotone" dataKey="bollingerUpper" stroke="#6366f1" strokeWidth={1} strokeOpacity={0.5} dot={false} />
                                <Line type="monotone" dataKey="bollingerLower" stroke="#6366f1" strokeWidth={1} strokeOpacity={0.5} dot={false} />
                            </>
                        )}

                        {/* Main Price Line */}
                        <Line type="monotone" dataKey="close" stroke="#4CAF50" strokeWidth={2} dot={false} /> {/* carbora-green-500 */}

                        {/* SMA */}
                        {indicators.sma && (
                            <Line type="monotone" dataKey="sma" stroke="#f59e0b" strokeWidth={1.5} dot={false} />
                        )}

                        {/* Custom Trendlines */}
                        {trendlines.map(line => (
                            <ReferenceLine
                                key={line.id}
                                x1={line.start.x}
                                y1={line.start.y}
                                x2={line.end.x}
                                y2={line.end.y}
                                stroke="#b0b0b0" // stone-400
                                strokeWidth={2}
                                strokeDasharray="3 3"
                            />
                        ))}

                        {/* Temporary Trendline while drawing */}
                        {drawingMode === 'trendline' && tempTrendlineStart && currentMouseDataPoint && (
                            <ReferenceLine
                                x1={tempTrendlineStart.x}
                                y1={tempTrendlineStart.y}
                                x2={currentMouseDataPoint.x}
                                y2={currentMouseDataPoint.y}
                                stroke="#4CAF50" // carbora-green-500
                                strokeWidth={2}
                                strokeDasharray="5 5"
                            />
                        )}

                        {/* Custom Annotations */}
                        {annotations.map(anno => (
                            <ReferenceDot
                                key={anno.id}
                                x={anno.x}
                                y={anno.y}
                                r={4}
                                fill="#4CAF50" // carbora-green-500
                                stroke="#212121"
                                strokeWidth={2}
                                label={<Text fill="#b0b0b0" fontSize={12} textAnchor="start" dx={8} dy={-4}>{anno.text}</Text>}
                            />
                        ))}

                    </ComposedChart>
                </ResponsiveContainer>
                
                {/* Annotation Input */}
                {showAnnotationInput && annotationInputPixelPos && (
                    <textarea
                        ref={annotationInputRef}
                        className="absolute bg-charcoal-800 border border-carbora-green-500 rounded p-1 text-xs shadow-md z-10 focus:outline-none text-stone-100"
                        style={{ top: annotationInputPixelPos.top, left: annotationInputPixelPos.left, width: 100, height: 40 }}
                        value={annotationInputText}
                        onChange={(e) => setAnnotationInputText(e.target.value)}
                        onBlur={handleAnnotationInputBlur}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault(); // Prevent new line
                                handleAnnotationInputBlur();
                            } else if (e.key === 'Escape') {
                                setShowAnnotationInput(false);
                                setAnnotationInputText('');
                                setAnnotationInputPixelPos(null);
                                setAnnotationInputDataPos(null);
                                setDrawingMode('none');
                            }
                        }}
                        aria-label="Enter annotation text"
                    />
                )}
            </div>

            {/* Secondary Charts (Volume / RSI) */}
            <div className="h-24 border-t border-charcoal-700 flex">
                {indicators.rsi ? (
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData}>
                             <YAxis domain={[0, 100]} orientation="right" tick={{fill: '#b0b0b0', fontSize: 9}} hide /> {/* stone-400 */}
                             <ReferenceLine y={70} stroke="#ef4444" strokeDasharray="3 3" />
                             <ReferenceLine y={30} stroke="#4CAF50" strokeDasharray="3 3" /> {/* carbora-green-500 */}
                             <Line type="monotone" dataKey="rsi" stroke="#8b5cf6" strokeWidth={1.5} dot={false} />
                        </LineChart>
                    </ResponsiveContainer>
                ) : (
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData}>
                            <Bar dataKey="volume" fill="#757575" opacity={0.5} /> {/* charcoal-400 */}
                        </BarChart>
                    </ResponsiveContainer>
                )}
            </div>
        </div>
    );
};