# 🎯 INTEGRAÇÃO BASEROW - Postagem Automática de Status

## 📋 VISÃO GERAL

Sistema completo para postar fotos/vídeos automaticamente no WhatsApp Status usando Baserow como banco de dados visual.

## ✨ FUNCIONALIDADES

✅ **Gerenciamento Visual** - Interface Baserow para upload de imagens
✅ **Agendamento Flexível** - Defina data/hora específica para cada post
✅ **Múltiplos Formatos** - Imagens (JPG, PNG, GIF) e vídeos (MP4, MOV)
✅ **Legendas Personalizadas** - Texto para cada post
✅ **Status Tracking** - Acompanhe pendente/postado/erro
✅ **Retry Automático** - Posts com erro podem ser reprocessados
✅ **Logs Completos** - Rastreamento de todas as ações

## 🏗️ ARQUITETURA

```
Baserow (Database)
    ↓ API REST
BaserowClient.ts (Comunicação)
    ↓
BaserowStatusScheduler.ts (Scheduler)
    ↓ Cron Job (a cada 5 min)
WhatsApp Bot → Status Broadcast
```

## 📊 ESTRUTURA DA TABELA BASEROW

### Campos Necessários

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `ID` | Auto | ID automático |
| `imagem` | File | Upload de imagem/vídeo |
| `legenda` | Long Text | Texto da legenda |
| `data_hora_agendada` | Date | Data e hora para postar |
| `status` | Single Select | pendente, postado, erro |
| `postado_em` | Date | Quando foi postado |
| `erro` | Long Text | Mensagem de erro (se houver) |

### Opções do Campo `status`

- `pendente` (azul)
- `postado` (verde)
- `erro` (vermelho)

## 🚀 INSTALAÇÃO

### 1. Instalar Dependências

```bash
npm install axios
```

### 2. Configurar Baserow

#### Opção A: Docker (Recomendado)

```bash
# Criar docker-compose.yml para Baserow
docker-compose up -d baserow
```

**docker-compose.yml:**
```yaml
version: '3.8'

services:
  baserow:
    image: baserow/baserow:latest
    ports:
      - "8000:80"
    environment:
      - BASEROW_PUBLIC_URL=http://localhost:8000
    volumes:
      - baserow_data:/baserow/data
    restart: unless-stopped

volumes:
  baserow_data:
```

#### Opção B: Baserow Cloud

1. Acesse: https://baserow.io/
2. Crie uma conta gratuita
3. Crie um workspace

### 3. Criar Tabela no Baserow

1. **Criar Database** chamada "WhatsApp Bot"
2. **Criar Table** chamada "Posts Agendados"
3. **Adicionar Campos:**

```
- ID (auto)
- imagem (File)
- legenda (Long Text)
- data_hora_agendada (Date - com hora)
- status (Single Select: pendente, postado, erro)
- postado_em (Date - com hora)
- erro (Long Text)
```

### 4. Obter API Token

1. Clique no seu avatar (canto superior direito)
2. Vá em **Settings**
3. Vá em **API tokens**
4. Clique em **Create token**
5. Dê um nome: "WhatsApp Bot"
6. Copie o token gerado

### 5. Obter Table ID

1. Abra a tabela "Posts Agendados"
2. Olhe a URL: `https://baserow.io/database/XXXX/table/YYYY`
3. O `YYYY` é o Table ID

### 6. Configurar .env

Adicione no `.env`:

```env
# Baserow
BASEROW_URL=http://localhost:8000  # ou https://api.baserow.io
BASEROW_TOKEN=seu_token_aqui
BASEROW_TABLE_ID=123
BASEROW_CHECK_INTERVAL=5  # minutos
```

## 🎯 COMO USAR

### 1. Adicionar Post no Baserow

1. Abra a tabela "Posts Agendados"
2. Clique em **+ Add row**
3. Preencha:
   - **imagem**: Upload da foto/vídeo
   - **legenda**: "🚀 Novidade na Código-Base!"
   - **data_hora_agendada**: 2025-11-24 14:00
   - **status**: pendente

### 2. O Bot Fará Automaticamente

1. **A cada 5 minutos** (configurável):
   - Verifica posts pendentes
   - Filtra por data/hora <= agora
   - Baixa imagem
   - Posta no WhatsApp Status
   - Atualiza status para "postado"
   - Registra data/hora da postagem

### 3. Acompanhar Status

- **pendente** 🔵 - Aguardando horário
- **postado** 🟢 - Publicado com sucesso
- **erro** 🔴 - Falha (veja campo "erro")

