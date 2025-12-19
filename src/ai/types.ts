/**
 * Sistema de Provedores de IA com Fallback Automático
 */

export interface AIResponse {
    text: string;
    provider: string;
    model: string;
}

export interface AIProvider {
    name: string;
    isAvailable(): boolean;
    generateResponse(
        message: string,
        systemPrompt: string,
        history?: any[]
    ): Promise<AIResponse | null>;
}

export interface AIProviderConfig {
    gemini?: {
        apiKey: string;
        model: string;
    };
    perplexity?: {
        apiKey: string;
        model: string;
    };
}
