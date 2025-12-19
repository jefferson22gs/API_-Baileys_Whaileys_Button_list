# 🚀 Deploy no Debian com Docker

## 📋 Pré-requisitos no Servidor Debian

1. Docker instalado
2. Docker Compose instalado
3. Git instalado

## 🔧 Passo 1: Preparar o Projeto no Windows

### 1.1 Commit e Push das Alterações

```bash
git add .
git commit -m "feat: adiciona integração com Google Calendar e agendamento automático"
git push origin main
```

### 1.2 Arquivos Importantes para Copiar

Você precisará copiar manualmente estes arquivos sensíveis para o servidor:

- `config/google-calendar.json` (configuração do Calendar)
- `config/google-token.json` (token de autenticação do Google)
- `.env` (variáveis de ambiente)

## 🐧 Passo 2: No Servidor Debian

### 2.1 Clonar o Repositório

```bash
cd /opt
git clone <seu-repositorio-git>
cd baileys_whaileys_button_list
```

### 2.2 Copiar Arquivos Sensíveis

Copie os arquivos do Windows para o servidor usando SCP ou SFTP:

```bash
# No Windows (PowerShell)
scp config/google-calendar.json user@servidor:/opt/baileys_whaileys_button_list/config/
scp config/google-token.json user@servidor:/opt/baileys_whaileys_button_list/config/
scp .env user@servidor:/opt/baileys_whaileys_button_list/
```

### 2.3 Criar docker-compose.yml

```bash
nano docker-compose.yml
```

Cole este conteúdo:

```yaml
version: '3.8'

services:
  whatsapp-bot:
    build: .
    container_name: whatsapp-bot-jefferson
    restart: unless-stopped
    volumes:
      - ./auth:/app/auth
      - ./chat_history:/app/chat_history
      - ./data:/app/data
      - ./config:/app/config
      - ./media:/app/media
      - ./prompts:/app/prompts
    environment:
      - NODE_ENV=production
      - TZ=America/Sao_Paulo
    env_file:
      - .env
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

### 2.4 Build e Start

```bash
# Build da imagem
docker-compose build

# Iniciar o container
docker-compose up -d

# Ver logs
docker-compose logs -f
```

### 2.5 Primeira Conexão (QR Code)

```bash
# Ver logs em tempo real para pegar o QR Code
docker-compose logs -f whatsapp-bot

# Escaneie o QR Code com o WhatsApp
# Após conectar, pressione Ctrl+C para sair dos logs
```

## 📊 Comandos Úteis

### Ver Logs
```bash
docker-compose logs -f
docker-compose logs -f --tail=100
```

### Reiniciar Bot
```bash
docker-compose restart
```

### Parar Bot
```bash
docker-compose down
```

### Atualizar Código
```bash
git pull origin main
docker-compose down
docker-compose build
docker-compose up -d
```

### Limpar Autenticação (Forçar Novo QR Code)
```bash
docker-compose down
rm -rf auth/*
docker-compose up -d
```

### Ver Status
```bash
docker-compose ps
```

### Entrar no Container
```bash
docker exec -it whatsapp-bot-jefferson bash
```

## 🔍 Troubleshooting

### Bot não conecta (Stream Error Conflict)
```bash
# Limpar autenticação e reconectar
docker-compose down
rm -rf auth/*
docker-compose up -d
docker-compose logs -f
```

### Erro de permissão em arquivos
```bash
sudo chown -R 1000:1000 auth/ chat_history/ data/
```

### Ver uso de recursos
```bash
docker stats whatsapp-bot-jefferson
```

### Backup da Autenticação
```bash
# Fazer backup
tar -czf auth-backup-$(date +%Y%m%d).tar.gz auth/

# Restaurar backup
tar -xzf auth-backup-YYYYMMDD.tar.gz
```

## 🔐 Segurança

### Proteger Arquivos Sensíveis
```bash
chmod 600 .env
chmod 600 config/google-token.json
chmod 600 config/google-calendar.json
```

### Firewall (se necessário)
```bash
# Permitir apenas SSH
sudo ufw allow 22/tcp
sudo ufw enable
```

## 📱 Funcionalidades Disponíveis

✅ Agendamento automático via WhatsApp
✅ Coleta de dados (nome, email, telefone)
✅ Verificação de conflitos (buffer 30min)
✅ Criação automática de Google Meet
✅ Cancelamento de eventos
✅ Listagem de próximos eventos (!agenda)
✅ Status Scheduler automático
✅ Gemini AI (Jefferson persona)

## 🆘 Suporte

Se algo der errado:
1. Verifique os logs: `docker-compose logs -f`
2. Verifique se os arquivos de config existem
3. Verifique se o token do Google está válido
4. Limpe a autenticação e reconecte

## 📝 Notas Importantes

- O bot precisa estar conectado 24/7 para funcionar
- Não conecte o mesmo número em outro lugar (causa conflito)
- Faça backup regular da pasta `auth/`
- O Google Token expira, pode precisar reautenticar
