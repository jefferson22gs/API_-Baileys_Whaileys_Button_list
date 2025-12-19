// Carregar variáveis de ambiente
import * as dotenv from 'dotenv';
dotenv.config();

import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
  WASocket,
  proto,
} from 'whaileys';
import { Boom } from '@hapi/boom';
import pino from 'pino';
import qrcode from 'qrcode-terminal';
import * as fs from 'fs';
import * as path from 'path';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { PromptManager } from './prompts/promptManager';
import { ConfigLoader } from './modules/status-scheduler/configLoader';
import { QueueManager } from './modules/status-scheduler/queueManager';
import { LocalFolderProvider } from './modules/status-scheduler/providers/localFolder';
import { CaptionManager } from './modules/status-scheduler/captionManager';
import { StatusPoster } from './modules/status-scheduler/statusPoster';
import { SchedulerEngine } from './modules/status-scheduler/schedulerEngine';
import { GoogleCalendarClient } from './modules/calendar/googleCalendarClient';

// Diretório para salvar a autenticação
const authDir = path.join(__dirname, '../auth');

// Diretório para salvar histórico de chat do Gemini
const chatHistoryDir = path.join(__dirname, '../chat_history');

// Função para garantir que o diretório existe
if (!fs.existsSync(authDir)) {
  fs.mkdirSync(authDir, { recursive: true });
}

if (!fs.existsSync(chatHistoryDir)) {
  fs.mkdirSync(chatHistoryDir, { recursive: true });
}

// Variável para armazenar o socket
let sock: WASocket | null = null;

// Controle de conversas ativas (para detectar intervenção humana)
const activeConversations = new Map<string, { lastBotMessage: number; humanIntervention: boolean }>();

// Estado de agendamento em andamento
interface SchedulingState {
  step: 'date' | 'name' | 'email' | 'phone' | 'confirm';
  date?: Date;
  endDate?: Date;
  subject?: string;
  name?: string;
  email?: string;
  phone?: string;
  eventId?: string;
}

const schedulingStates = new Map<string, SchedulingState>();

// Funções para gerenciar histórico de chat do Gemini
function getChatHistoryFile(remoteJid: string): string {
  // Criar nome de arquivo seguro a partir do remoteJid
  const safeFileName = remoteJid.replace(/[@:]/g, '_').replace(/[^a-zA-Z0-9_]/g, '');
  return path.join(chatHistoryDir, `${safeFileName}.json`);
}

function loadChatHistory(remoteJid: string): any[] {
  const historyFile = getChatHistoryFile(remoteJid);
  if (fs.existsSync(historyFile)) {
    try {
      const data = fs.readFileSync(historyFile, 'utf-8');
      const history = JSON.parse(data);
      // Converter roles "assistant" para "model" para compatibilidade com Gemini
      return Array.isArray(history) ? history.map((item: any) => {
        if (item.role === 'assistant') {
          return { ...item, role: 'model' };
        }
        return item;
      }) : [];
    } catch (error) {
      console.error('Erro ao carregar histórico:', error);
      return [];
    }
  }
  return [];
}

function saveChatHistory(remoteJid: string, history: any[]): void {
  const historyFile = getChatHistoryFile(remoteJid);
  try {
    fs.writeFileSync(historyFile, JSON.stringify(history, null, 2), 'utf-8');
  } catch (error) {
    console.error('Erro ao salvar histórico:', error);
  }
}

