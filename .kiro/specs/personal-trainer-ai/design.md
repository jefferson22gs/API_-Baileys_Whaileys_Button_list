# Design Document

## Overview

Este documento descreve o design técnico para implementar a personalidade de Jefferson Santos no bot WhatsApp com Gemini AI. A solução permitirá que o bot responda como o fundador da Código-Base, mantendo consistência, contexto e profissionalismo em todas as interações.

## Architecture

### High-Level Architecture

```
┌─────────────────┐
│  WhatsApp User  │
└────────┬────────┘
         │ Mensagem
         ▼
┌─────────────────────────────────────┐
│     Bot WhatsApp (index.ts)         │
│  ┌───────────────────────────────┐  │
│  │  Message Handler              │  │
│  │  - Recebe mensagem            │  │
│  │  - Carrega system prompt      │  │
│  │  - Carrega histórico          │  │
│  └───────────┬───────────────────┘  │
│              │                       │
│  ┌───────────▼───────────────────┐  │
│  │  Gemini AI Processor          │  │
│  │  - Injeta system prompt       │  │
│  │  - Processa com contexto      │  │
│  │  - Gera resposta              │  │
│  └───────────┬───────────────────┘  │
│              │                       │
│  ┌───────────▼───────────────────┐  │
│  │  Response Handler             │  │
│  │  - Salva histórico            │  │
│  │  - Envia resposta             │  │
│  └───────────────────────────────┘  │
└─────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│     File System                     │
│  ┌─────────────────────────────┐   │
│  │  prompts/jefferson.txt      │   │
│  │  (System Prompt)            │   │
│  └─────────────────────────────┘   │
│  ┌─────────────────────────────┐   │
│  │  chat_history/              │   │
│  │  (Histórico por usuário)    │   │
│  └─────────────────────────────┘   │
└─────────────────────────────────────┘
```

### Component Interaction Flow

1. **Recebimento de Mensagem**: WhatsApp envia mensagem → Bot recebe via `handleMessage()`
2. **Carregamento de Contexto**: Bot carrega system prompt + histórico do usuário
3. **Processamento**: Gemini recebe system prompt + histórico + nova mensagem
4. **Resposta**: Gemini gera resposta → Bot salva no histórico → Envia para WhatsApp

## Components and Interfaces

### 1. System Prompt Manager

**Responsabilidade**: Gerenciar o carregamento e cache do system prompt

**Interface**:
```typescript
interface SystemPromptManager {
  loadPrompt(): string;
  getPrompt(): string;
  reloadPrompt(): void;
}
```

**Implementação**:
- Arquivo: `src/prompts/promptManager.ts`
- Carrega prompt de `prompts/jefferson.txt` na inicialização
- Mantém prompt em memória para performance
- Permite reload sem reiniciar bot (opcional)

### 2. Gemini Processor (Modificado)

**Responsabilidade**: Processar mensagens com Gemini incluindo system prompt

**Interface**:
```typescript
interface GeminiProcessor {
  processWithGemini(
    textMessage: string,
    remoteJid: string,
    systemPrompt: string,
    retryCount?: number
  ): Promise<string | null>;
}
```

**Modificações**:
- Adicionar parâmetro `systemPrompt` à função existente
- Injetar system prompt como primeira mensagem do histórico
- Manter lógica de retry e error handling existente

### 3. Chat History Manager (Modificado)

**Responsabilidade**: Gerenciar histórico de conversas com system prompt

**Interface**:
```typescript
interface ChatHistoryManager {
  loadChatHistory(remoteJid: string): ChatMessage[];
  saveChatHistory(remoteJid: string, history: ChatMessage[]): void;
  clearChatHistory(remoteJid: string): void;
  injectSystemPrompt(history: ChatMessage[], systemPrompt: string): ChatMessage[];
}
```

