# 🤖 Bot WhatsApp Enterprise v2.0

Bot WhatsApp profissional com **Inteligência Artificial**, **RAG (Retrieval Augmented Generation)**, **Analytics** e **Automação Avançada**.

## ✨ Funcionalidades

### 🧠 Inteligência Artificial
- ✅ **Google Gemini AI** - Respostas inteligentes e contextuais
- ✅ **Sistema RAG** - Base de conhecimento inteligente com Pinecone
- ✅ **Histórico de conversa** - Contexto persistente por contato
- ✅ **Personalidade customizável** - System prompt editável

### 📊 Analytics e Métricas
- ✅ **Rastreamento completo** - Mensagens, comandos, conversas
- ✅ **Métricas de performance** - Tempo de resposta, taxa de sucesso
- ✅ **Relatórios automáticos** - Estatísticas em tempo real
- ✅ **Dashboard de analytics** - Visualização de dados

### 🎯 Sistema de Comandos
- ✅ **17+ comandos** - Básicos e administrativos
- ✅ **Modular e extensível** - Fácil adicionar novos comandos
- ✅ **Middleware** - Auth, rate limiting, logging
- ✅ **Menu interativo** - Listas e botões

### 📅 Agendamento
- ✅ **Google Calendar** - Integração completa
- ✅ **Agendamento inteligente** - Detecção de data/hora com IA
- ✅ **Verificação de conflitos** - Evita sobreposição
- ✅ **Lembretes automáticos** - Notificações antes do evento

### 📸 Status Automático
- ✅ **Postagem agendada** - Horários programáveis
- ✅ **Monitoramento de pastas** - Detecta novos arquivos
- ✅ **Legendas personalizadas** - Por arquivo ou padrão
- ✅ **Fila inteligente** - Ordem sequencial ou aleatória

### 🛡️ Segurança e Controle
- ✅ **Detecção de intervenção humana** - Pausa automática
- ✅ **Sistema de permissões** - Comandos admin protegidos
- ✅ **Rate limiting** - Proteção contra spam
- ✅ **Validações robustas** - CPF, CNPJ, email, telefone

---

## 🚀 Instalação Rápida

### 1. Pré-requisitos
- Node.js 16+ instalado
- Conta Google (para Gemini AI)
- Conta Pinecone (opcional, para RAG)

### 2. Clonar e Instalar

```bash
git clone <seu-repositorio>
cd baileys_whaileys_button_list
npm install
```

### 3. Configurar

```bash
# Copiar arquivo de exemplo
copy .env.example .env

# Editar .env e adicionar suas chaves
notepad .env
```

**Configurações mínimas:**
```env
GEMINI_API_KEY=sua_chave_aqui
```

**Configurações opcionais:**
```env
PINECONE_API_KEY=sua_chave_aqui
RAG_ENABLED=true
ADMIN_NUMBERS=5511999999999
```

### 4. Executar

```bash
# Desenvolvimento
npm run dev

# Produção
npm run build
npm start
```

### 5. Conectar WhatsApp

1. Escaneie o QR Code que aparece no terminal
2. Aguarde a mensagem: `✅ Bot conectado ao WhatsApp com sucesso!`
3. Envie `/ajuda` para ver todos os comandos

---

## 📱 Comandos Disponíveis

### Comandos Gerais
| Comando | Descrição |
|---------|-----------|
| `/ajuda` | Mostra menu de ajuda completo |
| `/lista` | Lista de serviços disponíveis |
| `/botoes` | Botões de ação rápida |
| `/info` | Informações do sistema |
| `/ping` | Testa conectividade |

### Comandos de IA
| Comando | Descrição |
|---------|-----------|
| `/limpar` | Limpa histórico de conversa |

### Comandos de Agenda
| Comando | Descrição |
|---------|-----------|
| `/agenda` | Ver próximos eventos |

### Comandos de Status
| Comando | Descrição |
|---------|-----------|
| `/statusnow` | Posta próxima mídia imediatamente |
| `/fila` | Mostra estatísticas da fila |

### Comandos Admin (requer autorização)
| Comando | Descrição |
|---------|-----------|
| `/analytics` | Ver métricas e estatísticas |
| `/broadcast` | Enviar mensagem para todos |
| `/backup` | Criar backup dos dados |
| `/logs` | Ver logs recentes |
| `/config` | Gerenciar configurações |
| `/test-gemini` | Testar conexão com IA |
| `/reset` | Resetar bot |
| `/reativar` | Reativar após intervenção manual |

---

## 🧠 Sistema RAG (Base de Conhecimento)

### O que é RAG?

RAG (Retrieval Augmented Generation) permite que o bot responda perguntas baseadas em documentação real, reduzindo alucinações da IA.

### Como Configurar

1. **Criar conta no Pinecone** (gratuito)
   - Acesse: https://www.pinecone.io/
   - Crie uma API key

2. **Configurar .env**
   ```env
   PINECONE_API_KEY=sua_chave_aqui
   RAG_ENABLED=true
   ```

3. **Adicionar documentos**
   - Coloque arquivos `.md` ou `.txt` em `./knowledge`
   - Organize em subpastas (ex: `knowledge/servicos/`, `knowledge/faq/`)

4. **Indexar conhecimento**
   ```bash
   npm run rag:index
   ```

5. **Testar**
   - Pergunte algo relacionado aos documentos
   - Ex: "Quanto custa um site?"
   - O bot responderá com base na documentação

