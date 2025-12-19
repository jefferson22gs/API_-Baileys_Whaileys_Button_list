# 🚀 CRIAR TABELA BASEROW VIA CÓDIGO - Debian

## 📋 PASSO A PASSO

### 1️⃣ Configurar Token no .env

Edite o arquivo `.env`:

```bash
nano .env
```

Adicione estas linhas:

```env
# Baserow
BASEROW_URL=http://192.168.1.71
BASEROW_TOKEN=seu_token_copiado_aqui
```

**Salvar:** `Ctrl+O`, `Enter`, `Ctrl+X`

---

### 2️⃣ Executar Script de Configuração

```bash
npm run baserow:setup
```

---

## 🎯 O QUE O SCRIPT VAI FAZER

```
🚀 Iniciando configuração automática do Baserow...

📦 Criando database "WhatsApp Bot"...
✅ Database criado! ID: 47

📋 Criando tabela "Posts Agendados"...
✅ Tabela criada! ID: 123

📝 Criando campos...
  ➕ Criando campo "imagem"...
  ✅ Campo "imagem" criado!
  ➕ Criando campo "legenda"...
  ✅ Campo "legenda" criado!
  ➕ Criando campo "data_hora_agendada"...
  ✅ Campo "data_hora_agendada" criado!
  ➕ Criando campo "status"...
  ✅ Campo "status" criado!
  ➕ Criando campo "postado_em"...
  ✅ Campo "postado_em" criado!
  ➕ Criando campo "erro"...
  ✅ Campo "erro" criado!

🎉 Configuração concluída com sucesso!

📊 Informações importantes:
   Database ID: 47
   Table ID: 123

📝 Adicione no seu .env:
   BASEROW_TABLE_ID=123

🌐 Acesse a tabela em:
   http://192.168.1.71/database/47/table/123
```

---

### 3️⃣ Adicionar Table ID no .env

Copie o **Table ID** que apareceu no output e adicione no `.env`:

```bash
nano .env
```

Adicione:

```env
BASEROW_TABLE_ID=123
```

**Salvar:** `Ctrl+O`, `Enter`, `Ctrl+X`

---

### 4️⃣ Verificar no Navegador

Abra no navegador:
```
http://192.168.1.71
```

Você verá:
- ✅ Database "WhatsApp Bot"
- ✅ Table "Posts Agendados"
- ✅ 6 campos criados:
  - imagem (File)
  - legenda (Long Text)
  - data_hora_agendada (Date)
  - status (Single Select: pendente/postado/erro)
  - postado_em (Date)
  - erro (Long Text)

---

## 🧪 TESTAR INTEGRAÇÃO

### 1. Adicionar Post de Teste

No Baserow (navegador):

1. Clique em **+ Add row**
2. Preencha:
   - **imagem**: Upload uma foto
   - **legenda**: "🧪 Teste automático"
   - **data_hora_agendada**: (agora + 2 minutos)
   - **status**: pendente

### 2. Iniciar Bot

```bash
npm run dev
```

### 3. Ver Logs

Aguarde o horário agendado. Você verá:

```
✅ Baserow Status Scheduler iniciado (verificando a cada 5 min)
🔍 Verificando posts pendentes no Baserow...
📋 1 post(s) pendente(s) encontrado(s)
📤 Processando post 1...
✅ Imagem baixada: teste.jpg
✅ Post 1 publicado com sucesso!
✅ Status atualizado: Post 1 -> postado
```

---

## 🐛 TROUBLESHOOTING

### Erro: "BASEROW_TOKEN não configurado"

**Solução:**
```bash
nano .env
# Adicione: BASEROW_TOKEN=seu_token_aqui
```

### Erro: "Cannot find module 'axios'"

**Solução:**
```bash
npm install
```

### Erro: "401 Unauthorized"

**Solução:**
- Token inválido
- Gere novo token no Baserow
- Atualize no `.env`

### Erro: "Database já existe"

**Solução:**
- Script já foi executado antes
- Acesse o Baserow e use a tabela existente
- Ou delete o database e execute novamente

---

## 📝 ARQUIVO .env COMPLETO

Exemplo de como deve ficar:

```env
# Google Gemini
GEMINI_API_KEY=sua_chave_gemini

# Pinecone (RAG)
PINECONE_API_KEY=sua_chave_pinecone
RAG_ENABLED=true

# Baserow
BASEROW_URL=http://192.168.1.71
BASEROW_TOKEN=aBcDeFgHiJkLmNoPqRsTuVwXyZ123456789
BASEROW_TABLE_ID=123
BASEROW_CHECK_INTERVAL=5

# Admin
ADMIN_NUMBERS=5511999999999
```

---

## 🎯 CHECKLIST

- [ ] Token do Baserow criado
- [ ] `.env` configurado com BASEROW_URL e BASEROW_TOKEN
- [ ] `npm install` executado
- [ ] `npm run baserow:setup` executado com sucesso
- [ ] Table ID adicionado no `.env`
- [ ] Tabela visível no navegador
- [ ] Post de teste criado
- [ ] Bot iniciado (`npm run dev`)
- [ ] Post publicado automaticamente

---

## 🚀 COMANDOS RÁPIDOS

```bash
# 1. Configurar .env
nano .env

# 2. Instalar dependências
npm install

# 3. Criar tabela automaticamente
npm run baserow:setup

# 4. Atualizar .env com Table ID
nano .env

# 5. Testar bot
npm run dev
```

---

**Pronto! Execute `npm run baserow:setup` e a tabela será criada automaticamente!** 🎉
