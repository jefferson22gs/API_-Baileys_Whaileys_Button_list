/**
 * Gerenciador de IA com Fallback Automático
 * Tenta usar Gemini primeiro, se falhar por quota, usa Perplexity
 */
import { AIProvider, AIResponse } from './types';
import { GeminiProvider } from './GeminiProvider';
import { PerplexityProvider } from './PerplexityProvider';

export class AIManager {
    private providers: AIProvider[] = [];
    private currentProviderIndex = 0;
    private failedProviders: Set<string> = new Set();
    private failedProviderResetTime = 5 * 60 * 1000; // 5 minutos

    constructor() {
        // Inicializar provedores baseado nas variáveis de ambiente
        const geminiKey = process.env.GEMINI_API_KEY;
        const geminiModel = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
        const perplexityKey = process.env.PERPLEXITY_API_KEY;
        const perplexityModel = process.env.PERPLEXITY_MODEL || 'llama-3.1-sonar-small-128k-online';

        // Adicionar Gemini como principal (se configurado)
        if (geminiKey) {
            this.providers.push(new GeminiProvider(geminiKey, geminiModel));
        }

        // Adicionar Perplexity como backup (se configurado)
        if (perplexityKey) {
            this.providers.push(new PerplexityProvider(perplexityKey, perplexityModel));
        }

        console.log(`🤖 AI Manager inicializado com ${this.providers.length} provedor(es)`);
        this.providers.forEach(p => console.log(`   • ${p.name}`));
    }

    isEnabled(): boolean {
        return this.providers.length > 0;
    }

    getActiveProviders(): string[] {
        return this.providers.filter(p => p.isAvailable()).map(p => p.name);
    }

    async generateResponse(
        message: string,
        systemPrompt: string,
        history: any[] = []
    ): Promise<AIResponse | null> {
        // Limpar provedores que falharam há mais de 5 minutos
        this.resetFailedProviders();

        // Tentar cada provedor disponível
        for (let i = 0; i < this.providers.length; i++) {
            const providerIndex = (this.currentProviderIndex + i) % this.providers.length;
            const provider = this.providers[providerIndex];

            // Pular provedores que falharam recentemente
            if (this.failedProviders.has(provider.name)) {
                continue;
            }

            if (!provider.isAvailable()) {
                continue;
            }

            try {
                console.log(`🤖 Tentando ${provider.name}...`);
                const response = await provider.generateResponse(message, systemPrompt, history);

                if (response) {
                    // Sucesso! Atualizar índice do provedor atual
                    this.currentProviderIndex = providerIndex;
                    console.log(`✅ Resposta gerada por ${provider.name}`);
                    return response;
                }
            } catch (error: any) {
                if (error.message === 'QUOTA_EXCEEDED') {
                    console.log(`⚠️  ${provider.name} atingiu limite, tentando próximo provedor...`);
                    this.markProviderAsFailed(provider.name);
                    continue;
                }

                // Outros erros também marcam como falha temporária
                console.error(`❌ Erro em ${provider.name}:`, error.message);
                this.markProviderAsFailed(provider.name);
            }
        }

        // Nenhum provedor funcionou
        console.error('❌ Todos os provedores de IA falharam');
        return {
            text: 'Desculpe, estou com dificuldades técnicas no momento. Por favor, tente novamente em alguns minutos.',
            provider: 'fallback',
            model: 'none'
        };
    }

    private markProviderAsFailed(providerName: string) {
        this.failedProviders.add(providerName);

        // Agendar reset após timeout
        setTimeout(() => {
            this.failedProviders.delete(providerName);
            console.log(`🔄 ${providerName} disponível novamente para tentativas`);
        }, this.failedProviderResetTime);
    }

    private resetFailedProviders() {
        // Este método é chamado a cada requisição para garantir reset
        // O reset real acontece via setTimeout em markProviderAsFailed
    }
}

// Singleton para uso global
let aiManagerInstance: AIManager | null = null;

export function getAIManager(): AIManager {
    if (!aiManagerInstance) {
        aiManagerInstance = new AIManager();
    }
    return aiManagerInstance;
}