// Função auxiliar para aguardar um tempo
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Função para processar mensagem com Gemini
async function processWithGemini(textMessage: string, remoteJid: string, systemPrompt: string, retryCount: number = 0): Promise<string | null> {
  if (!GEMINI_ENABLED || !geminiModel) {
    return null;
  }

  const maxRetries = 2;
  
  try {
    // Carregar histórico de chat
    let chatHistory = loadChatHistory(remoteJid);

    // Injetar system prompt no início do histórico (se ainda não estiver)
    if (chatHistory.length === 0 || chatHistory[0].parts[0].text !== systemPrompt) {
      chatHistory = [
        {
          role: 'user',
          parts: [{ text: systemPrompt }]
        },
        {
          role: 'model',
          parts: [{ text: 'Entendido. Sou Jefferson Santos da Código-Base. Como posso ajudar?' }]
        },
        ...chatHistory
      ];
    }

    // Adicionar mensagem do usuário ao histórico
    chatHistory.push({
      role: 'user',
      parts: [{ text: textMessage }]
    });

    // Limitar histórico a últimas 15 mensagens (+ 2 do system prompt) para evitar tokens excessivos
    // Sempre manter as 2 primeiras mensagens (system prompt + resposta inicial)
    if (chatHistory.length > 17) {
      chatHistory = [
        chatHistory[0], // System prompt
        chatHistory[1], // Resposta inicial
        ...chatHistory.slice(-15) // Últimas 15 mensagens
      ];
    }

    // Gerar resposta com Gemini
    const result = await geminiModel.generateContent({
      contents: chatHistory,
      generationConfig: {
        maxOutputTokens: 2000,
        temperature: 0.7,
      }
    });

    const response = result.response;
    const responseText = response.text();

    if (responseText) {
      // Adicionar resposta do modelo ao histórico
      chatHistory.push({
        role: 'model',
        parts: [{ text: responseText }]
      });

      // Salvar histórico atualizado
      saveChatHistory(remoteJid, chatHistory);

      return responseText;
    }

    return null;
  } catch (error: any) {
    // Tratar erro 429 (quota excedida)
    if (error.status === 429) {
      const retryDelay = error.errorDetails?.[2]?.retryDelay 
        ? parseInt(error.errorDetails[2].retryDelay.replace('s', '')) * 1000 
        : 30000; // 30 segundos padrão
      
      if (retryCount < maxRetries) {
        console.log(`⏳ Quota excedida. Aguardando ${retryDelay / 1000}s antes de tentar novamente... (tentativa ${retryCount + 1}/${maxRetries})`);
        await wait(retryDelay);
        return processWithGemini(textMessage, remoteJid, systemPrompt, retryCount + 1);
      } else {
        console.error('❌ Erro ao processar com Gemini: Quota excedida após múltiplas tentativas');
        // Retornar mensagem amigável para o usuário
        return `Desculpe, atingi o limite de requisições do modelo ${GEMINI_MODEL}. Por favor, tente novamente em alguns minutos ou configure um modelo diferente no arquivo .env (ex: gemini-2.0-flash ou gemini-2.0-flash-exp).`;
      }
    }
    
    // Tratar outros erros
    console.error('❌ Erro ao processar com Gemini:', error.message || error);
    
    // Mensagem amigável para erros conhecidos
    if (error.message?.includes('quota') || error.message?.includes('Quota')) {
      return `Desculpe, o modelo ${GEMINI_MODEL} não está disponível no seu plano atual. Tente usar um modelo compatível com o plano gratuito como 'gemini-1.5-flash' ou 'gemini-2.0-flash-exp'.`;
    }
    
    if (error.status === 404) {
      return `Desculpe, o modelo ${GEMINI_MODEL} não foi encontrado ou não está disponível. Verifique se o nome do modelo está correto.`;
    }
    
    return null;
  }
}

// Configuração do Gemini
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
const GEMINI_ENABLED = GEMINI_API_KEY !== '';

// Inicializar Gemini e PromptManager se a API key estiver configurada
let genAI: GoogleGenerativeAI | null = null;
let geminiModel: any = null;
let promptManager: PromptManager | null = null;
let systemPrompt: string = '';

if (GEMINI_ENABLED) {
  try {
    genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
    geminiModel = genAI.getGenerativeModel({ model: GEMINI_MODEL });
    console.log('✅ Gemini AI inicializado com sucesso!');
    
    // Inicializar PromptManager e carregar system prompt
    promptManager = new PromptManager();
    systemPrompt = promptManager.loadPrompt();
  } catch (error) {
    console.error('❌ Erro ao inicializar Gemini:', error);
  }
} else {
  console.log('⚠️  Gemini AI não configurado. Configure GEMINI_API_KEY para habilitar.');
}

// Inicializar Status Scheduler
let statusScheduler: SchedulerEngine | null = null;
let queueManager: QueueManager | null = null;
let statusPoster: StatusPoster | null = null;

// Inicializar Google Calendar
let calendarClient: GoogleCalendarClient | null = null;

try {
  const calendarConfigPath = path.join(__dirname, '../config/google-calendar.json');
  const tokenPath = path.join(__dirname, '../config/google-token.json');
  
  if (fs.existsSync(calendarConfigPath) && fs.existsSync(tokenPath)) {
    const calendarConfig = JSON.parse(fs.readFileSync(calendarConfigPath, 'utf-8'));
    if (calendarConfig.enabled) {
      calendarClient = new GoogleCalendarClient();
      console.log('✅ Google Calendar inicializado');
    }
  }
} catch (error) {
  console.log('⚠️  Google Calendar não configurado');
}

