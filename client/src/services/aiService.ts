import api from './api';
import type { Product, Language } from '@maharaja-brands/shared';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  language: Language;
}

export interface ChatResponse {
  sessionId: string;
  message: {
    role: 'assistant';
    content: string;
    language: Language;
  };
}

export interface RecommendationResponse {
  data: Product[];
}

export const aiService = {
  async sendMessage(message: string, language: Language, sessionId?: string): Promise<ChatResponse> {
    const response = await api.post('/ai', { message, language, sessionId });
    return response.data.data;
  },

  async getRecommendations(query: string, language: Language = 'ta', limit = 5): Promise<RecommendationResponse> {
    const response = await api.get('/ai/recommendations', {
      params: { query, language, limit },
    });
    return response.data;
  },

  async getStatus(): Promise<{ available: boolean }> {
    const response = await api.get('/ai/status');
    return response.data.data;
  },
};

export default aiService;