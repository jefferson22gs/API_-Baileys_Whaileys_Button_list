import { GoogleGenerativeAI } from '@google/generative-ai';
import { VectorDatabase } from './VectorDatabase';
import { EmbeddingService } from './EmbeddingService';
import { DocumentLoader } from './DocumentLoader';

export class RAGSystem {
    private vectorDB: VectorDatabase;
    private embeddings: EmbeddingService;
    private documentLoader: DocumentLoader;
    private genAI: GoogleGenerativeAI;
    private model: string;
    private enabled: boolean = false;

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
        try {
            await this.vectorDB.initialize();
            this.enabled = this.vectorDB.isReady();

            if (this.enabled) {
                console.log('✅ RAG System inicializado');
            } else {
                console.log('⚠️ RAG System desabilitado (Pinecone não configurado)');
            }
        } catch (error) {
            console.error('❌ Erro ao inicializar RAG System:', error);
            this.enabled = false;
        }
    }

    async indexKnowledge() {
        if (!this.enabled) {
            console.log('⚠️ RAG System não está habilitado');
            return;
        }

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
        if (!this.enabled) {
            return this.generateWithoutContext(question);
        }

        try {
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
        } catch (error) {
            console.error('Erro no RAG query:', error);
            return this.generateWithoutContext(question);
        }
    }

    private async generateWithoutContext(question: string): Promise<string> {
        try {
            const model = this.genAI.getGenerativeModel({ model: this.model });
            const result = await model.generateContent(question);
            return result.response.text();
        } catch (error) {
            console.error('Erro ao gerar resposta:', error);
            return 'Desculpe, não consegui processar sua pergunta no momento.';
        }
    }

    async reindex() {
        if (!this.enabled) {
            console.log('⚠️ RAG System não está habilitado');
            return;
        }

        console.log('🔄 Reindexando base de conhecimento...');
        await this.vectorDB.deleteAll();
        await this.indexKnowledge();
    }

    isEnabled(): boolean {
        return this.enabled;
    }
}
