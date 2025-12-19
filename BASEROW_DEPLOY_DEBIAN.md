# 🐳 DEPLOY BASEROW NO DEBIAN - Guia Completo

## 📋 INFORMAÇÕES DO AMBIENTE

- **IP do Servidor:** 192.168.1.71
- **OS:** Debian (Hyper-V)
- **Container:** Docker
- **Acesso:** Rede local

## 🚀 INSTALAÇÃO PASSO A PASSO

### 1. Conectar ao Servidor Debian

```bash
# Do Windows, conecte via SSH
ssh usuario@192.168.1.71
```

### 2. Instalar Docker (se ainda não tiver)

```bash
# Atualizar sistema
sudo apt update
sudo apt upgrade -y

# Instalar dependências
sudo apt install -y apt-transport-https ca-certificates curl gnupg lsb-release

# Adicionar chave GPG do Docker
curl -fsSL https://download.docker.com/linux/debian/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg

# Adicionar repositório
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/debian $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Instalar Docker
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

# Verificar instalação
docker --version
docker compose version

# Adicionar usuário ao grupo docker
sudo usermod -aG docker $USER

# Relogar para aplicar permissões
exit
# Conectar novamente
ssh usuario@192.168.1.71
```

### 3. Criar Diretório para Baserow

```bash
# Criar estrutura de diretórios
mkdir -p ~/baserow
cd ~/baserow
```

### 4. Criar docker-compose.yml

```bash
nano docker-compose.yml
```

**Cole este conteúdo:**

```yaml
version: '3.8'

services:
  baserow:
    image: baserow/baserow:latest
    container_name: baserow
    ports:
      - "8000:80"
    environment:
      - BASEROW_PUBLIC_URL=http://192.168.1.71:8000
      - DATABASE_PASSWORD=baserow_password_segura
      - SECRET_KEY=sua_chave_secreta_aqui_muito_longa_e_aleatoria
      - BASEROW_AMOUNT_OF_WORKERS=1
    volumes:
      - baserow_data:/baserow/data
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost/api/health/"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s

volumes:
  baserow_data:
    driver: local
```

**Salvar:** `Ctrl+O`, `Enter`, `Ctrl+X`

### 5. Iniciar Baserow

```bash
# Subir container
docker compose up -d

# Verificar logs
docker compose logs -f

# Aguardar até ver: "Baserow is now available"
# Pressione Ctrl+C para sair dos logs

# Verificar status
docker compose ps
```

### 6. Acessar Baserow

**Do Windows:**
- Abra navegador: `http://192.168.1.71:8000`
- Crie uma conta (primeira conta é admin)

### 7. Configurar Tabela

1. **Criar Database:** "WhatsApp Bot"
2. **Criar Table:** "Posts Agendados"
3. **Adicionar Campos:**

```
Nome do Campo          | Tipo           | Configurações
--------------------- | -------------- | -------------
ID                    | Auto           | (padrão)
imagem                | File           | Permitir múltiplos: Não
legenda               | Long Text      | -
data_hora_agendada    | Date           | Incluir hora: Sim, Formato: DD/MM/YYYY HH:mm
status                | Single Select  | Opções: pendente (azul), postado (verde), erro (vermelho)
postado_em            | Date           | Incluir hora: Sim, Formato: DD/MM/YYYY HH:mm
erro                  | Long Text      | -
```

### 8. Obter API Token

1. Clique no avatar (canto superior direito)
2. **Settings** → **API tokens**
3. **Create token**
4. Nome: "WhatsApp Bot"
5. **Copie o token gerado**

### 9. Obter Table ID

1. Abra a tabela "Posts Agendados"
2. URL será: `http://192.168.1.71:8000/database/XXX/table/YYY`
3. Anote o `YYY` (Table ID)

## ⚙️ CONFIGURAR BOT WHATSAPP

### 1. Atualizar .env no Windows

No seu projeto do bot, edite `.env`:

```env
# Baserow
BASEROW_URL=http://192.168.1.71:8000
BASEROW_TOKEN=seu_token_copiado_aqui
BASEROW_TABLE_ID=123
BASEROW_CHECK_INTERVAL=5
```

### 2. Instalar Dependência Axios

```bash
npm install axios
```

### 3. Atualizar package.json

Adicione `axios` se ainda não tiver:

```json
{
  "dependencies": {
    "axios": "^1.6.0"
  }
}
```

## 🧪 TESTAR INTEGRAÇÃO

### 1. Adicionar Post de Teste no Baserow

1. Abra `http://192.168.1.71:8000`
2. Vá na tabela "Posts Agendados"
3. Clique **+ Add row**
4. Preencha:
   - **imagem**: Upload uma foto de teste
   - **legenda**: "🧪 Teste de postagem automática"
   - **data_hora_agendada**: Data/hora atual + 2 minutos
   - **status**: pendente

### 2. Iniciar Bot

```bash
# No Windows
npm run dev
```

