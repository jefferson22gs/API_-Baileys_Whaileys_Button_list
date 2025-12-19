# 🚀 Deploy em Produção - Debian com Docker

## 📋 Pré-requisitos

### No seu computador local (Windows):
- ✅ Bot testado e funcionando
- ✅ Google Calendar autenticado (`config/google-token.json` existe)
- ✅ Arquivo `.env` configurado
- ✅ Git instalado

### No servidor Debian:
- ✅ Docker instalado
- ✅ Docker Compose instalado
- ✅ Git instalado
- ✅ Acesso SSH ao servidor

---

## 🔧 Passo 1: Preparar Arquivos Localmente

### 1.1 Verificar arquivos essenciais

```bash
# Verificar se todos os arquivos necessários existem
dir config\google-calendar.json
dir config\google-token.json
dir .env
```

### 1.2 Adicionar arquivos ao Git (se ainda não estão)

```bash
git add config/google-calendar.json
git add config/google-token.json
git add src/modules/calendar/
git add scripts/auth-google.ts
git add prompts/jefferson.txt
git commit -m "feat: adicionar integração Google Calendar com fluxo de agendamento"
git push origin main
```

**⚠️ IMPORTANTE:** Se você não quer commitar o `google-token.json` (por segurança), você precisará copiá-lo manualmente para o servidor depois.

---

## 🖥️ Passo 2: Preparar Servidor Debian

### 2.1 Conectar ao servidor

```bash
ssh usuario@seu-servidor-debian
```

### 2.2 Instalar Docker (se ainda não instalado)

```bash
# Atualizar sistema
sudo apt update && sudo apt upgrade -y

# Instalar Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Adicionar usuário ao grupo docker
sudo usermod -aG docker $USER

# Instalar Docker Compose
sudo apt install docker-compose -y

# Verificar instalação
docker --version
docker-compose --version
```

**Importante:** Faça logout e login novamente para aplicar as permissões do grupo docker.

### 2.3 Clonar ou atualizar repositório

```bash
# Se é a primeira vez
cd ~
git clone https://github.com/seu-usuario/seu-repo.git
cd seu-repo

# Se já existe
cd ~/seu-repo
git pull origin main
```

---

## 📦 Passo 3: Configurar Ambiente no Servidor

### 3.1 Copiar arquivo .env

Se você não commitou o `.env`, copie do seu computador:

```bash
# No seu computador Windows (PowerShell)
scp .env usuario@seu-servidor:/home/usuario/seu-repo/
```

Ou crie manualmente no servidor:

```bash
nano .env
```

Cole o conteúdo:
```env
GEMINI_API_KEY=sua_chave_aqui
GEMINI_ENABLED=true
```

### 3.2 Copiar token do Google Calendar (se não commitou)

```bash
# No seu computador Windows (PowerShell)
scp config\google-token.json usuario@seu-servidor:/home/usuario/seu-repo/config/
```

### 3.3 Criar diretórios necessários

```bash
mkdir -p auth chat_history data media/status
```

---

## 🚀 Passo 4: Deploy com Docker

### 4.1 Dar permissão ao script de deploy

```bash
chmod +x deploy.sh
```

### 4.2 Executar deploy

```bash
./deploy.sh
```

O script vai:
1. ✅ Verificar arquivos essenciais
2. ✅ Criar diretórios necessários
3. ✅ Parar container antigo (se existir)
4. ✅ Construir nova imagem Docker
5. ✅ Iniciar container
6. ✅ Verificar status

### 4.3 Escanear QR Code (primeira vez)

```bash
# Ver logs em tempo real
docker-compose logs -f

# Ou filtrar apenas o QR Code
docker-compose logs -f | grep -A 30 "QR CODE"
```

Escaneie o QR Code com seu WhatsApp.

---

## 📊 Passo 5: Verificar Funcionamento

### 5.1 Ver logs

```bash
# Logs em tempo real
docker-compose logs -f

# Últimas 100 linhas
docker-compose logs --tail=100

# Logs de um serviço específico
docker-compose logs -f whatsapp-bot
```

### 5.2 Verificar status

```bash
docker-compose ps
```

