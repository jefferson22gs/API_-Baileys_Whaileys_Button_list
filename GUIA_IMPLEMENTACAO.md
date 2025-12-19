# 🚀 Guia de Implementação - Sistema Modular de Comandos

## 📋 Visão Geral

Este guia mostra como migrar do sistema atual de comandos para o novo sistema modular e extensível.

## 🎯 Benefícios do Novo Sistema

✅ **Modular**: Cada comando é uma classe independente
✅ **Extensível**: Fácil adicionar novos comandos
✅ **Middleware**: Sistema de plugins para validação, auth, rate limiting
✅ **Type-Safe**: Totalmente tipado com TypeScript
✅ **Testável**: Comandos podem ser testados isoladamente
✅ **Organizado**: Comandos agrupados por categoria

## 📁 Nova Estrutura de Arquivos

```
src/
├── core/
│   └── CommandRegistry.ts          # Sistema de registro de comandos
├── commands/
│   ├── BasicCommands.ts            # Comandos básicos (ajuda, ping, etc)
│   ├── AICommands.ts               # Comandos de IA
│   ├── CalendarCommands.ts         # Comandos de agenda
│   ├── StatusCommands.ts           # Comandos de status
│   └── AdminCommands.ts            # Comandos administrativos
└── index.ts                        # Arquivo principal (refatorado)
```

## 🔧 Passo a Passo de Implementação

### Passo 1: Criar o Registry (✅ Já criado)

O arquivo `src/core/CommandRegistry.ts` já foi criado com:
- Sistema de registro de comandos
- Suporte a aliases
- Sistema de middleware
- Geração automática de menu de ajuda

### Passo 2: Criar Comandos (✅ Exemplos criados)

O arquivo `src/commands/BasicCommands.ts` contém exemplos de comandos:
- HelpCommand
- ListCommand
- ButtonCommand
- ClearChatCommand
- AgendaCommand
- StatusNowCommand
- StatusQueueCommand
- ReactivateCommand
- InfoCommand
- PingCommand

### Passo 3: Refatorar o index.ts

#### 3.1 Importar o Registry

```typescript
import { CommandRegistry, CommandContext, noGroupsMiddleware, authMiddleware, rateLimitMiddleware, loggingMiddleware } from './core/CommandRegistry';
import {
  HelpCommand,
  ListCommand,
  ButtonCommand,
  ClearChatCommand,
  AgendaCommand,
  StatusNowCommand,
  StatusQueueCommand,
  ReactivateCommand,
  InfoCommand,
  PingCommand
} from './commands/BasicCommands';
```

#### 3.2 Inicializar o Registry

```typescript
// Criar registry de comandos
const commandRegistry = new CommandRegistry();

// Adicionar middleware
commandRegistry.use(loggingMiddleware);
commandRegistry.use(rateLimitMiddleware(10, 60000)); // 10 comandos por minuto
commandRegistry.use(authMiddleware(['5511999999999'])); // Números autorizados
```

#### 3.3 Registrar Comandos

```typescript
// Função para registrar todos os comandos
function registerCommands() {
  // Comandos gerais
  commandRegistry.register(new HelpCommand(commandRegistry));
  commandRegistry.register(new ListCommand());
  commandRegistry.register(new ButtonCommand());
  commandRegistry.register(new InfoCommand());
  commandRegistry.register(new PingCommand());

  // Comandos de IA
  commandRegistry.register(new ClearChatCommand(chatHistoryManager));

  // Comandos de agenda
  if (calendarClient) {
    commandRegistry.register(new AgendaCommand(calendarClient));
  }

  // Comandos de status
  if (statusScheduler && queueManager) {
    commandRegistry.register(new StatusNowCommand(statusScheduler));
    commandRegistry.register(new StatusQueueCommand(queueManager));
  }

  // Comandos admin
  commandRegistry.register(new ReactivateCommand(activeConversations));

  console.log('✅ Comandos registrados com sucesso!');
}
```

#### 3.4 Modificar handleMessage

