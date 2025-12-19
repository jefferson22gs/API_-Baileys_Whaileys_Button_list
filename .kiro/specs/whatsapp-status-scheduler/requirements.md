# Requirements Document

## Introduction

Este documento define os requisitos para implementar um sistema de postagem automática de fotos no status do WhatsApp. O sistema deve monitorar pastas locais e/ou Google Drive, e postar fotos automaticamente em horários programados.

## Glossary

- **Bot**: O sistema automatizado de WhatsApp que gerencia postagens
- **Status do WhatsApp**: Stories/Status que ficam visíveis por 24 horas
- **Scheduler**: Agendador que executa tarefas em horários específicos
- **Google Drive API**: Interface para acessar arquivos no Google Drive
- **Pasta Monitorada**: Diretório local ou remoto contendo fotos para postagem
- **Fila de Postagem**: Lista de fotos aguardando para serem postadas
- **Horário Programado**: Momento específico configurado para postar foto

## Requirements

### Requirement 1

**User Story:** Como usuário, eu quero configurar pastas locais para monitoramento, para que o bot poste automaticamente fotos dessas pastas no status

#### Acceptance Criteria

1. THE Bot SHALL permitir configuração de múltiplas pastas locais para monitoramento
2. WHEN THE Bot inicia, THE Bot SHALL escanear todas as pastas configuradas e listar fotos disponíveis
3. THE Bot SHALL suportar formatos de imagem comuns (JPG, JPEG, PNG, GIF, WEBP)
4. WHEN THE Bot detecta novas fotos na pasta, THE Bot SHALL adicioná-las automaticamente à fila de postagem
5. THE Bot SHALL ignorar arquivos que não são imagens válidas

### Requirement 2

**User Story:** Como usuário, eu quero integrar com Google Drive, para que o bot poste fotos armazenadas na nuvem

#### Acceptance Criteria

1. THE Bot SHALL permitir autenticação com Google Drive via OAuth2
2. WHEN THE usuário autoriza acesso, THE Bot SHALL salvar credenciais de forma segura
3. THE Bot SHALL permitir configuração de pastas específicas do Google Drive para monitoramento
4. WHEN THE Bot sincroniza com Google Drive, THE Bot SHALL baixar fotos temporariamente para postagem
5. THE Bot SHALL limpar fotos temporárias após postagem bem-sucedida

### Requirement 3

**User Story:** Como usuário, eu quero configurar horários de postagem, para que fotos sejam postadas automaticamente em momentos específicos

#### Acceptance Criteria

1. THE Bot SHALL permitir configuração de múltiplos horários de postagem por dia
2. WHEN THE horário programado é atingido, THE Bot SHALL postar próxima foto da fila automaticamente
3. THE Bot SHALL suportar configuração de dias da semana específicos para postagem
4. THE Bot SHALL permitir configuração de intervalo mínimo entre postagens
5. THE Bot SHALL registrar log de todas as postagens realizadas com timestamp

### Requirement 4

**User Story:** Como usuário, eu quero que o bot gerencie a fila de fotos inteligentemente, para que não haja repetições desnecessárias

#### Acceptance Criteria

1. THE Bot SHALL manter registro de fotos já postadas para evitar duplicação
2. WHEN THE fila de fotos esgota, THE Bot SHALL reiniciar do início ou parar conforme configuração
3. THE Bot SHALL permitir configuração de ordem de postagem (sequencial, aleatória, por data)
4. WHEN THE foto é postada com sucesso, THE Bot SHALL marcá-la como postada no histórico
5. THE Bot SHALL permitir reset manual da fila de postagens

### Requirement 5

**User Story:** Como usuário, eu quero adicionar legendas às fotos, para que as postagens tenham contexto

#### Acceptance Criteria

1. THE Bot SHALL permitir configuração de legenda padrão para todas as fotos
2. THE Bot SHALL suportar legendas personalizadas por foto via arquivo de metadados
3. WHEN THE foto tem legenda personalizada, THE Bot SHALL usar essa legenda ao invés da padrão
4. THE Bot SHALL suportar variáveis dinâmicas na legenda (data, hora, nome do arquivo)
5. THE Bot SHALL limitar tamanho da legenda conforme limites do WhatsApp

### Requirement 6

**User Story:** Como usuário, eu quero comandos para gerenciar o sistema de postagens, para que eu tenha controle total

#### Acceptance Criteria

1. WHEN THE usuário envia !statusnext, THE Bot SHALL postar próxima foto da fila imediatamente
2. WHEN THE usuário envia !statusqueue, THE Bot SHALL mostrar quantidade de fotos na fila
3. WHEN THE usuário envia !statuspause, THE Bot SHALL pausar postagens automáticas
4. WHEN THE usuário envia !statusresume, THE Bot SHALL retomar postagens automáticas
5. WHEN THE usuário envia !statusreset, THE Bot SHALL resetar fila e histórico de postagens

### Requirement 7

**User Story:** Como usuário, eu quero configurar o sistema via arquivo, para que seja fácil ajustar comportamento

#### Acceptance Criteria

1. THE Bot SHALL carregar configurações de arquivo JSON ou YAML
2. THE Bot SHALL validar configurações na inicialização e reportar erros
3. WHEN THE configuração é inválida, THE Bot SHALL usar valores padrão e alertar usuário
4. THE Bot SHALL permitir hot-reload de configurações sem reiniciar bot
5. THE Bot SHALL documentar todas as opções de configuração disponíveis

### Requirement 8

**User Story:** Como usuário, eu quero que o sistema seja resiliente a erros, para que postagens não sejam perdidas

#### Acceptance Criteria

1. WHEN THE postagem falha, THE Bot SHALL tentar novamente até 3 vezes
2. WHEN THE todas as tentativas falham, THE Bot SHALL registrar erro e pular para próxima foto
3. THE Bot SHALL continuar funcionando mesmo se Google Drive estiver indisponível
4. WHEN THE Bot reinicia, THE Bot SHALL recuperar estado da fila de postagens
5. THE Bot SHALL notificar usuário sobre erros críticos via mensagem WhatsApp

### Requirement 9

**User Story:** Como desenvolvedor, eu quero que o sistema seja modular, para que seja fácil adicionar novas fontes de fotos

#### Acceptance Criteria

1. THE Bot SHALL ter arquitetura de plugins para fontes de fotos
2. THE Bot SHALL suportar adição de novas fontes sem modificar código core
3. THE Bot SHALL ter interface clara para implementação de novos providers
4. THE Bot SHALL permitir habilitar/desabilitar fontes individualmente
5. THE Bot SHALL documentar como criar novos providers de fotos
