/**
 * Provedor Gemini (Google)
 */
import { GoogleGenerativeAI } from '@google/generative-ai';
import { AIProvider, AIResponse } from './types';

export class GeminiProvider implements AIProvider {
    name = 'Gemini';
    private genAI: GoogleGenerativeAI | null = null;
    private model: any = null;
    private modelName: string;

    constructor(private apiKey: string, modelName: string = 'gemini-2.0-flash') {
        this.modelName = modelName;
        if (apiKey) {
            try {
                this.genAI = new GoogleGenerativeAI(apiKey);
                this.model = this.genAI.getGenerativeModel({ model: modelName });
                console.log(`✅ Gemini Provider inicializado (${modelName})`);
            } catch (error) {
                console.error('❌ Erro ao inicializar Gemini:', error);
            }
        }
    }

    isAvailable(): boolean {
        return this.model !== null;
    }

    async generateResponse(
        message: string,
        systemPrompt: string,
        history: any[] = []
    ): Promise<AIResponse | null> {
        if (!this.model) return null;

        try {
            // Preparar histórico com system prompt
            let chatHistory = [...history];

            if (chatHistory.length === 0 || chatHistory[0]?.parts?.[0]?.text !== systemPrompt) {
                chatHistory = [
                    { role: 'user', parts: [{ text: systemPrompt }] },
                    { role: 'model', parts: [{ text: 'Entendido. Como posso ajudar?' }] },
                    ...chatHistory
                ];
            }

            // Adicionar mensagem do usuário
            chatHistory.push({ role: 'user', parts: [{ text: message }] });

            // Limitar histórico
            if (chatHistory.length > 17) {
                chatHistory = [
                    chatHistory[0],
                    chatHistory[1],
                    ...chatHistory.slice(-15)
                ];
            }

            const result = await this.model.generateContent({
                contents: chatHistory,
                generationConfig: {
                    maxOutputTokens: 2000,
                    temperature: 0.7,
                }
            });

            const responseText = result.response.text();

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
            if (error.status === 429 || error.message?.includes('quota') || error.message?.includes('limit')) {
                console.log(`⚠️  Gemini: Limite de requisições atingido`);
                throw new Error('QUOTA_EXCEEDED');
            }

            console.error('❌ Erro Gemini:', error.message || error);
            throw error;
        }
    }
}
