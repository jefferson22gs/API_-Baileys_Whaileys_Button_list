# Requirements Document - Google Calendar Integration

## Introduction

Este documento define os requisitos para implementar integração com Google Calendar no bot WhatsApp. O sistema permitirá que clientes agendem reuniões automaticamente através de conversa natural, com o bot criando eventos no Google Calendar e enviando confirmações.

## Glossary

- **Bot**: O sistema automatizado de WhatsApp que processa mensagens
- **Google Calendar API**: Interface do Google para gerenciar calendários
- **OAuth2**: Protocolo de autenticação usado pelo Google
- **Event**: Evento/compromisso no calendário
- **Google Meet**: Serviço de videoconferência do Google
- **NLP (Natural Language Processing)**: Processamento de linguagem natural para extrair datas
- **Gemini AI**: IA usada para interpretar solicitações de agendamento
- **Service Account**: Conta de serviço do Google para autenticação automática

## Requirements

### Requirement 1

**User Story:** Como cliente, eu quero agendar reuniões através de conversa natural no WhatsApp, para que o processo seja simples e rápido

#### Acceptance Criteria

1. WHEN THE cliente menciona agendamento na conversa, THE Bot SHALL detectar a intenção de agendar
2. WHEN THE Bot detecta solicitação de agendamento, THE Bot SHALL extrair data, hora e assunto usando Gemini AI
3. WHEN THE informações são extraídas, THE Bot SHALL confirmar detalhes com o cliente antes de criar evento
4. WHEN THE cliente confirma, THE Bot SHALL criar evento no Google Calendar
5. THE Bot SHALL enviar confirmação com detalhes do agendamento e link do Google Meet

### Requirement 2

**User Story:** Como desenvolvedor, eu quero configurar autenticação com Google Calendar via OAuth2, para que o bot tenha acesso seguro ao calendário

#### Acceptance Criteria

1. THE Bot SHALL usar OAuth2 para autenticar com Google Calendar API
2. THE Bot SHALL armazenar credenciais de forma segura em arquivo criptografado
3. WHEN THE token expira, THE Bot SHALL renovar automaticamente usando refresh token
4. THE Bot SHALL permitir configuração de múltiplas contas do Google Calendar
5. THE Bot SHALL validar permissões necessárias na inicialização

### Requirement 3

**User Story:** Como Jefferson, eu quero que o bot extraia automaticamente data e hora das mensagens, para que não precise de formato específico

#### Acceptance Criteria

1. WHEN THE cliente diz "amanhã às 14h", THE Bot SHALL calcular data correta
2. WHEN THE cliente diz "próxima segunda às 10h", THE Bot SHALL identificar data correta
3. WHEN THE cliente diz "dia 25 às 15h30", THE Bot SHALL extrair data e hora
4. THE Bot SHALL suportar formatos variados (14h, 14:00, 2pm, duas da tarde)
5. WHEN THE data/hora é ambígua, THE Bot SHALL pedir clarificação ao cliente

### Requirement 4

**User Story:** Como cliente, eu quero receber confirmação detalhada do agendamento, para que eu tenha todas as informações necessárias

#### Acceptance Criteria

1. WHEN THE evento é criado, THE Bot SHALL enviar mensagem com data, hora e assunto
2. THE Bot SHALL incluir link do Google Meet no evento
3. THE Bot SHALL enviar link do evento do Google Calendar
4. THE Bot SHALL informar que lembrete será enviado 30 minutos antes
5. THE Bot SHALL permitir que cliente cancele ou reagende através de comandos

### Requirement 5

**User Story:** Como Jefferson, eu quero comandos para gerenciar agenda, para que eu possa ver e controlar compromissos facilmente

#### Acceptance Criteria

1. WHEN THE usuário envia !agenda, THE Bot SHALL listar próximos eventos do dia
2. WHEN THE usuário envia !proximas, THE Bot SHALL listar próximos 5 eventos
3. WHEN THE usuário envia !cancelar [id], THE Bot SHALL cancelar evento específico
4. WHEN THE usuário envia !disponivel [data], THE Bot SHALL mostrar horários livres
5. WHEN THE usuário envia !reagendar [id] [nova_data], THE Bot SHALL reagendar evento

### Requirement 6

**User Story:** Como cliente, eu quero que o bot crie eventos com Google Meet automaticamente, para que eu tenha link de videoconferência pronto

#### Acceptance Criteria

1. THE Bot SHALL criar link do Google Meet para todos os eventos
2. THE Bot SHALL incluir link do Meet na descrição do evento
3. THE Bot SHALL enviar link do Meet na confirmação ao cliente
4. WHEN THE evento é criado, THE Bot SHALL configurar Meet com sala de espera
5. THE Bot SHALL permitir desabilitar Google Meet via configuração

### Requirement 7

**User Story:** Como desenvolvedor, eu quero que o bot detecte conflitos de horário, para evitar agendamentos duplicados

#### Acceptance Criteria

1. WHEN THE cliente solicita horário, THE Bot SHALL verificar disponibilidade no calendário
2. WHEN THE horário está ocupado, THE Bot SHALL informar conflito e sugerir alternativas
3. THE Bot SHALL considerar buffer de 15 minutos entre reuniões
4. THE Bot SHALL permitir configurar horário comercial (ex: 9h-18h)
5. THE Bot SHALL respeitar finais de semana e feriados configurados

### Requirement 8

**User Story:** Como Jefferson, eu quero receber notificações de novos agendamentos, para que eu esteja sempre informado

#### Acceptance Criteria

1. WHEN THE evento é criado, THE Bot SHALL enviar notificação para número configurado
2. THE Bot SHALL incluir nome do cliente, data, hora e assunto na notificação
3. WHEN THE cliente cancela, THE Bot SHALL notificar sobre cancelamento
4. THE Bot SHALL enviar lembrete 1 hora antes de cada reunião
5. THE Bot SHALL permitir configurar preferências de notificação

### Requirement 9

**User Story:** Como cliente, eu quero que o bot entenda contexto da conversa, para agendar sem precisar repetir informações

#### Acceptance Criteria

1. WHEN THE cliente menciona "mesma hora de ontem", THE Bot SHALL usar horário anterior
2. WHEN THE cliente diz "mesmo assunto", THE Bot SHALL reutilizar assunto anterior
3. THE Bot SHALL manter contexto de agendamento durante conversa
4. WHEN THE cliente corrige informação, THE Bot SHALL atualizar dados antes de criar evento
5. THE Bot SHALL limpar contexto após criar evento ou após 10 minutos de inatividade

### Requirement 10

**User Story:** Como desenvolvedor, eu quero logs detalhados de agendamentos, para auditoria e troubleshooting

#### Acceptance Criteria

1. THE Bot SHALL registrar todas as solicitações de agendamento com timestamp
2. THE Bot SHALL registrar eventos criados, cancelados e reagendados
3. THE Bot SHALL registrar erros de API do Google Calendar
4. THE Bot SHALL salvar logs em arquivo rotativo (máximo 7 dias)
5. THE Bot SHALL incluir ID do cliente e ID do evento em todos os logs
