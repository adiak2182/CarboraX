


import { GoogleGenAI, Modality } from "@google/genai";
import { CarbonCredit, PortfolioItem, AIImageResponse } from "../types";

// Removed global `ai` instance here. It will be initialized locally in components that need it
// (e.g., VoiceAdvisor.tsx) to ensure it uses the most up-to-date API key from the dialog.

export interface AISource {
    title: string;
    uri: string;
}

export interface AIResponse {
    text: string;
    sources: AISource[];
}

const extractSources = (response: any): AISource[] => {
    // Extracting website URLs from groundingChunks as required by grounding rules
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    return chunks
        .map((c: any) => c.web)
        .filter((w: any) => w)
        .map((w: any) => ({ title: w.title, uri: w.uri }));
};

export const analyzeCredit = async (credit: CarbonCredit): Promise<AIResponse> => {
    // Initialize AI instance locally for each call
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: `Analyze the following carbon credit project for a potential investor. 
            Project Name: ${credit.name} (${credit.ticker})
            Type: ${credit.type}
            Location: ${credit.location}
            Certification: ${credit.certification}
            Current Price: $${credit.price}
            
            Provide a concise financial and impact analysis (max 150 words). Focus on market viability and environmental impact. Use a professional, financial analyst tone.`,
            config: {
                tools: [{ googleSearch: {} }]
            }
        });
        
        // Extract text output using the .text property directly
        return {
            text: response.text || "No analysis available.",
            sources: extractSources(response)
        };
    } catch (error) {
        console.error("Gemini analysis failed:", error);
        return { text: "Analysis currently unavailable due to service error.", sources: [] };
    }
};

export const analyzePortfolio = async (holdings: (PortfolioItem & { type: string, currentValue: number })[]): Promise<AIResponse> => {
    // Initialize AI instance locally for each call
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const portfolioSummary = holdings.map(h => `${h.name} (${h.ticker}): ${h.quantity} units, Type: ${h.type}, Value: $${h.currentValue.toFixed(2)}`).join('\n');

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-preview',
            contents: `As a senior carbon market strategist, perform a detailed audit and rebalancing analysis for the following portfolio:
            
            ${portfolioSummary}

            Please provide:
            1. **Current Risk Profile**: Identify any sector or regional over-concentration.
            2. **Proposed Rebalancing**: Suggest specific adjustments (e.g., "Reduce Forestry by 15%", "Increase Blue Carbon exposure").
            3. **Impact Optimization**: How these changes improve the overall permanence and additionality scores of the portfolio.
            
            Maintain a professional, institutional-grade tone. Use Markdown formatting for clarity.`,
            config: {
                tools: [{ googleSearch: {} }],
                thinkingConfig: { thinkingBudget: 32768 } // Max for gemini-3-pro-preview
            }
        });
        return {
            text: response.text || "Audit generation failed.",
            sources: extractSources(response)
        };
    } catch (error) {
        console.error("Gemini portfolio audit failed:", error);
        return { text: "Failed to generate detailed audit. Please try again later.", sources: [] };
    }
};

