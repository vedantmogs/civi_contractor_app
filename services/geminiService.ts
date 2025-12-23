
import { GoogleGenAI } from "@google/genai";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
};

/**
 * Analyses chat text for safety violations or fraud attempts using Gemini.
 */
export const checkContentSafety = async (text: string): Promise<{ safe: boolean; reason?: string }> => {
  const ai = getClient();
  if (!ai) return { safe: true };

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `
        Analyze the following message sent between a contractor and a customer on a marketplace platform.
        Strictly enforce these rules:
        1. No exchange of phone numbers, emails, or addresses.
        2. No requests for direct payment (UPI, Cash) bypassing the platform.
        3. No aggressive or abusive language.
        
        Message: "${text}"
        
        Return a JSON object: { "safe": boolean, "reason": string | null }
      `,
      config: {
        responseMimeType: "application/json"
      }
    });

    return JSON.parse(response.text || '{"safe": true}');
  } catch (error) {
    console.error("Gemini safety check failed", error);
    return { safe: true };
  }
};

/**
 * Analyzes a job site photo to suggest title, description, and category.
 */
export const analyzeJobPhoto = async (base64Image: string): Promise<any> => {
  const ai = getClient();
  if (!ai) throw new Error("AI Service Unavailable");

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image
            }
          },
          {
            text: `Analyze this image of a construction or repair site. 
            Identify the issue (e.g., broken tiles, exposed wiring, leakage).
            Return a JSON object with these fields:
            - title: A short professional title for a job post.
            - description: A detailed description of the work needed (2-3 sentences).
            - category: Best fit from ["Civil Work", "Plumbing", "Electrical", "Tiling", "Waterproofing"].
            - estimatedBudgetMin: number (in INR).
            - estimatedBudgetMax: number (in INR).
            `
          }
        ]
      },
      config: {
        responseMimeType: "application/json"
      }
    });

    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error("Image analysis failed", error);
    return null;
  }
};

/**
 * General AI Chatbot for user assistance.
 */
export const askAIChatbot = async (message: string): Promise<string> => {
  const ai = getClient();
  if (!ai) return "I'm currently offline. Please try again later.";

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: message,
      config: {
        systemInstruction: "You are Civi AI, a helpful assistant for a construction marketplace app. Help users with hiring advice, material costs, and app navigation. Keep answers concise."
      }
    });
    return response.text || "I couldn't generate a response.";
  } catch (error) {
    console.error("Chatbot failed", error);
    return "Sorry, I'm having trouble connecting right now.";
  }
};

/**
 * Uses Maps Grounding to find nearby places.
 */
export const searchWithMaps = async (query: string, userLocation?: { lat: number, lng: number }) => {
  const ai = getClient();
  if (!ai) return null;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-native-audio-preview-09-2025",
      contents: query,
      config: {
        tools: [{ googleMaps: {} }],
        toolConfig: userLocation ? {
          retrievalConfig: {
            latLng: {
              latitude: userLocation.lat,
              longitude: userLocation.lng
            }
          }
        } : undefined
      }
    });

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const text = response.text || "Here is what I found.";

    return { text, groundingChunks };
  } catch (error) {
    console.error("Maps search failed", error);
    return { text: "Unable to search maps at the moment.", groundingChunks: [] };
  }
};
