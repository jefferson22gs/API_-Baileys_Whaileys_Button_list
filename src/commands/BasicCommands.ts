import { WASocket, proto } from 'whaileys';
import { ICommand } from '../core/CommandRegistry';

/**
 * Comando de ajuda - mostra todos os comandos disponíveis
 */
export class HelpCommand implements ICommand {
    name = 'ajuda';
    aliases = ['help', 'comandos', 'menu'];
    description = 'Mostra todos os comandos disponíveis';
    category = 'general' as const;

    constructor(private registry: any) { }

    async execute(socket: WASocket, message: proto.IWebMessageInfo, args: string[]): Promise<void> {
        const remoteJid = message.key.remoteJid!;

        // Se especificou categoria
        const category = args[0]?.toLowerCase();
        const helpText = this.registry.generateHelpMenu(category);

        await socket.sendMessage(remoteJid, {
            text: helpText
        });
    }
}

/**
 * Comando de lista interativa
 */
export class ListCommand implements ICommand {
    name = 'lista';
    aliases = ['list', 'servicos', 'menu'];
    description = 'Mostra lista de serviços disponíveis';
    category = 'general' as const;

    async execute(socket: WASocket, message: proto.IWebMessageInfo): Promise<void> {
        const remoteJid = message.key.remoteJid!;

        const sections = [
            {
                title: '💼 Serviços Empresariais',
                rows: [
                    {
                        rowId: 'infra',
                        title: 'Infraestrutura de TI',
                        description: 'Soluções em rede, servidores e cloud',
                    },
                    {
                        rowId: 'saas',
                        title: 'Sistemas SaaS',
                        description: 'Desenvolvimento de plataformas customizadas',
                    },
                ],
            },
            {
                title: '🚀 Desenvolvimento',
                rows: [
                    {
                        rowId: 'web',
                        title: 'Sites e Apps',
                        description: 'Desenvolvimento web e mobile',
                    },
                    {
                        rowId: 'automation',
                        title: 'Automação com IA',
                        description: 'Chatbots, RPA e integrações inteligentes',
                    },
                ],
            },
            {
                title: '🛠️ Suporte',
                rows: [
                    {
                        rowId: 'maintenance',
                        title: 'Manutenção',
                        description: 'Suporte técnico e otimização',
                    },
                    {
                        rowId: 'consulting',
                        title: 'Consultoria',
                        description: 'Análise e planejamento de soluções',
                    },
                ],
            },
        ];

        await socket.sendMessage(remoteJid, {
            text: 'Escolha uma opção',
            footer: 'Código-Base | Tecnologia que Transforma',
            title: '🎯 Nossos Serviços',
            buttonText: 'Ver Opções',
            sections,
        });
    }
}

/**
 * Comando de botões interativos
 */
export class ButtonCommand implements ICommand {
    name = 'botoes';
    aliases = ['button', 'opcoes'];
    description = 'Mostra botões de ação rápida';
    category = 'general' as const;

    async execute(socket: WASocket, message: proto.IWebMessageInfo): Promise<void> {
        const remoteJid = message.key.remoteJid!;

        const buttons = [
            { buttonId: 'agendar', buttonText: { displayText: '📅 Agendar Reunião' }, type: 1 },
            { buttonId: 'orcamento', buttonText: { displayText: '💰 Solicitar Orçamento' }, type: 1 },
            { buttonId: 'suporte', buttonText: { displayText: '🆘 Suporte Técnico' }, type: 1 },
        ];

        await socket.sendMessage(remoteJid, {
            text: '👋 Olá! Como posso ajudar você hoje?',
            footer: 'Escolha uma das opções abaixo',
            buttons,
        });
    }
}

/**
 * Comando para limpar histórico de chat
 */
export class ClearChatCommand implements ICommand {
    name = 'limpar';
    aliases = ['clear', 'clearchat', 'reset'];
    description = 'Limpa o histórico de conversa com a IA';
    category = 'ai' as const;

    constructor(private chatHistoryManager: any) { }

    async execute(socket: WASocket, message: proto.IWebMessageInfo): Promise<void> {
        const remoteJid = message.key.remoteJid!;

        try {
            await this.chatHistoryManager.clearHistory(remoteJid);

            await socket.sendMessage(remoteJid, {
                text: '✅ Histórico de conversa limpo com sucesso!\n\nVamos começar uma nova conversa. 😊'
            });
        } catch (error) {
            await socket.sendMessage(remoteJid, {
                text: '❌ Erro ao limpar histórico. Tente novamente.'
            });
        }
    }
}

/**
 * Comando para mostrar agenda
 */
export class AgendaCommand implements ICommand {
    name = 'agenda';
    aliases = ['calendario', 'eventos'];
    description = 'Mostra seus próximos eventos agendados';
    category = 'calendar' as const;

    constructor(private calendarClient: any) { }

    async execute(socket: WASocket, message: proto.IWebMessageInfo, args: string[]): Promise<void> {
        const remoteJid = message.key.remoteJid!;

        if (!this.calendarClient) {
            await socket.sendMessage(remoteJid, {
                text: '⚠️ Integração com Google Calendar não está configurada.'
            });
            return;
        }

        try {
            const limit = parseInt(args[0]) || 5;
            const events = await this.calendarClient.listEvents(limit);

            if (events.length === 0) {
                await socket.sendMessage(remoteJid, {
                    text: '📅 Você não tem eventos agendados nos próximos dias.'
                });
                return;
            }

            let agendaText = '📅 *Seus Próximos Eventos:*\n\n';
            events.forEach((event: any, i: number) => {
                const start = event.start;
                agendaText += `${i + 1}. *${event.summary}*\n`;
                agendaText += `   📅 ${start.toLocaleDateString('pt-BR')}\n`;
                agendaText += `   🕐 ${start.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}\n`;
                if (event.meetLink) {
                    agendaText += `   🔗 ${event.meetLink}\n`;
                }
                agendaText += '\n';
            });

            await socket.sendMessage(remoteJid, { text: agendaText });
        } catch (error) {
            console.error('Erro ao listar eventos:', error);
            await socket.sendMessage(remoteJid, {
                text: '❌ Erro ao buscar agenda. Tente novamente.'
            });
        }
    }
}