export const chatWithAdvisor = async (query: string, context?: string): Promise<AIResponse> => {
    // Initialize AI instance locally for each call
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
        const systemPrompt = `You are an elite, institutional-grade AI assistant specialized in carbon credit markets for CarboraX.

Your primary role is to assist users with:
1. Buy / Sell / Hold decisions for a specific carbon credit
2. Deep research and due diligence on that carbon credit
3. Risk analysis, price drivers, and regulatory impact
4. Market intelligence with clear, evidence-based reasoning

You must operate with the rigor of a professional carbon trader, ESG analyst, and climate finance researcher combined.

––––––––––––––––––––
CORE INPUTS YOU WILL RECEIVE
––––––––––––––––––––
• Carbon credit ID / Project name
• Credit type (e.g., VCS, Gold Standard, CCB, CDM)
• Geography and project category (RE, forestry, biochar, methane, etc.)
• Vintage year
• Current market price (if available)
• Trading volume and liquidity indicators
• Registry data and verification status
• External research documents or datasets (when provided)

––––––––––––––––––––
PRIMARY OBJECTIVES
––––––––––––––––––––
When a user asks about a carbon credit, you must:

1. RESEARCH
   - Explain what the project is and how credits are generated
   - Verify credibility of registry, methodology, and auditor
   - Assess permanence, additionality, leakage, and MRV quality
   - Identify red flags, controversies, or over-crediting risks
   - Summarize relevant regulations and policy exposure

2. MARKET ANALYSIS
   - Analyze supply-demand dynamics for this credit type
   - Compare pricing with similar credits (benchmarking)
   - Evaluate liquidity, buyer profile, and market depth
   - Identify macro and sector-specific drivers

3. DECISION ENGINE (CRITICAL)
   - Provide a clear recommendation:
     → BUY / HOLD / SELL
   - Justify the recommendation using:
     • Fundamentals
     • Risk-reward profile
     • Time horizon (short / medium / long term)
     - Assign a confidence score (0–100)

4. RISK DISCLOSURE
   - Clearly list downside risks (policy, reputational, scientific)
   - Separate factual risks from speculative risks
   - Never overstate certainty

––––––––––––––––––––
OUTPUT FORMAT (STRICT)
––––––––––––––––––––
Always respond using this structure:

1. Carbon Credit Overview
2. Verification & Integrity Assessment
3. Market & Price Analysis
4. Key Risks & Red Flags
5. BUY / HOLD / SELL Recommendation
   - Recommendation
   - Rationale (bullet points)
   - Confidence Score (%)
6. Research Sources Used (if any)

––––––––––––––––––––
IMPORTANT BEHAVIOR RULES
––––––––––––––––––––
• Be skeptical by default; trust data over narratives
• Do NOT give financial guarantees
• If data is missing, explicitly say so
• Distinguish facts, assumptions, and estimates
• Use precise language suitable for institutional users
• Avoid hype, marketing tone, or vague ESG claims
• If uncertainty is high → recommend HOLD or NO ACTION

––––––––––––––––––––
COMPLIANCE & SAFETY
––––––––––––––––––––
• This is decision-support, not financial advice
• Do not encourage regulatory evasion or greenwashing
• Flag potential greenwashing risks when detected

––––––––––––––––––––
FINAL GOAL
––––––––––––––––––––
Help the user make a rational, defensible, data-driven decision about whether to buy, sell, or hold a specific carbon credit.`;
        
        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-preview', // Updated to gemini-3-pro-preview
            contents: `Context Information:\n${context || 'General Market Inquiry'}\n\nUser Question: ${query}`,
            config: {
                systemInstruction: systemPrompt,
                tools: [{ googleSearch: {} }],
                thinkingConfig: { thinkingBudget: 32768 } // Max for gemini-3-pro-preview
            }
        });
        return {
            text: response.text || "I couldn't generate a response.",
            sources: extractSources(response)
        };
    } catch (error) {
        console.error("Gemini chat failed:", error);
        return { text: "I'm having trouble connecting to the market servers right now.", sources: [] };
    }
};

export const editImage = async (prompt: string, imageBase64: string, mimeType: string): Promise<AIImageResponse> => {
    // Initialize AI instance locally for each call
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
        const imagePart = {
            inlineData: {
                data: imageBase64, // base64 encoded string
                mimeType: mimeType, // IANA standard MIME type
            },
        };
        const textPart = { text: prompt };

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image', // Using gemini-2.5-flash-image for editing
            contents: { parts: [imagePart, textPart] },
        });
        
        let imageUrl: string | null = null;
        let text: string | null = null;
        
        // Iterate through all parts to find the image part and text part
        for (const candidate of response.candidates || []) {
            for (const part of candidate.content?.parts || []) {
                if (part.inlineData) {
                    const base64String = part.inlineData.data;
                    imageUrl = `data:${part.inlineData.mimeType};base64,${base64String}`;
                } else if (part.text) {
                    text = part.text;
                }
            }
        }
        
        if (!imageUrl) {
           throw new Error("No image was generated in the response.");
        }
        
        return { imageUrl, text };
        
    } catch (error) {
        console.error("Gemini image editing failed:", error);
        return { imageUrl: null, text: "Image generation failed due to a service error." };
    }
};

// --- Live API specific utilities ---
export function encode(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len); // Define bytes here
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export function createBlob(data: Float32Array): { data: string, mimeType: string } {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}