# Design Document - Google Calendar Integration

## Overview

Sistema de agendamento automático integrado ao Google Calendar. O bot detecta solicitações de agendamento em conversa natural, extrai informações usando Gemini AI, verifica disponibilidade e cria eventos automaticamente com Google Meet.

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    WhatsApp Bot                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │         Calendar Integration Module               │  │
│  │  ┌────────────────┐  ┌────────────────┐          │  │
│  │  │  Intent        │  │  Date/Time     │          │  │
│  │  │  Detector      │  │  Extractor     │          │  │
│  │  │  (Gemini AI)   │  │  (Gemini AI)   │          │  │
│  │  └────────┬───────┘  └────────┬───────┘          │  │
│  │           │                    │                   │  │
│  │  ┌────────▼────────────────────▼───────┐          │  │
│  │  │      Booking Manager                │          │  │
│  │  │  - Validate data                    │          │  │
│  │  │  - Check conflicts                  │          │  │
│  │  │  - Confirm with user                │          │  │
│  │  └────────┬────────────────────────────┘          │  │
│  │           │                                        │  │
│  │  ┌────────▼────────────────────────────┐          │  │
│  │  │      Google Calendar Client         │          │  │
│  │  │  - OAuth2 authentication            │          │  │
│  │  │  - Create/Update/Delete events      │          │  │
│  │  │  - Check availability               │          │  │
│  │  │  - Add Google Meet links            │          │  │
│  │  └─────────────────────────────────────┘          │  │
│  └──────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
         │                           │
         ▼                           ▼
┌─────────────────┐         ┌─────────────────┐
│  Gemini AI      │         │ Google Calendar │
│  - NLP          │         │  API            │
│  - Date parsing │         │  - Events       │
└─────────────────┘         │  - Meet links   │
                            └─────────────────┘
```

## Components and Interfaces

### 1. Intent Detector

**Responsabilidade**: Detectar quando cliente quer agendar reunião

**Interface**:
```typescript
interface IntentDetector {
  detectBookingIntent(message: string): Promise<BookingIntent | null>;
  extractBookingDetails(message: string, context: ConversationContext): Promise<BookingDetails>;
}

interface BookingIntent {
  type: 'schedule' | 'cancel' | 'reschedule' | 'check_availability';
  confidence: number; // 0-1
}

interface BookingDetails {
  date?: Date;
  time?: string;
  duration?: number; // minutos
  subject?: string;
  attendees?: string[];
  confidence: number;
}
```

**Implementação**: Usar Gemini AI com prompt específico para detectar intenções

### 2. Date/Time Extractor

**Responsabilidade**: Extrair e normalizar datas/horas de texto natural

**Interface**:
```typescript
interface DateTimeExtractor {
  extractDateTime(text: string, referenceDate: Date): Promise<ExtractedDateTime>;
  validateDateTime(dateTime: ExtractedDateTime): boolean;
  suggestAlternatives(dateTime: ExtractedDateTime): ExtractedDateTime[];
}

interface ExtractedDateTime {
  date: Date;
  time: string; // HH:MM
  isAmbiguous: boolean;
  alternatives?: Date[];
  confidence: number;
}
```

**Exemplos de Parsing**:
- "amanhã às 14h" → Date(tomorrow, 14:00)
- "próxima segunda 10h" → Date(next_monday, 10:00)
- "dia 25 às 15h30" → Date(current_month/25, 15:30)
- "daqui a 2 horas" → Date(now + 2h)

### 3. Booking Manager

**Responsabilidade**: Orquestrar processo de agendamento

**Interface**:
```typescript
interface BookingManager {
  startBooking(clientId: string, details: BookingDetails): Promise<BookingSession>;
  confirmBooking(sessionId: string): Promise<CalendarEvent>;
  cancelBooking(eventId: string): Promise<boolean>;
  rescheduleBooking(eventId: string, newDateTime: Date): Promise<CalendarEvent>;
  checkAvailability(date: Date, duration: number): Promise<AvailabilitySlot[]>;
}

interface BookingSession {
  id: string;
  clientId: string;
  details: BookingDetails;
  status: 'pending' | 'confirmed' | 'cancelled';
  createdAt: Date;
  expiresAt: Date;
}

interface AvailabilitySlot {
  start: Date;
  end: Date;
  available: boolean;
}
```

### 4. Google Calendar Client

**Responsabilidade**: Interagir com Google Calendar API

**Interface**:
```typescript
interface GoogleCalendarClient {
  authenticate(): Promise<boolean>;
  createEvent(event: EventDetails): Promise<CalendarEvent>;
  updateEvent(eventId: string, updates: Partial<EventDetails>): Promise<CalendarEvent>;
  deleteEvent(eventId: string): Promise<boolean>;
  listEvents(startDate: Date, endDate: Date): Promise<CalendarEvent[]>;
  checkConflicts(dateTime: Date, duration: number): Promise<CalendarEvent[]>;
}

