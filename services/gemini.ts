
import { GoogleGenAI, Type } from "@google/genai";
import { InsightResponse } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getLunarStandstillInsights = async (
  latitude: number,
  maxDec: number,
  minDec: number
): Promise<InsightResponse> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Explain the significance of the Lunar Standstill for a Neolithic observer at latitude ${latitude.toFixed(2)}°. 
      The moon's declination swings between ${maxDec.toFixed(1)}° and ${minDec.toFixed(1)}° over 18.6 years.
      Focus on the "Grand Menhir Brisé" and how they might have used this stone for foresight.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            facts: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING } 
            }
          },
          required: ["summary", "facts"]
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
      summary: "The Lunar Standstill is a major astronomical cycle where the moon's monthly rising and setting points reach their widest or narrowest range on the horizon. Neolithic societies, like those in Brittany, likely tracked this using massive monoliths.",
      facts: [
        "A Major Standstill occurs when the lunar nodes align with the equinoxes.",
        "The Grand Menhir Brisé may have been a universal foresight tool.",
        "The cycle takes exactly 18.61 years to complete."
      ]
    };
  }
};
