# 🔧 Integrar Google Calendar no Bot

## Código para Adicionar no `src/index.ts`

### Passo 1: Importar no Topo do Arquivo

Adicione após as outras importações:

```typescript
import { GoogleCalendarClient } from './modules/calendar/googleCalendarClient';
```

### Passo 2: Inicializar Cliente (Após Gemini)

Adicione após a inicialização do Gemini (linha ~210):

```typescript
// Inicializar Google Calendar
let calendarClient: GoogleCalendarClient | null = null;

try {
  const calendarConfig = JSON.parse(fs.readFileSync('config/google-calendar.json', 'utf-8'));
  if (calendarConfig.enabled && fs.existsSync('config/google-token.json')) {
    calendarClient = new GoogleCalendarClient();
    console.log('✅ Google Calendar inicializado');
  }
} catch (error) {
  console.log('⚠️  Google Calendar não configurado');
}
```

### Passo 3: Adicionar Detecção de Agendamento

No `handleMessage()`, **ANTES** da resposta automática com Gemini (linha ~380), adicione:

```typescript
    // Detectar solicitação de agendamento
    const lowerText = textMessage.toLowerCase();
    if ((lowerText.includes('agendar') || lowerText.includes('reunião') || 
         lowerText.includes('marcar') || lowerText.includes('consulta')) && 
        calendarClient) {
      
      console.log('📅 Detectado pedido de agendamento');
      
      try {
        // Usar Gemini para extrair data/hora
        const extractPrompt = `Extraia a data e hora desta mensagem: "${textMessage}"

Hoje é ${new Date().toLocaleDateString('pt-BR')}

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
          const endDate = new Date(startDate.getTime() + 60 * 60 * 1000); // +1 hora

          // Verificar se data é no passado
          if (startDate < new Date()) {
            await sock.sendMessage(msg.key.remoteJid, {
              text: '⚠️ Essa data já passou. Escolha uma data futura.'
            });
            return;
          }

          // Verificar conflitos
          const conflicts = await calendarClient.checkConflicts(startDate, endDate);
          if (conflicts.length > 0) {
            await sock.sendMessage(msg.key.remoteJid, {
              text: `❌ Já tenho um compromisso nesse horário:

📅 ${conflicts[0].summary}
🕐 ${conflicts[0].start.toLocaleString('pt-BR')}

Pode escolher outro horário?`
            });
            return;
          }

          // Criar evento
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

🔗 Google Meet: ${event.meetLink || 'Link será enviado por email'}
📆 Ver no calendário: ${event.htmlLink}

⏰ Você receberá lembretes 1h e 30min antes.`
          });

          console.log('✅ Evento criado:', event.id);
        }
      } catch (error: any) {
        console.error('❌ Erro ao criar evento:', error);
        await sock.sendMessage(msg.key.remoteJid, {
          text: 'Desculpe, ocorreu um erro ao agendar. Tente novamente ou entre em contato diretamente.'
        });
      }
      
      return; // Não processar com Gemini normal
    }
```

### Passo 4: Adicionar Comando !agenda

Adicione junto com os outros comandos (após !clearchat):

```typescript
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
```

---

## 🧪 Como Testar

1. **Compile:**
   ```bash
   npm run build
   ```

2. **Inicie o bot:**
   ```bash
   npm run dev
   ```

3. **Envie pelo WhatsApp:**
   ```
   "Quero agendar uma reunião amanhã às 14h"
   ```

4. **Bot deve:**
   - Detectar pedido de agendamento
   - Extrair data/hora com Gemini
   - Criar evento no Google Calendar
   - Enviar confirmação com link do Meet

5. **Teste comando:**
   ```
   !agenda
   ```

---

## 📝 Resumo

Você precisa:
1. ✅ Adicionar imports
2. ✅ Inicializar calendarClient
3. ✅ Adicionar código de detecção
4. ✅ Adicionar comando !agenda
5. ✅ Compilar e testar

**Quer que eu crie um arquivo completo com todas as mudanças para você copiar e colar?**
