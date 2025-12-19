# 📅 Google Calendar Setup Guide

Este guia explica como configurar a integração com Google Calendar.

## 🚀 Passo a Passo

### 1. Criar Projeto no Google Cloud Console

1. Acesse: https://console.cloud.google.com
2. Clique em **"Select a project"** → **"New Project"**
3. Nome do projeto: `WhatsApp Bot Calendar`
4. Clique em **"Create"**

### 2. Habilitar Google Calendar API

1. No menu lateral, vá em **"APIs & Services"** → **"Library"**
2. Pesquise por **"Google Calendar API"**
3. Clique em **"Google Calendar API"**
4. Clique em **"Enable"**

### 3. Criar Credenciais OAuth 2.0

1. Vá em **"APIs & Services"** → **"Credentials"**
2. Clique em **"Create Credentials"** → **"OAuth client ID"**
3. Se pedir, configure a tela de consentimento:
   - User Type: **External**
   - App name: `WhatsApp Bot`
   - User support email: seu email
   - Developer contact: seu email
   - Clique em **"Save and Continue"**
   - Scopes: pule (clique em "Save and Continue")
   - Test users: adicione seu email
   - Clique em **"Save and Continue"**

4. Volte para criar credenciais:
   - Application type: **Desktop app**
   - Name: `WhatsApp Bot Desktop`
   - Clique em **"Create"**

5. **Baixe o arquivo JSON** (botão de download)

### 4. Configurar Credenciais no Bot

1. Abra o arquivo JSON baixado
2. Copie os valores:
   - `client_id`
   - `client_secret`

3. Edite `config/google-calendar.json`:
```json
{
  "enabled": true,
  "oauth2": {
    "clientId": "SEU_CLIENT_ID_AQUI.apps.googleusercontent.com",
    "clientSecret": "SEU_CLIENT_SECRET_AQUI"
  }
}
```

4. Ou adicione no `.env`:
```env
GOOGLE_CALENDAR_ENABLED=true
GOOGLE_CLIENT_ID=seu_client_id
GOOGLE_CLIENT_SECRET=seu_client_secret
```

### 5. Autenticar pela Primeira Vez

```bash
# Executar script de autenticação
npm run auth:google

# Vai abrir uma URL no navegador
# Faça login com sua conta Google
# Autorize o acesso ao Calendar
# Copie o código que aparece
# Cole no terminal
```

O token será salvo em `config/google-token.json` e renovado automaticamente.

### 6. Testar Integração

```bash
# Iniciar bot
npm run dev

# Enviar mensagem no WhatsApp
"Quero agendar uma reunião amanhã às 14h"

# Bot deve criar evento no seu Google Calendar
```

## 🔒 Segurança

**IMPORTANTE:** Nunca compartilhe ou versione estes arquivos:
- `config/google-token.json` (contém tokens de acesso)
- Credenciais OAuth2 (client_id e client_secret)

Eles já estão no `.gitignore`.

## 🐛 Troubleshooting

### Erro: "invalid_grant"
- Token expirou ou foi revogado
- Solução: Execute `npm run auth:google` novamente

### Erro: "insufficient permissions"
- Falta permissão no Google Calendar
- Solução: Revogue acesso em https://myaccount.google.com/permissions
- Execute `npm run auth:google` novamente

### Erro: "API not enabled"
- Google Calendar API não está habilitada
- Solução: Vá no Google Cloud Console e habilite a API

### Eventos não aparecem no Calendar
- Verifique se `calendarId` está correto (geralmente "primary")
- Verifique se tem permissão de escrita no calendário

## 📚 Referências

- Google Calendar API: https://developers.google.com/calendar
- OAuth 2.0: https://developers.google.com/identity/protocols/oauth2
- Scopes necessários: https://www.googleapis.com/auth/calendar
