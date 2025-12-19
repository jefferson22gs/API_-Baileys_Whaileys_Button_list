export interface BotMetrics {
    totalMessages: number;
    activeConversations: number;
    commandsUsed: Map<string, number>;
    geminiResponseTime: number[];
    schedulingConversionRate: number;
    statusEngagement: {
        posted: number;
        views: number;
        replies: number;
    };
    errors: {
        total: number;
        byType: Map<string, number>;
    };
}

export interface ConversationMetrics {
    contactId: string;
    messageCount: number;
    firstMessageAt: Date;
    lastMessageAt: Date;
    averageResponseTime: number;
    commandsUsed: string[];
    sentiment?: 'positive' | 'neutral' | 'negative';
}

export class AnalyticsService {
    private metrics: BotMetrics;
    private conversations: Map<string, ConversationMetrics>;
    private startTime: Date;

    constructor() {
        this.startTime = new Date();
        this.metrics = {
            totalMessages: 0,
            activeConversations: 0,
            commandsUsed: new Map(),
            geminiResponseTime: [],
            schedulingConversionRate: 0,
            statusEngagement: {
                posted: 0,
                views: 0,
                replies: 0
            },
            errors: {
                total: 0,
                byType: new Map()
            }
        };
        this.conversations = new Map();
    }

    // Rastrear mensagem recebida
    trackMessage(contactId: string) {
        this.metrics.totalMessages++;

        if (!this.conversations.has(contactId)) {
            this.conversations.set(contactId, {
                contactId,
                messageCount: 0,
                firstMessageAt: new Date(),
                lastMessageAt: new Date(),
                averageResponseTime: 0,
                commandsUsed: []
            });
            this.metrics.activeConversations++;
        }

        const conv = this.conversations.get(contactId)!;
        conv.messageCount++;
        conv.lastMessageAt = new Date();
    }

    // Rastrear comando usado
    trackCommand(commandName: string, contactId: string) {
        const count = this.metrics.commandsUsed.get(commandName) || 0;
        this.metrics.commandsUsed.set(commandName, count + 1);

        const conv = this.conversations.get(contactId);
        if (conv && !conv.commandsUsed.includes(commandName)) {
            conv.commandsUsed.push(commandName);
        }
    }

    // Rastrear tempo de resposta do Gemini
    trackGeminiResponse(responseTime: number) {
        this.metrics.geminiResponseTime.push(responseTime);

        // Manter apenas últimas 100 medições
        if (this.metrics.geminiResponseTime.length > 100) {
            this.metrics.geminiResponseTime.shift();
        }
    }

    // Rastrear erro
    trackError(errorType: string) {
        this.metrics.errors.total++;
        const count = this.metrics.errors.byType.get(errorType) || 0;
        this.metrics.errors.byType.set(errorType, count + 1);
    }

    // Rastrear status postado
    trackStatusPosted() {
        this.metrics.statusEngagement.posted++;
    }

    // Obter métricas gerais
    getMetrics(): BotMetrics {
        return { ...this.metrics };
    }

    // Obter estatísticas resumidas
    getStats() {
        const avgResponseTime = this.metrics.geminiResponseTime.length > 0
            ? this.metrics.geminiResponseTime.reduce((a, b) => a + b, 0) / this.metrics.geminiResponseTime.length
            : 0;

        const topCommands = Array.from(this.metrics.commandsUsed.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);

        const uptime = Date.now() - this.startTime.getTime();
        const hours = Math.floor(uptime / (1000 * 60 * 60));
        const minutes = Math.floor((uptime % (1000 * 60 * 60)) / (1000 * 60));

        return {
            uptime: `${hours}h ${minutes}m`,
            totalMessages: this.metrics.totalMessages,
            activeConversations: this.metrics.activeConversations,
            averageGeminiResponseTime: Math.round(avgResponseTime),
            topCommands: topCommands.map(([cmd, count]) => ({ command: cmd, count })),
            totalErrors: this.metrics.errors.total,
            statusPosted: this.metrics.statusEngagement.posted
        };
    }

    // Obter métricas de uma conversa específica
    getConversationMetrics(contactId: string): ConversationMetrics | undefined {
        return this.conversations.get(contactId);
    }

    // Gerar relatório formatado
    generateReport(): string {
        const stats = this.getStats();

        let report = '📊 *Relatório de Analytics*\n\n';
        report += `⏱️ Uptime: ${stats.uptime}\n`;
        report += `💬 Total de mensagens: ${stats.totalMessages}\n`;
        report += `👥 Conversas ativas: ${stats.activeConversations}\n`;
        report += `⚡ Tempo médio Gemini: ${stats.averageGeminiResponseTime}ms\n`;
        report += `❌ Total de erros: ${stats.totalErrors}\n`;
        report += `📸 Status postados: ${stats.statusPosted}\n\n`;

        if (stats.topCommands.length > 0) {
            report += '🏆 *Top Comandos:*\n';
            stats.topCommands.forEach((cmd, i) => {
                report += `${i + 1}. /${cmd.command}: ${cmd.count}x\n`;
            });
        }

        return report;
    }

    // Resetar métricas
    reset() {
        this.startTime = new Date();
        this.metrics = {
            totalMessages: 0,
            activeConversations: 0,
            commandsUsed: new Map(),
            geminiResponseTime: [],
            schedulingConversionRate: 0,
            statusEngagement: {
                posted: 0,
                views: 0,
                replies: 0
            },
            errors: {
                total: 0,
                byType: new Map()
            }
        };
        this.conversations.clear();
    }
}