```typescript
async function handleMessage(msg: proto.IWebMessageInfo) {
  if (!msg.message || !msg.key.remoteJid) return;

  // NUNCA responder em grupos
  if (msg.key.remoteJid.includes('@g.us')) {
    console.log('🚫 Mensagem de grupo ignorada');
    return;
  }

  // Obter texto da mensagem
  const message = msg.message;
  let textMessage = '';
  
  if (message.conversation) {
    textMessage = message.conversation;
  } else if (message.extendedTextMessage?.text) {
    textMessage = message.extendedTextMessage.text;
  }

  if (!textMessage || !sock) return;

  try {
    // Criar contexto do comando
    const context: CommandContext = {
      socket: sock,
      message: msg,
      args: textMessage.split(/\s+/).slice(1),
      remoteJid: msg.key.remoteJid,
      sender: msg.key.participant || msg.key.remoteJid,
      isGroup: msg.key.remoteJid.includes('@g.us'),
      messageText: textMessage
    };

    // Verificar se é um comando
    if (commandRegistry.isCommand(textMessage)) {
      const executed = await commandRegistry.execute(context);
      
      if (executed) {
        console.log('✅ Comando executado com sucesso');
        return;
      }
    }

    // Se não for comando, processar com Gemini (se habilitado)
    if (GEMINI_ENABLED && !msg.key.fromMe) {
      // Verificar intervenção humana
      const conversation = activeConversations.get(msg.key.remoteJid);
      if (conversation?.humanIntervention) {
        console.log('⏸️ Bot pausado - intervenção humana');
        return;
      }

      // Processar com Gemini
      await sock.sendPresenceUpdate('composing', msg.key.remoteJid);
      const geminiResponse = await processWithGemini(textMessage, msg.key.remoteJid, systemPrompt);

      if (geminiResponse) {
        await sock.sendMessage(msg.key.remoteJid, { text: geminiResponse });
      }

      await sock.sendPresenceUpdate('paused', msg.key.remoteJid);
    }
  } catch (error) {
    console.error('❌ Erro ao processar mensagem:', error);
  }
}
```

#### 3.5 Inicializar no startSocket

```typescript
async function startSocket() {
  const { state, saveCreds } = await useMultiFileAuthState(authDir);

  sock = makeWASocket({
    auth: state,
    printQRInTerminal: true,
    logger: pino({ level: 'silent' }),
  });

  // Registrar comandos após conectar
  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log('📱 Escaneie o QR Code acima para conectar');
    }

    if (connection === 'open') {
      console.log('✅ Bot conectado ao WhatsApp com sucesso!');
      
      // Registrar comandos
      registerCommands();
      
      // Inicializar status scheduler
      await initializeStatusScheduler(sock!);
    }

    // ... resto do código de reconexão
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (const msg of messages) {
      await handleMessage(msg);
    }
  });

  sock.ev.on('creds.update', saveCreds);
}
```

## 🎨 Criando Novos Comandos

### Exemplo: Comando de Orçamento

```typescript
// src/commands/BusinessCommands.ts
import { WASocket, proto } from 'whaileys';
import { ICommand } from '../core/CommandRegistry';

export class QuoteCommand implements ICommand {
  name = 'orcamento';
  aliases = ['quote', 'cotacao'];
  description = 'Solicita um orçamento personalizado';
  category = 'general' as const;

  async execute(socket: WASocket, message: proto.IWebMessageInfo): Promise<void> {
    const remoteJid = message.key.remoteJid!;

    const buttons = [
      { buttonId: 'quote_website', buttonText: { displayText: '🌐 Site/App' }, type: 1 },
      { buttonId: 'quote_automation', buttonText: { displayText: '🤖 Automação' }, type: 1 },
      { buttonId: 'quote_infra', buttonText: { displayText: '🖥️ Infraestrutura' }, type: 1 },
    ];

    await socket.sendMessage(remoteJid, {
      text: '💰 *Solicitar Orçamento*\n\nQual tipo de projeto você precisa?',
      footer: 'Escolha uma opção abaixo',
      buttons,
    });
  }
}
```

### Registrar o novo comando

