import * as fs from 'fs';
import * as path from 'path';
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

        if (!fs.existsSync(dir)) {
            return files;
        }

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

        switch (ext) {
            case '.txt':
            case '.md':
                return this.loadTextFile(filePath);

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

    private chunkText(text: string, chunkSize: number = 1000, overlap: number = 200): string[] {
        const chunks: string[] = [];
        let start = 0;

        while (start < text.length) {
            const end = Math.min(start + chunkSize, text.length);
            const chunk = text.slice(start, end);
            chunks.push(chunk.trim());
            start += chunkSize - overlap;
        }

        return chunks.filter(chunk => chunk.length > 50);
    }

    private getCategoryFromPath(filePath: string): string {
        const parts = filePath.split(path.sep);
        const knowledgeIndex = parts.findIndex(p => p === 'knowledge');

        if (knowledgeIndex >= 0 && knowledgeIndex < parts.length - 1) {
            return parts[knowledgeIndex + 1];
        }

        return 'general';
    }
}
