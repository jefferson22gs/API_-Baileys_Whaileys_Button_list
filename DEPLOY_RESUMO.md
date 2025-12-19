# 🎯 RESUMO: Deploy no Debian com Docker

## ✅ O que foi implementado:

1. **Google Calendar Integration**
   - Agendamento automático via WhatsApp
   - Coleta de dados (nome, email, telefone)
   - Verificação de conflitos com buffer de 30min
   - Criação automática de Google Meet
   - Comandos de cancelamento e reagendamento

2. **Fluxo Conversacional**
   - Bot pede nome, email e telefone antes de confirmar
   - Validação de email
   - Confirmação antes de criar evento
   - Gemini bloqueado durante fluxo de agendamento

3. **Docker Ready**
   - Dockerfile otimizado para Debian
   - docker-compose.yml configurado
   - Script de deploy automatizado
   - Volumes persistentes para dados

---

## 📦 Arquivos Criados/Atualizados:

### Novos Módulos:
- `src/modules/calendar/googleCalendarClient.ts` - Cliente Google Calendar
- `scripts/auth-google.ts` - Script de autenticação OAuth2
- `config/google-calendar.json` - Configuração do Calendar

### Atualizados:
- `src/index.ts` - Lógica de agendamento integrada
- `prompts/jefferson.txt` - Prompt atualizado para não interferir
- `package.json` - Dependências do Google Calendar

### Documentação:
- `DEPLOY_PRODUCTION.md` - Guia completo de deploy
- `COMANDOS_RAPIDOS.md` - Comandos úteis
- `DEPLOY_RESUMO.md` - Este arquivo
- `prepare-deploy.sh` - Script auxiliar

---

## 🚀 Como fazer o Deploy:

### Opção 1: Deploy Rápido (Recomendado)

```bash
# 1. No Windows - Preparar
git add .
git commit -m "feat: Google Calendar integration"
git push origin main

# 2. Copiar arquivos sensíveis para o servidor
scp .env usuario@servidor:/home/usuario/seu-repo/
scp config\google-token.json usuario@servidor:/home/usuario/seu-repo/config/

# 3. No Servidor Debian
ssh usuario@servidor
cd ~/seu-repo
git pull origin main
chmod +x deploy.sh
./deploy.sh

# 4. Escanear QR Code
docker-compose logs -f
```

### Opção 2: Deploy Manual

Siga o guia completo em `DEPLOY_PRODUCTION.md`

---

## 🧪 Testar Após Deploy:

```bash
# 1. Verificar logs
docker-compose logs -f

# 2. Enviar mensagens de teste:
```

**Teste 1 - Gemini:**
```
"Oi, quais serviços você oferece?"
```

**Teste 2 - Agendamento:**
```
"Quero agendar uma reunião para amanhã às 14h"
```
Responda: nome, email, telefone, SIM

**Teste 3 - Listar:**
```
"!agenda"
```

**Teste 4 - Cancelar:**
```
"Quero cancelar minha reunião"
```

---

## 📊 Estrutura de Volumes Docker:

```
~/seu-repo/
├── auth/              # Autenticação WhatsApp (persistente)
├── chat_history/      # Histórico Gemini (persistente)
├── data/              # Dados gerais (persistente)
├── config/            # Configurações (persistente)
│   ├── google-calendar.json
│   └── google-token.json
├── media/             # Mídia para status (persistente)
│   └── status/
└── prompts/           # Prompts do Gemini (persistente)
```

---

## ⚠️ IMPORTANTE - Arquivos Sensíveis:

**NÃO commitar no Git:**
- `.env` (chave API Gemini)
- `config/google-token.json` (token OAuth2)
- `auth/*` (sessão WhatsApp)
- `chat_history/*` (conversas)

**Copiar manualmente para o servidor!**

---

## 🔧 Comandos Úteis:

```bash
# Ver logs
docker-compose logs -f

# Reiniciar
docker-compose restart

# Parar
docker-compose down

# Status
docker-compose ps

# Entrar no container
docker-compose exec whatsapp-bot bash

# Backup
tar -czf backup-$(date +%Y%m%d).tar.gz auth/ config/ chat_history/
```

---

## 🐛 Troubleshooting:

### Bot não conecta (Stream Error):
```bash
docker-compose down
rm -rf auth/*
docker-compose up -d
# Escanear novo QR Code
```

### Google Calendar não funciona:
```bash
# Reautenticar no Windows
npm run auth:google

# Copiar novo token
scp config\google-token.json usuario@servidor:/path/config/

# Reiniciar
docker-compose restart
```

### Ver erros:
```bash
docker-compose logs | grep -i error
```

---

## 📞 Funcionalidades Ativas:

✅ **Gemini AI (Jefferson Persona)**
- Responde perguntas sobre serviços
- Personalidade profissional
- Histórico de conversas

✅ **Google Calendar**
- Agendamento automático
- Coleta de dados do cliente
- Buffer de 30 minutos
- Google Meet automático
- Cancelamento e reagendamento

✅ **Status Scheduler**
- Postagem automática de status
- Horários configuráveis
- Fila de mídia

✅ **Comandos Administrativos**
- !agenda - Listar eventos
- !statusinfo - Info do scheduler
- !clearchat - Limpar histórico

---

## 🎯 Próximos Passos (Opcional):

1. **Monitoramento:**
   - Configurar alertas de erro
   - Dashboard de métricas

2. **Backup Automático:**
   - Cron job para backup diário
   - Sincronização com cloud

3. **Melhorias:**
   - Webhook para notificações
   - Integração com CRM
   - Relatórios de agendamentos

---

## ✅ Checklist Final:

- [ ] Código commitado e pushed
- [ ] `.env` copiado para servidor
- [ ] `google-token.json` copiado para servidor
- [ ] Docker instalado no servidor
- [ ] Deploy executado com sucesso
- [ ] QR Code escaneado
- [ ] Bot conectado
- [ ] Teste de mensagem OK
- [ ] Teste de agendamento OK
- [ ] Google Calendar funcionando
- [ ] Logs sem erros críticos

---

**🎉 Pronto! Seu bot está em produção com Google Calendar integrado!**

Para dúvidas, consulte:
- `DEPLOY_PRODUCTION.md` - Guia completo
- `COMANDOS_RAPIDOS.md` - Comandos úteis
- Logs: `docker-compose logs -f`