**Modificações**:
- Adicionar função `injectSystemPrompt()` para inserir prompt no início do histórico
- System prompt sempre será a primeira mensagem (role: 'user')
- Histórico do usuário vem depois do system prompt

### 4. Message Handler (Modificado)

**Responsabilidade**: Orquestrar o fluxo de mensagens

**Modificações**:
- Carregar system prompt no início
- Passar system prompt para `processWithGemini()`
- Manter comandos existentes (!list, !button, !clearchat)

## Data Models

### System Prompt Structure

```typescript
// Arquivo: prompts/jefferson.txt
// Formato: Texto puro com instruções completas
// Exemplo de estrutura:

Você é um assistente inteligente disponível via WhatsApp...

[INÍCIO DO PROMPT DE SISTEMA]
Você é Jefferson Santos, o fundador da Código-Base...
[FIM DO PROMPT DE SISTEMA]

[DIRETIVA DE CONVERSAÇÃO 2.0]
...
```

### Chat Message Structure (Existente)

```typescript
interface ChatMessage {
  role: 'user' | 'model';
  parts: Array<{ text: string }>;
}
```

### Chat History with System Prompt

```typescript
// Estrutura do histórico enviado ao Gemini:
[
  {
    role: 'user',
    parts: [{ text: '<SYSTEM_PROMPT_COMPLETO>' }]
  },
  {
    role: 'model',
    parts: [{ text: 'Entendido. Sou Jefferson Santos da Código-Base.' }]
  },
  {
    role: 'user',
    parts: [{ text: 'Mensagem do usuário 1' }]
  },
  {
    role: 'model',
    parts: [{ text: 'Resposta do bot 1' }]
  },
  // ... histórico continua
]
```

## Error Handling

### System Prompt Loading Errors

**Cenário**: Arquivo `prompts/jefferson.txt` não existe ou está corrompido

**Tratamento**:
1. Log de erro detalhado
2. Usar prompt padrão mínimo (fallback)
3. Continuar operação do bot
4. Notificar desenvolvedor via console

**Fallback Prompt**:
```
Você é um assistente de atendimento da Código-Base. 
Responda de forma profissional e direcione o cliente para contato direto.
```

### Gemini API Errors (Existente)

- Manter tratamento atual de quota (429)
- Manter retry logic
- Adicionar log específico quando system prompt pode estar causando erro

### Chat History Errors (Existente)

- Manter tratamento atual
- Se histórico corrompido, criar novo com system prompt

## Testing Strategy

### Unit Tests

**Arquivo**: `src/__tests__/promptManager.test.ts`

Testes:
1. ✅ Carregar system prompt de arquivo
2. ✅ Retornar prompt em cache após primeiro load
3. ✅ Usar fallback quando arquivo não existe
4. ✅ Reload de prompt funciona corretamente

**Arquivo**: `src/__tests__/geminiProcessor.test.ts`

Testes:
1. ✅ System prompt é injetado no início do histórico
2. ✅ Histórico mantém system prompt em todas as chamadas
3. ✅ Resposta do Gemini reflete personalidade do prompt

### Integration Tests

**Arquivo**: `src/__tests__/integration.test.ts`

Testes:
1. ✅ Fluxo completo: mensagem → system prompt → Gemini → resposta
2. ✅ Histórico persiste entre mensagens com system prompt
3. ✅ Comando !clearchat remove histórico mas mantém system prompt na próxima mensagem

### Manual Testing Checklist

1. ✅ Enviar mensagem simples e verificar se resposta é como Jefferson
2. ✅ Perguntar sobre serviços e verificar se menciona "Código" e "Base"
3. ✅ Perguntar sobre experiência e verificar se menciona COBRECOM, Protheus, etc.
4. ✅ Testar !clearchat e verificar se próxima conversa reinicia com system prompt
5. ✅ Editar `prompts/jefferson.txt`, reiniciar bot e verificar mudanças
6. ✅ Testar com múltiplos usuários simultâneos (cada um deve ter contexto próprio)