**Logs esperados:**
```
✅ Baserow Status Scheduler iniciado (verificando a cada 5 min)
🔍 Verificando posts pendentes no Baserow...
📋 1 post(s) pendente(s) encontrado(s)
📤 Processando post 1...
✅ Imagem baixada: teste.jpg
✅ Post 1 publicado com sucesso!
✅ Status atualizado: Post 1 -> postado
```

### 3. Verificar no Baserow

- Status mudou para "postado" ✅
- Campo "postado_em" preenchido ✅

## 🔧 COMANDOS ÚTEIS

### Gerenciar Baserow

```bash
# Ver logs
docker compose logs -f baserow

# Parar
docker compose stop

# Iniciar
docker compose start

# Reiniciar
docker compose restart

# Parar e remover (mantém dados)
docker compose down

# Parar e remover TUDO (apaga dados!)
docker compose down -v

# Ver uso de recursos
docker stats baserow

# Backup do volume
docker run --rm -v baserow_baserow_data:/data -v $(pwd):/backup ubuntu tar czf /backup/baserow-backup.tar.gz /data
```

### Verificar Conectividade

```bash
# Do Windows, testar API
curl http://192.168.1.71:8000/api/health/

# Testar com token
curl -H "Authorization: Token SEU_TOKEN" http://192.168.1.71:8000/api/database/rows/table/123/
```

## 🔒 SEGURANÇA

### 1. Firewall (Opcional)

```bash
# Permitir apenas rede local
sudo ufw allow from 192.168.1.0/24 to any port 8000
sudo ufw enable
```

### 2. HTTPS com Nginx Reverse Proxy (Opcional)

```bash
# Instalar Nginx
sudo apt install -y nginx certbot python3-certbot-nginx

# Criar configuração
sudo nano /etc/nginx/sites-available/baserow
```

**Conteúdo:**
```nginx
server {
    listen 80;
    server_name 192.168.1.71;

    location / {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
# Ativar configuração
sudo ln -s /etc/nginx/sites-available/baserow /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

## 📊 MONITORAMENTO

### Script de Monitoramento

```bash
# Criar script
nano ~/baserow/monitor.sh
```

**Conteúdo:**
```bash
#!/bin/bash

while true; do
    clear
    echo "=== BASEROW STATUS ==="
    echo ""
    docker compose ps
    echo ""
    echo "=== RECURSOS ==="
    docker stats baserow --no-stream
    echo ""
    echo "=== ÚLTIMOS LOGS ==="
    docker compose logs --tail=10 baserow
    sleep 30
done
```

```bash
# Tornar executável
chmod +x ~/baserow/monitor.sh

# Executar
./monitor.sh
```

## 🐛 TROUBLESHOOTING

### Container não inicia

```bash
# Ver logs detalhados
docker compose logs baserow

# Verificar portas em uso
sudo netstat -tulpn | grep 8000

# Remover e recriar
docker compose down
docker compose up -d
```

### Não consegue acessar do Windows

```bash
# No Debian, verificar se porta está aberta
sudo netstat -tulpn | grep 8000

# Testar localmente
curl http://localhost:8000

# Verificar firewall
sudo ufw status

# Ping do Windows
ping 192.168.1.71
```

### Erro de permissão no volume

```bash
# Ajustar permissões
sudo chown -R 9999:9999 /var/lib/docker/volumes/baserow_baserow_data
```

## 📈 PERFORMANCE

### Otimizações

```yaml
# docker-compose.yml otimizado
services:
  baserow:
    # ... configurações anteriores ...
    environment:
      - BASEROW_AMOUNT_OF_WORKERS=2  # Aumentar workers
      - BASEROW_CELERY_BEAT_DEBUG_LEVEL=INFO
    deploy:
      resources:
        limits:
          cpus: '2'
          memory: 2G
        reservations:
          cpus: '1'
          memory: 1G
```

## 🎯 CHECKLIST DE INSTALAÇÃO

- [ ] Docker instalado no Debian
- [ ] docker-compose.yml criado
- [ ] Baserow rodando (`docker compose ps`)
- [ ] Acessível em `http://192.168.1.71:8000`
- [ ] Conta criada
- [ ] Database "WhatsApp Bot" criada
- [ ] Table "Posts Agendados" criada
- [ ] Campos configurados
- [ ] API Token gerado
- [ ] Table ID anotado
- [ ] `.env` configurado no bot
- [ ] Post de teste criado
- [ ] Bot conectado e funcionando

## 🎉 PRÓXIMOS PASSOS

1. ✅ Subir Baserow no Debian
2. ✅ Configurar tabela
3. ✅ Obter credenciais
4. ✅ Configurar bot
5. ✅ Testar postagem
6. ⏳ Adicionar posts reais
7. ⏳ Monitorar logs
8. ⏳ Ajustar intervalo de verificação

---

**Servidor:** 192.168.1.71  
**Porta:** 8000  
**URL:** http://192.168.1.71:8000  
**Status:** Pronto para uso! 🚀
