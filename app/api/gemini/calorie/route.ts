import { GoogleGenAI, Type } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

export async function POST(req: NextRequest) {
  try {
    const { text, imageBase64, mimeType } = await req.json();

    const parts = [];

    if (imageBase64 && mimeType) {
      parts.push({
        inlineData: {
          mimeType: mimeType,
          data: imageBase64,
        },
      });
      parts.push({ text: "Estimate the nutritional information of the food in this image. If text is also provided, use it for context. Focus on calories, protein, carbs, and fat." });
    }

    if (text) {
      parts.push({ text: "Estimate nutritional information for: " + text });
    }

    if (parts.length === 0) {
      return NextResponse.json({ error: "Missing text or image input" }, { status: 400 });
    }

    let response;
    try {
      response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: { parts },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              foodName: {
                 type: Type.STRING,
                 description: "A short, concise name for the food."
              },
              calories: {
                 type: Type.NUMBER,
                 description: "Estimated total calories."
              },
              proteinGrams: {
                 type: Type.NUMBER,
                 description: "Estimated protein in grams."
              },
              carbsGrams: {
                 type: Type.NUMBER,
                 description: "Estimated carbohydrates in grams."
              },
              fatGrams: {
                 type: Type.NUMBER,
                 description: "Estimated fat in grams."
              },
              reasoning: {
                 type: Type.STRING,
                 description: "A very brief explanation (1-2 sentences) of how this estimate was calculated."
              }
            },
            required: ["foodName", "calories", "proteinGrams", "carbsGrams", "fatGrams", "reasoning"],
          },
        },
      });
    } catch (e: any) {
       console.warn("Primary model failed, falling back to gemini-1.5-flash", e);
       response = await ai.models.generateContent({
        model: "gemini-1.5-flash",
        contents: { parts },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              foodName: {
                 type: Type.STRING,
                 description: "A short, concise name for the food."
              },
              calories: {
                 type: Type.NUMBER,
                 description: "Estimated total calories."
              },
              proteinGrams: {
                 type: Type.NUMBER,
                 description: "Estimated protein in grams."
              },
              carbsGrams: {
                 type: Type.NUMBER,
                 description: "Estimated carbohydrates in grams."
              },
              fatGrams: {
                 type: Type.NUMBER,
                 description: "Estimated fat in grams."
              },
              reasoning: {
                 type: Type.STRING,
                 description: "A very brief explanation (1-2 sentences) of how this estimate was calculated."
              }
            },
            required: ["foodName", "calories", "proteinGrams", "carbsGrams", "fatGrams", "reasoning"],
          },
        },
      });
    }

    const result = JSON.parse(response.text || "{}");
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Calorie API error:", error);
    return NextResponse.json(
      { error: "Failed to estimate calories from the input.", details: error.message },
      { status: 500 }
    );
  }
}