interface EventDetails {
  summary: string;
  description?: string;
  start: Date;
  end: Date;
  attendees?: string[];
  conferenceData?: {
    createRequest: {
      requestId: string;
      conferenceSolutionKey: { type: 'hangoutsMeet' };
    };
  };
  reminders?: {
    useDefault: boolean;
    overrides?: Array<{ method: string; minutes: number }>;
  };
}

interface CalendarEvent {
  id: string;
  summary: string;
  start: Date;
  end: Date;
  meetLink?: string;
  htmlLink: string;
  status: string;
}
```

## Data Models

### Booking Session
```typescript
interface BookingSession {
  id: string;
  clientId: string;
  clientName: string;
  details: {
    date: Date;
    time: string;
    duration: number;
    subject: string;
    notes?: string;
  };
  status: 'pending_confirmation' | 'confirmed' | 'cancelled' | 'expired';
  eventId?: string; // ID do evento no Google Calendar
  createdAt: Date;
  confirmedAt?: Date;
  expiresAt: Date;
}
```

### Calendar Event (Stored)
```typescript
interface StoredCalendarEvent {
  id: string;
  googleEventId: string;
  clientId: string;
  clientName: string;
  summary: string;
  start: Date;
  end: Date;
  meetLink: string;
  calendarLink: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  createdAt: Date;
  reminders: {
    sent1Hour: boolean;
    sent30Min: boolean;
  };
}
```

## Configuration

### Google Calendar Setup

**Arquivo**: `config/google-calendar.json`
```json
{
  "enabled": true,
  "calendarId": "primary",
  "oauth2": {
    "clientId": "your-client-id.apps.googleusercontent.com",
    "clientSecret": "your-client-secret",
    "redirectUri": "urn:ietf:wg:oauth:2.0:oob",
    "tokenPath": "config/google-token.json"
  },
  "defaultDuration": 60,
  "businessHours": {
    "start": "09:00",
    "end": "18:00",
    "daysOfWeek": [1, 2, 3, 4, 5]
  },
  "bufferMinutes": 15,
  "autoCreateMeet": true,
  "reminders": {
    "1hour": true,
    "30min": true
  },
  "notifications": {
    "ownerPhone": "5511986262240",
    "notifyOnCreate": true,
    "notifyOnCancel": true
  }
}
```

### Environment Variables
```env
GOOGLE_CALENDAR_ENABLED=true
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-secret
GOOGLE_CALENDAR_ID=primary
```

## Authentication Flow

### OAuth2 Setup (One-time)

1. **Criar Projeto no Google Cloud Console**
   - Ir para https://console.cloud.google.com
   - Criar novo projeto
   - Habilitar Google Calendar API

2. **Criar Credenciais OAuth2**
   - Credentials → Create Credentials → OAuth 2.0 Client ID
   - Application type: Desktop app
   - Download JSON

3. **Primeira Autenticação**
   ```bash
   npm run auth:google
   # Abrirá URL no navegador
   # Fazer login e autorizar
   # Copiar código e colar no terminal
   # Token salvo em config/google-token.json
   ```

4. **Refresh Automático**
   - Bot usa refresh token para renovar acesso
   - Não precisa reautenticar manualmente

## Conversation Flow

### Exemplo 1: Agendamento Simples

```
Cliente: "Quero agendar uma reunião amanhã às 14h"

Bot: (detecta intenção + extrai data/hora)
     "Perfeito! Vou agendar uma reunião para você.
      
      📅 Data: 23/11/2025 (Sábado)
      🕐 Horário: 14:00
      ⏱️ Duração: 1 hora
      📝 Assunto: Reunião com Jefferson Santos
      
      Confirma o agendamento?"

Cliente: "Sim"

Bot: (cria evento no Google Calendar)
     "✅ Reunião agendada com sucesso!
      
      📅 23/11/2025 às 14:00
      🔗 Google Meet: meet.google.com/abc-defg-hij
      📆 Adicionar ao calendário: calendar.google.com/event?eid=...
      
      ⏰ Você receberá lembretes:
      • 1 hora antes (13:00)
      • 30 minutos antes (13:30)
      
      Para cancelar, envie: !cancelar [código]"
```

### Exemplo 2: Conflito de Horário

```
Cliente: "Posso agendar para segunda às 10h?"

Bot: (verifica disponibilidade)
     "❌ Desculpe, já tenho um compromisso nesse horário.
      
      📅 Segunda-feira 25/11 às 10:00 está ocupado
      
      Horários disponíveis na segunda:
      • 09:00 - 10:00
      • 11:00 - 12:00
      • 14:00 - 18:00
      
      Qual horário prefere?"