async function initializeStatusScheduler(socket: WASocket) {
  try {
    console.log('\n🚀 Inicializando Status Scheduler...');
    
    // Carregar configurações
    const configLoader = new ConfigLoader();
    const config = configLoader.loadConfig();

    if (!config.enabled) {
      console.log('⚠️  Status Scheduler desabilitado na configuração');
      return;
    }

    // Inicializar componentes
    queueManager = new QueueManager(config.queue.order, config.queue.resetOnEmpty);
    const captionManager = new CaptionManager(config.captions.default, config.captions.useMetadata);
    statusPoster = new StatusPoster(socket);

    // Escanear pastas e popular fila
    const localProvider = new LocalFolderProvider(config.localFolders);
    const mediaList = await localProvider.scanFolders();
    queueManager.addMultipleToQueue(mediaList);

    // Monitorar mudanças nas pastas
    localProvider.watchForChanges((newMedia) => {
      if (queueManager) {
        queueManager.addToQueue(newMedia);
        console.log(`➕ Nova mídia adicionada à fila: ${newMedia.metadata.filename}`);
      }
    });

    // Inicializar scheduler
    statusScheduler = new SchedulerEngine(
      queueManager,
      statusPoster,
      captionManager,
      config.schedule.times,
      config.schedule.daysOfWeek,
      config.schedule.minInterval
    );

    statusScheduler.start();

    console.log('✅ Status Scheduler inicializado com sucesso!');
    console.log(`📊 Fila: ${queueManager.getQueueSize()} itens`);
  } catch (error: any) {
    console.error('❌ Erro ao inicializar Status Scheduler:', error.message);
  }
}

