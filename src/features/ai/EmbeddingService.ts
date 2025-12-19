import { GoogleGenerativeAI } from '@google/generative-ai';

export class EmbeddingService {
    private genAI: GoogleGenerativeAI;
    private model: string = 'text-embedding-004';

    constructor(apiKey: string) {
        this.genAI = new GoogleGenerativeAI(apiKey);
    }

    async embed(text: string): Promise<number[]> {
        try {
            const model = this.genAI.getGenerativeModel({ model: this.model });
            const result = await model.embedContent(text);
            return result.embedding.values;
        } catch (error) {
            console.error('Erro ao gerar embedding:', error);
            throw error;
        }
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
