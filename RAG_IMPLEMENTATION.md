# 🧠 Sistema RAG (Retrieval Augmented Generation) - Proposta de Implementação

## 📋 O que é RAG?

RAG (Retrieval Augmented Generation) é uma técnica que combina:
- **Retrieval**: Busca de informações relevantes em uma base de conhecimento
- **Augmented**: Enriquecimento do contexto com essas informações
- **Generation**: Geração de respostas usando LLM (Gemini) com o contexto enriquecido

## 🎯 Benefícios para o Bot WhatsApp

✅ **Respostas mais precisas**: Bot responde com base em documentação real
✅ **Reduz alucinações**: LLM tem contexto factual
✅ **Escalável**: Adicione conhecimento sem retreinar
✅ **Atualização fácil**: Basta adicionar novos documentos
✅ **Multilíngue**: Funciona em qualquer idioma

## 🏗️ Arquitetura Proposta

```
┌─────────────────┐
│  Usuário envia  │
│    pergunta     │
└────────┬────────┘
         │
         ▼
┌─────────────────────────────────┐
│  1. Gerar Embedding da Pergunta │
│     (text-embedding-004)        │
└────────┬────────────────────────┘
         │
         ▼
┌─────────────────────────────────┐
│  2. Buscar Documentos Similares │
│     (Vector Database)           │
└────────┬────────────────────────┘
         │
         ▼
┌─────────────────────────────────┐
│  3. Montar Contexto Enriquecido │
│     (Top 3-5 documentos)        │
└────────┬────────────────────────┘
         │
         ▼
┌─────────────────────────────────┐
│  4. Gerar Resposta com Gemini   │
│     (com contexto)              │
└────────┬────────────────────────┘
         │
         ▼
┌─────────────────┐
│  Resposta para  │
│     usuário     │
└─────────────────┘
```

## 📦 Dependências Necessárias

```json
{
  "dependencies": {
    "@google/generative-ai": "^0.21.0",
    "@pinecone-database/pinecone": "^2.0.0",
    "pdf-parse": "^1.1.1",
    "mammoth": "^1.6.0",
    "cheerio": "^1.0.0-rc.12",
    "langchain": "^0.1.0"
  }
}
```

## 🔧 Implementação

### 1. Vector Database Client

```typescript
// src/features/ai/VectorDatabase.ts
import { Pinecone } from '@pinecone-database/pinecone';

export interface Document {
  id: string;
  content: string;
  metadata: {
    source: string;
    title?: string;
    category?: string;
    createdAt: Date;
  };
}

export interface SearchResult {
  id: string;
  score: number;
  content: string;
  metadata: any;
}

export class VectorDatabase {
  private client: Pinecone;
  private indexName: string = 'whatsapp-bot-knowledge';

  constructor(apiKey: string) {
    this.client = new Pinecone({ apiKey });
  }

  async initialize() {
    // Criar índice se não existir
    const indexes = await this.client.listIndexes();
    
    if (!indexes.indexes?.find(i => i.name === this.indexName)) {
      await this.client.createIndex({
        name: this.indexName,
        dimension: 768, // Dimensão do text-embedding-004
        metric: 'cosine',
        spec: {
          serverless: {
            cloud: 'aws',
            region: 'us-east-1'
          }
        }
      });
      
      console.log('✅ Índice Pinecone criado');
    }
  }

  async upsert(documents: Document[], embeddings: number[][]) {
    const index = this.client.index(this.indexName);
    
    const vectors = documents.map((doc, i) => ({
      id: doc.id,
      values: embeddings[i],
      metadata: {
        content: doc.content,
        ...doc.metadata
      }
    }));

    await index.upsert(vectors);
    console.log(`✅ ${documents.length} documentos indexados`);
  }

  async search(queryEmbedding: number[], topK: number = 5): Promise<SearchResult[]> {
    const index = this.client.index(this.indexName);
    
    const results = await index.query({
      vector: queryEmbedding,
      topK,
      includeMetadata: true
    });

    return results.matches?.map(match => ({
      id: match.id,
      score: match.score || 0,
      content: match.metadata?.content as string || '',
      metadata: match.metadata
    })) || [];
  }

  async delete(ids: string[]) {
    const index = this.client.index(this.indexName);
    await index.deleteMany(ids);
  }

  async deleteAll() {
    const index = this.client.index(this.indexName);
    await index.deleteAll();
  }
}
```

