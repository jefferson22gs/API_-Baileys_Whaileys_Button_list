/**
 * Script para indexar base de conhecimento no Pinecone
 * Uso: npm run rag:index
 */

import * as dotenv from 'dotenv';
dotenv.config();

import { RAGSystem } from '../src/features/ai/RAGSystem';

async function main() {
    console.log('🚀 Iniciando indexação da base de conhecimento...\n');

    const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
    const PINECONE_API_KEY = process.env.PINECONE_API_KEY || '';

    if (!GEMINI_API_KEY) {
        console.error('❌ GEMINI_API_KEY não configurada no .env');
        process.exit(1);
    }

    if (!PINECONE_API_KEY) {
        console.error('❌ PINECONE_API_KEY não configurada no .env');
        console.log('\n💡 Dica: Crie uma conta gratuita em https://www.pinecone.io/');
        process.exit(1);
    }

    try {
        // Inicializar RAG System
        const ragSystem = new RAGSystem(
            GEMINI_API_KEY,
            PINECONE_API_KEY,
            process.env.GEMINI_MODEL || 'gemini-2.0-flash'
        );

        await ragSystem.initialize();

        if (!ragSystem.isEnabled()) {
            console.error('❌ RAG System não pôde ser inicializado');
            process.exit(1);
        }

        // Indexar conhecimento
        await ragSystem.indexKnowledge();

        console.log('\n✅ Indexação concluída com sucesso!');
        console.log('\n💡 Agora o bot pode responder perguntas baseadas na documentação em ./knowledge');

    } catch (error: any) {
        console.error('\n❌ Erro durante indexação:', error.message);
        process.exit(1);
    }
}

main();
