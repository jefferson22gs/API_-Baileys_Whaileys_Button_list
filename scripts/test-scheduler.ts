/**
 * Script para testar o Baserow Scheduler
 */

import * as dotenv from 'dotenv';
dotenv.config();

import { BaserowClient } from '../src/features/baserow/BaserowClient';

const BASEROW_URL = process.env.BASEROW_URL || '';
const BASEROW_TOKEN = process.env.BASEROW_TOKEN || '';
const BASEROW_TABLE_ID = process.env.BASEROW_TABLE_ID || '';

console.log('🧪 Testando Baserow Scheduler...\n');

async function testScheduler() {
    const client = new BaserowClient(BASEROW_URL, BASEROW_TOKEN, BASEROW_TABLE_ID);

    console.log('🔍 Buscando posts pendentes...');
    const posts = await client.getPendingPosts();

    console.log(`📋 Posts pendentes encontrados: ${posts.length}\n`);

    if (posts.length > 0) {
        posts.forEach((post, index) => {
            console.log(`Post ${index + 1}:`);
            console.log(`  - ID: ${post.id}`);
            console.log(`  - Legenda: ${post.legenda}`);
            console.log(`  - Status: ${post.status}`);
            console.log(`  - Agendado para: ${post.data_hora_agendada}`);
            console.log(`  - Tem imagem: ${post.imagem && post.imagem.length > 0 ? 'Sim' : 'Não'}`);
            if (post.imagem && post.imagem.length > 0) {
                console.log(`  - URL da imagem: ${post.imagem[0].url}`);
            }
            console.log('');
        });
    } else {
        console.log('ℹ️ Nenhum post pendente encontrado.');
        console.log('\n💡 Verifique:');
        console.log('   1. Status está "pendente"?');
        console.log('   2. Data/hora já passou?');
        console.log('   3. Campos estão preenchidos?');
    }
}

testScheduler();
