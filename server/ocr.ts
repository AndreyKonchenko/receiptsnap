import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
  httpOptions: {
    apiVersion: "",
    baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
  },
});

export interface OcrResult {
  vendor: string;
  date: string;
  amount: string;
}

export async function processReceiptImage(base64Image: string): Promise<OcrResult> {
  const prompt = `Analyze this receipt image and extract the following information. Return ONLY a valid JSON object with these exact fields:
{
  "vendor": "the store or vendor name",
  "date": "the date in MM/DD/YYYY format",
  "amount": "the total amount as a number without currency symbol"
}

If you cannot find a field, use an empty string for that field.
Do not include any explanation or additional text, only the JSON object.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: base64Image,
              },
            },
          ],
        },
      ],
    });

    const text = response.text || "";
    
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error("No JSON found in OCR response:", text);
      return { vendor: "", date: "", amount: "" };
    }

    const result = JSON.parse(jsonMatch[0]);
    
    return {
      vendor: result.vendor || "",
      date: result.date || "",
      amount: result.amount?.toString() || "",
    };
  } catch (error) {
    console.error("OCR processing error:", error);
    return { vendor: "", date: "", amount: "" };
  }
}
