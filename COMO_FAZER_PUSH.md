# 🔧 Como Fazer Push para o GitHub

## ⚠️ Problema Atual:

O GitHub está bloqueando o push porque detectou credenciais do Google OAuth nos commits anteriores.

---

## ✅ Solução: Reset e Novo Commit Limpo

### 1. Fechar o editor do Git (se estiver aberto):
- Pressione `ESC`
- Digite `:q!`
- Pressione `ENTER`

### 2. Abortar qualquer rebase em andamento:
```powershell
git rebase --abort
```

### 3. Resetar para o último commit bom:
```powershell
git reset --hard 094209c
```

### 4. Adicionar todos os arquivos EXCETO os sensíveis:
```powershell
# Verificar se .gitignore está correto
cat .gitignore

# Deve conter:
# client_secret_*.json
# config/google-calendar.json
# config/google-token.json
# .env
```

### 5. Adicionar arquivos novamente:
```powershell
git add .
```

### 6. Fazer novo commit:
```powershell
git commit -m "feat: adicionar Google Calendar integration e deploy Docker (sem credenciais)"
```

### 7. Push:
```powershell
git push origin main --force
```

---

## 📦 Alternativa: Criar Branch Novo

Se o push ainda falhar:

```powershell
# 1. Criar novo branch
git checkout -b feature/google-calendar

# 2. Adicionar arquivos
git add .

# 3. Commit
git commit -m "feat: Google Calendar integration"

# 4. Push do novo branch
git push origin feature/google-calendar

# 5. No GitHub, criar Pull Request e fazer merge
```

---

## 🔐 Arquivos que NÃO devem estar no Git:

Verifique se estes arquivos NÃO estão sendo commitados:

```powershell
git status
```

**NÃO deve aparecer:**
- `client_secret_491101641099_*.json`
- `config/google-calendar.json` (apenas o .example.json)
- `config/google-token.json`
- `.env`

**DEVE aparecer:**
- `client_secret.example.json` ✅
- `config/google-calendar.example.json` ✅
- Todos os arquivos `.md` ✅
- Código fonte em `src/` ✅

---

## ✅ Verificar Antes do Push:

```powershell
# Ver o que será commitado
git diff --cached

# Ver arquivos ignorados
git status --ignored

# Ver histórico
git log --oneline -5
```

---

## 🚀 Após Push Bem-Sucedido:

1. Verificar no GitHub: https://github.com/jefferson22gs/baileys_whaileys_button_list
2. Seguir guia de deploy: `DEPLOY_PRODUCTION.md`
3. Copiar arquivos sensíveis manualmente para o servidor

---

## 📞 Se Ainda Não Funcionar:

### Opção Final: Novo Repositório

1. Criar novo repositório no GitHub
2. Adicionar como remote:
```powershell
git remote add novo https://github.com/jefferson22gs/novo-repo.git
git push novo main
```

---

**💡 Dica:** Os arquivos sensíveis (credenciais) devem ser copiados manualmente para o servidor via `scp`, nunca commitados no Git!