## Implementation Plan

### Phase 1: System Prompt Infrastructure
1. Criar diretório `prompts/`
2. Criar arquivo `prompts/jefferson.txt` com prompt completo
3. Implementar `PromptManager` class
4. Adicionar testes unitários

### Phase 2: Gemini Integration
1. Modificar função `processWithGemini()` para aceitar system prompt
2. Implementar injeção de system prompt no histórico
3. Testar com prompt simples

### Phase 3: Chat History Enhancement
1. Modificar `loadChatHistory()` para incluir system prompt
2. Garantir que system prompt é sempre primeira mensagem
3. Testar persistência

### Phase 4: Testing & Refinement
1. Executar testes manuais completos
2. Ajustar prompt baseado em respostas
3. Documentar comportamento esperado

## Configuration

### Environment Variables (Existentes)

```env
GEMINI_API_KEY=sua_api_key
GEMINI_MODEL=gemini-2.0-flash
```

### New Configuration Files

**Arquivo**: `prompts/jefferson.txt`
- Contém system prompt completo
- Editável sem modificar código
- Versionado no Git

**Arquivo**: `.gitignore` (atualizar)
```
# Manter
auth/
chat_history/
node_modules/
dist/
.env

# Não ignorar
!prompts/
```

## Performance Considerations

### System Prompt Size

- **Tamanho atual**: ~3000-4000 tokens (estimado)
- **Impacto**: Reduz tokens disponíveis para histórico
- **Solução**: Limitar histórico a 15 mensagens (ao invés de 20) para compensar

### Caching

- System prompt carregado uma vez na inicialização
- Mantido em memória durante execução
- Não recarregado a cada mensagem (performance)

### Token Management

```
Total tokens disponíveis: ~8000 (gemini-2.0-flash)
- System prompt: ~3500 tokens
- Histórico (15 msgs): ~3000 tokens
- Resposta: ~1500 tokens
= Total: ~8000 tokens (dentro do limite)
```

## Security Considerations

### System Prompt Protection

- Arquivo `prompts/jefferson.txt` deve ser versionado
- Não expor conteúdo do prompt para usuários
- Validar que prompt não contém informações sensíveis (API keys, senhas)

### User Input Sanitization

- Manter sanitização existente
- Prevenir injection de comandos no prompt
- Limitar tamanho de mensagens do usuário

### Data Privacy

- Histórico de chat contém informações de clientes
- Pasta `chat_history/` deve estar no `.gitignore`
- Considerar criptografia de histórico (fase futura)

## Monitoring and Logging

### Logs Importantes

```typescript
// Inicialização
console.log('✅ System prompt carregado: X tokens');

// Por mensagem
console.log('📨 Mensagem recebida de: [user]');
console.log('🤖 Processando com Jefferson persona...');
console.log('✅ Resposta enviada: X tokens');

// Erros
console.error('❌ Erro ao carregar system prompt');
console.error('❌ Erro ao processar com Gemini');
```

### Métricas (Futuro)

- Número de conversas por dia
- Tempo médio de resposta
- Taxa de erro do Gemini
- Tokens consumidos por conversa

## Future Enhancements

### Phase 2 Features (Não nesta spec)

1. **Múltiplas Personas**: Suportar diferentes prompts (Jefferson, Suporte Técnico, Vendas)
2. **Prompt Reload Dinâmico**: Comando !reloadprompt para atualizar sem reiniciar
3. **A/B Testing**: Testar diferentes versões do prompt
4. **Analytics**: Dashboard de métricas de conversas
5. **Prompt Versioning**: Histórico de versões do prompt com rollback

### Integrations (Futuro)

1. **CRM Integration**: Salvar leads qualificados automaticamente
2. **Calendar Integration**: Agendar reuniões com Jefferson
3. **Knowledge Base**: Conectar com FAQ ou documentação
