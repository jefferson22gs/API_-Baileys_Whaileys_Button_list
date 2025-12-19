# 🐳 Guia Docker - WhatsApp Bot Jefferson

Este guia explica como executar o bot em Docker no Debian 13.

## 📋 Pré-requisitos

### Instalar Docker no Debian 13

```bash
# Atualizar sistema
sudo apt update && sudo apt upgrade -y

# Instalar dependências
sudo apt install -y ca-certificates curl gnupg

# Adicionar chave GPG do Docker
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/debian/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg

# Adicionar repositório do Docker
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/debian \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Instalar Docker
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Adicionar usuário ao grupo docker (para não precisar de sudo)
sudo usermod -aG docker $USER
newgrp docker

# Verificar instalação
docker --version
docker compose version
```

## 🚀 Como Usar

### 1. Preparar Ambiente

```bash
# Clonar ou copiar projeto para o servidor
cd /opt
git clone <seu-repositorio> whatsapp-bot
cd whatsapp-bot

# Criar arquivo .env com suas credenciais
nano .env
```

Conteúdo do `.env`:
```env
GEMINI_API_KEY=sua_api_key_aqui
GEMINI_MODEL=gemini-2.0-flash
```

### 2. Construir Imagem Docker

```bash
# Construir imagem
docker compose build

# Ou construir manualmente
docker build -t whatsapp-jefferson-bot .
```

### 3. Iniciar Bot

```bash
# Iniciar com docker-compose (recomendado)
docker compose up -d

# Ver logs em tempo real
docker compose logs -f

# Ou iniciar manualmente
docker run -d \
  --name whatsapp-bot \
  --restart unless-stopped \
  -v $(pwd)/auth:/app/auth \
  -v $(pwd)/chat_history:/app/chat_history \
  -v $(pwd)/data:/app/data \
  -v $(pwd)/media:/app/media \
  -v $(pwd)/.env:/app/.env:ro \
  whatsapp-jefferson-bot
```

### 4. Primeira Execução - Escanear QR Code

```bash
# Ver logs para pegar o QR Code
docker compose logs -f

# O QR Code aparecerá no terminal
# Escaneie com seu WhatsApp
```

**Importante:** Após escanear o QR Code, a autenticação fica salva em `./auth/` e não precisa escanear novamente.

## 📊 Gerenciar Container

```bash
# Ver status
docker compose ps

# Parar bot
docker compose stop

# Iniciar bot
docker compose start

# Reiniciar bot
docker compose restart

# Ver logs
docker compose logs -f

# Ver logs das últimas 100 linhas
docker compose logs --tail=100

# Parar e remover container
docker compose down

# Parar, remover e limpar volumes
docker compose down -v
```

## 🔧 Comandos Úteis

### Acessar Shell do Container

```bash
# Entrar no container
docker compose exec whatsapp-bot bash

# Ou
docker exec -it whatsapp-jefferson-bot bash
```

### Atualizar Bot

```bash
# Parar container
docker compose down

# Atualizar código (git pull ou copiar arquivos)
git pull

# Reconstruir imagem
docker compose build

# Iniciar novamente
docker compose up -d
```

### Backup de Dados

```bash
# Backup de autenticação
tar -czf backup-auth-$(date +%Y%m%d).tar.gz auth/

# Backup de histórico
tar -czf backup-history-$(date +%Y%m%d).tar.gz chat_history/

# Backup completo
tar -czf backup-completo-$(date +%Y%m%d).tar.gz auth/ chat_history/ data/ media/
```

### Restaurar Backup

```bash
# Parar bot
docker compose down

# Restaurar arquivos
tar -xzf backup-auth-20241122.tar.gz
tar -xzf backup-history-20241122.tar.gz

# Iniciar bot
docker compose up -d
```

## 📁 Estrutura de Volumes

Os seguintes diretórios são persistidos fora do container:

```
./auth/          → Autenticação do WhatsApp (IMPORTANTE!)
./chat_history/  → Histórico de conversas
./data/          → Dados do scheduler
./media/         → Fotos/vídeos para status
./.env           → Variáveis de ambiente
```

**⚠️ IMPORTANTE:** Nunca delete a pasta `auth/` ou perderá a conexão com o WhatsApp!

## 🔍 Troubleshooting

### Bot não conecta

```bash
# Ver logs detalhados
docker compose logs -f

# Verificar se .env existe
ls -la .env

# Verificar permissões
sudo chown -R $USER:$USER auth/ chat_history/ data/
```

### Container não inicia

```bash
# Ver erro
docker compose logs

# Verificar se porta está em uso
sudo netstat -tulpn | grep 3000

# Reconstruir imagem
docker compose build --no-cache
```

### Limpar tudo e recomeçar

```bash
# CUIDADO: Isso apaga TUDO (incluindo autenticação)
docker compose down -v
rm -rf auth/ chat_history/ data/
docker compose up -d
# Você precisará escanear QR Code novamente
```

## 🚀 Iniciar Automaticamente no Boot

```bash
# Criar serviço systemd
sudo nano /etc/systemd/system/whatsapp-bot.service
```

Conteúdo:
```ini
[Unit]
Description=WhatsApp Jefferson Bot
Requires=docker.service
After=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/opt/whatsapp-bot
ExecStart=/usr/bin/docker compose up -d
ExecStop=/usr/bin/docker compose down
TimeoutStartSec=0

[Install]
WantedBy=multi-user.target
```

Ativar:
```bash
sudo systemctl daemon-reload
sudo systemctl enable whatsapp-bot
sudo systemctl start whatsapp-bot
sudo systemctl status whatsapp-bot
```

## 📊 Monitoramento

### Ver uso de recursos

```bash
# Estatísticas em tempo real
docker stats whatsapp-jefferson-bot

# Uso de disco
docker system df
```

### Logs rotativos

Adicionar ao `docker-compose.yml`:
```yaml
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

## 🔐 Segurança

1. **Proteja o arquivo .env:**
```bash
chmod 600 .env
```

2. **Proteja a pasta auth:**
```bash
chmod 700 auth/
```

3. **Use firewall:**
```bash
sudo ufw allow 22/tcp  # SSH
sudo ufw enable
```

## 📞 Suporte

Se tiver problemas:
1. Verifique os logs: `docker compose logs -f`
2. Verifique permissões dos arquivos
3. Verifique se o .env está correto
4. Tente reconstruir: `docker compose build --no-cache`