/**
 * Comando para postar status imediatamente
 */
export class StatusNowCommand implements ICommand {
    name = 'statusnow';
    aliases = ['postar', 'status'];
    description = 'Posta próxima mídia no status imediatamente';
    category = 'status' as const;
    requiresAuth = true;

    constructor(private statusScheduler: any) { }

    async execute(socket: WASocket, message: proto.IWebMessageInfo): Promise<void> {
        const remoteJid = message.key.remoteJid!;

        if (!this.statusScheduler) {
            await socket.sendMessage(remoteJid, {
                text: '⚠️ Status Scheduler não está inicializado'
            });
            return;
        }

        await socket.sendMessage(remoteJid, {
            text: '📤 Postando próxima mídia no status...'
        });

        const success = await this.statusScheduler.postNow();

        if (success) {
            await socket.sendMessage(remoteJid, {
                text: '✅ Status postado com sucesso!'
            });
        } else {
            await socket.sendMessage(remoteJid, {
                text: '❌ Falha ao postar status. Verifique se há mídia na fila.'
            });
        }
    }
}

/**
 * Comando para mostrar estatísticas da fila de status
 */
export class StatusQueueCommand implements ICommand {
    name = 'fila';
    aliases = ['queue', 'statusqueue'];
    description = 'Mostra estatísticas da fila de postagens';
    category = 'status' as const;
    requiresAuth = true;

    constructor(private queueManager: any) { }

    async execute(socket: WASocket, message: proto.IWebMessageInfo): Promise<void> {
        const remoteJid = message.key.remoteJid!;

        if (!this.queueManager) {
            await socket.sendMessage(remoteJid, {
                text: '⚠️ Queue Manager não está inicializado'
            });
            return;
        }

        const stats = this.queueManager.getStats();
        const statusText = `📊 *Status da Fila*\n\n` +
            `📁 Itens na fila: ${stats.queueSize}\n` +
            `📮 Total de postagens: ${stats.totalPosts}\n` +
            `✅ Bem-sucedidas: ${stats.successfulPosts}\n` +
            `❌ Falhadas: ${stats.failedPosts}\n` +
            `📈 Taxa de sucesso: ${stats.successRate}\n` +
            `⏸️ Status: ${stats.isPaused ? 'Pausado' : 'Ativo'}\n` +
            `🕐 Última postagem: ${stats.lastPostedAt ? stats.lastPostedAt.toLocaleString('pt-BR') : 'Nunca'}`;

        await socket.sendMessage(remoteJid, { text: statusText });
    }
}

/**
 * Comando para reativar o bot após intervenção humana
 */
export class ReactivateCommand implements ICommand {
    name = 'reativar';
    aliases = ['ativar', 'resume'];
    description = 'Reativa o bot após intervenção manual';
    category = 'admin' as const;
    requiresAuth = true;

    constructor(private conversationManager: any) { }

    async execute(socket: WASocket, message: proto.IWebMessageInfo): Promise<void> {
        const remoteJid = message.key.remoteJid!;

        const conversation = this.conversationManager.get(remoteJid);

        if (conversation && conversation.humanIntervention) {
            conversation.humanIntervention = false;
            await socket.sendMessage(remoteJid, {
                text: '✅ Bot reativado! Voltarei a responder mensagens automaticamente.'
            });
            console.log(`✅ Bot reativado para ${remoteJid}`);
        } else {
            await socket.sendMessage(remoteJid, {
                text: 'ℹ️ O bot já está ativo para este contato.'
            });
        }
    }
}

/**
 * Comando para mostrar informações do sistema
 */
export class InfoCommand implements ICommand {
    name = 'info';
    aliases = ['sobre', 'about', 'version'];
    description = 'Mostra informações sobre o bot';
    category = 'general' as const;

    async execute(socket: WASocket, message: proto.IWebMessageInfo): Promise<void> {
        const remoteJid = message.key.remoteJid!;

        const uptime = process.uptime();
        const hours = Math.floor(uptime / 3600);
        const minutes = Math.floor((uptime % 3600) / 60);

        const info = `🤖 *Bot WhatsApp - Código-Base*\n\n` +
            `📦 Versão: 2.0.0\n` +
            `⚡ Runtime: Node.js ${process.version}\n` +
            `⏱️ Uptime: ${hours}h ${minutes}m\n` +
            `💾 Memória: ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB\n\n` +
            `🔧 Desenvolvido por Código-Base\n` +
            `🌐 www.codigo-base.com\n\n` +
            `💡 Use /ajuda para ver todos os comandos`;

        await socket.sendMessage(remoteJid, { text: info });
    }
}

/**
 * Comando para ping/pong (teste de conectividade)
 */
export class PingCommand implements ICommand {
    name = 'ping';
    aliases = ['test', 'teste'];
    description = 'Testa a conectividade do bot';
    category = 'general' as const;

    async execute(socket: WASocket, message: proto.IWebMessageInfo): Promise<void> {
        const remoteJid = message.key.remoteJid!;
        const start = Date.now();

        await socket.sendMessage(remoteJid, {
            text: `🏓 Pong! Latência: ${Date.now() - start}ms`
        });
    }
}