### 5.3 Testar funcionalidades

Envie mensagens para o bot:

1. **Teste Gemini (Jefferson):**
   ```
   "Oi, quais serviços você oferece?"
   ```

2. **Teste Agendamento:**
   ```
   "Quero agendar uma reunião para amanhã às 14h"
   ```

3. **Teste Listar Agenda:**
   ```
   "!agenda"
   ```

4. **Teste Cancelamento:**
   ```
   "Quero cancelar minha reunião"
   ```

---

## 🔄 Passo 6: Atualizar Bot (Futuras Atualizações)

```bash
# Conectar ao servidor
ssh usuario@seu-servidor-debian

# Ir para o diretório do projeto
cd ~/seu-repo

# Puxar atualizações
git pull origin main

# Redeployar
./deploy.sh
```

---

## 🛠️ Comandos Úteis

### Gerenciar Container

```bash
# Parar bot
docker-compose down

# Iniciar bot
docker-compose up -d

# Reiniciar bot
docker-compose restart

# Ver status
docker-compose ps

# Ver logs
docker-compose logs -f

# Entrar no container
docker-compose exec whatsapp-bot bash
```

### Limpar Dados

```bash
# Limpar histórico de chat
rm -rf chat_history/*

# Limpar autenticação (vai pedir QR Code novamente)
rm -rf auth/*

# Limpar tudo e recomeçar
docker-compose down
rm -rf auth/* chat_history/* data/*
./deploy.sh
```

### Backup

```bash
# Fazer backup dos dados importantes
tar -czf backup-$(date +%Y%m%d).tar.gz auth/ config/ chat_history/ data/

# Restaurar backup
tar -xzf backup-20231122.tar.gz
```

---

## 🐛 Troubleshooting

### Bot não conecta (Stream Error Conflict)

**Problema:** Outro WhatsApp Web está conectado no mesmo número.

**Solução:**
1. Desconecte todos os dispositivos no WhatsApp
2. Delete a pasta `auth`
3. Reinicie o bot
4. Escaneie novo QR Code

```bash
docker-compose down
rm -rf auth/*
docker-compose up -d
docker-compose logs -f
```

### Google Calendar não funciona

**Problema:** Token expirado ou não copiado.

**Solução:**
1. No Windows, execute `npm run auth:google`
2. Copie o novo token para o servidor
3. Reinicie o bot

```bash
# No Windows
npm run auth:google

# Copiar para servidor
scp config\google-token.json usuario@servidor:/home/usuario/seu-repo/config/

# No servidor
docker-compose restart
```

### Bot não responde mensagens

**Problema:** Pode estar em grupo ou mensagem própria.

**Verificar:**
- Bot não responde em grupos
- Bot não responde mensagens próprias (fromMe)
- Verificar logs para ver se mensagem foi recebida

```bash
docker-compose logs -f | grep "Mensagem recebida"
```

### Container não inicia

```bash
# Ver logs de erro
docker-compose logs

# Verificar se portas estão em uso
docker-compose ps

# Reconstruir imagem
docker-compose build --no-cache
docker-compose up -d
```

---

## 📝 Checklist de Deploy

- [ ] Arquivos `.env` e `google-token.json` copiados
- [ ] Docker e Docker Compose instalados no servidor
- [ ] Repositório clonado/atualizado
- [ ] Script `deploy.sh` executado com sucesso
- [ ] QR Code escaneado
- [ ] Bot conectado (ver logs)
- [ ] Teste de mensagem funcionando
- [ ] Teste de agendamento funcionando
- [ ] Google Calendar integrado
- [ ] Logs sem erros críticos

---

## 🎯 Próximos Passos

Após deploy bem-sucedido:

1. ✅ Configurar monitoramento (opcional)
2. ✅ Configurar backup automático (opcional)
3. ✅ Documentar processos específicos do seu negócio
4. ✅ Treinar equipe para usar comandos do bot

---

## 📞 Suporte

Se encontrar problemas:
1. Verifique os logs: `docker-compose logs -f`
2. Consulte a seção Troubleshooting
3. Verifique se todos os arquivos foram copiados corretamente
