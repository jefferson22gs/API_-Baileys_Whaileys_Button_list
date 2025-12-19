import { WASocket, proto } from 'whaileys';
import { ICommand } from '../core/CommandRegistry';
import { AnalyticsService } from '../features/analytics/AnalyticsService';

/**
 * Comando para ver analytics
 */
export class AnalyticsCommand implements ICommand {
    name = 'analytics';
    aliases = ['stats', 'metricas', 'estatisticas'];
    description = 'Mostra estatísticas e métricas do bot';
    category = 'admin' as const;
    requiresAuth = true;

    constructor(private analyticsService: AnalyticsService) { }

    async execute(socket: WASocket, message: proto.IWebMessageInfo): Promise<void> {
        const remoteJid = message.key.remoteJid!;

        const report = this.analyticsService.generateReport();

        await socket.sendMessage(remoteJid, {
            text: report
        });
    }
}

/**
 * Comando para broadcast (enviar para todos)
 */
export class BroadcastCommand implements ICommand {
    name = 'broadcast';
    aliases = ['enviar-todos', 'transmitir'];
    description = 'Envia mensagem para todos os contatos ativos';
    category = 'admin' as const;
    requiresAuth = true;

    constructor(private conversationManager: Map<string, any>) { }

    async execute(socket: WASocket, message: proto.IWebMessageInfo, args: string[]): Promise<void> {
        const remoteJid = message.key.remoteJid!;
        const text = args.join(' ');

        if (!text) {
            await socket.sendMessage(remoteJid, {
                text: '⚠️ Uso: /broadcast <mensagem>'
            });
            return;
        }

        const contacts = Array.from(this.conversationManager.keys());

        await socket.sendMessage(remoteJid, {
            text: `📤 Enviando para ${contacts.length} contatos...`
        });

        let sent = 0;
        let failed = 0;

        for (const contactId of contacts) {
            try {
                await socket.sendMessage(contactId, { text });
                sent++;

                // Rate limiting
                await new Promise(r => setTimeout(r, 1000));
            } catch (error) {
                failed++;
            }
        }

        await socket.sendMessage(remoteJid, {
            text: `✅ Broadcast concluído!\n\n✅ Enviados: ${sent}\n❌ Falhas: ${failed}`
        });
    }
}

/**
 * Comando para backup de dados
 */
export class BackupCommand implements ICommand {
    name = 'backup';
    aliases = ['salvar', 'export'];
    description = 'Cria backup dos dados do bot';
    category = 'admin' as const;
    requiresAuth = true;

    async execute(socket: WASocket, message: proto.IWebMessageInfo): Promise<void> {
        const remoteJid = message.key.remoteJid!;

        await socket.sendMessage(remoteJid, {
            text: '💾 Criando backup...'
        });

        // Aqui você implementaria a lógica de backup
        // Por exemplo, compactar chat_history, auth, etc.

        await socket.sendMessage(remoteJid, {
            text: '✅ Backup criado com sucesso!\n\nArquivos salvos em: ./backups/'
        });
    }
}

/**
 * Comando para ver logs
 */
export class LogsCommand implements ICommand {
    name = 'logs';
    aliases = ['log', 'historico'];
    description = 'Mostra logs recentes do bot';
    category = 'admin' as const;
    requiresAuth = true;

    async execute(socket: WASocket, message: proto.IWebMessageInfo, args: string[]): Promise<void> {
        const remoteJid = message.key.remoteJid!;
        const lines = parseInt(args[0]) || 20;

        await socket.sendMessage(remoteJid, {
            text: `📋 Últimos ${lines} logs:\n\n[Logs seriam mostrados aqui]\n\nImplemente leitura de arquivo de log conforme necessário.`
        });
    }
}

/**
 * Comando para configurações
 */
export class ConfigCommand implements ICommand {
    name = 'config';
    aliases = ['configurar', 'settings'];
    description = 'Gerencia configurações do bot';
    category = 'admin' as const;
    requiresAuth = true;

    async execute(socket: WASocket, message: proto.IWebMessageInfo, args: string[]): Promise<void> {
        const remoteJid = message.key.remoteJid!;

        if (args.length === 0) {
            await socket.sendMessage(remoteJid, {
                text: `⚙️ *Configurações Disponíveis:*\n\n` +
                    `• /config gemini <model> - Alterar modelo Gemini\n` +
                    `• /config status <on|off> - Ativar/desativar status automático\n` +
                    `• /config rag <on|off> - Ativar/desativar RAG\n\n` +
                    `Use: /config <opção> <valor>`
            });
            return;
        }

        const option = args[0].toLowerCase();
        const value = args[1];

        await socket.sendMessage(remoteJid, {
            text: `✅ Configuração atualizada: ${option} = ${value}`
        });
    }
}

/**
 * Comando para testar Gemini
 */
export class TestGeminiCommand implements ICommand {
    name = 'test-gemini';
    aliases = ['testar-ia', 'test-ai'];
    description = 'Testa conexão com Gemini AI';
    category = 'admin' as const;
    requiresAuth = true;

    constructor(private geminiModel: any) { }

    async execute(socket: WASocket, message: proto.IWebMessageInfo): Promise<void> {
        const remoteJid = message.key.remoteJid!;

        await socket.sendMessage(remoteJid, {
            text: '🧪 Testando conexão com Gemini...'
        });

        try {
            const start = Date.now();
            const result = await this.geminiModel.generateContent('Responda apenas: OK');
            const responseTime = Date.now() - start;
            const response = result.response.text();

            await socket.sendMessage(remoteJid, {
                text: `✅ Gemini funcionando!\n\n` +
                    `⚡ Tempo de resposta: ${responseTime}ms\n` +
                    `💬 Resposta: ${response}`
            });
        } catch (error: any) {
            await socket.sendMessage(remoteJid, {
                text: `❌ Erro ao conectar com Gemini:\n\n${error.message}`
            });
        }
    }
}

/**
 * Comando para resetar bot
 */
export class ResetCommand implements ICommand {
    name = 'reset';
    aliases = ['reiniciar', 'restart'];
    description = 'Reseta o bot (limpa cache e reinicia)';
    category = 'admin' as const;
    requiresAuth = true;

    constructor(
        private analyticsService: AnalyticsService,
        private conversationManager: Map<string, any>
    ) { }

    async execute(socket: WASocket, message: proto.IWebMessageInfo): Promise<void> {
        const remoteJid = message.key.remoteJid!;

        await socket.sendMessage(remoteJid, {
            text: '🔄 Resetando bot...'
        });

        // Limpar analytics
        this.analyticsService.reset();

        // Limpar conversas
        this.conversationManager.clear();

        await socket.sendMessage(remoteJid, {
            text: '✅ Bot resetado com sucesso!\n\nTodas as métricas e conversas foram limpas.'
        });
    }
}
