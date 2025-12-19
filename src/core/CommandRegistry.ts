import { WASocket, proto } from 'whaileys';

/**
 * Interface para definir um comando
 */
export interface ICommand {
  name: string;
  aliases?: string[];
  description: string;
  category: 'general' | 'ai' | 'calendar' | 'status' | 'admin';
  requiresAuth?: boolean;
  execute(
    socket: WASocket,
    message: proto.IWebMessageInfo,
    args: string[]
  ): Promise<void>;
}

/**
 * Contexto de execução do comando
 */
export interface CommandContext {
  socket: WASocket;
  message: proto.IWebMessageInfo;
  args: string[];
  remoteJid: string;
  sender: string;
  isGroup: boolean;
  messageText: string;
}

/**
 * Registro central de comandos
 * Permite adicionar comandos de forma modular e extensível
 */
export class CommandRegistry {
  private commands: Map<string, ICommand> = new Map();
  private aliases: Map<string, string> = new Map();
  private middleware: CommandMiddleware[] = [];

  /**
   * Registra um novo comando
   */
  register(command: ICommand): void {
    this.commands.set(command.name.toLowerCase(), command);
    
    // Registrar aliases
    if (command.aliases) {
      command.aliases.forEach(alias => {
        this.aliases.set(alias.toLowerCase(), command.name.toLowerCase());
      });
    }

    console.log(`✅ Comando registrado: ${command.name}`);
  }

  /**
   * Registra múltiplos comandos de uma vez
   */
  registerMany(commands: ICommand[]): void {
    commands.forEach(cmd => this.register(cmd));
  }

  /**
   * Remove um comando do registro
   */
  unregister(commandName: string): boolean {
    const command = this.commands.get(commandName.toLowerCase());
    if (!command) return false;

    // Remover aliases
    if (command.aliases) {
      command.aliases.forEach(alias => {
        this.aliases.delete(alias.toLowerCase());
      });
    }

    return this.commands.delete(commandName.toLowerCase());
  }

  /**
   * Busca um comando pelo nome ou alias
   */
  get(commandName: string): ICommand | undefined {
    const name = commandName.toLowerCase();
    
    // Tentar buscar diretamente
    let command = this.commands.get(name);
    
    // Se não encontrar, tentar pelos aliases
    if (!command) {
      const aliasedName = this.aliases.get(name);
      if (aliasedName) {
        command = this.commands.get(aliasedName);
      }
    }

    return command;
  }

  /**
   * Lista todos os comandos registrados
   */
  list(category?: string): ICommand[] {
    const allCommands = Array.from(this.commands.values());
    
    if (category) {
      return allCommands.filter(cmd => cmd.category === category);
    }
    
    return allCommands;
  }

  /**
   * Adiciona middleware para processamento de comandos
   */
  use(middleware: CommandMiddleware): void {
    this.middleware.push(middleware);
  }

  /**
   * Executa um comando
   */
  async execute(context: CommandContext): Promise<boolean> {
    const { messageText } = context;
    
    // Extrair comando e argumentos
    const parts = messageText.trim().split(/\s+/);
    const commandName = parts[0].toLowerCase().replace(/^!/, '');
    const args = parts.slice(1);

    // Buscar comando
    const command = this.get(commandName);
    if (!command) {
      return false;
    }

    try {
      // Executar middleware
      for (const mw of this.middleware) {
        const shouldContinue = await mw(context, command);
        if (!shouldContinue) {
          console.log(`⚠️ Comando bloqueado por middleware: ${command.name}`);
          return false;
        }
      }

      // Executar comando
      console.log(`🎯 Executando comando: ${command.name}`);
      await command.execute(context.socket, context.message, args);
      
      return true;
    } catch (error) {
      console.error(`❌ Erro ao executar comando ${command.name}:`, error);
      
      // Enviar mensagem de erro ao usuário
      await context.socket.sendMessage(context.remoteJid, {
        text: `❌ Erro ao executar comando: ${command.name}\n\nTente novamente ou use /ajuda para ver os comandos disponíveis.`
      });
      
      return false;
    }
  }

