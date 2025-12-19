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
    private client: Pinecone | null = null;
    private indexName: string = 'whatsapp-bot-knowledge';
    private isInitialized: boolean = false;

    constructor(private apiKey: string) { }

    async initialize() {
        if (!this.apiKey) {
            console.warn('⚠️ Pinecone API key não configurada');
            return;
        }

        try {
            this.client = new Pinecone({ apiKey: this.apiKey });

            // Verificar se índice existe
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

            this.isInitialized = true;
            console.log('✅ Vector Database inicializado');
        } catch (error: any) {
            console.error('❌ Erro ao inicializar Pinecone:', error.message);
            this.isInitialized = false;
        }
    }

    async upsert(documents: Document[], embeddings: number[][]) {
        if (!this.isInitialized || !this.client) {
            throw new Error('Vector Database não inicializado');
        }

        const index = this.client.index(this.indexName);

        const vectors = documents.map((doc, i) => ({
            id: doc.id,
            values: embeddings[i],
            metadata: {
                content: doc.content,
                source: doc.metadata.source,
                title: doc.metadata.title || '',
                category: doc.metadata.category || '',
                createdAt: doc.metadata.createdAt.toISOString() // Converter Date para string ISO
            }
        }));

        await index.upsert(vectors);
        console.log(`✅ ${documents.length} documentos indexados`);
    }

    async search(queryEmbedding: number[], topK: number = 5): Promise<SearchResult[]> {
        if (!this.isInitialized || !this.client) {
            return [];
        }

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
        if (!this.isInitialized || !this.client) return;

        const index = this.client.index(this.indexName);
        await index.deleteMany(ids);
    }

    async deleteAll() {
        if (!this.isInitialized || !this.client) return;

        const index = this.client.index(this.indexName);
        await index.deleteAll();
    }

    isReady(): boolean {
        return this.isInitialized;
    }
}
