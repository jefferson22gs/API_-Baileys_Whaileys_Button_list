# 🎉 INTEGRAÇÃO BASEROW COMPLETA!

## ✅ O QUE FOI CRIADO

### 📁 Arquivos Criados

1. **src/features/baserow/BaserowClient.ts**
   - Cliente para API do Baserow
   - Busca posts pendentes
   - Download de imagens
   - Atualização de status

2. **src/features/baserow/BaserowStatusScheduler.ts**
   - Scheduler que verifica Baserow a cada X minutos
   - Processa posts pendentes
   - Posta no WhatsApp Status
   - Atualiza status no Baserow

3. **BASEROW_INTEGRATION.md**
   - Guia completo de integração
   - Estrutura da tabela
   - Como usar
   - Troubleshooting

4. **BASEROW_DEPLOY_DEBIAN.md**
   - Deploy completo no Debian
   - Docker Compose
   - Configuração passo a passo
   - Comandos úteis

5. **package.json** (atualizado)
   - Axios adicionado às dependências

## 🚀 COMO FUNCIONA

```
1. Você adiciona post no Baserow
   ├─ Upload de imagem
   ├─ Define legenda
   ├─ Define data/hora
   └─ Status: pendente

2. Bot verifica Baserow a cada 5 min
   ├─ Busca posts pendentes
   ├─ Filtra por data/hora <= agora
   └─ Processa cada post

3. Para cada post:
   ├─ Baixa imagem do Baserow
   ├─ Posta no WhatsApp Status
   ├─ Atualiza status → postado
   └─ Registra data/hora da postagem

4. Em caso de erro:
   ├─ Atualiza status → erro
   ├─ Salva mensagem de erro
   └─ Você pode corrigir e tentar novamente
```

## 📊 ESTRUTURA DA TABELA BASEROW

```
Posts Agendados
├─ ID (auto)
├─ imagem (file) ← Upload aqui
├─ legenda (text) ← "🚀 Novidade!"
├─ data_hora_agendada (datetime) ← 24/11/2025 14:00
├─ status (select) ← pendente/postado/erro
├─ postado_em (datetime) ← Preenchido automaticamente
└─ erro (text) ← Mensagem de erro (se houver)
```

## 🎯 PRÓXIMOS PASSOS

### 1. Subir Baserow no Debian (192.168.1.71)

```bash
# SSH no servidor
ssh usuario@192.168.1.71

# Criar diretório
mkdir -p ~/baserow
cd ~/baserow

# Criar docker-compose.yml
nano docker-compose.yml
```

**Cole:**
```yaml
version: '3.8'

services:
  baserow:
    image: baserow/baserow:latest
    container_name: baserow
    ports:
      - "8000:80"
    environment:
      - BASEROW_PUBLIC_URL=http://192.168.1.71:8000
    volumes:
      - baserow_data:/baserow/data
    restart: unless-stopped

volumes:
  baserow_data:
```

```bash
# Iniciar
docker compose up -d

# Ver logs
docker compose logs -f
```

### 2. Acessar e Configurar

1. Abra: `http://192.168.1.71:8000`
2. Crie conta
3. Crie Database: "WhatsApp Bot"
4. Crie Table: "Posts Agendados"
5. Adicione os campos (veja BASEROW_INTEGRATION.md)

### 3. Obter Credenciais

1. **API Token:**
   - Avatar → Settings → API tokens → Create token
   - Copie o token

2. **Table ID:**
   - URL da tabela: `.../table/123`
   - Anote o 123

### 4. Configurar Bot

Edite `.env`:

```env
# Baserow
BASEROW_URL=http://192.168.1.71:8000
BASEROW_TOKEN=seu_token_aqui
BASEROW_TABLE_ID=123
BASEROW_CHECK_INTERVAL=5
```

### 5. Instalar Axios

```bash
npm install
```

### 6. Testar

1. Adicione um post no Baserow
2. Inicie o bot: `npm run dev`
3. Aguarde o horário agendado
4. Verifique status mudou para "postado"

## 🧪 TESTE RÁPIDO

### Post de Teste

No Baserow, adicione:

| Campo | Valor |
|-------|-------|
| imagem | (upload uma foto) |
| legenda | "🧪 Teste automático" |
| data_hora_agendada | (agora + 2 minutos) |
| status | pendente |

**Logs esperados no bot:**

```
🔍 Verificando posts pendentes no Baserow...
📋 1 post(s) pendente(s) encontrado(s)
📤 Processando post 1...
✅ Imagem baixada: teste.jpg
✅ Post 1 publicado com sucesso!
✅ Status atualizado: Post 1 -> postado
```

## 💡 VANTAGENS DESTA SOLUÇÃO

### ✅ vs. Pasta Local
- Interface visual (não precisa FTP/SSH)
- Agendamento preciso por data/hora
- Status tracking automático
- Múltiplos usuários podem adicionar posts
- Histórico completo

### ✅ vs. Google Sheets
- Upload direto de arquivos
- Campos tipados (file, date, select)
- API mais robusta
- Open-source (sem custos)

### ✅ vs. Airtable
- Gratuito e open-source
- Self-hosted (privacidade total)
- Sem limites de registros
- Sem limites de API calls

## 🔧 COMANDOS ÚTEIS

### Gerenciar Baserow

```bash
# Ver logs
docker compose logs -f

# Reiniciar
docker compose restart

# Parar
docker compose stop

# Backup
docker run --rm -v baserow_baserow_data:/data -v $(pwd):/backup ubuntu tar czf /backup/baserow-backup.tar.gz /data
```

### Testar API

```bash
# Do Windows
curl http://192.168.1.71:8000/api/health/

# Com token
curl -H "Authorization: Token SEU_TOKEN" http://192.168.1.71:8000/api/database/rows/table/123/
```

## 📚 DOCUMENTAÇÃO COMPLETA

- **BASEROW_INTEGRATION.md** - Guia de integração
- **BASEROW_DEPLOY_DEBIAN.md** - Deploy no Debian
- **src/features/baserow/** - Código fonte

## 🎯 CHECKLIST

- [ ] Baserow rodando em 192.168.1.71:8000
- [ ] Tabela "Posts Agendados" criada
- [ ] Campos configurados
- [ ] API Token gerado
- [ ] Table ID anotado
- [ ] `.env` configurado
- [ ] `npm install` executado
- [ ] Post de teste criado
- [ ] Bot iniciado
- [ ] Post publicado com sucesso

## 🚀 ESTÁ PRONTO!

Agora você pode:

1. ✅ Adicionar posts visualmente no Baserow
2. ✅ Agendar data/hora específica
3. ✅ Acompanhar status em tempo real
4. ✅ Ver histórico de postagens
5. ✅ Gerenciar erros facilmente

**Siga o guia BASEROW_DEPLOY_DEBIAN.md para subir o Baserow no seu servidor Debian!**

---

**Servidor:** 192.168.1.71:8000  
**Status:** Pronto para deploy! 🎉