### 2. Embedding Service

```typescript
// src/features/ai/EmbeddingService.ts
import { GoogleGenerativeAI } from '@google/generative-ai';

export class EmbeddingService {
  private genAI: GoogleGenerativeAI;
  private model: string = 'text-embedding-004';

  constructor(apiKey: string) {
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  async embed(text: string): Promise<number[]> {
    const model = this.genAI.getGenerativeModel({ model: this.model });
    const result = await model.embedContent(text);
    return result.embedding.values;
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    const embeddings: number[][] = [];
    
    // Processar em lotes de 100 (limite da API)
    for (let i = 0; i < texts.length; i += 100) {
      const batch = texts.slice(i, i + 100);
      const batchEmbeddings = await Promise.all(
        batch.map(text => this.embed(text))
      );
      embeddings.push(...batchEmbeddings);
      
      // Rate limiting
      if (i + 100 < texts.length) {
        await new Promise(r => setTimeout(r, 1000));
      }
    }

    return embeddings;
  }
}
```

### 3. Document Loader

```typescript
// src/features/ai/DocumentLoader.ts
import * as fs from 'fs';
import * as path from 'path';
import pdf from 'pdf-parse';
import mammoth from 'mammoth';
import { Document } from './VectorDatabase';

export class DocumentLoader {
  private knowledgeDir: string;

  constructor(knowledgeDir: string = './knowledge') {
    this.knowledgeDir = knowledgeDir;
    
    if (!fs.existsSync(knowledgeDir)) {
      fs.mkdirSync(knowledgeDir, { recursive: true });
    }
  }

  async loadAll(): Promise<Document[]> {
    const documents: Document[] = [];
    const files = this.getAllFiles(this.knowledgeDir);

    for (const file of files) {
      try {
        const docs = await this.loadFile(file);
        documents.push(...docs);
      } catch (error) {
        console.error(`Erro ao carregar ${file}:`, error);
      }
    }

    return documents;
  }

  private getAllFiles(dir: string): string[] {
    const files: string[] = [];
    const items = fs.readdirSync(dir);

    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);

      if (stat.isDirectory()) {
        files.push(...this.getAllFiles(fullPath));
      } else {
        files.push(fullPath);
      }
    }

    return files;
  }

  private async loadFile(filePath: string): Promise<Document[]> {
    const ext = path.extname(filePath).toLowerCase();
    const fileName = path.basename(filePath);

    switch (ext) {
      case '.txt':
      case '.md':
        return this.loadTextFile(filePath);
      
      case '.pdf':
        return this.loadPdfFile(filePath);
      
      case '.docx':
        return this.loadDocxFile(filePath);
      
      default:
        console.warn(`Formato não suportado: ${ext}`);
        return [];
    }
  }

  private async loadTextFile(filePath: string): Promise<Document[]> {
    const content = fs.readFileSync(filePath, 'utf-8');
    const chunks = this.chunkText(content);

    return chunks.map((chunk, i) => ({
      id: `${path.basename(filePath)}_chunk_${i}`,
      content: chunk,
      metadata: {
        source: filePath,
        title: path.basename(filePath),
        category: this.getCategoryFromPath(filePath),
        createdAt: fs.statSync(filePath).mtime
      }
    }));
  }

  private async loadPdfFile(filePath: string): Promise<Document[]> {
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdf(dataBuffer);
    const chunks = this.chunkText(data.text);

    return chunks.map((chunk, i) => ({
      id: `${path.basename(filePath)}_chunk_${i}`,
      content: chunk,
      metadata: {
        source: filePath,
        title: path.basename(filePath),
        category: this.getCategoryFromPath(filePath),
        createdAt: fs.statSync(filePath).mtime
      }
    }));
  }

  private async loadDocxFile(filePath: string): Promise<Document[]> {
    const result = await mammoth.extractRawText({ path: filePath });
    const chunks = this.chunkText(result.value);

    return chunks.map((chunk, i) => ({
      id: `${path.basename(filePath)}_chunk_${i}`,
      content: chunk,
      metadata: {
        source: filePath,
        title: path.basename(filePath),
        category: this.getCategoryFromPath(filePath),
        createdAt: fs.statSync(filePath).mtime
      }
    }));
  }

  private chunkText(text: string, chunkSize: number = 1000, overlap: number = 200): string[] {
    const chunks: string[] = [];
    let start = 0;

    while (start < text.length) {
      const end = Math.min(start + chunkSize, text.length);
      const chunk = text.slice(start, end);
      chunks.push(chunk.trim());
      start += chunkSize - overlap;
    }

    return chunks.filter(chunk => chunk.length > 50); // Ignorar chunks muito pequenos
  }

  private getCategoryFromPath(filePath: string): string {
    const parts = filePath.split(path.sep);
    const knowledgeIndex = parts.indexOf('knowledge');
    
    if (knowledgeIndex >= 0 && knowledgeIndex < parts.length - 1) {
      return parts[knowledgeIndex + 1];
    }

    return 'general';
  }
}
```