Cliente: "11h está bom"

Bot: "✅ Perfeito! Agendando para segunda às 11:00..."
```

### Exemplo 3: Data Ambígua

```
Cliente: "Quero agendar para sexta"

Bot: "📅 Qual sexta-feira você prefere?
      
      1️⃣ Próxima sexta (29/11/2025)
      2️⃣ Sexta seguinte (06/12/2025)
      
      Responda com o número ou a data completa."

Cliente: "1"

Bot: "✅ Sexta 29/11. Que horas?"
```

## Error Handling

### Google API Errors

```typescript
try {
  await calendarClient.createEvent(eventDetails);
} catch (error) {
  if (error.code === 401) {
    // Token expirado - tentar refresh
    await calendarClient.refreshToken();
    return calendarClient.createEvent(eventDetails);
  }
  
  if (error.code === 403) {
    // Sem permissão
    console.error('Sem permissão para acessar calendário');
    return null;
  }
  
  if (error.code === 409) {
    // Conflito de horário
    const conflicts = await calendarClient.checkConflicts(start, duration);
    return { error: 'conflict', conflicts };
  }
  
  // Erro genérico
  console.error('Erro ao criar evento:', error);
  return null;
}
```

### User-Facing Errors

- **Data inválida**: "Desculpe, não entendi a data. Pode especificar? (ex: 25/11 às 14h)"
- **Horário passado**: "Essa data já passou. Quer agendar para outra data?"
- **Fora do horário comercial**: "Atendo de segunda a sexta, das 9h às 18h. Escolha outro horário?"
- **Conflito**: "Já tenho compromisso nesse horário. Veja horários disponíveis..."

## Testing Strategy

### Unit Tests

**Arquivo**: `src/__tests__/dateTimeExtractor.test.ts`
- ✅ Extrair "amanhã às 14h"
- ✅ Extrair "próxima segunda 10h"
- ✅ Extrair "dia 25 às 15h30"
- ✅ Detectar ambiguidade
- ✅ Validar datas passadas

**Arquivo**: `src/__tests__/googleCalendarClient.test.ts`
- ✅ Autenticar com OAuth2
- ✅ Criar evento
- ✅ Verificar conflitos
- ✅ Adicionar Google Meet
- ✅ Listar eventos

### Integration Tests

**Arquivo**: `src/__tests__/bookingFlow.test.ts`
- ✅ Fluxo completo de agendamento
- ✅ Confirmação e criação de evento
- ✅ Cancelamento de evento
- ✅ Reagendamento

### Manual Tests

1. ✅ Agendar reunião via conversa natural
2. ✅ Verificar evento criado no Google Calendar
3. ✅ Verificar link do Google Meet funciona
4. ✅ Testar comando !agenda
5. ✅ Testar cancelamento
6. ✅ Testar conflito de horário

## Implementation Plan

### Phase 1: Google Calendar Client
1. Setup OAuth2
2. Implementar autenticação
3. Criar/listar/deletar eventos
4. Adicionar Google Meet

### Phase 2: Date/Time Extraction
1. Integrar com Gemini para NLP
2. Parser de datas naturais
3. Validação e normalização
4. Tratamento de ambiguidades

### Phase 3: Booking Manager
1. Detectar intenção de agendamento
2. Fluxo de confirmação
3. Verificação de conflitos
4. Persistência de sessões

### Phase 4: Commands & Notifications
1. Comandos (!agenda, !cancelar, etc)
2. Notificações de agendamento
3. Lembretes automáticos
4. Logs de auditoria

## Security Considerations

### OAuth2 Tokens
- Armazenar em arquivo criptografado
- Não versionar no Git
- Usar variáveis de ambiente para secrets
- Refresh automático de tokens

### Data Privacy
- Não armazenar dados sensíveis em logs
- Criptografar informações de clientes
- Respeitar LGPD/GDPR

### Rate Limiting
- Respeitar limites da Google Calendar API
- Implementar retry com backoff exponencial
- Cache de disponibilidade

## Performance Considerations

### Caching
- Cache de disponibilidade (5 minutos)
- Cache de eventos do dia
- Invalidar cache após criar/deletar evento

### Async Operations
- Criar eventos de forma assíncrona
- Não bloquear conversa durante API calls
- Timeout de 10 segundos para API

## Future Enhancements

1. **Múltiplos Calendários**: Suportar vários calendários
2. **Integração com CRM**: Salvar leads automaticamente
3. **Analytics**: Dashboard de agendamentos
4. **Pagamento**: Integrar com Stripe para cobrar consultas
5. **Zoom Integration**: Alternativa ao Google Meet
6. **SMS Reminders**: Enviar SMS além de WhatsApp
