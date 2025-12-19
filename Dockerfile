# Usar Debian 13 (Trixie) como base
FROM debian:trixie-slim

# Definir variáveis de ambiente
ENV NODE_VERSION=20.x
ENV DEBIAN_FRONTEND=noninteractive

# Atualizar sistema e instalar dependências
RUN apt-get update && apt-get install -y \
    curl \
    wget \
    gnupg \
    ca-certificates \
    git \
    build-essential \
    python3 \
    && rm -rf /var/lib/apt/lists/*

# Instalar Node.js 20.x
RUN curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y nodejs \
    && rm -rf /var/lib/apt/lists/*

# Criar diretório de trabalho
WORKDIR /app

# Copiar arquivos de dependências
COPY package*.json ./
COPY tsconfig.json ./

# Instalar dependências
RUN npm install

# Copiar código fonte
COPY src/ ./src/
COPY prompts/ ./prompts/
COPY config/ ./config/
COPY media/ ./media/

# Compilar TypeScript
RUN npm run build

# Criar diretórios necessários
RUN mkdir -p auth chat_history data

# Expor porta (se necessário para futuras integrações)
EXPOSE 3000

# Comando para iniciar o bot
CMD ["npm", "start"]
