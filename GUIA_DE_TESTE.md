# 🧪 GUIA DE TESTE - Bot WhatsApp v2.0

## ✅ PASSO A PASSO PARA TESTAR

### 1. Configurar .env

Abra o arquivo `.env` e certifique-se de ter:

```env
# Google Gemini (obrigatório)
GEMINI_API_KEY=sua_chave_gemini_aqui

# Pinecone (opcional, para RAG)
PINECONE_API_KEY=pcsk_5WdvcE_C97epB1GED35XbeNxDhLsA8BqtTuyoRSwJKvupiazHLAnaUjGTMvKNLbCgh7Lwy
RAG_ENABLED=true

# Admin (opcional)
ADMIN_NUMBERS=5511999999999
```

### 2. Indexar Base de Conhecimento (RAG)

```bash
npm run rag:index
```

**O que vai acontecer:**
- ✅ Conectar ao Pinecone
- ✅ Criar índice "whatsapp-bot-knowledge"
- ✅ Ler arquivos em `./knowledge`
- ✅ Gerar embeddings com Gemini
- ✅ Indexar no Pinecone

**Tempo estimado:** 1-2 minutos

### 3. Iniciar o Bot

```bash
npm run dev
```

**O que vai acontecer:**
- ✅ Gemini AI inicializado
- ✅ System prompt carregado
- ✅ Google Calendar inicializado (se configurado)
- ✅ RAG System inicializado (se Pinecone configurado)
- ✅ QR Code aparecerá no terminal

### 4. Conectar WhatsApp

1. Escaneie o QR Code com seu WhatsApp
2. Aguarde: `✅ Bot conectado ao WhatsApp com sucesso!`

### 5. Testar Comandos Básicos

Envie para o bot:

```
/ping
```
**Resposta esperada:** `🏓 Pong! Latência: XXms`

```
/info
```
**Resposta esperada:** Informações do sistema

```
/ajuda
```
**Resposta esperada:** Menu completo de comandos

### 6. Testar Sistema RAG

Envie perguntas sobre os documentos em `./knowledge`:

```
Quanto custa um site?
```
**Resposta esperada:** Informações de preços baseadas em `knowledge/servicos/desenvolvimento.md`

```
Quais serviços de infraestrutura vocês oferecem?
```
**Resposta esperada:** Informações baseadas em `knowledge/servicos/infraestrutura.md`

```
Vocês aceitam parcelamento?
```
**Resposta esperada:** Informações baseadas em `knowledge/faq/precos-e-prazos.md`

### 7. Testar Comandos Interativos

```
/lista
```
**Resposta esperada:** Lista interativa com serviços

```
/botoes
```
**Resposta esperada:** Botões de ação rápida

### 8. Testar Analytics (Admin)

```
/analytics
```
**Resposta esperada:** Relatório de métricas

### 9. Testar Gemini

```
/test-gemini
```
**Resposta esperada:** Teste de conexão com IA

---

## 🐛 TROUBLESHOOTING

### Erro: "Connection Failure 401"
**Solução:**
```bash
# Limpar autenticação antiga
Remove-Item -Path "auth\*" -Recurse -Force

# Reiniciar bot
npm run dev
```

### Erro: "PINECONE_API_KEY não configurada"
**Solução:** Adicione a chave no `.env`

### Erro: "GEMINI_API_KEY não configurada"
**Solução:** 
1. Acesse: https://makersuite.google.com/app/apikey
2. Crie uma API key
3. Adicione no `.env`

### RAG não funciona
**Verificar:**
1. Pinecone configurado no `.env`?
2. Executou `npm run rag:index`?
3. Há arquivos em `./knowledge`?

### Bot não responde
**Verificar:**
1. Bot está conectado? (veja logs)
2. Não é grupo? (bot não responde em grupos)
3. Gemini configurado?

---

## ✅ CHECKLIST DE TESTE

### Configuração
- [ ] `.env` configurado
- [ ] Dependências instaladas (`npm install`)
- [ ] Conhecimento indexado (`npm run rag:index`)

### Conexão
- [ ] Bot iniciado (`npm run dev`)
- [ ] QR Code escaneado
- [ ] Mensagem de sucesso recebida

### Comandos Básicos
- [ ] `/ping` funciona
- [ ] `/info` funciona
- [ ] `/ajuda` funciona
- [ ] `/lista` funciona
- [ ] `/botoes` funciona

### Sistema RAG
- [ ] Pergunta sobre preços respondida
- [ ] Pergunta sobre serviços respondida
- [ ] Pergunta sobre FAQ respondida

### Comandos Admin
- [ ] `/analytics` funciona
- [ ] `/test-gemini` funciona

### IA Conversacional
- [ ] Bot responde perguntas normais
- [ ] Bot mantém contexto da conversa
- [ ] Bot usa informações da base de conhecimento

---

## 📊 RESULTADOS ESPERADOS

### Com RAG Habilitado
- ✅ Respostas baseadas em documentação
- ✅ Informações precisas sobre preços
- ✅ Informações sobre serviços
- ✅ FAQ respondido corretamente

### Sem RAG
- ✅ Respostas genéricas do Gemini
- ⚠️ Pode "alucinar" informações
- ⚠️ Não tem acesso à documentação

---

## 🎯 PRÓXIMOS TESTES

### Adicionar Mais Conhecimento
1. Crie novos arquivos em `./knowledge`
2. Execute: `npm run rag:index`
3. Teste perguntas sobre o novo conteúdo

### Testar Agendamento
1. Configure Google Calendar
2. Envie: "Quero agendar uma reunião"
3. Siga o fluxo de agendamento

### Testar Status Automático
1. Adicione mídias em `media/status/`
2. Configure horários em `config/status-scheduler.json`
3. Envie: `/statusnow`

---

## 📝 LOGS IMPORTANTES

### Sucesso
```
✅ Gemini AI inicializado com sucesso!
✅ System prompt carregado
✅ Google Calendar inicializado
✅ RAG System inicializado
✅ Bot conectado ao WhatsApp com sucesso!
```

### Avisos (OK)
```
⚠️ Pinecone API key não configurada
⚠️ Google Calendar não configurado
```

### Erros (Ação necessária)
```
❌ Erro ao inicializar Gemini
❌ GEMINI_API_KEY não configurada
❌ Connection Failure
```

---

**Criado por:** Antigravity AI Assistant  
**Data:** 2025-11-24  
**Versão:** 2.0.0
