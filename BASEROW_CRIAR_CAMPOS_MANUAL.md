# 📋 GUIA VISUAL - Criar Campos no Baserow

## 🎯 OBJETIVO

Adicionar 6 campos na tabela "Posts Agendados" manualmente.

---

## 📍 PASSO 1: Acessar a Tabela

1. Abra o navegador
2. Acesse: `http://192.168.1.71/database/62/table/227`
3. Você verá a tabela com apenas a coluna **"Name"**

---

## ➕ PASSO 2: Adicionar Campo "imagem"

### Onde Clicar:
- Procure o **`+`** (sinal de mais) ao lado da coluna "Name"
- Está no cabeçalho da tabela, à direita da última coluna

### O que Fazer:
1. Clique no **`+`**
2. Aparecerá um menu lateral direito
3. Em **"Field type"**, procure e clique em **"File"**
4. Em **"Name"**, digite: `imagem`
5. Clique no botão **"Create field"** (botão azul no final)

### Resultado:
✅ Nova coluna "imagem" aparecerá na tabela

---

## ➕ PASSO 3: Adicionar Campo "legenda"

1. Clique no **`+`** novamente (agora ao lado da coluna "imagem")
2. **Field type**: **"Long text"**
3. **Name**: `legenda`
4. Clique em **"Create field"**

### Resultado:
✅ Nova coluna "legenda" aparecerá

---

## ➕ PASSO 4: Adicionar Campo "data_hora_agendada"

1. Clique no **`+`**
2. **Field type**: **"Date"**
3. **Name**: `data_hora_agendada`
4. ✅ **IMPORTANTE**: Marque a caixinha **"Include time"**
5. **Date format**: Escolha **"European"** (DD/MM/YYYY)
6. **Time format**: Escolha **"24 hour"**
7. Clique em **"Create field"**

### Resultado:
✅ Nova coluna "data_hora_agendada" com suporte a data E hora

---

## ➕ PASSO 5: Adicionar Campo "status"

1. Clique no **`+`**
2. **Field type**: **"Single select"**
3. **Name**: `status`
4. **Adicionar opções** (você verá "Options"):
   
   **Opção 1:**
   - Clique em **"+ Add option"**
   - Digite: `pendente`
   - Escolha a cor **azul** (clique no círculo colorido)
   
   **Opção 2:**
   - Clique em **"+ Add option"** novamente
   - Digite: `postado`
   - Escolha a cor **verde**
   
   **Opção 3:**
   - Clique em **"+ Add option"** novamente
   - Digite: `erro`
   - Escolha a cor **vermelho**

5. Clique em **"Create field"**

### Resultado:
✅ Nova coluna "status" com 3 opções coloridas

---

## ➕ PASSO 6: Adicionar Campo "postado_em"

1. Clique no **`+`**
2. **Field type**: **"Date"**
3. **Name**: `postado_em`
4. ✅ **IMPORTANTE**: Marque a caixinha **"Include time"**
5. **Date format**: **"European"** (DD/MM/YYYY)
6. **Time format**: **"24 hour"**
7. Clique em **"Create field"**

### Resultado:
✅ Nova coluna "postado_em" com data e hora

---

## ➕ PASSO 7: Adicionar Campo "erro"

1. Clique no **`+`**
2. **Field type**: **"Long text"**
3. **Name**: `erro`
4. Clique em **"Create field"**

### Resultado:
✅ Nova coluna "erro" aparecerá

---

## ✅ VERIFICAÇÃO FINAL

Depois de criar todos os campos, a tabela deve ter estas colunas:

```
┌──────┬────────┬─────────┬────────────────────┬────────┬────────────┬──────┐
│ Name │ imagem │ legenda │ data_hora_agendada │ status │ postado_em │ erro │
└──────┴────────┴─────────┴────────────────────┴────────┴────────────┴──────┘
```

---

## 🧪 TESTAR

Depois de criar todos os campos, execute:

```bash
npm run baserow:read
```

**Resultado esperado:**
```
📝 Posts encontrados:

   Post 1:
   - ID: 1
   - Legenda: (vazio ou com texto)
   - Status: (vazio ou pendente/postado/erro)
   - Agendado para: (vazio ou data/hora)
```

---

## 📝 ADICIONAR POST DE TESTE

Depois de criar os campos:

1. Clique em **"+ Add row"** (no final da tabela)
2. Preencha:
   - **Name**: "Teste 1"
   - **imagem**: Clique e faça upload de uma foto
   - **legenda**: "🧪 Teste de postagem automática!"
   - **data_hora_agendada**: Escolha data/hora (hoje + 5 minutos)
   - **status**: Selecione "pendente"
   - **postado_em**: Deixe vazio
   - **erro**: Deixe vazio

3. Execute: `npm run baserow:read`
4. Você verá os dados preenchidos!

---

## 🚀 INICIAR O BOT

Depois de adicionar o post de teste:

```bash
npm run dev
```

**O bot vai:**
1. Verificar o Baserow a cada 5 minutos
2. Encontrar o post pendente
3. Baixar a imagem
4. Postar no WhatsApp Status
5. Atualizar status para "postado"
6. Preencher "postado_em" com data/hora

---

## 💡 DICAS

### Se não encontrar o `+`:
- Role a tabela para a direita
- O `+` está sempre ao lado da última coluna

### Se errar o tipo de campo:
- Clique no nome da coluna
- Escolha "Delete field"
- Crie novamente

### Se não aparecer "Include time":
- Certifique-se de escolher tipo **"Date"**
- A opção aparece logo abaixo do nome do campo

---

## ❓ PROBLEMAS COMUNS

**Problema:** Não vejo o botão "Create field"
**Solução:** Role para baixo no painel lateral direito

**Problema:** Campo criado com nome errado
**Solução:** Clique no nome da coluna → "Rename field"

**Problema:** Esqueci de marcar "Include time"
**Solução:** Clique no nome da coluna → "Edit field" → Marque "Include time"

---

## 🎯 RESUMO RÁPIDO

1. Acesse: `http://192.168.1.71/database/62/table/227`
2. Clique no `+` 6 vezes
3. Crie cada campo conforme a lista acima
4. Adicione post de teste
5. Execute: `npm run dev`
6. Aguarde o bot postar automaticamente!

---

**Tempo estimado:** 3-5 minutos para criar todos os campos

**Criado por:** Antigravity AI Assistant  
**Data:** 2025-11-24
