# Implementation Plan

- [x] 1. Criar infraestrutura de System Prompt


  - Criar diretório `prompts/` na raiz do projeto
  - Criar arquivo `prompts/jefferson.txt` com o prompt completo fornecido pelo usuário
  - Criar módulo `src/prompts/promptManager.ts` com classe `PromptManager`
  - Implementar método `loadPrompt()` que lê o arquivo e retorna o conteúdo
  - Implementar método `getPrompt()` que retorna prompt em cache
  - Adicionar tratamento de erro com fallback prompt
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_



- [ ] 2. Modificar processamento do Gemini para incluir System Prompt
  - Modificar função `processWithGemini()` em `src/index.ts` para aceitar parâmetro `systemPrompt`
  - Implementar lógica de injeção do system prompt como primeira mensagem do histórico
  - Garantir que system prompt tem role 'user' e resposta inicial tem role 'model'
  - Ajustar limite de histórico de 20 para 15 mensagens para compensar tokens do prompt

  - Manter lógica existente de retry e error handling
  - _Requirements: 1.1, 1.2, 2.4, 3.2_

- [ ] 3. Integrar PromptManager no fluxo principal
  - Importar `PromptManager` no `src/index.ts`
  - Instanciar `PromptManager` na inicialização do bot (junto com Gemini)
  - Carregar system prompt uma vez no startup

  - Passar system prompt para `processWithGemini()` em cada chamada
  - Adicionar logs de sucesso/erro no carregamento do prompt
  - _Requirements: 2.1, 2.2, 2.3_

- [ ] 4. Atualizar gerenciamento de histórico de chat
  - Modificar função `loadChatHistory()` para sempre incluir system prompt no início
  - Criar função auxiliar `injectSystemPrompt()` que adiciona prompt + resposta inicial

  - Garantir que histórico salvo não inclui system prompt (apenas mensagens do usuário)
  - System prompt deve ser injetado dinamicamente ao carregar histórico
  - Testar que !clearchat limpa histórico mas próxima mensagem tem system prompt
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [ ] 5. Adicionar validações e melhorias de segurança
  - Validar que arquivo `prompts/jefferson.txt` existe antes de iniciar bot


  - Implementar fallback prompt caso arquivo não exista
  - Adicionar validação de tamanho do prompt (máximo 4000 tokens)
  - Sanitizar conteúdo do prompt para remover caracteres especiais problemáticos
  - Adicionar log de warning se prompt for muito grande
  - _Requirements: 2.5, 6.4_




- [ ] 6. Atualizar .gitignore e documentação
  - Verificar que `prompts/` NÃO está no .gitignore (deve ser versionado)
  - Confirmar que `chat_history/` e `auth/` estão no .gitignore
  - Atualizar README.md com instruções sobre edição do prompt
  - Adicionar seção explicando como personalizar o comportamento do bot
  - Documentar estrutura do arquivo jefferson.txt
  - _Requirements: 2.3, 2.5_




- [ ] 7. Testar integração completa
  - Iniciar bot e verificar que system prompt é carregado com sucesso
  - Enviar mensagem simples e verificar se resposta é como Jefferson Santos
  - Perguntar sobre serviços e verificar menção a "Código" e "Base"
  - Perguntar sobre experiência técnica e verificar menção a COBRECOM, Protheus, etc.
  - Testar comando !clearchat e verificar que próxima conversa mantém personalidade
  - Testar com dois usuários diferentes simultaneamente (contextos separados)
  - Verificar logs para confirmar que system prompt está sendo injetado
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 3.1, 3.2, 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.3, 5.4, 5.5_

- [ ] 8. Ajustar e refinar o prompt baseado em testes
  - Analisar respostas do bot durante testes
  - Identificar casos onde resposta não está alinhada com persona Jefferson
  - Editar `prompts/jefferson.txt` para melhorar comportamento
  - Reiniciar bot e testar novamente
  - Iterar até comportamento estar consistente e profissional
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 4.5, 5.5, 7.1, 7.2, 7.3, 7.4, 7.5_