### 4. RAG System

```typescript
// src/features/ai/RAGSystem.ts
import { GoogleGenerativeAI } from '@google/generative-ai';
import { VectorDatabase, Document } from './VectorDatabase';
import { EmbeddingService } from './EmbeddingService';
import { DocumentLoader } from './DocumentLoader';

export class RAGSystem {
  private vectorDB: VectorDatabase;
  private embeddings: EmbeddingService;
  private documentLoader: DocumentLoader;
  private genAI: GoogleGenerativeAI;
  private model: string;

  constructor(
    geminiApiKey: string,
    pineconeApiKey: string,
    model: string = 'gemini-2.0-flash'
  ) {
    this.vectorDB = new VectorDatabase(pineconeApiKey);
    this.embeddings = new EmbeddingService(geminiApiKey);
    this.documentLoader = new DocumentLoader();
    this.genAI = new GoogleGenerativeAI(geminiApiKey);
    this.model = model;
  }

  async initialize() {
    await this.vectorDB.initialize();
    console.log('✅ RAG System inicializado');
  }

  async indexKnowledge() {
    console.log('📚 Carregando documentos...');
    const documents = await this.documentLoader.loadAll();
    
    if (documents.length === 0) {
      console.warn('⚠️ Nenhum documento encontrado em ./knowledge');
      return;
    }

    console.log(`📄 ${documents.length} chunks carregados`);
    console.log('🔄 Gerando embeddings...');
    
    const embeddings = await this.embeddings.embedBatch(
      documents.map(d => d.content)
    );

    console.log('💾 Indexando no Pinecone...');
    await this.vectorDB.upsert(documents, embeddings);
    
    console.log('✅ Base de conhecimento indexada!');
  }

  async query(question: string, topK: number = 3): Promise<string> {
    // 1. Gerar embedding da pergunta
    const questionEmbedding = await this.embeddings.embed(question);

    // 2. Buscar documentos relevantes
    const results = await this.vectorDB.search(questionEmbedding, topK);

    if (results.length === 0) {
      return this.generateWithoutContext(question);
    }

    // 3. Montar contexto
    const context = results
      .map((r, i) => `[Documento ${i + 1}]\n${r.content}`)
      .join('\n\n---\n\n');

    // 4. Gerar resposta com contexto
    const prompt = `Você é um assistente especializado da Código-Base.

Use APENAS as informações do contexto abaixo para responder a pergunta.
Se a informação não estiver no contexto, diga que não sabe.

CONTEXTO:
${context}

PERGUNTA: ${question}

RESPOSTA:`;

    const model = this.genAI.getGenerativeModel({ model: this.model });
    const result = await model.generateContent(prompt);
    
    return result.response.text();
  }

  private async generateWithoutContext(question: string): Promise<string> {
    const model = this.genAI.getGenerativeModel({ model: this.model });
    const result = await model.generateContent(question);
    return result.response.text();
  }

  async reindex() {
    console.log('🔄 Reindexando base de conhecimento...');
    await this.vectorDB.deleteAll();
    await this.indexKnowledge();
  }
}
```

### 5. Integração com o Bot

