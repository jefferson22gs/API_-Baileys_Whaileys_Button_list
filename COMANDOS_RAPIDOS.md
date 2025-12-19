# ⚡ Comandos Rápidos - Deploy e Manutenção

## 🚀 Deploy Inicial

### No Windows (preparar):
```powershell
# 1. Verificar arquivos
dir .env
dir config\google-token.json

# 2. Commitar mudanças
git add .
git commit -m "feat: adicionar Google Calendar"
git push origin main
```

### No Servidor Debian:
```bash
# 1. Conectar
ssh usuario@servidor

# 2. Clonar (primeira vez)
git clone https://github.com/seu-usuario/seu-repo.git
cd seu-repo

# 3. Copiar arquivos sensíveis
# (do seu computador, em outro terminal)
scp .env usuario@servidor:/home/usuario/seu-repo/
scp config\google-token.json usuario@servidor:/home/usuario/seu-repo/config/

# 4. Deploy
chmod +x deploy.sh
./deploy.sh

# 5. Ver QR Code
docker-compose logs -f
```

---

## 🔄 Atualizar Bot

```bash
# Conectar ao servidor
ssh usuario@servidor
cd ~/seu-repo

# Atualizar código
git pull origin main

# Redeployar
./deploy.sh
```

---

## 📊 Monitoramento

```bash
# Ver logs em tempo real
docker-compose logs -f

# Ver últimas 100 linhas
docker-compose logs --tail=100

# Ver apenas erros
docker-compose logs | grep -i error

# Ver status
docker-compose ps
```

---

## 🛠️ Manutenção

```bash
# Reiniciar bot
docker-compose restart

# Parar bot
docker-compose down

# Iniciar bot
docker-compose up -d

# Reconstruir imagem
docker-compose build --no-cache
docker-compose up -d
```

---

## 🔧 Troubleshooting Rápido

### Bot não conecta (conflito):
```bash
docker-compose down
rm -rf auth/*
docker-compose up -d
docker-compose logs -f
# Escanear novo QR Code
```

### Atualizar Google Token:
```bash
# No Windows
npm run auth:google

# Copiar para servidor
scp config\google-token.json usuario@servidor:/home/usuario/seu-repo/config/

# No servidor
docker-compose restart
```

### Limpar tudo e recomeçar:
```bash
docker-compose down
rm -rf auth/* chat_history/* data/*
./deploy.sh
```

---

## 📦 Backup

```bash
# Criar backup
tar -czf backup-$(date +%Y%m%d).tar.gz auth/ config/ chat_history/ data/

# Restaurar backup
tar -xzf backup-20231122.tar.gz
docker-compose restart
```

---

## 🧪 Testes Rápidos

Envie estas mensagens para o bot:

1. **Teste básico:** `oi`
2. **Teste agendamento:** `quero agendar reunião amanhã 14h`
3. **Teste agenda:** `!agenda`
4. **Teste cancelar:** `cancelar reunião`

---

## 📱 Comandos do Bot

### Comandos de Sistema:
- `!list` - Lista interativa
- `!button` - Botões interativos
- `!clearchat` - Limpar histórico
- `!reativar` - Reativar bot após intervenção

### Comandos de Status:
- `!statusnext` - Postar próximo status agora
- `!statusqueue` - Ver fila
- `!statuspause` - Pausar postagens
- `!statusresume` - Retomar postagens
- `!statusinfo` - Info do scheduler

### Comandos de Agenda:
- `!agenda` - Listar próximos eventos
- `agendar reunião [data] [hora]` - Agendar
- `cancelar reunião` - Cancelar evento

---

## 🔐 Segurança

### Arquivos sensíveis (NÃO commitar):
- `.env`
- `config/google-token.json`
- `auth/*`
- `chat_history/*`

### Verificar .gitignore:
```bash
cat .gitignore | grep -E "\.env|google-token|auth|chat_history"
```
