# Implementation Plan - Google Calendar Integration

- [x] 1. Setup Google Calendar API e OAuth2



  - Criar projeto no Google Cloud Console
  - Habilitar Google Calendar API
  - Criar credenciais OAuth 2.0 (Desktop app)
  - Baixar arquivo de credenciais JSON
  - Adicionar ao `.gitignore` para não versionar
  - Criar arquivo `config/google-calendar.json` com configurações
  - Documentar processo de setup no README


  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [ ] 2. Implementar Google Calendar Client
  - Instalar dependência `googleapis` com `npm install googleapis`
  - Criar módulo `src/modules/calendar/googleCalendarClient.ts`
  - Implementar classe `GoogleCalendarClient`
  - Implementar autenticação OAuth2 com refresh token
  - Implementar método `createEvent()` para criar eventos
  - Implementar método `listEvents()` para listar eventos
  - Implementar método `deleteEvent()` para cancelar eventos
  - Implementar método `updateEvent()` para reagendar
  - Implementar método `checkConflicts()` para verificar disponibilidade
  - Adicionar suporte a Google Meet (conferenceData)
  - Implementar tratamento de erros da API
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 4.2, 6.1, 6.2, 6.3_

- [ ] 3. Criar script de autenticação inicial
  - Criar script `scripts/auth-google.ts` para primeira autenticação
  - Implementar fluxo OAuth2 com URL de autorização
  - Salvar tokens em `config/google-token.json`
  - Adicionar comando `npm run auth:google` no package.json
  - Testar fluxo completo de autenticação
  - Documentar processo no README
  - _Requirements: 2.1, 2.2, 2.3_

- [ ] 4. Implementar Date/Time Extractor com Gemini
  - Criar módulo `src/modules/calendar/dateTimeExtractor.ts`
  - Implementar classe `DateTimeExtractor`
  - Criar prompt específico para Gemini extrair datas
  - Implementar parsing de formatos naturais ("amanhã", "próxima segunda")
  - Implementar cálculo de datas relativas
  - Implementar validação de datas (não permitir passado)
  - Implementar detecção de ambiguidade
  - Adicionar suporte a diferentes formatos de hora (14h, 14:00, 2pm)
  - Testar com diversos exemplos de entrada
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [ ] 5. Implementar Intent Detector
  - Criar módulo `src/modules/calendar/intentDetector.ts`
  - Implementar classe `IntentDetector`
  - Criar prompt para Gemini detectar intenção de agendamento
  - Implementar detecção de palavras-chave (agendar, marcar, reunião)
  - Implementar extração de detalhes (assunto, duração)
  - Retornar nível de confiança da detecção
  - Testar com mensagens variadas
  - _Requirements: 1.1, 1.2_

- [ ] 6. Implementar Booking Manager
  - Criar módulo `src/modules/calendar/bookingManager.ts`
  - Implementar classe `BookingManager`
  - Implementar criação de sessão de agendamento
  - Implementar fluxo de confirmação com cliente
  - Implementar verificação de conflitos antes de criar evento
  - Implementar timeout de sessão (10 minutos)
  - Implementar persistência de sessões em `data/booking-sessions.json`
  - Implementar lógica de horário comercial
  - Implementar buffer entre reuniões (15 minutos)
  - _Requirements: 1.3, 1.4, 7.1, 7.2, 7.3, 7.4, 7.5_

- [ ] 7. Integrar com fluxo de mensagens do bot
  - Modificar `handleMessage()` em `src/index.ts`
  - Adicionar detecção de intenção de agendamento
  - Implementar fluxo de conversa para agendamento
  - Adicionar estados de conversa (aguardando_confirmacao, aguardando_data, etc)
  - Implementar mensagens de confirmação formatadas
  - Adicionar links do Google Meet e Calendar nas respostas
  - Testar fluxo completo de agendamento
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 4.1, 4.2, 4.3, 4.4_

- [ ] 8. Implementar comandos de gerenciamento
  - Adicionar comando `!agenda` para listar eventos do dia
  - Adicionar comando `!proximas` para listar próximos 5 eventos
  - Adicionar comando `!disponivel [data]` para ver horários livres
  - Adicionar comando `!cancelar [id]` para cancelar evento
  - Adicionar comando `!reagendar [id] [nova_data]` para reagendar
  - Formatar respostas de forma clara e organizada
  - Adicionar emojis para melhor visualização
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [ ] 9. Implementar sistema de notificações
  - Criar módulo `src/modules/calendar/notificationManager.ts`
  - Implementar notificação ao criar evento (para Jefferson)
  - Implementar notificação ao cancelar evento
  - Implementar lembretes automáticos (1 hora e 30 min antes)
  - Usar node-cron para agendar lembretes
  - Implementar verificação periódica de eventos próximos
  - Permitir configurar número para receber notificações
  - _Requirements: 4.4, 8.1, 8.2, 8.3, 8.4, 8.5_

- [ ] 10. Implementar contexto de conversa
  - Criar módulo `src/modules/calendar/conversationContext.ts`
  - Implementar armazenamento de contexto por cliente
  - Implementar reutilização de informações ("mesma hora", "mesmo assunto")
  - Implementar correção de informações durante conversa
  - Implementar limpeza de contexto após criar evento
  - Implementar timeout de contexto (10 minutos)
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [ ] 11. Implementar logs e auditoria
  - Criar módulo `src/modules/calendar/auditLogger.ts`
  - Implementar log de todas solicitações de agendamento
  - Implementar log de eventos criados/cancelados/reagendados
  - Implementar log de erros da Google Calendar API
  - Salvar logs em `data/calendar-audit.log`
  - Implementar rotação de logs (máximo 7 dias)
  - Incluir timestamp, cliente ID e evento ID em todos logs
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

- [ ] 12. Atualizar configurações e documentação
  - Atualizar `config/google-calendar.json` com todas opções
  - Adicionar variáveis de ambiente no `.env`
  - Atualizar README.md com seção de Google Calendar
  - Documentar processo de setup do Google Cloud
  - Documentar comandos disponíveis
  - Criar guia de troubleshooting
  - Adicionar exemplos de uso
  - _Requirements: 2.5, 7.4, 7.5_

- [ ] 13. Testar integração completa
  - Testar autenticação OAuth2
  - Testar criação de evento via conversa natural
  - Testar extração de diferentes formatos de data/hora
  - Testar detecção de conflitos
  - Testar Google Meet link funciona
  - Testar comandos (!agenda, !cancelar, !reagendar)
  - Testar notificações e lembretes
  - Testar com múltiplos clientes simultaneamente
  - Verificar eventos no Google Calendar web
  - Testar reagendamento e cancelamento
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 3.1, 3.2, 3.3, 4.1, 4.2, 5.1, 5.2, 6.1, 7.1, 8.1_

- [ ] 14. Otimizações e melhorias
  - Implementar cache de disponibilidade (5 minutos)
  - Implementar retry com backoff exponencial para API
  - Adicionar timeout de 10 segundos para chamadas API
  - Otimizar queries ao Google Calendar
  - Implementar rate limiting para evitar exceder quota
  - Adicionar métricas de uso (total agendamentos, taxa sucesso)
  - Melhorar mensagens de erro para usuário
  - _Requirements: 7.1, 7.2, 7.3_