// Função para processar mensagens recebidas
async function handleMessage(msg: proto.IWebMessageInfo) {
  console.log(`🔍 handleMessage chamado - RemoteJid: ${msg.key.remoteJid}, FromMe: ${msg.key.fromMe}`);
  
  if (!msg.message || !msg.key.remoteJid) {
    console.log('⚠️ Mensagem sem conteúdo ou remoteJid');
    return;
  }

  // NUNCA responder em grupos
  if (msg.key.remoteJid.includes('@g.us')) {
    console.log('🚫 Mensagem de grupo ignorada (bot não responde em grupos)');
    return;
  }

  // Obter o texto da mensagem
  const message = msg.message;
  let textMessage = '';
  
  if (message.conversation) {
    textMessage = message.conversation;
  } else if (message.extendedTextMessage?.text) {
    textMessage = message.extendedTextMessage.text;
  } else if (message.imageMessage?.caption) {
    textMessage = message.imageMessage.caption;
  } else if (message.videoMessage?.caption) {
    textMessage = message.videoMessage.caption;
  }

  // Remover espaços e converter para minúsculas para comparação
  const command = textMessage.trim().toLowerCase();
  
  console.log(`💬 Mensagem recebida: "${textMessage}" | Comando: "${command}"`);

  if (!sock) {
    console.log('Socket não está conectado');
    return;
  }

  try {
    // Log de debug para mensagens recebidas
    console.log(`📨 Mensagem recebida: "${textMessage}" | De mim: ${msg.key.fromMe} | Gemini habilitado: ${GEMINI_ENABLED}`);

    // Detectar intervenção humana (mensagem enviada por você manualmente)
    if (msg.key.fromMe && !textMessage.startsWith('!')) {
      // Marcar que houve intervenção humana nesta conversa
      if (!activeConversations.has(msg.key.remoteJid)) {
        activeConversations.set(msg.key.remoteJid, { lastBotMessage: 0, humanIntervention: false });
      }
      const conversation = activeConversations.get(msg.key.remoteJid)!;
      conversation.humanIntervention = true;
      console.log(`👤 Intervenção humana detectada em ${msg.key.remoteJid} - Bot pausado para este contato`);
      return;
    }

    // Ignorar mensagens enviadas pelo próprio bot (comandos já foram processados acima)
    if (msg.key.fromMe) return;

    // Comando !list - Enviar mensagem com lista (sections)
    if (command === '!list') {
      const sections = [
        {
          title: 'Seção 1',
          rows: [
            {
              rowId: 'option1',
              title: 'Opção 1',
              description: 'Infraestrutura - TI e Soluções em Rede',
            },
            {
              rowId: 'option2',
              title: 'Opção 2',
              description: 'Sistemas SaaS Customizados & Automação com IA ',
            },
          ],
        },
        {
          title: 'Seção 2',
          rows: [
            {
              rowId: 'option3',
              title: 'Opção 3',
              description: 'Desenvolvimentos de Sites e Aplicativos',
            },
			{
              rowId: 'option4',
              title: 'Opção 4',
              description: 'Manutenção e Otimização de Computadores',
            },
          ],
        },
      ];

      await sock.sendMessage(msg.key.remoteJid, {
        text: 'Escolha uma opção',
        footer: 'Sobre Qual serviço você precisa Falar :',
        title: 'Serviços da Código Base',
        buttonText: 'Clique aqui',
        sections,
      });

      console.log('✅ Mensagem de lista enviada!');
      return;
    }

    // Comando !button - Enviar mensagem com botões
    if (command === '!button') {
      const buttons = [
        { buttonId: 'id1', buttonText: { displayText: 'Botão 1' }, type: 1 },
        { buttonId: 'id2', buttonText: { displayText: 'Botão 2' }, type: 1 },
        { buttonId: 'id3', buttonText: { displayText: 'Botão 3' }, type: 1 },
      ];

      await sock.sendMessage(msg.key.remoteJid, {
        text: 'Escolha um botão',
        footer: 'Rodapé',
        buttons,
      });

      console.log('✅ Mensagem com botões enviada!');
      return;
    }

    // Comando !buttonimg - Enviar mensagem com botões e imagem (bônus)
    if (command === '!buttonimg') {
      const buttons = [
        { buttonId: 'id1', buttonText: { displayText: 'Button 1' }, type: 1 },
        { buttonId: 'id2', buttonText: { displayText: 'Button 2' }, type: 1 },
        { buttonId: 'id3', buttonText: { displayText: 'Button 3' }, type: 1 },
      ];

      const buttonMessage = {
        image: {
          url: 'https://fastly.picsum.photos/id/534/536/354.jpg?hmac=tab6Z5S4lvYxZsVcDIxELokB38Smjq75X4XQxpRBgg0',
        },
        caption: "Hi it's button message",
        footer: 'Hello World',
        buttons: buttons,
        headerType: 4,
      };

      await sock.sendMessage(msg.key.remoteJid, buttonMessage);

      console.log('✅ Mensagem com botões e imagem enviada!');
      return;
    }

    // Comando !clearchat - Limpar histórico de chat do Gemini
    if (command === '!clearchat') {
      const historyFile = getChatHistoryFile(msg.key.remoteJid);
      if (fs.existsSync(historyFile)) {
        fs.unlinkSync(historyFile);
        await sock.sendMessage(msg.key.remoteJid, {
          text: '✅ Histórico de chat limpo com sucesso!'
        });
        console.log('✅ Histórico de chat limpo!');
      } else {
        await sock.sendMessage(msg.key.remoteJid, {
          text: 'ℹ️ Não há histórico de chat para limpar.'
        });
      }
      return;
    }

    // Comando !reativar - Reativar bot após intervenção humana
    if (command === '!reativar') {
      const conversation = activeConversations.get(msg.key.remoteJid);
      if (conversation && conversation.humanIntervention) {
        conversation.humanIntervention = false;
        await sock.sendMessage(msg.key.remoteJid, {
          text: '✅ Bot reativado! Voltarei a responder mensagens automaticamente.'
        });
        console.log(`✅ Bot reativado para ${msg.key.remoteJid}`);
      } else {
        await sock.sendMessage(msg.key.remoteJid, {
          text: 'ℹ️ O bot já está ativo para este contato.'
        });
      }
      return;
    }

    // Comando !statusnext - Postar próxima foto/vídeo agora
    if (command === '!statusnext') {
      if (!statusScheduler) {
        await sock.sendMessage(msg.key.remoteJid, {
          text: '⚠️ Status Scheduler não está inicializado'
        });
        return;
      }

      await sock.sendMessage(msg.key.remoteJid, {
        text: '📤 Postando próxima mídia no status...'
      });

      const success = await statusScheduler.postNow();
      
      if (success) {
        await sock.sendMessage(msg.key.remoteJid, {
          text: '✅ Status postado com sucesso!'
        });
      } else {
        await sock.sendMessage(msg.key.remoteJid, {
          text: '❌ Falha ao postar status. Verifique se há mídia na fila.'
        });
      }
      return;
    }

    // Comando !statusqueue - Mostrar tamanho da fila
    if (command === '!statusqueue') {
      if (!queueManager) {
        await sock.sendMessage(msg.key.remoteJid, {
          text: '⚠️ Status Scheduler não está inicializado'
        });
        return;
      }

      const stats = queueManager.getStats();
      const message = `📊 *Status da Fila*\n\n` +
        `📁 Itens na fila: ${stats.queueSize}\n` +
        `📮 Total de postagens: ${stats.totalPosts}\n` +
        `✅ Bem-sucedidas: ${stats.successfulPosts}\n` +
        `❌ Falhadas: ${stats.failedPosts}\n` +
        `📈 Taxa de sucesso: ${stats.successRate}\n` +
        `⏸️ Status: ${stats.isPaused ? 'Pausado' : 'Ativo'}\n` +
        `🕐 Última postagem: ${stats.lastPostedAt ? stats.lastPostedAt.toLocaleString('pt-BR') : 'Nunca'}`;

      await sock.sendMessage(msg.key.remoteJid, {
        text: message
      });
      return;
    }

    // Comando !statuspause - Pausar postagens automáticas
    if (command === '!statuspause') {
      if (!statusScheduler) {
        await sock.sendMessage(msg.key.remoteJid, {
          text: '⚠️ Status Scheduler não está inicializado'
        });
        return;
      }

      statusScheduler.pause();
      await sock.sendMessage(msg.key.remoteJid, {
        text: '⏸️ Postagens automáticas pausadas'
      });
      return;
    }

    // Comando !statusresume - Retomar postagens automáticas
    if (command === '!statusresume') {
      if (!statusScheduler) {
        await sock.sendMessage(msg.key.remoteJid, {
          text: '⚠️ Status Scheduler não está inicializado'
        });
        return;
      }

      statusScheduler.resume();
      await sock.sendMessage(msg.key.remoteJid, {
        text: '▶️ Postagens automáticas retomadas'
      });
      return;
    }

    // Comando !statusreset - Resetar fila e histórico
    if (command === '!statusreset') {
      if (!queueManager) {
        await sock.sendMessage(msg.key.remoteJid, {
          text: '⚠️ Status Scheduler não está inicializado'
        });
        return;
      }

      queueManager.resetQueue();
      queueManager.resetHistory();
      
      await sock.sendMessage(msg.key.remoteJid, {
        text: '🔄 Fila e histórico resetados com sucesso!'
      });
      return;
    }

    // Comando !statusinfo - Mostrar informações do scheduler
    if (command === '!statusinfo') {
      if (!statusScheduler) {
        await sock.sendMessage(msg.key.remoteJid, {
          text: '⚠️ Status Scheduler não está inicializado'
        });
        return;
      }

      const stats = statusScheduler.getStats();
      const nextTime = stats.nextScheduledTime;
      const nextTimeStr = nextTime ? nextTime.toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }) : 'Não agendado';

      const message = `ℹ️ *Informações do Status Scheduler*\n\n` +
        `⚙️ Status: ${stats.isRunning ? 'Ativo ✅' : 'Inativo ❌'}\n` +
        `⏰ Horários: ${stats.scheduledTimes.join(', ')}\n` +
        `📅 Dias da semana: ${stats.daysOfWeek.join(', ')}\n` +
        `⏱️ Intervalo mínimo: ${stats.minInterval} minutos\n` +
        `📅 Próxima postagem: ${nextTimeStr}\n\n` +
        `📊 *Estatísticas da Fila*\n` +
        `📁 Itens: ${stats.queueStats.queueSize}\n` +
        `📮 Total postado: ${stats.queueStats.totalPosts}\n` +
        `📈 Taxa de sucesso: ${stats.queueStats.successRate}`;

      await sock.sendMessage(msg.key.remoteJid, {
        text: message
      });
      return;
    }

    // Comando !agenda - Listar próximos eventos
    if (command === '!agenda' && calendarClient) {
      try {
        const events = await calendarClient.listEvents(5);
        
        if (events.length === 0) {
          await sock.sendMessage(msg.key.remoteJid, {
            text: '📅 Nenhum evento agendado nos próximos dias.'
          });
          return;
        }

        let message = '📅 *Próximos Eventos:*\n\n';
        events.forEach((event, i) => {
          const start = event.start;
          message += `${i + 1}. *${event.summary}*\n`;
          message += `   📅 ${start.toLocaleDateString('pt-BR')}\n`;
          message += `   🕐 ${start.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}\n`;
          if (event.meetLink) {
            message += `   🔗 ${event.meetLink}\n`;
          }
          message += '\n';
        });

        await sock.sendMessage(msg.key.remoteJid, { text: message });
      } catch (error) {
        console.error('Erro ao listar eventos:', error);
        await sock.sendMessage(msg.key.remoteJid, {
          text: '❌ Erro ao buscar agenda.'
        });
      }
      return;
    }

    // Gerenciar fluxo de agendamento
    const lowerText = textMessage.toLowerCase();
    const currentState = schedulingStates.get(msg.key.remoteJid);
    
    // Detectar cancelamento ou reagendamento
    if ((lowerText.includes('cancelar') || lowerText.includes('desmarcar')) && calendarClient) {
      try {
        const events = await calendarClient.listEvents(5);
        if (events.length === 0) {
          await sock.sendMessage(msg.key.remoteJid, {
            text: '📅 Você não tem eventos agendados para cancelar.'
          });
          return;
        }

        let message = '📅 *Seus próximos eventos:*\n\n';
        events.forEach((event, i) => {
          message += `${i + 1}. ${event.summary}\n`;
          message += `   📅 ${event.start.toLocaleDateString('pt-BR')} às ${event.start.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}\n\n`;
        });
        message += 'Responda com o número do evento que deseja cancelar.';

        // Salvar IDs dos eventos para referência
        schedulingStates.set(msg.key.remoteJid, {
          step: 'confirm',
          eventId: events.map(e => e.id).join(',')
        });

        await sock.sendMessage(msg.key.remoteJid, { text: message });
      } catch (error) {
        console.error('Erro ao listar eventos:', error);
      }
      return;
    }

    // Se está em processo de cancelamento
    if (currentState?.step === 'confirm' && currentState.eventId?.includes(',')) {
      const eventIds = currentState.eventId.split(',');
      const choice = parseInt(textMessage.trim());
      
      if (choice > 0 && choice <= eventIds.length) {
        const eventId = eventIds[choice - 1];
        const success = await calendarClient!.deleteEvent(eventId);
        
        if (success) {
          await sock.sendMessage(msg.key.remoteJid, {
            text: '✅ Evento cancelado com sucesso!'
          });
        } else {
          await sock.sendMessage(msg.key.remoteJid, {
            text: '❌ Erro ao cancelar evento. Tente novamente.'
          });
        }
        
        schedulingStates.delete(msg.key.remoteJid);
        return;
      }
    }

    // Detectar reagendamento
    if (lowerText.includes('reagendar') && calendarClient) {
      await sock.sendMessage(msg.key.remoteJid, {
        text: 'Para reagendar, primeiro cancele o evento atual e depois agende um novo horário. Quer cancelar algum evento?'
      });
      return;
    }

    // Detectar nova solicitação de agendamento
    if ((lowerText.includes('agendar') || lowerText.includes('reunião') || 
         lowerText.includes('marcar') || lowerText.includes('consulta')) && 
        calendarClient && !currentState) {
      
      console.log('📅 Iniciando fluxo de agendamento');
      
      try {
        // Usar Gemini para extrair data/hora
        const extractPrompt = `Extraia a data e hora desta mensagem: "${textMessage}"

Hoje é ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}

Retorne APENAS um JSON válido no formato:
{
  "date": "YYYY-MM-DD",
  "time": "HH:MM",
  "subject": "assunto da reunião"
}

Se não conseguir extrair, retorne: {"error": "não entendi"}`;

        const extractResult = await geminiModel.generateContent(extractPrompt);
        const extracted = extractResult.response.text();
        
        console.log('🤖 Gemini extraiu:', extracted);
        
        const data = JSON.parse(extracted.replace(/```json|```/g, '').trim());
        
        if (data.error) {
          await sock.sendMessage(msg.key.remoteJid, {
            text: 'Não consegui entender a data/hora. Pode especificar? Ex: "Agendar para amanhã às 14h"'
          });
          return;
        }
        
        if (data.date && data.time) {
          const startDate = new Date(`${data.date}T${data.time}:00-03:00`);
          const endDate = new Date(startDate.getTime() + 60 * 60 * 1000);

          // Verificar se data é no passado
          if (startDate < new Date()) {
            await sock.sendMessage(msg.key.remoteJid, {
              text: '⚠️ Essa data já passou. Escolha uma data futura.'
            });
            return;
          }

          // Verificar conflitos (com buffer de 30min)
          const conflicts = await calendarClient.checkConflicts(startDate, endDate);
          if (conflicts.length > 0) {
            await sock.sendMessage(msg.key.remoteJid, {
              text: `❌ Esse horário está muito próximo de outro compromisso:\n\n📅 ${conflicts[0].summary}\n🕐 ${conflicts[0].start.toLocaleString('pt-BR')}\n\n⚠️ Preciso de pelo menos 30 minutos entre reuniões.\n\nPode escolher outro horário?`
            });
            return;
          }

          // Iniciar coleta de dados
          schedulingStates.set(msg.key.remoteJid, {
            step: 'name',
            date: startDate,
            endDate: endDate,
            subject: data.subject || 'Reunião'
          });

          await sock.sendMessage(msg.key.remoteJid, {
            text: `✅ Horário disponível!\n\n📅 ${startDate.toLocaleDateString('pt-BR')}\n🕐 ${startDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}\n\nPara confirmar, preciso de alguns dados:\n\n👤 Qual é o seu nome completo?`
          });
        }
      } catch (error: any) {
        console.error('❌ Erro ao processar agendamento:', error);
        await sock.sendMessage(msg.key.remoteJid, {
          text: 'Desculpe, ocorreu um erro. Tente novamente.'
        });
      }
      
      return;
    }

    // Continuar fluxo de coleta de dados
    if (currentState && calendarClient) {
      try {
        if (currentState.step === 'name') {
          currentState.name = textMessage.trim();
          currentState.step = 'email';
          schedulingStates.set(msg.key.remoteJid, currentState);
          
          await sock.sendMessage(msg.key.remoteJid, {
            text: '📧 Qual é o seu email?'
          });
          return;
        }

        if (currentState.step === 'email') {
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(textMessage.trim())) {
            await sock.sendMessage(msg.key.remoteJid, {
              text: '⚠️ Email inválido. Por favor, digite um email válido:'
            });
            return;
          }
          
          currentState.email = textMessage.trim();
          currentState.step = 'phone';
          schedulingStates.set(msg.key.remoteJid, currentState);
          
          await sock.sendMessage(msg.key.remoteJid, {
            text: '📱 Qual é o seu telefone? (com DDD)'
          });
          return;
        }

        if (currentState.step === 'phone') {
          currentState.phone = textMessage.trim();
          currentState.step = 'confirm';
          schedulingStates.set(msg.key.remoteJid, currentState);
          
          const confirmMsg = `📋 *Confirme os dados:*\n\n` +
            `👤 Nome: ${currentState.name}\n` +
            `📧 Email: ${currentState.email}\n` +
            `📱 Telefone: ${currentState.phone}\n\n` +
            `📅 Data: ${currentState.date!.toLocaleDateString('pt-BR')}\n` +
            `🕐 Horário: ${currentState.date!.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}\n` +
            `📝 Assunto: ${currentState.subject}\n\n` +
            `Responda *SIM* para confirmar ou *NÃO* para cancelar.`;
          
          await sock.sendMessage(msg.key.remoteJid, { text: confirmMsg });
          return;
        }

        if (currentState.step === 'confirm') {
          if (lowerText === 'sim' || lowerText === 's') {
            // Criar evento
            const description = `Cliente: ${currentState.name}\nEmail: ${currentState.email}\nTelefone: ${currentState.phone}\n\nAgendado via WhatsApp`;
            
            const event = await calendarClient.createEvent(
              `${currentState.subject} - ${currentState.name}`,
              currentState.date!,
              currentState.endDate!,
              description
            );

            await sock.sendMessage(msg.key.remoteJid, {
              text: `✅ *Reunião agendada com sucesso!*\n\n📅 Data: ${currentState.date!.toLocaleDateString('pt-BR')}\n🕐 Horário: ${currentState.date!.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}\n📝 Assunto: ${currentState.subject}\n\n🔗 *Link do Google Meet:*\n${event.meetLink || 'Será enviado por email'}\n\n📆 Ver no calendário:\n${event.htmlLink}\n\n⏰ Você receberá lembretes 1h e 30min antes.\n\nNos vemos lá! 👋`
            });

            console.log('✅ Evento criado:', event.id);
            schedulingStates.delete(msg.key.remoteJid);
          } else if (lowerText === 'não' || lowerText === 'nao' || lowerText === 'n') {
            await sock.sendMessage(msg.key.remoteJid, {
              text: '❌ Agendamento cancelado. Se quiser agendar novamente, é só me avisar!'
            });
            schedulingStates.delete(msg.key.remoteJid);
          } else {
            await sock.sendMessage(msg.key.remoteJid, {
              text: 'Por favor, responda *SIM* para confirmar ou *NÃO* para cancelar.'
            });
          }
          return;
        }
      } catch (error: any) {
        console.error('❌ Erro no fluxo de agendamento:', error);
        await sock.sendMessage(msg.key.remoteJid, {
          text: 'Desculpe, ocorreu um erro. Vamos começar de novo. Digite "agendar" para tentar novamente.'
        });
        schedulingStates.delete(msg.key.remoteJid);
      }
      return;
    }

    // Resposta automática com Gemini (apenas se houver texto na mensagem e Gemini estiver habilitado)
    if (GEMINI_ENABLED && textMessage.trim() !== '') {
      // Bloquear Gemini se há um fluxo de agendamento ativo
      const schedulingState = schedulingStates.get(msg.key.remoteJid);
      if (schedulingState) {
        console.log('📅 Fluxo de agendamento ativo - Gemini bloqueado');
        return;
      }

      // Verificar se houve intervenção humana nesta conversa
      const conversation = activeConversations.get(msg.key.remoteJid);
      if (conversation && conversation.humanIntervention) {
        console.log('⏸️  Bot pausado para este contato devido a intervenção humana');
        console.log('💡 Para reativar o bot, envie o comando: !reativar');
        return;
      }

      console.log('🤖 Processando mensagem com Jefferson persona...');
      // Mostrar indicador de digitação
      try {
        await sock.sendPresenceUpdate('composing', msg.key.remoteJid);
      } catch (error) {
        console.log('⚠️  Erro ao enviar presence update (pode ser normal):', error);
      }

      // Processar mensagem com Gemini incluindo system prompt
      const geminiResponse = await processWithGemini(textMessage, msg.key.remoteJid, systemPrompt);

      if (geminiResponse) {
        await sock.sendMessage(msg.key.remoteJid, {
          text: geminiResponse
        });
        // Verificar se é uma mensagem de erro (começa com "Desculpe")
        if (geminiResponse.startsWith('Desculpe')) {
          console.log('⚠️  Mensagem de erro/enquota enviada ao usuário');
        } else {
          console.log('✅ Resposta do Gemini enviada!');
        }
      } else {
        await sock.sendMessage(msg.key.remoteJid, {
          text: 'Desculpe, não consegui processar sua mensagem no momento. Tente novamente mais tarde.'
        });
        console.log('⚠️  Gemini não retornou resposta');
      }

      // Parar indicador de digitação
      try {
        await sock.sendPresenceUpdate('paused', msg.key.remoteJid);
      } catch (error) {
        // Ignorar erro de presence update
      }
    } else if (!GEMINI_ENABLED && textMessage.trim() !== '') {
      console.log('ℹ️  Mensagem recebida mas Gemini não está configurado. Configure GEMINI_API_KEY no arquivo .env');
    }
  } catch (error) {
    console.error('❌ Erro ao enviar mensagem:', error);
  }
}

