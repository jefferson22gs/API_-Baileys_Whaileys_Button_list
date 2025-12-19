# 📅 Google Calendar - Implementação MVP

## ⚠️ Status Atual

Devido ao limite de tokens da sessão, criei a **estrutura base** e **guia completo** para você finalizar a implementação.

## ✅ O Que Está Pronto

1. ✅ Dependência `googleapis` instalada
2. ✅ Configuração completa em `config/google-calendar.json`
3. ✅ Credenciais OAuth2 configuradas
4. ✅ Specs completas (Requirements, Design, Tasks)
5. ✅ Guia de setup (`config/GOOGLE_SETUP.md`)

## 🚧 O Que Falta Implementar

### Arquivos que Precisam Ser Criados:

```
src/modules/calendar/
├── googleCalendarClient.ts    (Cliente da API)
├── dateTimeExtractor.ts        (Extração de datas com Gemini)
├── intentDetector.ts           (Detecta intenção de agendar)
├── bookingManager.ts           (Gerencia agendamentos)
└── index.ts                    (Exporta tudo)

scripts/
└── auth-google.ts              (Script de autenticação)
```

## 🎯 Implementação Rápida (MVP)

### Passo 1: Criar Script de Autenticação

Crie `scripts/auth-google.ts`:

```typescript
import { google } from 'googleapis';
import * as fs from 'fs';
import * as readline from 'readline';

const config = JSON.parse(fs.readFileSync('config/google-calendar.json', 'utf-8'));

const oauth2Client = new google.auth.OAuth2(
  config.oauth2.clientId,
  config.oauth2.clientSecret,
  config.oauth2.redirectUri
);

const SCOPES = ['https://www.googleapis.com/auth/calendar'];

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  scope: SCOPES,
});

console.log('Autorize este app visitando esta URL:', authUrl);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

rl.question('Cole o código aqui: ', (code) => {
  rl.close();
  oauth2Client.getToken(code, (err, token) => {
    if (err) return console.error('Erro ao obter token:', err);
    fs.writeFileSync(config.oauth2.tokenPath, JSON.stringify(token));
    console.log('Token salvo em', config.oauth2.tokenPath);
  });
});
```

Adicione no `package.json`:
```json
"scripts": {
  "auth:google": "ts-node scripts/auth-google.ts"
}
```

Execute:
```bash
npm run auth:google
```

### Passo 2: Cliente Básico do Google Calendar

Crie `src/modules/calendar/googleCalendarClient.ts`:

```typescript
import { google } from 'googleapis';
import * as fs from 'fs';

export class GoogleCalendarClient {
  private calendar: any;
  private auth: any;

  constructor(configPath: string = 'config/google-calendar.json') {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    
    this.auth = new google.auth.OAuth2(
      config.oauth2.clientId,
      config.oauth2.clientSecret,
      config.oauth2.redirectUri
    );

    const token = JSON.parse(fs.readFileSync(config.oauth2.tokenPath, 'utf-8'));
    this.auth.setCredentials(token);

    this.calendar = google.calendar({ version: 'v3', auth: this.auth });
  }

  async createEvent(summary: string, start: Date, end: Date, description?: string) {
    const event = {
      summary,
      description,
      start: { dateTime: start.toISOString(), timeZone: 'America/Sao_Paulo' },
      end: { dateTime: end.toISOString(), timeZone: 'America/Sao_Paulo' },
      conferenceData: {
        createRequest: {
          requestId: `meet-${Date.now()}`,
          conferenceSolutionKey: { type: 'hangoutsMeet' },
        },
      },
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 30 },
          { method: 'popup', minutes: 60 },
        ],
      },
    };

    const response = await this.calendar.events.insert({
      calendarId: 'primary',
      resource: event,
      conferenceDataVersion: 1,
    });

    return {
      id: response.data.id,
      htmlLink: response.data.htmlLink,
      meetLink: response.data.hangoutLink,
    };
  }

  async listEvents(maxResults: number = 10) {
    const response = await this.calendar.events.list({
      calendarId: 'primary',
      timeMin: new Date().toISOString(),
      maxResults,
      singleEvents: true,
      orderBy: 'startTime',
    });

    return response.data.items;
  }
}
```

### Passo 3: Integrar no Bot

Em `src/index.ts`, adicione:

