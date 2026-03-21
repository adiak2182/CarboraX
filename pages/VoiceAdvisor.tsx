import React, { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { Mic, Send, Loader2, StopCircle, Volume2, X, Info, ExternalLink, RefreshCw } from 'lucide-react';
import { useUser } from '../context/UserContext';
import {
    encode,
    decode,
    decodeAudioData,
    createBlob
} from '../services/geminiService'; // Re-imported audio utilities

interface ChatMessage {
    id: string;
    role: 'user' | 'assistant';
    text: string;
}

export const VoiceAdvisor: React.FC = () => {
    const { addNotification } = useUser();
    const [isListening, setIsListening] = useState(false);
    const [isLoadingAPIKey, setIsLoadingAPIKey] = useState(false);
    const [apiKeySelected, setApiKeySelected] = useState(false);
    const [currentInputText, setCurrentInputText] = useState('');
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [transcriptHistory, setTranscriptHistory] = useState<string[]>([]);
    const [isGeneratingResponse, setIsGeneratingResponse] = useState(false);
    const [liveSessionError, setLiveSessionError] = useState<string | null>(null);

    // Audio Refs
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const outputNodeRef = useRef<GainNode | null>(null);
    const nextStartTimeRef = useRef(0);
    const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
    const sessionPromiseRef = useRef<Promise<any> | null>(null); // To hold the promise of the live session

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const aiInstanceRef = useRef<GoogleGenAI | null>(null); // To store GoogleGenAI instance

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, transcriptHistory]);

    // Check API Key on component mount
    useEffect(() => {
        const checkKey = async () => {
            setIsLoadingAPIKey(true);
            try {
                if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
                    const hasKey = await window.aistudio.hasSelectedApiKey();
                    setApiKeySelected(hasKey);
                } else {
                    console.warn("window.aistudio.hasSelectedApiKey not available. API key check skipped.");
                    setApiKeySelected(false); // Assume no key if API not available
                }
            } catch (error) {
                console.error("Error checking API key:", error);
                setApiKeySelected(false);
            } finally {
                setIsLoadingAPIKey(false);
            }
        };
        checkKey();
    }, []);

    const handleSelectAPIKey = async () => {
        if (!window.aistudio || typeof window.aistudio.openSelectKey !== 'function') {
            addNotification("API Key Error", "AISTudio API key selection is not available in this environment.", "error");
            return;
        }

        setIsLoadingAPIKey(true);
        setLiveSessionError(null);
        try {
            await window.aistudio.openSelectKey();
            // Assume success after openSelectKey, as per guidelines to avoid race conditions
            setApiKeySelected(true);
            addNotification("API Key Selected", "Please re-initialize the conversation.", "info");
        } catch (error) {
            console.error("Error opening API key selection:", error);
            addNotification("API Key Error", "Failed to select API key. Please try again.", "error");
            setApiKeySelected(false);
        } finally {
            setIsLoadingAPIKey(false);
        }
    };

    const initializeAudioContexts = () => {
        if (!inputAudioContextRef.current) {
            inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        }
        if (!outputAudioContextRef.current) {
            outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            outputNodeRef.current = outputAudioContextRef.current.createGain();
            outputNodeRef.current.connect(outputAudioContextRef.current.destination);
        }
    };

    const stopAudioStream = useCallback(() => {
        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach(track => track.stop());
            mediaStreamRef.current = null;
        }
        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
            scriptProcessorRef.current = null;
        }
        if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
            inputAudioContextRef.current.close();
            inputAudioContextRef.current = null;
        }
        // Don't close outputAudioContext, keep it ready for playback
    }, []);

    const resetOutputAudioState = useCallback(() => {
        for (const source of audioSourcesRef.current.values()) {
            source.stop();
        }
        audioSourcesRef.current.clear();
        nextStartTimeRef.current = 0;
    }, []);

    const startListening = useCallback(async () => {
        if (!apiKeySelected || isLoadingAPIKey) {
            addNotification("Setup Required", "Please select an API key first.", "warning");
            return;
        }
        if (isListening) return;

        setIsGeneratingResponse(true);
        setLiveSessionError(null);
        setMessages([]); // Clear previous text messages
        setTranscriptHistory([]);
        setCurrentInputText('');
        resetOutputAudioState(); // Clear any pending audio playback

        try {
            // Re-initialize GoogleGenAI to ensure it uses the latest API key
            aiInstanceRef.current = new GoogleGenAI({ apiKey: process.env.API_KEY });
            
            initializeAudioContexts();
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaStreamRef.current = stream;

            const source = inputAudioContextRef.current!.createMediaStreamSource(stream);
            const scriptProcessor = inputAudioContextRef.current!.createScriptProcessor(4096, 1, 1);
            scriptProcessorRef.current = scriptProcessor;

            scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
                const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                const pcmBlob = createBlob(inputData);
                sessionPromiseRef.current?.then((session) => {
                    session.sendRealtimeInput({ audio: pcmBlob });
                }).catch(e => {
                    console.error("Error sending audio input:", e);
                    setLiveSessionError("Failed to send audio input. Session might be closed or API key invalid.");
                    stopListening();
                });
            };

            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioContextRef.current!.destination);

            sessionPromiseRef.current = aiInstanceRef.current.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-12-2025',
                callbacks: {
                    onopen: () => {
                        console.debug('Live session opened');
                        setIsListening(true);
                        setIsGeneratingResponse(false);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        console.debug('Live message:', message);
                        // Handle audio transcription
                        if (message.serverContent?.outputTranscription) {
                            const text = message.serverContent.outputTranscription.text;
                            setTranscriptHistory(prev => {
                                const lastIndex = prev.length - 1;
                                if (lastIndex >= 0 && prev[lastIndex].startsWith("AI: ")) {
                                    const updated = [...prev];
                                    updated[lastIndex] = "AI: " + text;
                                    return updated;
                                }
                                return [...prev, "AI: " + text];
                            });
                        }
                        if (message.serverContent?.inputTranscription) {
                            const text = message.serverContent.inputTranscription.text;
                            setTranscriptHistory(prev => {
                                const lastIndex = prev.length - 1;
                                if (lastIndex >= 0 && prev[lastIndex].startsWith("You: ")) {
                                    const updated = [...prev];
                                    updated[lastIndex] = "You: " + text;
                                    return updated;
                                }
                                return [...prev, "You: " + text];
                            });
                        }

                        // Handle audio playback
                        const base64EncodedAudioString = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
                        if (base64EncodedAudioString && outputAudioContextRef.current && outputNodeRef.current) {
                            nextStartTimeRef.current = Math.max(
                                nextStartTimeRef.current,
                                outputAudioContextRef.current.currentTime,
                            );
                            try {
                                const audioBuffer = await decodeAudioData(
                                    decode(base64EncodedAudioString),
                                    outputAudioContextRef.current,
                                    24000,
                                    1,
                                );
                                const source = outputAudioContextRef.current.createBufferSource();
                                source.buffer = audioBuffer;
                                source.connect(outputNodeRef.current);
                                source.addEventListener('ended', () => {
                                    audioSourcesRef.current.delete(source);
                                });

                                source.start(nextStartTimeRef.current);
                                nextStartTimeRef.current = nextStartTimeRef.current + audioBuffer.duration;
                                audioSourcesRef.current.add(source);
                            } catch (audioError) {
                                console.error("Error decoding or playing audio:", audioError);
                                setLiveSessionError("Failed to play audio. Try restarting the session.");
                            }
                        }

                        // Handle interruption (e.g., model speaking over user)
                        const interrupted = message.serverContent?.interrupted;
                        if (interrupted) {
                            resetOutputAudioState();
                            console.log("Model interrupted its speech.");
                        }

                        // Update chat messages when a turn is complete
                        if (message.serverContent?.turnComplete) {
                            // Collect full input and output transcription for the chat log
                            const fullInput = transcriptHistory.filter(t => t.startsWith("You: ")).map(t => t.substring(5)).join(' ');
                            const fullOutput = transcriptHistory.filter(t => t.startsWith("AI: ")).map(t => t.substring(4)).join(' ');

                            if (fullInput) {
                                setMessages(prev => [...prev, { id: `msg-user-${Date.now()}`, role: 'user', text: fullInput }]);
                            }
                            if (fullOutput) {
                                setMessages(prev => [...prev, { id: `msg-ai-${Date.now() + 1}`, role: 'assistant', text: fullOutput }]);
                            }
                            // Clear transcription history for the next turn
                            setTranscriptHistory([]);
                        }
                    },
                    onerror: (e: any) => {
                        console.error('Live session error:', e);
                        const errorMsg = e.message || "Unknown error";
                        setLiveSessionError(`Live API error: ${errorMsg}. This can happen due to service availability or network issues.`);
                        stopListening();
                        if (errorMsg.includes("Requested entity was not found.")) {
                            setApiKeySelected(false);
                            addNotification("API Key Invalid", "Your selected API key may be invalid or require billing setup. Please re-select.", "error");
                        } else if (errorMsg.includes("service is currently unavailable")) {
                            addNotification("Service Unavailable", "The Gemini service is currently overloaded. Please try again in a few moments.", "warning");
                        }
                    },
                    onclose: (e: CloseEvent) => {
                        console.debug('Live session closed:', e);
                        setIsListening(false);
                        setIsGeneratingResponse(false);
                        if (!e.wasClean) {
                            setLiveSessionError(`Live API connection unexpectedly closed: Code ${e.code}`);
                        }
                        stopAudioStream();
                    },
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    outputAudioTranscription: { streaming: true },
                    inputAudioTranscription: { streaming: true },
                    speechConfig: {
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
                    },
                    systemInstruction: 'You are a highly professional and friendly AI advisor for CarboraX, an institutional carbon credit exchange. Provide precise, data-driven insights on carbon credits, market trends, and portfolio impact. Maintain an executive tone, suitable for financial professionals. Be concise.',
                },
            });

        } catch (error) {
            console.error("Failed to start listening:", error);
            setLiveSessionError("Could not start microphone or connect to the service.");
            setIsListening(false);
            setIsGeneratingResponse(false);
            stopAudioStream();
            if ((error as any).name === "NotAllowedError" || (error as any).name === "PermissionDeniedError") {
                addNotification("Microphone Access Denied", "Please allow microphone access to use the Voice Advisor.", "error");
            }
        }
    }, [isListening, apiKeySelected, isLoadingAPIKey, addNotification, resetOutputAudioState]);

    const stopListening = useCallback(() => {
        if (sessionPromiseRef.current) {
            sessionPromiseRef.current.then((session) => {
                session.close();
            }).catch(e => console.error("Error closing session:", e));
            sessionPromiseRef.current = null;
        }
        setIsListening(false);
        setIsGeneratingResponse(false);
        stopAudioStream();
        resetOutputAudioState();
    }, [stopAudioStream, resetOutputAudioState]);

    const handleSendText = async () => {
        if (!currentInputText.trim()) return;

        const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: currentInputText };
        setMessages(prev => [...prev, userMsg]);
        setCurrentInputText('');
        setIsGeneratingResponse(true);
        setLiveSessionError(null);

        try {
            // Use the regular chatWithAdvisor function for text input
            // Re-initialize GoogleGenAI right before making an API call to ensure it always uses the most up-to-date API key from the dialog.
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY }); 
            const response = await ai.models.generateContent({
                model: 'gemini-3-flash-preview',
                contents: [{ text: `You are a highly professional and friendly AI advisor for CarboraX, an institutional carbon credit exchange. Provide precise, data-driven insights on carbon credits, market trends, and portfolio impact. Maintain an executive tone, suitable for financial professionals. Be concise.\n\nUser: ${currentInputText}` }],
                config: {
                    tools: [{ googleSearch: {} }],
                }
            });

            setIsGeneratingResponse(false);
            setMessages(prev => [...prev, {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                text: response.text || "I couldn't generate a response."
            }]);
        } catch (error) {
            console.error("Text chat failed:", error);
            setLiveSessionError("Failed to get a text response. Please try again.");
            setIsGeneratingResponse(false);
        }
    };


    useEffect(() => {
        // Cleanup on unmount
        return () => {
            stopListening();
        };
    }, [stopListening]);

    return (
        <div className="flex flex-col h-[calc(100vh-144px)] trading-card overflow-hidden"> {/* Applied trading-card */}
            <div className="p-4 border-b border-charcoal-700 bg-charcoal-700 flex items-center justify-between rounded-t-2xl">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-carbora-green-500 rounded-xl text-white shadow-lg shadow-carbora-green-500/20">
                        <Mic className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-stone-100">CarboraX Voice Advisor</h1>
                        <p className="text-xs font-medium text-carbora-green-400">Real-time market insights, spoken.</p>
                    </div>
                </div>
                <div className="flex items-center gap-3"> {/* Adjusted gap */}
                    {!apiKeySelected && !isLoadingAPIKey && (
                        <button
                            onClick={handleSelectAPIKey}
                            className="bg-carbora-green-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold btn-primary-green flex items-center gap-2"
                            aria-label="Select Gemini API Key for voice advisor"
                        >
                            <Info className="w-4 h-4" aria-hidden="true" /> Select API Key
                        </button>
                    )}
                    {isLoadingAPIKey && (
                        <div className="flex items-center gap-2 text-stone-400 text-sm">
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                            <span>Loading Key...</span>
                        </div>
                    )}
                    <a 
                        href="https://ai.google.dev/gemini-api/docs/billing" 
                        target="_blank" 
                        rel="noreferrer" 
                        className="text-stone-400 hover:text-carbora-green-400 text-xs flex items-center gap-1 p-1 rounded hover:bg-charcoal-600"
                        aria-label="View Gemini API billing information"
                    >
                        <ExternalLink className="w-3 h-3" aria-hidden="true" /> Billing Info
                    </a>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-charcoal-700 custom-scrollbar">
                {messages.length === 0 && transcriptHistory.length === 0 && !isGeneratingResponse && !liveSessionError && (
                    <div className="flex flex-col items-center justify-center h-full text-stone-400 text-center p-4">
                        <Mic className="w-16 h-16 mb-4 text-charcoal-600" aria-hidden="true" />
                        <p className="font-semibold text-lg">Start a voice conversation with your AI Advisor.</p>
                        <p className="text-sm max-w-sm mt-2">
                            Click the microphone to begin. Make sure your microphone is enabled.
                            You can also type your questions below.
                        </p>
                    </div>
                )}
                {liveSessionError && (
                    <div className="bg-rose-500/10 border border-rose-500 text-rose-600 p-4 rounded-lg flex items-center gap-3" role="alert">
                        <X className="w-5 h-5" aria-hidden="true" />
                        <div>
                            <p className="font-bold">Error:</p>
                            <p className="text-sm">{liveSessionError}</p>
                            <button 
                                onClick={() => {
                                    setLiveSessionError(null);
                                    if (!apiKeySelected) handleSelectAPIKey(); // Prompt re-selection if key missing
                                }} 
                                className="mt-2 text-xs text-rose-600 hover:underline flex items-center gap-1"
                            >
                                <RefreshCw className="w-3 h-3" aria-hidden="true" /> Try Again
                            </button>
                        </div>
                    </div>
                )}
                {messages.map((msg) => (
                    <div
                        key={msg.id}
                        className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                    >
                        <div className={`
                            max-w-[85%] rounded-2xl px-4 py-3 text-sm
                            ${msg.role === 'user'
                                ? 'bg-carbora-green-500 text-white rounded-tr-none'
                                : 'bg-charcoal-800 text-stone-100 shadow-sm border border-charcoal-600 rounded-tl-none'}
                        `}>
                            {msg.text}
                        </div>
                    </div>
                ))}
                {transcriptHistory.map((line, idx) => (
                    <div key={idx} className={`text-sm ${line.startsWith("You: ") ? 'text-stone-300 text-right' : 'text-stone-400 text-left'}`}>
                        {line}
                        {/* Display a small animation if it's the latest AI transcript and response is generating */}
                        {isGeneratingResponse && line.startsWith("AI: ") && idx === transcriptHistory.length - 1 && (
                            <span className="inline-block w-2 h-2 ml-1 bg-carbora-green-500 rounded-full animate-pulse-fast"></span>
                        )}
                    </div>
                ))}

                {(isGeneratingResponse && transcriptHistory.length === 0) && ( // Show general thinking indicator if no transcript yet
                    <div className="flex justify-start">
                        <div className="bg-charcoal-800 rounded-2xl rounded-tl-none px-4 py-3 shadow-sm border border-charcoal-600 flex items-center gap-2">
                             <Loader2 className="w-4 h-4 text-carbora-green-500 animate-spin" aria-hidden="true" />
                             <span className="text-xs text-stone-400">Thinking...</span>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            <div className="p-4 bg-charcoal-700 border-t border-charcoal-600 rounded-b-2xl">
                <div className="flex gap-3 items-center">
                    <button
                        onClick={isListening ? stopListening : startListening}
                        disabled={isLoadingAPIKey || !apiKeySelected}
                        className={`
                            p-4 rounded-full transition-all duration-300 shadow-md flex items-center justify-center
                            ${isListening ? 'bg-rose-500 hover:bg-rose-600 text-white animate-pulse' : 'bg-carbora-green-500 hover:bg-carbora-green-600 text-white btn-primary-green'}
                            ${(isLoadingAPIKey || !apiKeySelected) && 'opacity-50 cursor-not-allowed'}
                        `}
                        aria-label={isListening ? "Stop listening" : "Start listening"}
                    >
                        {isListening ? (
                            <StopCircle className="w-6 h-6" aria-hidden="true" />
                        ) : (
                            <Mic className="w-6 h-6" aria-hidden="true" />
                        )}
                    </button>
                    <input
                        type="text"
                        value={currentInputText}
                        onChange={(e) => setCurrentInputText(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendText()}
                        placeholder="Type your question or speak to the advisor..."
                        className="flex-1 bg-charcoal-800 border border-charcoal-700 rounded-full px-5 py-3 text-sm focus:ring-2 focus:ring-carbora-green-300 focus:outline-none placeholder-stone-400 text-stone-100"
                        disabled={isListening || isGeneratingResponse}
                        aria-label="Text input for voice advisor"
                    />
                    <button
                        onClick={handleSendText}
                        disabled={!currentInputText.trim() || isListening || isGeneratingResponse}
                        className={`
                            p-3 rounded-full transition-all duration-300
                            ${(!currentInputText.trim() || isListening || isGeneratingResponse) ? 'bg-charcoal-600 text-stone-400 cursor-not-allowed' : 'bg-carbora-green-500 hover:bg-carbora-green-600 text-white btn-primary-green'}
                        `}
                        aria-label="Send message"
                    >
                        <Send className="w-5 h-5" aria-hidden="true" />
                    </button>
                </div>
                {!apiKeySelected && (
                    <p className="text-xs text-rose-500 mt-2 text-center" id="api-key-status-message" role="status">
                        API Key not selected. Please click "Select API Key" to enable voice features.
                    </p>
                )}
            </div>
        </div>
    );
};