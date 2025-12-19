#!/bin/bash

# Script de Deploy Rápido no Debian
# Execute: bash DEPLOY_DEBIAN_AGORA.sh

set -e

echo "🚀 Iniciando deploy no Debian..."
echo ""

# Cores
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# 1. Verificar arquivos essenciais
echo -e "${YELLOW}📋 Verificando arquivos essenciais...${NC}"

if [ ! -f ".env" ]; then
    echo -e "${RED}❌ Arquivo .env não encontrado!${NC}"
    echo "Copie do Windows: scp .env usuario@servidor:~/caminho/"
    exit 1
fi
echo -e "${GREEN}✅ .env encontrado${NC}"

if [ ! -f "config/google-token.json" ]; then
    echo -e "${RED}❌ Arquivo config/google-token.json não encontrado!${NC}"
    echo "Copie do Windows: scp config\\google-token.json usuario@servidor:~/caminho/config/"
    exit 1
fi
echo -e "${GREEN}✅ google-token.json encontrado${NC}"

if [ ! -f "config/google-calendar.json" ]; then
    echo -e "${RED}❌ Arquivo config/google-calendar.json não encontrado!${NC}"
    echo "Copie do Windows: scp config\\google-calendar.json usuario@servidor:~/caminho/config/"
    exit 1
fi
echo -e "${GREEN}✅ google-calendar.json encontrado${NC}"

# 2. Verificar Docker
echo ""
echo -e "${YELLOW}🐳 Verificando Docker...${NC}"

if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker não instalado!${NC}"
    echo "Instale com: curl -fsSL https://get.docker.com | sudo sh"
    exit 1
fi
echo -e "${GREEN}✅ Docker instalado${NC}"

if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}❌ Docker Compose não instalado!${NC}"
    echo "Instale com: sudo apt install docker-compose -y"
    exit 1
fi
echo -e "${GREEN}✅ Docker Compose instalado${NC}"

# 3. Criar diretórios
echo ""
echo -e "${YELLOW}📁 Criando diretórios...${NC}"
mkdir -p auth chat_history data media/status
echo -e "${GREEN}✅ Diretórios criados${NC}"

# 4. Parar container antigo (se existir)
echo ""
echo -e "${YELLOW}🛑 Parando containers antigos...${NC}"
docker-compose down 2>/dev/null || true
echo -e "${GREEN}✅ Containers parados${NC}"

# 5. Build da imagem
echo ""
echo -e "${YELLOW}🔨 Construindo imagem Docker...${NC}"
docker-compose build --no-cache
echo -e "${GREEN}✅ Imagem construída${NC}"

# 6. Iniciar container
echo ""
echo -e "${YELLOW}🚀 Iniciando container...${NC}"
docker-compose up -d
echo -e "${GREEN}✅ Container iniciado${NC}"

# 7. Aguardar inicialização
echo ""
echo -e "${YELLOW}⏳ Aguardando inicialização (10 segundos)...${NC}"
sleep 10

# 8. Verificar status
echo ""
echo -e "${YELLOW}📊 Verificando status...${NC}"
docker-compose ps

# 9. Mostrar logs
echo ""
echo -e "${GREEN}════════════════════════════════════════${NC}"
echo -e "${GREEN}✅ BOT INICIADO COM SUCESSO!${NC}"
echo -e "${GREEN}════════════════════════════════════════${NC}"
echo ""
echo -e "${YELLOW}📋 Próximos passos:${NC}"
echo ""
echo "1. Ver logs em tempo real:"
echo "   docker-compose logs -f"
echo ""
echo "2. Ver QR Code (se necessário):"
echo "   docker-compose logs -f | grep -A 30 'QR CODE'"
echo ""
echo "3. Verificar se conectou:"
echo "   docker-compose logs | grep 'BOT CONECTADO'"
echo ""
echo "4. Testar bot:"
echo "   Envie mensagem: 'oi'"
echo "   Envie mensagem: 'quero agendar reunião amanhã 14h'"
echo ""
echo -e "${YELLOW}📱 Comandos úteis:${NC}"
echo "   docker-compose logs -f     # Ver logs"
echo "   docker-compose restart     # Reiniciar"
echo "   docker-compose down        # Parar"
echo "   docker-compose ps          # Status"
echo ""
echo -e "${GREEN}🎉 Deploy concluído!${NC}"
echo ""

# Mostrar últimas linhas do log
echo -e "${YELLOW}📜 Últimas linhas do log:${NC}"
docker-compose logs --tail=30
