# 🚀 Deploy Final - Instruções

## ⚠️ IMPORTANTE: Credenciais do Google

Os arquivos com credenciais reais do Google OAuth **NÃO estão no repositório** por segurança.

Você precisa ter localmente:
1. `client_secret_*.json` - Baixado do Google Cloud Console
2. `config/google-calendar.json` - Com suas credenciais reais
3. `config/google-token.json` - Gerado após autenticação

---

## 📦 Arquivos de Exemplo no Repositório:

- `client_secret.example.json` - Template do client secret
- `config/google-calendar.example.json` - Template da configuração

---

## 🔧 Como Configurar:

### 1. Copiar arquivos de exemplo:
```bash
cp client_secret.example.json client_secret_SEU_ID.json
cp config/google-calendar.example.json config/google-calendar.json
```

### 2. Editar com suas credenciais:
- Abra `client_secret_SEU_ID.json` e cole suas credenciais do Google Cloud
- Abra `config/google-calendar.json` e configure com seus dados

### 3. Autenticar:
```bash
npm run auth:google
```

---

## 🚀 Deploy no Debian:

### Opção 1: Clonar e configurar manualmente

```bash
# 1. Clonar repositório
git clone https://github.com/jefferson22gs/baileys_whaileys_button_list.git
cd baileys_whaileys_button_list

# 2. Copiar arquivos sensíveis do seu computador local
# (execute no seu Windows)
scp client_secret_*.json usuario@servidor:~/baileys_whaileys_button_list/
scp config/google-calendar.json usuario@servidor:~/baileys_whaileys_button_list/config/
scp config/google-token.json usuario@servidor:~/baileys_whaileys_button_list/config/
scp .env usuario@servidor:~/baileys_whaileys_button_list/

# 3. Deploy
chmod +x deploy.sh
./deploy.sh
```

### Opção 2: Copiar projeto completo

```powershell
# No Windows - Comprimir projeto (sem node_modules)
$exclude = @('node_modules', 'dist', 'auth', 'chat_history', '.git')
Compress-Archive -Path * -DestinationPath bot-complete.zip -Force

# Enviar para servidor
scp bot-complete.zip usuario@servidor:~/

# No servidor
cd ~/
unzip bot-complete.zip -d baileys_whaileys_button_list
cd baileys_whaileys_button_list
chmod +x deploy.sh
./deploy.sh
```

---

## ✅ Checklist:

- [ ] Repositório clonado
- [ ] Arquivo `client_secret_*.json` copiado
- [ ] Arquivo `config/google-calendar.json` configurado
- [ ] Arquivo `config/google-token.json` copiado
- [ ] Arquivo `.env` copiado
- [ ] Docker instalado no servidor
- [ ] `deploy.sh` executado
- [ ] QR Code escaneado
- [ ] Bot funcionando

---

## 📚 Documentação Completa:

- `DEPLOY_PRODUCTION.md` - Guia completo passo a passo
- `COMANDOS_RAPIDOS.md` - Comandos úteis
- `DEPLOY_RESUMO.md` - Resumo geral
- `DEPLOY_AGORA.md` - Deploy rápido

---

**🎉 Código commitado com sucesso no GitHub!**

Repository: https://github.com/jefferson22gs/baileys_whaileys_button_list