### Exemplo de Estrutura

```
knowledge/
├── servicos/
│   ├── infraestrutura.md
│   ├── desenvolvimento.md
│   └── automacao.md
└── faq/
    └── precos-e-prazos.md
```

---

## 📊 Analytics

O bot rastreia automaticamente:
- Total de mensagens recebidas
- Conversas ativas
- Comandos mais usados
- Tempo médio de resposta do Gemini
- Taxa de sucesso de agendamentos
- Erros e tipos

**Ver métricas:**
```
/analytics
```

---

## 🔧 Configuração Avançada

### Google Calendar

1. Siga o guia: `config/GOOGLE_SETUP.md`
2. Configure credenciais
3. Ative no `.env`:
   ```env
   GOOGLE_CALENDAR_ENABLED=true
   ```

### Status Automático

1. Configure horários em `config/status-scheduler.json`
2. Adicione mídias em `media/status/`
3. (Opcional) Configure legendas em `media/status/captions.json`

### Personalizar Personalidade

Edite `prompts/jefferson.txt` para mudar o comportamento do bot.

---

## 🏗️ Arquitetura

```
src/
├── core/
│   └── CommandRegistry.ts          # Sistema de comandos
├── commands/
│   ├── BasicCommands.ts            # Comandos básicos
│   └── AdminCommands.ts            # Comandos admin
├── features/
│   ├── ai/
│   │   ├── VectorDatabase.ts       # Cliente Pinecone
│   │   ├── EmbeddingService.ts     # Embeddings
│   │   ├── DocumentLoader.ts       # Carregador de docs
│   │   └── RAGSystem.ts            # Sistema RAG
│   └── analytics/
│       └── AnalyticsService.ts     # Analytics
├── utils/
│   ├── validators/                 # Validações
│   └── formatters/                 # Formatações
├── modules/
│   ├── calendar/                   # Google Calendar
│   └── status-scheduler/           # Status automático
└── index.ts                        # Arquivo principal
```

---

## 🐳 Docker

```bash
# Construir e iniciar
docker compose up -d

# Ver logs
docker compose logs -f

# Parar
docker compose down
```

Veja mais em: `DOCKER.md`

---

## 🧪 Testes

```bash
# Executar testes
npm test

# Modo watch
npm run test:watch

# Lint
npm run lint
```

---

## 📚 Documentação

- `ANALISE_E_MELHORIAS.md` - Análise completa e roadmap
- `GUIA_IMPLEMENTACAO.md` - Guia de migração
- `RAG_IMPLEMENTATION.md` - Sistema RAG detalhado
- `RESUMO_EXECUTIVO.md` - Visão executiva
- `IMPLEMENTACAO_COMPLETA.md` - Guia de implementação
- `INDICE_ARQUIVOS.md` - Índice de arquivos

---

## 🔒 Segurança

- ✅ Não compartilhe a pasta `auth/` (credenciais WhatsApp)
- ✅ Não compartilhe o arquivo `.env` (chaves de API)
- ✅ Configure números admin no `.env`
- ✅ Use rate limiting para evitar spam
- ✅ Mantenha dependências atualizadas

---

## 🐛 Troubleshooting

### Bot não conecta
- Verifique se o QR Code foi escaneado
- Delete a pasta `auth/` e tente novamente

### Gemini não responde
- Verifique se `GEMINI_API_KEY` está configurada
- Teste com `/test-gemini`
- Verifique quota da API

### RAG não funciona
- Verifique se Pinecone está configurado
- Execute `npm run rag:index`
- Verifique se há arquivos em `./knowledge`

### Comandos não funcionam
- Verifique se está usando `/` ou `!` antes do comando
- Veja logs de erro no console
- Teste com `/ping`

---

## 💰 Custos

### Gratuito
- Google Gemini: 60 req/min gratuito
- Pinecone: Plano Starter gratuito (100k vetores)
- WhatsApp: Gratuito (via Baileys)

### Pago (opcional)
- Pinecone Standard: $70/mês (5M vetores)
- Google Cloud (Calendar, etc): Conforme uso
- Hospedagem: $5-50/mês

---

## 🤝 Contribuindo

Contribuições são bem-vindas!

1. Fork o projeto
2. Crie uma branch (`git checkout -b feature/NovaFuncionalidade`)
3. Commit suas mudanças (`git commit -m 'Adiciona nova funcionalidade'`)
4. Push para a branch (`git push origin feature/NovaFuncionalidade`)
5. Abra um Pull Request

---

## 📄 Licença

MIT

---

## 📞 Suporte

- **Documentação**: Veja arquivos `.md` na raiz
- **Issues**: Abra uma issue no GitHub
- **Email**: contato@codigo-base.com

---

## 🎉 Changelog

### v2.0.0 (2025-11-24)
- ✅ Sistema modular de comandos
- ✅ Sistema RAG com Pinecone
- ✅ Analytics completo
- ✅ 17+ comandos implementados
- ✅ Validators e Formatters
- ✅ Base de conhecimento inicial
- ✅ Documentação completa

### v1.0.0
- ✅ Versão inicial
- ✅ Comandos básicos
- ✅ Google Calendar
- ✅ Status automático
- ✅ Gemini AI

---

**Desenvolvido com ❤️ por Código-Base**

🌐 www.codigo-base.com
