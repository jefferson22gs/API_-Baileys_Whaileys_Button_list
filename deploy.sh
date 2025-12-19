#!/bin/bash

# Script de Deploy Automatizado para Debian
# Uso: ./deploy.sh

set -e

echo "🚀 Iniciando deploy do WhatsApp Bot..."

# Cores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Verificar se está no diretório correto
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ Erro: Execute este script no diretório raiz do projeto${NC}"
    exit 1
fi

# Verificar se Docker está instalado
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker não está instalado${NC}"
    exit 1
fi

# Verificar se docker-compose está instalado
if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}❌ Docker Compose não está instalado${NC}"
    exit 1
fi

# Verificar arquivos essenciais
echo -e "${YELLOW}📋 Verificando arquivos essenciais...${NC}"

if [ ! -f ".env" ]; then
    echo -e "${RED}❌ Arquivo .env não encontrado${NC}"
    exit 1
fi

if [ ! -f "config/google-calendar.json" ]; then
    echo -e "${YELLOW}⚠️  Arquivo config/google-calendar.json não encontrado${NC}"
fi

if [ ! -f "config/google-token.json" ]; then
    echo -e "${YELLOW}⚠️  Arquivo config/google-token.json não encontrado${NC}"
    echo -e "${YELLOW}   Execute 'npm run auth:google' antes de fazer deploy${NC}"
fi

# Criar diretórios necessários
echo -e "${YELLOW}📁 Criando diretórios...${NC}"
mkdir -p auth chat_history data media/status

# Parar container existente (se houver)
echo -e "${YELLOW}🛑 Parando container existente...${NC}"
docker-compose down 2>/dev/null || true

# Build da imagem
echo -e "${YELLOW}🔨 Construindo imagem Docker...${NC}"
docker-compose build

# Iniciar container
echo -e "${YELLOW}🚀 Iniciando container...${NC}"
docker-compose up -d

# Aguardar inicialização
echo -e "${YELLOW}⏳ Aguardando inicialização...${NC}"
sleep 5

# Verificar status
if docker-compose ps | grep -q "Up"; then
    echo -e "${GREEN}✅ Bot iniciado com sucesso!${NC}"
    echo ""
    echo -e "${GREEN}📊 Status:${NC}"
    docker-compose ps
    echo ""
    echo -e "${YELLOW}📋 Para ver os logs:${NC}"
    echo "   docker-compose logs -f"
    echo ""
    echo -e "${YELLOW}📱 Se precisar escanear QR Code:${NC}"
    echo "   docker-compose logs -f | grep -A 30 'QR CODE'"
else
    echo -e "${RED}❌ Erro ao iniciar o bot${NC}"
    echo -e "${YELLOW}Ver logs:${NC}"
    docker-compose logs --tail=50
    exit 1
fi
