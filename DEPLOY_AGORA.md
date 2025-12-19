# 🚀 DEPLOY AGORA - Guia Rápido

## ✅ Status Atual:
- ✅ Código funcionando localmente
- ✅ Google Calendar integrado
- ✅ Fluxo de agendamento completo
- ✅ Docker configurado
- ✅ Commit feito localmente

---

## 📦 Opção 1: Deploy via Git (Recomendado)

### 1. Resolver permissão Git (se necessário):
```powershell
# Configure suas credenciais Git
git config --global user.name "Seu Nome"
git config --global user.email "seu@email.com"

# Ou use SSH em vez de HTTPS
git remote set-url origin git@github.com:pedroherpeto/baileys_whaileys_button_list.git
```

### 2. Push para o repositório:
```powershell
git push origin main
```

### 3. No Servidor Debian:
```bash
# Conectar
ssh usuario@servidor

# Clonar ou atualizar
cd ~/
git clone https://github.com/pedroherpeto/baileys_whaileys_button_list.git
# OU se já existe:
cd ~/baileys_whaileys_button_list
git pull origin main

# Copiar arquivos sensíveis
# (do seu Windows, em outro terminal PowerShell)
```

```powershell
scp .env usuario@servidor:/home/usuario/baileys_whaileys_button_list/
scp config\google-token.json usuario@servidor:/home/usuario/baileys_whaileys_button_list/config/
```

### 4. Deploy:
```bash
# No servidor
cd ~/baileys_whaileys_button_list
chmod +x deploy.sh
./deploy.sh
```

---

## 📦 Opção 2: Deploy Manual (Sem Git)

### 1. Comprimir projeto no Windows:
```powershell
# Criar arquivo zip (excluindo node_modules e dist)
Compress-Archive -Path * -DestinationPath bot-deploy.zip -Force
```

### 2. Enviar para servidor:
```powershell
scp bot-deploy.zip usuario@servidor:/home/usuario/
```

### 3. No Servidor Debian:
```bash
# Descompactar
cd ~/
unzip bot-deploy.zip -d baileys_whaileys_button_list
cd baileys_whaileys_button_list

# Deploy
chmod +x deploy.sh
./deploy.sh
```

---

## 📦 Opção 3: Deploy com SCP Direto

### Copiar arquivos essenciais:
```powershell
# Criar pasta no servidor primeiro
ssh usuario@servidor "mkdir -p ~/baileys_whaileys_button_list"

# Copiar arquivos (do Windows)
scp -r src usuario@servidor:~/baileys_whaileys_button_list/
scp -r config usuario@servidor:~/baileys_whaileys_button_list/
scp -r prompts usuario@servidor:~/baileys_whaileys_button_list/
scp -r media usuario@servidor:~/baileys_whaileys_button_list/
scp -r scripts usuario@servidor:~/baileys_whaileys_button_list/
scp package.json usuario@servidor:~/baileys_whaileys_button_list/
scp tsconfig.json usuario@servidor:~/baileys_whaileys_button_list/
scp Dockerfile usuario@servidor:~/baileys_whaileys_button_list/
scp docker-compose.yml usuario@servidor:~/baileys_whaileys_button_list/
scp deploy.sh usuario@servidor:~/baileys_whaileys_button_list/
scp .env usuario@servidor:~/baileys_whaileys_button_list/
```

### No servidor:
```bash
cd ~/baileys_whaileys_button_list
chmod +x deploy.sh
./deploy.sh
```

---

## 🔍 Verificar Deploy:

```bash
# Ver logs
docker-compose logs -f

# Ver QR Code (se necessário)
docker-compose logs -f | grep -A 30 "QR CODE"

# Ver status
docker-compose ps

# Testar
# Envie mensagem: "oi"
# Envie mensagem: "quero agendar reunião amanhã 14h"
```

---

## 📋 Arquivos que DEVEM estar no servidor:

```
~/baileys_whaileys_button_list/
├── .env                          # ⚠️ COPIAR MANUALMENTE
├── package.json
├── tsconfig.json
├── Dockerfile
├── docker-compose.yml
├── deploy.sh
├── src/
│   ├── index.ts
│   ├── modules/
│   │   ├── calendar/
│   │   └── status-scheduler/
│   └── prompts/
├── config/
│   ├── google-calendar.json
│   ├── google-token.json         # ⚠️ COPIAR MANUALMENTE
│   └── status-scheduler.json
├── prompts/
│   └── jefferson.txt
├── scripts/
│   └── auth-google.ts
└── media/
    └── status/
```

---

## ⚠️ IMPORTANTE:

### Arquivos que NÃO devem estar no Git (copiar manualmente):
1. `.env` - Contém chave API do Gemini
2. `config/google-token.json` - Token OAuth2 do Google

### Como copiar:
```powershell
# Do Windows
scp .env usuario@servidor:/home/usuario/baileys_whaileys_button_list/
scp config\google-token.json usuario@servidor:/home/usuario/baileys_whaileys_button_list/config/
```

---

## 🧪 Teste Completo Após Deploy:

### 1. Verificar conexão:
```bash
docker-compose logs -f
# Deve mostrar: "✅ BOT CONECTADO AO WHATSAPP COM SUCESSO!"
```

### 2. Testar Gemini:
Envie: `"Oi, quais serviços você oferece?"`
Deve responder com informações da Código-Base

### 3. Testar Agendamento:
Envie: `"Quero agendar uma reunião para amanhã às 14h"`
Deve pedir: nome → email → telefone → confirmação

### 4. Testar Agenda:
Envie: `"!agenda"`
Deve listar próximos eventos

### 5. Verificar Google Calendar:
Abra: https://calendar.google.com
Deve ver o evento criado com Google Meet

---

## 🐛 Se algo der errado:

### Bot não conecta:
```bash
docker-compose down
rm -rf auth/*
docker-compose up -d
docker-compose logs -f
# Escanear novo QR Code
```

### Google Calendar não funciona:
```bash
# Verificar se token existe
ls -la config/google-token.json

# Se não existe, copiar do Windows
# scp config\google-token.json usuario@servidor:~/path/config/

# Reiniciar
docker-compose restart
```

### Ver erros:
```bash
docker-compose logs | grep -i error
docker-compose logs --tail=100
```

---

## 📞 Comandos Úteis:

```bash
# Reiniciar
docker-compose restart

# Parar
docker-compose down

# Iniciar
docker-compose up -d

# Ver logs
docker-compose logs -f

# Status
docker-compose ps

# Entrar no container
docker-compose exec whatsapp-bot bash
```

---

## ✅ Checklist Final:

- [ ] Código no servidor (via git, zip ou scp)
- [ ] Arquivo .env copiado
- [ ] Arquivo google-token.json copiado
- [ ] Docker instalado no servidor
- [ ] deploy.sh executado
- [ ] QR Code escaneado
- [ ] Bot conectado
- [ ] Teste de mensagem OK
- [ ] Teste de agendamento OK
- [ ] Google Calendar funcionando

---

**🎉 Pronto! Bot em produção!**

Qualquer dúvida, consulte:
- `DEPLOY_PRODUCTION.md` - Guia completo
- `COMANDOS_RAPIDOS.md` - Comandos úteis
- `DEPLOY_RESUMO.md` - Resumo geral
