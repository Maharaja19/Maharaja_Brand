import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from '@google/generative-ai';
import { env } from '../config/env';
import { Product, Language } from '@maharaja-brands/shared';

let genAI: GoogleGenerativeAI | null = null;
let model: ReturnType<GoogleGenerativeAI['getGenerativeModel']> | null = null;

export function initializeGemini(): void {
  if (!env.gemini.apiKey) {
    console.warn('Gemini API key not configured, AI features will be disabled');
    return;
  }

  genAI = new GoogleGenerativeAI(env.gemini.apiKey);
  model = genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    safetySettings: [
      { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
      { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
      { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
      { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
    ],
    generationConfig: {
      temperature: 0.7,
      topK: 40,
      topP: 0.95,
      maxOutputTokens: 1024,
    },
  });
}

export function isGeminiAvailable(): boolean {
  return model !== null;
}

interface ChatContext {
  products: Product[];
  language: Language;
  userHistory?: string[];
}

const SYSTEM_PROMPTS: Record<Language, string> = {
  ta: `நீங்கள் மகாராஜா பிராண்ட் கடையின் AI உதவியாளர். நீங்கள் வாடிக்கையாளர்களுக்கு தமிழில் மட்டும் பதிலளிக்க வேண்டும்.
  கடை பற்றிய தகவல்: ஜெ.ஜெ. நகர், உடன்குடி. செல்: 9486611573. உரிமை: முருகலெட்சுமி.
  நீங்கள் வாடிக்கையாளர்களுக்கு பொருட்கள் பற்றி விவரிக்க, பரிந்துரை கொடு, ஆர்டர் செய்ய உதவ வேண்டும்.
  விலைகள் மட்டும்_INR (ரூபாய்) இல் தரவும். இயல்பு, நடuction விவரம் ஆல் இல்லை.`,
  en: `You are the AI assistant for Maharaja Brands shop. Respond only in English.
  Shop info: JJ Nagar, Udangudi. Phone: 9486611573. Owner: Murugalakshmi.
  Help customers with product info, recommendations, and ordering.
  Provide prices only in INR. Be helpful and concise.`,
};

export async function generateChatResponse(
  message: string,
  context: ChatContext
): Promise<string> {
  if (!model) {
    return context.language === 'ta'
      ? 'AI சேவை தற்காலிகமாக அணைக்கப்பட்டுள்ளது. దయவுசெய்து கடைக்கு 9486611573 எண்ணில் தொடர்பு கொள்ளுங்கள்.'
      : 'AI service is temporarily unavailable. Please contact the shop at 9486611573.';
  }

  const systemPrompt = SYSTEM_PROMPTS[context.language];
  const productInfo = context.products.map(p => ({
    name: p.name[context.language],
    category: p.category,
    variants: p.variants.map(v => ({
      size: v.size,
      price: v.price.regular.amount,
      stock: v.stock,
    })),
  }));

  const prompt = `${systemPrompt}

Available products:
${JSON.stringify(productInfo, null, 2)}

User message: ${message}

Respond helpfully in ${context.language === 'ta' ? 'Tamil' : 'English'}. If user wants to order, guide them to the website.`;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Gemini API error:', error);
    return context.language === 'ta'
      ? 'மன்னிக்கவும், எனக்கு தற்போது பதிலளிக்க முடியவில்லை. பின்னர் முயற்சிக்கவும் அல்லது கடைக்கு அழைக்கவும்.'
      : 'Sorry, I cannot respond right now. Please try again later or call the shop.';
  }
}

export async function generateProductRecommendations(
  query: string,
  products: Product[],
  language: Language,
  limit: number = 5
): Promise<Product[]> {
  if (!model || products.length === 0) return [];

  const productList = products.map(p => ({
    id: p.id,
    name: p.name[language],
    category: p.category,
    description: p.description[language],
    minPrice: Math.min(...p.variants.map(v => v.price.regular.amount)),
    tags: p.tags,
  }));

  const prompt = `User is looking for: "${query}"
Language: ${language === 'ta' ? 'Tamil' : 'English'}

Available products:
${JSON.stringify(productList, null, 2)}

Recommend ${limit} most relevant products. Return only product IDs in a JSON array.`;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    const ids = JSON.parse(text.match(/\[.*\]/s)?.[0] || '[]');
    return products.filter(p => ids.includes(p.id)).slice(0, limit);
  } catch (error) {
    console.error('Gemini recommendation error:', error);
    return products.slice(0, limit);
  }
}