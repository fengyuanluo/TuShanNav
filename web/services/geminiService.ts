
import { GoogleGenAI, Type } from "@google/genai";
import { AISuggestion, Category, AISettings } from "../types";
import { StorageService } from "./storage";

// Helper to get settings
const getSettings = (): AISettings => StorageService.getAISettings();

/**
 * Fetch available models from the provider
 */
export const fetchAvailableModels = async (settings: AISettings): Promise<string[]> => {
    const { provider, apiKey, baseUrl } = settings;
    if (!apiKey) throw new Error("API Key is missing");

    if (provider === 'gemini') {
        // Simple manual fetch for Gemini models as SDK models.list is sometimes restricted or different in beta
        // Or we just return a static list for Gemini because their list API requires specific scopes
        return ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-1.5-flash-8b'];
    }

    if (provider === 'openai') {
        // Clean URL
        let url = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
        // Adjust for common missing /v1 if user inputs bare domain
        if (!url.includes('/v1') && !url.includes('/chat')) {
             url = `${url}/v1`;
        }
        
        const response = await fetch(`${url}/models`, {
            headers: { 'Authorization': `Bearer ${apiKey}` }
        });
        
        if (!response.ok) throw new Error(`Fetch failed: ${response.status}`);
        
        const data = await response.json();
        // Handle standard OpenAI response { data: [{id: '...'}, ...] }
        if (data && Array.isArray(data.data)) {
            return data.data.map((m: any) => m.id);
        }
        return [];
    }
    return [];
}

/**
 * Analyze a URL or text input to suggest bookmark metadata.
 */
export const suggestBookmarkMetadata = async (
  input: string,
  existingCategories: Category[]
): Promise<AISuggestion> => {
  const settings = getSettings();
  const { provider, apiKey, baseUrl, model } = settings;

  if (!apiKey) {
    throw new Error("API Key is missing. Please configure it in Admin Dashboard.");
  }

  const categoriesList = existingCategories.map(c => `${c.name} (ID: ${c.id})`).join(", ");
  
  const systemPrompt = `
    You are a helpful bookmark assistant.
    The user wants to bookmark: "${input}".
    Categories: [${categoriesList}].
    
    Analyze the input and provide JSON output with:
    1. title (concise)
    2. description (max 10 words)
    3. categoryId (best match ID from list, or "uncategorized")
    4. suggestedCategoryName (if no good match)
    5. icon (single emoji)
    
    Return ONLY RAW JSON. No markdown.
  `;

  try {
    if (provider === 'gemini') {
        const ai = new GoogleGenAI({ apiKey });
        const response = await ai.models.generateContent({
            model: model || 'gemini-2.0-flash',
            contents: `The user wants to bookmark this input: "${input}". Analyze it based on the system instructions.`,
            config: {
                systemInstruction: systemPrompt,
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        title: { type: Type.STRING },
                        description: { type: Type.STRING },
                        categoryId: { type: Type.STRING },
                        suggestedCategoryName: { type: Type.STRING },
                        icon: { type: Type.STRING },
                    },
                    required: ["title", "description", "icon"],
                },
            },
        });
        const jsonText = response.text;
        if (!jsonText) throw new Error("Empty response from AI");
        return JSON.parse(jsonText) as AISuggestion;
    } 
    
    else {
        // OpenAI Compatible Fetch
        let url = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
        if (!url.includes('/v1')) url = `${url}/v1`;

        const response = await fetch(`${url}/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: model || 'gpt-3.5-turbo',
                messages: [
                    { role: 'system', content: systemPrompt + " RESPONSE MUST BE VALID JSON." },
                    { role: 'user', content: input }
                ],
                temperature: 0.3
            })
        });

        if (!response.ok) {
             const err = await response.text();
             throw new Error(`OpenAI API Error: ${err}`);
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content;
        
        if (!content) throw new Error("No content from OpenAI");
        
        // Strip markdown code blocks if present
        const jsonStr = content.replace(/```json\n?|```/g, '').trim();
        return JSON.parse(jsonStr) as AISuggestion;
    }

  } catch (error) {
    console.error("AI suggestion failed:", error);
    return {
      title: input,
      description: "New bookmark",
      categoryId: "uncategorized",
      icon: "🔗",
    };
  }
};

/**
 * Ask Gemini/OpenAI a general question (Chat feature).
 */
export const askGemini = async (query: string): Promise<string> => {
   const settings = getSettings();
   const { provider, apiKey, baseUrl, model } = settings;

   if (!apiKey) return "Please configure your API Key in the Admin Dashboard > AI Settings.";
   
   try {
     if (provider === 'gemini') {
         const ai = new GoogleGenAI({ apiKey });
         const response = await ai.models.generateContent({
             model: model || 'gemini-2.0-flash',
             contents: query,
         });
         return response.text || "No response generated.";
     } else {
         let url = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
         if (!url.includes('/v1')) url = `${url}/v1`;

         const response = await fetch(`${url}/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: model || 'gpt-3.5-turbo',
                messages: [{ role: 'user', content: query }]
            })
        });

        if (!response.ok) throw new Error("API Request Failed");
        const data = await response.json();
        return data.choices?.[0]?.message?.content || "No response.";
     }
   } catch (error) {
     console.error("AI chat failed:", error);
     return "Sorry, I encountered an error processing your request.";
   }
};