  /**
   * Verifica se uma mensagem é um comando
   */
  isCommand(text: string): boolean {
    if (!text || text.trim().length === 0) return false;
    
    const trimmed = text.trim();
    
    // Comandos com ! ou /
    if (trimmed.startsWith('!') || trimmed.startsWith('/')) {
      const commandName = trimmed.substring(1).split(/\s+/)[0].toLowerCase();
      return this.get(commandName) !== undefined;
    }

    return false;
  }

  /**
   * Gera menu de ajuda
   */
  generateHelpMenu(category?: string): string {
    const commands = this.list(category);
    
    if (commands.length === 0) {
      return '❌ Nenhum comando disponível.';
    }

    // Agrupar por categoria
    const grouped = commands.reduce((acc, cmd) => {
      if (!acc[cmd.category]) {
        acc[cmd.category] = [];
      }
      acc[cmd.category].push(cmd);
      return acc;
    }, {} as Record<string, ICommand[]>);

    // Gerar texto
    let help = '📚 *Comandos Disponíveis*\n\n';

    const categoryEmojis: Record<string, string> = {
      general: '⚙️',
      ai: '🤖',
      calendar: '📅',
      status: '📸',
      admin: '👑'
    };

    const categoryNames: Record<string, string> = {
      general: 'Geral',
      ai: 'Inteligência Artificial',
      calendar: 'Agenda',
      status: 'Status',
      admin: 'Administração'
    };

    Object.entries(grouped).forEach(([cat, cmds]) => {
      help += `${categoryEmojis[cat] || '📌'} *${categoryNames[cat] || cat}*\n\n`;
      
      cmds.forEach(cmd => {
        const aliases = cmd.aliases ? ` (${cmd.aliases.join(', ')})` : '';
        help += `• /${cmd.name}${aliases}\n`;
        help += `  ${cmd.description}\n\n`;
      });
    });

    help += '\n💡 *Dica:* Use / ou ! antes do comando';

    return help;
  }
}

/**
 * Tipo para middleware de comandos
 */
export type CommandMiddleware = (
  context: CommandContext,
  command: ICommand
) => Promise<boolean> | boolean;

/**
 * Middleware para verificar se é grupo
 */
export const noGroupsMiddleware: CommandMiddleware = (context) => {
  if (context.isGroup) {
    context.socket.sendMessage(context.remoteJid, {
      text: '🚫 Este comando não pode ser usado em grupos.'
    });
    return false;
  }
  return true;
};

/**
 * Middleware para verificar autenticação
 */
export const authMiddleware = (authorizedNumbers: string[]): CommandMiddleware => {
  return (context, command) => {
    if (!command.requiresAuth) return true;

    const sender = context.sender.replace('@s.whatsapp.net', '');
    
    if (!authorizedNumbers.includes(sender)) {
      context.socket.sendMessage(context.remoteJid, {
        text: '🔒 Você não tem permissão para usar este comando.'
      });
      return false;
    }

    return true;
  };
};

/**
 * Middleware para rate limiting
 */
export const rateLimitMiddleware = (
  maxRequests: number = 10,
  windowMs: number = 60000
): CommandMiddleware => {
  const requests = new Map<string, number[]>();

  return (context) => {
    const now = Date.now();
    const userRequests = requests.get(context.sender) || [];
    
    // Filtrar requisições dentro da janela de tempo
    const recentRequests = userRequests.filter(time => now - time < windowMs);
    
    if (recentRequests.length >= maxRequests) {
      context.socket.sendMessage(context.remoteJid, {
        text: '⏱️ Você está enviando comandos muito rápido. Aguarde um momento.'
      });
      return false;
    }

    // Adicionar nova requisição
    recentRequests.push(now);
    requests.set(context.sender, recentRequests);

    return true;
  };
};

/**
 * Middleware para logging
 */
export const loggingMiddleware: CommandMiddleware = (context, command) => {
  console.log(`📝 [${new Date().toISOString()}] ${context.sender} executou: ${command.name}`);
  return true;
};