```typescript
// No index.ts, na função registerCommands()
import { QuoteCommand } from './commands/BusinessCommands';

commandRegistry.register(new QuoteCommand());
```

## 🧪 Testando Comandos

### Exemplo de Teste Unitário

```typescript
// tests/commands/PingCommand.test.ts
import { PingCommand } from '../../src/commands/BasicCommands';

describe('PingCommand', () => {
  it('should respond with pong', async () => {
    const command = new PingCommand();
    const mockSocket = {
      sendMessage: jest.fn()
    };
    const mockMessage = {
      key: { remoteJid: '5511999999999@s.whatsapp.net' }
    };

    await command.execute(mockSocket as any, mockMessage as any, []);

    expect(mockSocket.sendMessage).toHaveBeenCalledWith(
      '5511999999999@s.whatsapp.net',
      expect.objectContaining({
        text: expect.stringContaining('Pong!')
      })
    );
  });
});
```

## 📊 Comparação: Antes vs Depois

### ❌ Antes (Sistema Antigo)

```typescript
// Tudo no handleMessage - 1000+ linhas
if (command === '!list') {
  // código da lista
} else if (command === '!button') {
  // código dos botões
} else if (command === '!clearchat') {
  // código do clear
} 
// ... mais 20 comandos
```

**Problemas:**
- Difícil de manter
- Impossível testar isoladamente
- Sem reutilização de código
- Sem validações centralizadas

### ✅ Depois (Sistema Novo)

```typescript
// Comandos modulares
commandRegistry.register(new ListCommand());
commandRegistry.register(new ButtonCommand());
commandRegistry.register(new ClearChatCommand(chatHistoryManager));

// No handleMessage - apenas 10 linhas
if (commandRegistry.isCommand(textMessage)) {
  await commandRegistry.execute(context);
  return;
}
```

**Benefícios:**
- Fácil manutenção
- Testável
- Reutilizável
- Validações automáticas via middleware

## 🔐 Sistema de Permissões

### Exemplo: Comando Admin-Only

```typescript
export class BroadcastCommand implements ICommand {
  name = 'broadcast';
  description = 'Envia mensagem para todos os contatos';
  category = 'admin' as const;
  requiresAuth = true; // ← Requer autenticação

  async execute(socket: WASocket, message: proto.IWebMessageInfo, args: string[]): Promise<void> {
    const text = args.join(' ');
    
    // Buscar todos os contatos
    const contacts = await this.contactManager.getAllContacts();
    
    // Enviar para todos
    for (const contact of contacts) {
      await socket.sendMessage(contact.id, { text });
      await new Promise(r => setTimeout(r, 1000)); // Rate limit
    }
  }
}
```

O middleware `authMiddleware` vai verificar automaticamente se o usuário tem permissão.

## 🎯 Próximos Passos

1. ✅ **Implementar o Registry** (Concluído)
2. ✅ **Criar comandos básicos** (Concluído)
3. ⏳ **Refatorar index.ts** (Próximo)
4. ⏳ **Criar comandos avançados** (IA, Calendar, etc)
5. ⏳ **Adicionar testes**
6. ⏳ **Documentar API**

## 📚 Recursos Adicionais

- [Command Pattern](https://refactoring.guru/design-patterns/command)
- [Middleware Pattern](https://expressjs.com/en/guide/using-middleware.html)
- [TypeScript Best Practices](https://typescript-eslint.io/rules/)

## 💡 Dicas

1. **Mantenha comandos simples**: Cada comando deve fazer uma coisa bem feita
2. **Use middleware**: Evite duplicar código de validação
3. **Documente**: Adicione descrições claras em cada comando
4. **Teste**: Escreva testes para comandos críticos
5. **Organize**: Agrupe comandos relacionados no mesmo arquivo

## 🆘 Suporte

Se tiver dúvidas sobre a implementação:
1. Revise os exemplos em `src/commands/BasicCommands.ts`
2. Consulte a documentação do CommandRegistry
3. Verifique os testes de exemplo

---

**Criado por:** Antigravity AI Assistant
**Data:** 2025-11-24
**Versão:** 1.0