// Função para inicializar o socket
async function startSocket() {
  try {
    const { state, saveCreds } = await useMultiFileAuthState(authDir);

    sock = makeWASocket({
      auth: state,
      logger: pino({ level: 'silent' }) as any,
      printQRInTerminal: false,
      browser: ['WhatsApp Bot', 'Chrome', '1.0.0'],
    });

    // Salvar credenciais quando atualizadas
    sock.ev.on('creds.update', saveCreds);

    // Escutar atualizações de conexão
    sock.ev.on('connection.update', async (update: any) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        // Limpar a tela e mostrar QR Code
        console.clear();
        console.log('\n════════════════════════════════════════');
        console.log('📱 ESCANEIE O QR CODE ABAIXO');
        console.log('   Abra o WhatsApp > Configurações >');
        console.log('   Aparelhos vinculados > Conectar');
        console.log('════════════════════════════════════════\n');
        // Usar tamanho pequeno para melhor leitura
        qrcode.generate(qr, { small: true });
        console.log('\n════════════════════════════════════════');
        console.log('⏳ Aguardando leitura do QR Code...\n');
      }

      if (connection === 'close') {
        const shouldReconnect =
          (lastDisconnect?.error as Boom)?.output?.statusCode !==
          DisconnectReason.loggedOut;

        console.log(
          'Conexão fechada devido a:',
          lastDisconnect?.error,
          ', reconectando:',
          shouldReconnect
        );

        if (shouldReconnect) {
          startSocket();
        }
      } else if (connection === 'open') {
        console.clear();
        console.log('\n════════════════════════════════════════');
        console.log('✅ BOT CONECTADO AO WHATSAPP COM SUCESSO!');
        console.log('════════════════════════════════════════');
        console.log('\n📋 Comandos disponíveis:');
        console.log('   • !list      - Envia lista interativa');
        console.log('   • !button    - Envia botões interativos');
        console.log('   • !buttonimg - Envia botões com imagem');
        console.log('   • !clearchat - Limpa histórico de chat do Gemini');
        console.log('\n📸 Comandos de Status:');
        console.log('   • !statusnext   - Posta próxima foto/vídeo agora');
        console.log('   • !statusqueue  - Mostra tamanho da fila');
        console.log('   • !statuspause  - Pausa postagens automáticas');
        console.log('   • !statusresume - Retoma postagens automáticas');
        console.log('   • !statusreset  - Reseta fila e histórico');
        console.log('   • !statusinfo   - Mostra informações do scheduler');
        console.log('\n🤖 Status do Gemini AI:');
        if (GEMINI_ENABLED) {
          console.log('   ✅ HABILITADO - Jefferson Santos AI ativo');
          console.log('   📝 Personalidade: Jefferson Santos da Código-Base');
        } else {
          console.log('   ❌ DESABILITADO');
          console.log('   📝 Para habilitar:');
          console.log('      1. Crie um arquivo .env na raiz do projeto');
          console.log('      2. Adicione: GEMINI_API_KEY=sua_api_key_aqui');
          console.log('      3. Reinicie o bot');
          console.log('   🔗 Obtenha sua API key em: https://makersuite.google.com/app/apikey');
        }
        console.log('\n💬 Aguardando mensagens...\n');
        
        // Inicializar Status Scheduler após conexão
        if (sock) {
          await initializeStatusScheduler(sock);
        }
      }
    });

    // Escutar mensagens recebidas
    sock.ev.on('messages.upsert', async ({ messages, type }: { messages: proto.IWebMessageInfo[], type: string }) => {
      console.log(`📨 Mensagem recebida - Type: ${type}, Count: ${messages.length}`);
      if (type === 'notify') {
        for (const msg of messages) {
          console.log(`📩 Processando mensagem de: ${msg.key.remoteJid}`);
          await handleMessage(msg);
        }
      }
    });

    // Escutar interações com botões/listas
    sock.ev.on('messages.update', async (updates: any[]) => {
      for (const update of updates) {
        if (update.update.pollUpdates) {
          // Handle poll updates if needed
        }
      }
    });

    console.log('🚀 Bot iniciado, aguardando conexão...');
  } catch (error) {
    console.error('❌ Erro ao iniciar o bot:', error);
    process.exit(1);
  }
}

// Iniciar o bot
startSocket();

// Manter o processo rodando
process.on('SIGINT', () => {
  console.log('\n👋 Encerrando o bot...');
  process.exit(0);
});