```typescript
// src/index.ts (adicionar)
import { RAGSystem } from './features/ai/RAGSystem';

// Inicializar RAG (se configurado)
let ragSystem: RAGSystem | null = null;

const PINECONE_API_KEY = process.env.PINECONE_API_KEY || '';
const RAG_ENABLED = GEMINI_API_KEY !== '' && PINECONE_API_KEY !== '';

if (RAG_ENABLED) {
  try {
    ragSystem = new RAGSystem(GEMINI_API_KEY, PINECONE_API_KEY, GEMINI_MODEL);
    await ragSystem.initialize();
    
    // Indexar conhecimento na primeira vez
    // await ragSystem.indexKnowledge();
    
    console.log('✅ RAG System habilitado');
  } catch (error) {
    console.error('❌ Erro ao inicializar RAG:', error);
  }
}

// Modificar processWithGemini para usar RAG
async function processWithGemini(
  textMessage: string,
  remoteJid: string,
  systemPrompt: string
): Promise<string | null> {
  if (!GEMINI_ENABLED) return null;

  try {
    // Se RAG estiver habilitado, usar ele
    if (ragSystem) {
      return await ragSystem.query(textMessage);
    }

    // Caso contrário, usar Gemini normal
    // ... código existente
  } catch (error) {
    console.error('❌ Erro ao processar com Gemini:', error);
    return null;
  }
}
```

## 📁 Estrutura de Conhecimento

```
knowledge/
├── servicos/
│   ├── infraestrutura.md
│   ├── desenvolvimento.md
│   └── automacao.md
├── faq/
│   ├── precos.md
│   ├── prazos.md
│   └── suporte.md
├── tutoriais/
│   ├── como-agendar.md
│   └── como-solicitar-orcamento.md
└── produtos/
    ├── produto-a.pdf
    └── produto-b.docx
```

## 🔧 Comandos de Gerenciamento

```typescript
// Comando para reindexar conhecimento
export class ReindexCommand implements ICommand {
  name = 'reindex';
  description = 'Reindexa a base de conhecimento';
  category = 'admin' as const;
  requiresAuth = true;

  constructor(private ragSystem: RAGSystem) {}

  async execute(socket: WASocket, message: proto.IWebMessageInfo): Promise<void> {
    const remoteJid = message.key.remoteJid!;

    await socket.sendMessage(remoteJid, {
      text: '🔄 Reindexando base de conhecimento...'
    });

    await this.ragSystem.reindex();

    await socket.sendMessage(remoteJid, {
      text: '✅ Base de conhecimento reindexada com sucesso!'
    });
  }
}
```

## 📊 Exemplo de Uso

### Sem RAG
```
Usuário: Quanto custa um site?
Bot: Os preços variam bastante... [resposta genérica]
```

### Com RAG
```
Usuário: Quanto custa um site?
Bot: De acordo com nossa tabela de preços:
- Site institucional: R$ 2.500 - R$ 5.000
- E-commerce: R$ 8.000 - R$ 15.000
- Sistema customizado: A partir de R$ 20.000

Os valores dependem da complexidade e funcionalidades.
Quer agendar uma reunião para discutir seu projeto?
```

## 💰 Custos Estimados

### Pinecone (Vector Database)
- **Starter Plan**: Grátis
  - 1 índice
  - 100k vetores
  - Suficiente para começar

- **Standard Plan**: $70/mês
  - Múltiplos índices
  - 5M vetores
  - Produção

### Google Gemini
- **Embedding API**: Grátis até 1500 req/dia
- **Gemini API**: Grátis até 60 req/min

### Total Inicial
- **Desenvolvimento**: 0 (usando planos gratuitos)
- **Produção**: ~$70/mês

## 🎯 Próximos Passos

1. ✅ Instalar dependências
2. ✅ Criar conta no Pinecone
3. ✅ Adicionar documentos em `./knowledge`
4. ✅ Configurar variáveis de ambiente
5. ✅ Executar indexação inicial
6. ✅ Testar queries

## 🔐 Variáveis de Ambiente

```env
# .env
GEMINI_API_KEY=sua_chave_aqui
PINECONE_API_KEY=sua_chave_aqui
GEMINI_MODEL=gemini-2.0-flash
RAG_ENABLED=true
```

## 📚 Recursos

- [Pinecone Documentation](https://docs.pinecone.io/)
- [Google Embeddings API](https://ai.google.dev/docs/embeddings_guide)
- [RAG Best Practices](https://www.pinecone.io/learn/retrieval-augmented-generation/)

---

**Criado por:** Antigravity AI Assistant
**Data:** 2025-11-24
**Versão:** 1.0
