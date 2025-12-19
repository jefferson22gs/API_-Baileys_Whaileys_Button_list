#!/bin/bash

# Script para preparar arquivos antes do deploy
# Execute no Windows com Git Bash ou WSL

echo "🚀 Preparando arquivos para deploy..."

# Verificar arquivos essenciais
echo ""
echo "📋 Verificando arquivos essenciais..."

if [ ! -f ".env" ]; then
    echo "❌ Arquivo .env não encontrado!"
    exit 1
else
    echo "✅ .env encontrado"
fi

if [ ! -f "config/google-calendar.json" ]; then
    echo "⚠️  config/google-calendar.json não encontrado"
else
    echo "✅ google-calendar.json encontrado"
fi

if [ ! -f "config/google-token.json" ]; then
    echo "⚠️  config/google-token.json não encontrado"
    echo "   Execute: npm run auth:google"
else
    echo "✅ google-token.json encontrado"
fi

# Verificar se há mudanças não commitadas
echo ""
echo "📝 Verificando Git..."

if [ -n "$(git status --porcelain)" ]; then
    echo "⚠️  Há mudanças não commitadas:"
    git status --short
    echo ""
    read -p "Deseja commitar agora? (s/n) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Ss]$ ]]; then
        read -p "Mensagem do commit: " commit_msg
        git add .
        git commit -m "$commit_msg"
        git push origin main
        echo "✅ Mudanças commitadas e enviadas"
    fi
else
    echo "✅ Repositório limpo"
fi

# Criar arquivo de checklist
echo ""
echo "📋 Criando checklist de deploy..."

cat > DEPLOY_CHECKLIST.txt << 'EOF'
# ✅ CHECKLIST DE DEPLOY

## Antes do Deploy:
- [ ] Arquivo .env configurado
- [ ] Google Calendar autenticado (google-token.json existe)
- [ ] Código commitado e pushed para o repositório
- [ ] Dockerfile e docker-compose.yml atualizados

## No Servidor Debian:
- [ ] Docker instalado
- [ ] Docker Compose instalado
- [ ] Repositório clonado/atualizado
- [ ] Arquivo .env copiado para o servidor
- [ ] Arquivo google-token.json copiado para o servidor
- [ ] Diretórios criados (auth, chat_history, data, media/status)

## Deploy:
- [ ] Executar: chmod +x deploy.sh
- [ ] Executar: ./deploy.sh
- [ ] Escanear QR Code
- [ ] Verificar logs: docker-compose logs -f

## Testes:
- [ ] Enviar mensagem teste
- [ ] Testar agendamento
- [ ] Testar comando !agenda
- [ ] Verificar Google Calendar

## Comandos Úteis:
```bash
# Ver logs
docker-compose logs -f

# Reiniciar
docker-compose restart

# Parar
docker-compose down

# Ver status
docker-compose ps
```
EOF

echo "✅ Checklist criada: DEPLOY_CHECKLIST.txt"

# Resumo
echo ""
echo "📊 RESUMO:"
echo "=========================================="
echo "Arquivos essenciais:"
[ -f ".env" ] && echo "  ✅ .env" || echo "  ❌ .env"
[ -f "config/google-calendar.json" ] && echo "  ✅ google-calendar.json" || echo "  ⚠️  google-calendar.json"
[ -f "config/google-token.json" ] && echo "  ✅ google-token.json" || echo "  ⚠️  google-token.json"
echo ""
echo "Próximos passos:"
echo "1. Conectar ao servidor: ssh usuario@servidor"
echo "2. Clonar/atualizar repo: git pull origin main"
echo "3. Copiar .env e google-token.json (se necessário)"
echo "4. Executar: ./deploy.sh"
echo "=========================================="
