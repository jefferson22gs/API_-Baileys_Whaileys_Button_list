# 🚀 SUBIR AGORA - Passo a Passo Simples

## ✅ Você já fez:
- ✅ Copiou todos os arquivos via WinSCP para o Debian

---

## 📋 Agora execute no Debian:

### 1. Conectar ao servidor via SSH:
```bash
ssh usuario@seu-servidor-debian
```

### 2. Ir para o diretório do projeto:
```bash
cd ~/baileys_whaileys_button_list
# OU o caminho onde você copiou os arquivos
```

### 3. Dar permissão aos scripts:
```bash
chmod +x deploy.sh
chmod +x DEPLOY_DEBIAN_AGORA.sh
```

### 4. Executar o deploy:
```bash
bash DEPLOY_DEBIAN_AGORA.sh
```

**OU se preferir o script original:**
```bash
./deploy.sh
```

---

## 📺 O que vai acontecer:

1. ✅ Verificar arquivos (.env, google-token.json, etc)
2. ✅ Verificar se Docker está instalado
3. ✅ Criar diretórios necessários
4. ✅ Parar containers antigos
5. ✅ Construir imagem Docker
6. ✅ Iniciar container
7. ✅ Mostrar logs

---

## 🔍 Ver QR Code (se necessário):

```bash
docker-compose logs -f
```

Ou filtrar apenas o QR Code:
```bash
docker-compose logs -f | grep -A 30 "QR CODE"
```

**Escaneie com seu WhatsApp:**
- Abra WhatsApp no celular
- Configurações > Aparelhos Conectados
- Conectar um aparelho
- Escaneie o QR Code

---

## ✅ Verificar se está funcionando:

```bash
# Ver logs
docker-compose logs --tail=50

# Verificar se conectou
docker-compose logs | grep "BOT CONECTADO"

# Ver status
docker-compose ps
```

Deve mostrar:
```
✅ BOT CONECTADO AO WHATSAPP COM SUCESSO!
✅ Google Calendar inicializado
```

---

## 🧪 Testar:

Envie mensagens para o bot:

1. **Teste básico:**
   ```
   oi
   ```

2. **Teste agendamento:**
   ```
   quero agendar uma reunião para amanhã às 14h
   ```
   Responda: nome → email → telefone → SIM

3. **Teste agenda:**
   ```
   !agenda
   ```

---

## 🐛 Se algo der errado:

### Docker não instalado:
```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
# Fazer logout e login novamente
```

### Docker Compose não instalado:
```bash
sudo apt update
sudo apt install docker-compose -y
```

### Arquivo .env não encontrado:
```bash
# No Windows (PowerShell)
scp .env usuario@servidor:~/baileys_whaileys_button_list/
```

### google-token.json não encontrado:
```bash
# No Windows (PowerShell)
scp config\google-token.json usuario@servidor:~/baileys_whaileys_button_list/config/
```

### Bot não conecta (conflito):
```bash
docker-compose down
rm -rf auth/*
docker-compose up -d
docker-compose logs -f
# Escanear novo QR Code
```

### Ver erros:
```bash
docker-compose logs | grep -i error
docker-compose logs --tail=100
```

---

## 📱 Comandos Úteis:

```bash
# Ver logs em tempo real
docker-compose logs -f

# Reiniciar bot
docker-compose restart

# Parar bot
docker-compose down

# Iniciar bot
docker-compose up -d

# Ver status
docker-compose ps

# Entrar no container
docker-compose exec whatsapp-bot bash

# Ver últimas 100 linhas
docker-compose logs --tail=100
```

---

## 🎯 Checklist Final:

- [ ] SSH conectado ao Debian
- [ ] Navegou para o diretório do projeto
- [ ] Executou `bash DEPLOY_DEBIAN_AGORA.sh`
- [ ] Viu mensagem "✅ BOT INICIADO COM SUCESSO!"
- [ ] Escaneou QR Code (se necessário)
- [ ] Viu "✅ BOT CONECTADO AO WHATSAPP COM SUCESSO!"
- [ ] Testou enviando mensagem "oi"
- [ ] Testou agendamento
- [ ] Bot respondeu corretamente

---

## 🎉 Pronto!

Seu bot está rodando em produção no Debian com Docker!

**Para ver logs:**
```bash
docker-compose logs -f
```

**Para parar:**
```bash
docker-compose down
```

**Para reiniciar:**
```bash
docker-compose restart
```

---

## 📞 Funcionalidades Ativas:

✅ Gemini AI (Jefferson Persona)
✅ Google Calendar (Agendamento automático)
✅ Status Scheduler (Postagens automáticas)
✅ Comandos administrativos (!agenda, !statusinfo, etc)

**Tudo funcionando! 🚀**
