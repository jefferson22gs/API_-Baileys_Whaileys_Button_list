/**
 * Provedor Perplexity (API compatível com OpenAI)
 */
import axios from 'axios';
import { AIProvider, AIResponse } from './types';

export class PerplexityProvider implements AIProvider {
    name = 'Perplexity';
    private apiKey: string;
    private modelName: string;
    private baseUrl = 'https://api.perplexity.ai';

    constructor(apiKey: string, modelName: string = 'llama-3.1-sonar-small-128k-online') {
        this.apiKey = apiKey;
        this.modelName = modelName;
        if (apiKey) {
            console.log(`✅ Perplexity Provider inicializado (${modelName})`);
        }
    }

    isAvailable(): boolean {
        return !!this.apiKey;
    }

    async generateResponse(
        message: string,
        systemPrompt: string,
        history: any[] = []
    ): Promise<AIResponse | null> {
        if (!this.apiKey) return null;

        try {
            // Converter histórico para formato OpenAI
            const messages: any[] = [
                { role: 'system', content: systemPrompt }
            ];

            // Adicionar histórico convertido
            for (const item of history.slice(-10)) {
                if (item.role === 'user') {
                    messages.push({ role: 'user', content: item.parts?.[0]?.text || item.content || '' });
                } else if (item.role === 'model' || item.role === 'assistant') {
                    messages.push({ role: 'assistant', content: item.parts?.[0]?.text || item.content || '' });
                }
            }

            // Adicionar mensagem atual
            messages.push({ role: 'user', content: message });

            const response = await axios.post(
                `${this.baseUrl}/chat/completions`,
                {
                    model: this.modelName,
                    messages,
                    max_tokens: 2000,
                    temperature: 0.7
                },
                {
                    headers: {
                        'Authorization': `Bearer ${this.apiKey}`,
                        'Content-Type': 'application/json'
                    },
                    timeout: 30000
                }
            );

            const responseText = response.data?.choices?.[0]?.message?.content;

            if (responseText) {
                return {
                    text: responseText,
                    provider: this.name,
                    model: this.modelName
                };
            }

            return null;
        } catch (error: any) {
            // Verificar se é erro de quota/limite
            if (error.response?.status === 429) {
                console.log(`⚠️  Perplexity: Limite de requisições atingido`);
                throw new Error('QUOTA_EXCEEDED');
            }

            console.error('❌ Erro Perplexity:', error.message || error);
            throw error;
        }
    }
}
