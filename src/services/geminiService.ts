import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface Exercise {
  name: string;
  instructions: string;
  repetitions: string;
  duration: string;
  videoPlaceholder: string;
}

export interface DiagnosisResult {
  condition: string;
  confidence: string;
  explanation: string;
  exercises: Exercise[];
  disclaimer: string;
}

export const analyzeCondition = async (
  symptoms: string,
  audioBase64?: string,
  videoBase64?: string
): Promise<DiagnosisResult> => {
  const model = "gemini-2.5-flash"; // Using flash for speed and multimodal capabilities

  const parts: any[] = [{ text: `Analyze the following physiotherapy symptoms and movement data: ${symptoms}` }];

  if (audioBase64) {
    parts.push({
      inlineData: {
        mimeType: "audio/webm",
        data: audioBase64.split(",")[1] || audioBase64,
      },
    });
  }

  if (videoBase64) {
    parts.push({
      inlineData: {
        mimeType: "video/mp4",
        data: videoBase64.split(",")[1] || videoBase64,
      },
    });
  }

  const response = await ai.models.generateContent({
    model,
    contents: [{ parts }],
    config: {
      systemInstruction: `You are an expert AI Physiotherapist. Analyze the user's symptoms (text/audio) and movement (video). 
      Identify possible conditions like stroke recovery, muscle weakness, posture issues, etc.
      Provide a structured diagnosis and a personalized exercise plan.
      IMPORTANT: All text in the response (condition, explanation, exercise names, instructions, disclaimer) MUST be in Bengali (বাংলা).
      ALWAYS include a medical disclaimer that this is an AI suggestion and a professional should be consulted.`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          condition: { type: Type.STRING },
          confidence: { type: Type.STRING },
          explanation: { type: Type.STRING },
          exercises: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                instructions: { type: Type.STRING },
                repetitions: { type: Type.STRING },
                duration: { type: Type.STRING },
                videoPlaceholder: { type: Type.STRING },
              },
              required: ["name", "instructions", "repetitions", "duration"],
            },
          },
          disclaimer: { type: Type.STRING },
        },
        required: ["condition", "confidence", "explanation", "exercises", "disclaimer"],
      },
    },
  });

  return JSON.parse(response.text || "{}");
};