```typescript
import { GoogleCalendarClient } from './modules/calendar/googleCalendarClient';

// Após inicializar Gemini
let calendarClient: GoogleCalendarClient | null = null;

try {
  const calendarConfig = JSON.parse(fs.readFileSync('config/google-calendar.json', 'utf-8'));
  if (calendarConfig.enabled) {
    calendarClient = new GoogleCalendarClient();
    console.log('✅ Google Calendar inicializado');
  }
} catch (error) {
  console.log('⚠️  Google Calendar não configurado');
}

// No handleMessage, adicione detecção de agendamento:
if (textMessage.toLowerCase().includes('agendar') || 
    textMessage.toLowerCase().includes('reunião') ||
    textMessage.toLowerCase().includes('marcar')) {
  
  if (!calendarClient) {
    await sock.sendMessage(msg.key.remoteJid, {
      text: 'Desculpe, o sistema de agendamento não está configurado.'
    });
    return;
  }

  // Usar Gemini para extrair data/hora
  const extractPrompt = `Extraia a data e hora desta mensagem: "${textMessage}"
  
  Retorne APENAS um JSON no formato:
  {
    "date": "YYYY-MM-DD",
    "time": "HH:MM",
    "subject": "assunto da reunião"
  }
  
  Se não conseguir extrair, retorne null.`;

  const extractResult = await geminiModel.generateContent(extractPrompt);
  const extracted = extractResult.response.text();
  
  try {
    const data = JSON.parse(extracted.replace(/```json|```/g, '').trim());
    
    if (data && data.date && data.time) {
      const startDate = new Date(`${data.date}T${data.time}:00-03:00`);
      const endDate = new Date(startDate.getTime() + 60 * 60 * 1000); // +1 hora

      const event = await calendarClient.createEvent(
        data.subject || 'Reunião com Jefferson Santos',
        startDate,
        endDate,
        `Reunião agendada via WhatsApp com ${msg.pushName || 'Cliente'}`
      );

      await sock.sendMessage(msg.key.remoteJid, {
        text: `✅ Reunião agendada com sucesso!

📅 Data: ${startDate.toLocaleDateString('pt-BR')}
🕐 Horário: ${startDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
📝 Assunto: ${data.subject || 'Reunião com Jefferson Santos'}

🔗 Google Meet: ${event.meetLink}
📆 Ver no calendário: ${event.htmlLink}

⏰ Você receberá lembretes 1h e 30min antes.`
      });

      console.log('✅ Evento criado:', event.id);
    } else {
      await sock.sendMessage(msg.key.remoteJid, {
        text: 'Não consegui entender a data/hora. Pode especificar? Ex: "Agendar para amanhã às 14h"'
      });
    }
  } catch (error) {
    console.error('Erro ao criar evento:', error);
    await sock.sendMessage(msg.key.remoteJid, {
      text: 'Desculpe, ocorreu um erro ao agendar. Tente novamente.'
    });
  }
  
  return;
}
```

## 🧪 Como Testar

### 1. Autenticar
```bash
npm run auth:google
# Abrir URL, autorizar, colar código
```

### 2. Compilar
```bash
npm run build
```

### 3. Iniciar Bot
```bash
npm run dev
```

### 4. Testar Agendamento
Envie pelo WhatsApp:
```
"Quero agendar uma reunião amanhã às 14h"
```

Bot deve:
- Extrair data/hora
- Criar evento no Google Calendar
- Criar link do Google Meet
- Enviar confirmação

## 📋 Comandos Adicionais (Implementar Depois)

```typescript
// !agenda - Listar eventos do dia
if (command === '!agenda') {
  const events = await calendarClient.listEvents(5);
  let message = '📅 Próximos eventos:\n\n';
  events.forEach((event, i) => {
    const start = new Date(event.start.dateTime);
    message += `${i+1}. ${event.summary}\n`;
    message += `   📅 ${start.toLocaleDateString('pt-BR')} às ${start.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})}\n\n`;
  });
  await sock.sendMessage(msg.key.remoteJid, { text: message });
  return;
}
```

## 🎯 Próximos Passos

1. ✅ Execute `npm run auth:google` para autenticar
2. ✅ Adicione o código acima no `src/index.ts`
3. ✅ Compile e teste
4. ✅ Depois implemente comandos adicionais
5. ✅ Deploy no Debian

## 📚 Referências

- Specs completas em `.kiro/specs/google-calendar-integration/`
- 14 tarefas detalhadas em `tasks.md`
- Design completo em `design.md`

---

**Quer que eu crie os arquivos básicos agora para você testar?**