## 📱 COMANDOS WHATSAPP

### Postar Agora (Admin)

```
/baserow-post 123
```
Posta imediatamente o post com ID 123

### Ver Posts Pendentes

```
/baserow-queue
```
Lista todos os posts pendentes

### Testar Conexão

```
/baserow-test
```
Testa conexão com Baserow

## 🔧 INTEGRAÇÃO COM O BOT

### No index.ts

```typescript
import { BaserowStatusScheduler } from './features/baserow/BaserowStatusScheduler';

// Após conectar o socket
let baserowScheduler: BaserowStatusScheduler | null = null;

if (process.env.BASEROW_URL && process.env.BASEROW_TOKEN) {
  baserowScheduler = new BaserowStatusScheduler(
    sock,
    process.env.BASEROW_URL,
    process.env.BASEROW_TOKEN,
    process.env.BASEROW_TABLE_ID || '',
    parseInt(process.env.BASEROW_CHECK_INTERVAL || '5')
  );

  await baserowScheduler.start();
  console.log('✅ Baserow Status Scheduler iniciado');
}
```

## 📊 EXEMPLO DE USO

### Cenário: Postar 3 fotos ao longo do dia

**Tabela Baserow:**

| ID | imagem | legenda | data_hora_agendada | status |
|----|--------|---------|-------------------|--------|
| 1 | foto1.jpg | "☀️ Bom dia!" | 2025-11-24 08:00 | pendente |
| 2 | foto2.jpg | "🍽️ Hora do almoço!" | 2025-11-24 12:00 | pendente |
| 3 | foto3.jpg | "🌙 Boa noite!" | 2025-11-24 20:00 | pendente |

**O que acontece:**

- **08:00** - Bot verifica, encontra post 1, posta, atualiza status
- **12:00** - Bot verifica, encontra post 2, posta, atualiza status
- **20:00** - Bot verifica, encontra post 3, posta, atualiza status

## 🎨 VANTAGENS DO BASEROW

### vs. Arquivos Locais
✅ Interface visual (não precisa FTP)
✅ Agendamento preciso (data/hora específica)
✅ Status tracking (sabe o que foi postado)
✅ Colaboração (múltiplos usuários)
✅ Histórico (vê tudo que foi postado)

### vs. Google Sheets
✅ Campos tipados (file, date, select)
✅ API mais robusta
✅ Upload direto de arquivos
✅ Open-source (sem custos)
✅ Self-hosted (controle total)

### vs. Airtable
✅ Open-source (gratuito)
✅ Self-hosted (privacidade)
✅ Sem limites de registros
✅ Sem limites de API calls

## 🔒 SEGURANÇA

### Boas Práticas

1. **API Token**
   - Nunca commite no Git
   - Use `.env`
   - Rotacione periodicamente

2. **Permissões**
   - Crie token com permissões mínimas
   - Apenas leitura/escrita na tabela específica

3. **Validações**
   - Valide tipo de arquivo
   - Limite tamanho (WhatsApp: 16MB)
   - Valide data/hora

## 🐛 TROUBLESHOOTING

### Erro: "Não foi possível conectar ao Baserow"
**Solução:**
- Verifique BASEROW_URL no `.env`
- Teste acesso: `curl http://localhost:8000/api/database/rows/table/123/`
- Verifique se Baserow está rodando

### Erro: "Post sem imagem"
**Solução:**
- Certifique-se de fazer upload da imagem no Baserow
- Campo deve ser tipo "File"

### Post não é postado
**Verificar:**
- Status está "pendente"?
- Data/hora já passou?
- Bot está rodando?
- Veja campo "erro" no Baserow

### Imagem não aparece no Status
**Limitação conhecida:**
- Biblioteca `whaileys` pode ter limitações com Status
- Considere migrar para `@whiskeysockets/baileys` oficial

## 📈 MELHORIAS FUTURAS

- [ ] Suporte a múltiplas imagens (carrossel)
- [ ] Agendamento recorrente (diário, semanal)
- [ ] Categorias/tags
- [ ] Analytics (visualizações, respostas)
- [ ] Preview antes de postar
- [ ] Webhook para notificações
- [ ] Interface web própria

## 🎯 PRÓXIMOS PASSOS

1. ✅ Subir Baserow em Docker
2. ✅ Criar tabela com campos
3. ✅ Obter API token
4. ✅ Configurar `.env`
5. ✅ Adicionar posts de teste
6. ✅ Iniciar bot e verificar logs

---

**Criado por:** Antigravity AI Assistant  
**Data:** 2025-11-24  
**Versão:** 2.0.0
