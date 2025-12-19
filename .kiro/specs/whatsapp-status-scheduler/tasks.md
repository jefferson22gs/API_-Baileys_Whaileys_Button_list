# Implementation Plan - WhatsApp Status Scheduler

- [x] 1. Criar estrutura de diretórios e configuração


  - Criar diretório `config/` na raiz do projeto
  - Criar arquivo `config/status-scheduler.json` com configurações padrão
  - Criar diretório `media/status/` para armazenar fotos/vídeos
  - Criar diretório `data/` para histórico e estado da fila
  - Criar arquivo `media/status/captions.json` para legendas personalizadas
  - Adicionar `data/` ao `.gitignore` (histórico não deve ser versionado)
  - _Requirements: 7.1, 7.2, 7.3_



- [ ] 2. Implementar Config Loader
  - Criar módulo `src/modules/status-scheduler/configLoader.ts`
  - Implementar classe `ConfigLoader` com método `loadConfig()`
  - Implementar validação de configurações com valores padrão
  - Adicionar tratamento de erro para arquivo não encontrado
  - Implementar método `reloadConfig()` para hot-reload


  - Criar interface TypeScript `StatusConfig` com todas as opções
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [ ] 3. Implementar Queue Manager
  - Criar módulo `src/modules/status-scheduler/queueManager.ts`
  - Implementar classe `QueueManager` com gerenciamento de fila
  - Implementar método `addToQueue()` para adicionar mídia
  - Implementar método `getNext()` com suporte a ordem (sequential, random, byDate)


  - Implementar método `markAsPosted()` para registrar postagens
  - Implementar persistência de estado em `data/queue-state.json`
  - Implementar carregamento e salvamento de histórico em `data/post-history.json`
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 8.4_

- [ ] 4. Implementar Local Folder Provider
  - Criar módulo `src/modules/status-scheduler/providers/localFolder.ts`
  - Implementar classe `LocalFolderProvider` para escanear pastas


  - Implementar método `scanFolders()` que retorna lista de MediaItem
  - Implementar validação de formatos suportados (jpg, png, gif, webp, mp4, mov)
  - Implementar validação de tamanho máximo (16MB para WhatsApp)
  - Implementar file watcher para detectar novos arquivos automaticamente
  - Gerar UUID único para cada MediaItem
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 5. Implementar Caption Manager


  - Criar módulo `src/modules/status-scheduler/captionManager.ts`
  - Implementar classe `CaptionManager` para gerenciar legendas
  - Implementar método `getCaption()` que retorna legenda para mídia
  - Implementar carregamento de `captions.json` com legendas personalizadas
  - Implementar substituição de variáveis ({date}, {time}, {filename}, {day})
  - Implementar fallback para legenda padrão quando não há personalizada
  - Validar tamanho máximo de legenda conforme limites do WhatsApp
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_



- [ ] 6. Implementar Status Poster
  - Criar módulo `src/modules/status-scheduler/statusPoster.ts`
  - Implementar classe `StatusPoster` para postar no status
  - Implementar método `postToStatus()` usando `sock.sendMessage('status@broadcast')`
  - Implementar suporte para imagens (image) e vídeos (video)
  - Implementar retry logic com máximo 3 tentativas e delay de 30s
  - Implementar logging detalhado de sucesso/falha
  - Adicionar validação de arquivo antes de postar


  - _Requirements: 8.1, 8.2, 8.3_

- [ ] 7. Implementar Scheduler Engine
  - Criar módulo `src/modules/status-scheduler/schedulerEngine.ts`
  - Instalar dependência `node-cron` com `npm install node-cron @types/node-cron`
  - Implementar classe `SchedulerEngine` com controle de agendamento
  - Implementar método `start()` que cria cron jobs baseado em configuração
  - Implementar validação de horários e dias da semana


  - Implementar controle de intervalo mínimo entre postagens
  - Implementar métodos `pause()` e `resume()` para controle manual
  - Implementar método `postNow()` para postagem imediata
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [ ] 8. Integrar Status Scheduler no bot principal
  - Importar módulos do Status Scheduler em `src/index.ts`
  - Instanciar `ConfigLoader` e carregar configurações na inicialização

  - Instanciar `QueueManager`, `LocalFolderProvider`, `CaptionManager`
  - Instanciar `StatusPoster` passando socket do WhatsApp
  - Instanciar `SchedulerEngine` e iniciar agendamento
  - Escanear pastas e popular fila inicial
  - Adicionar logs de inicialização do Status Scheduler
  - _Requirements: 1.1, 1.2, 3.1_

- [x] 9. Implementar comandos de controle


  - Adicionar comando `!statusnext` em `handleMessage()` para postar próxima foto
  - Adicionar comando `!statusqueue` para mostrar tamanho da fila
  - Adicionar comando `!statuspause` para pausar postagens automáticas
  - Adicionar comando `!statusresume` para retomar postagens
  - Adicionar comando `!statusreset` para resetar fila e histórico
  - Adicionar comando `!statusinfo` para mostrar próximo horário agendado
  - Implementar respostas informativas para cada comando



  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [ ] 10. Implementar tratamento de erros e notificações
  - Adicionar try-catch em todas as operações críticas
  - Implementar notificação ao usuário quando postagem falha após 3 tentativas
  - Implementar log de erros em arquivo `data/errors.log`
  - Adicionar validação de conexão do bot antes de postar
  - Implementar recuperação de estado após reinicialização do bot
  - Adicionar health check do scheduler a cada 5 minutos
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [ ] 11. Criar documentação e exemplos
  - Atualizar README.md com seção sobre Status Scheduler
  - Documentar estrutura do `config/status-scheduler.json`
  - Criar arquivo `media/status/README.md` explicando como adicionar fotos
  - Documentar formato do `captions.json` com exemplos
  - Criar exemplo de configuração para diferentes cenários
  - Documentar todos os comandos disponíveis
  - _Requirements: 7.5_

- [ ] 12. Testar funcionalidade completa
  - Adicionar 3-5 fotos de teste em `media/status/`
  - Configurar horários de teste no `config/status-scheduler.json`
  - Iniciar bot e verificar que fila é populada corretamente
  - Testar comando `!statusnext` para postar imediatamente
  - Testar comando `!statusqueue` para ver tamanho da fila
  - Aguardar horário agendado e verificar postagem automática
  - Verificar status no WhatsApp para confirmar postagem
  - Testar comandos `!statuspause` e `!statusresume`
  - Testar `!statusreset` e verificar que fila é limpa
  - Verificar logs e histórico em `data/post-history.json`
  - Testar com vídeo (mp4) além de fotos
  - Testar legendas personalizadas via `captions.json`
  - _Requirements: 1.1, 1.2, 1.3, 3.1, 3.2, 4.1, 5.1, 6.1, 6.2, 6.3, 6.4, 6.5_
