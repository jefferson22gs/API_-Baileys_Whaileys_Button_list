/**
 * Script para testar leitura de posts do Baserow
 */

import * as dotenv from 'dotenv';
dotenv.config();

import axios from 'axios';

const BASEROW_URL = process.env.BASEROW_URL || '';
const BASEROW_TOKEN = process.env.BASEROW_TOKEN || '';
const BASEROW_TABLE_ID = process.env.BASEROW_TABLE_ID || '';

console.log('🔍 Testando leitura de posts do Baserow...\n');
console.log('📊 Configuração:');
console.log(`   URL: ${BASEROW_URL}`);
console.log(`   Token: ${BASEROW_TOKEN ? BASEROW_TOKEN.substring(0, 10) + '...' : 'NÃO CONFIGURADO'}`);
console.log(`   Table ID: ${BASEROW_TABLE_ID}`);
console.log('');

if (!BASEROW_TOKEN || !BASEROW_TABLE_ID) {
    console.error('❌ Configuração incompleta!');
    console.log('\n💡 Certifique-se de ter no .env:');
    console.log('   BASEROW_URL=http://192.168.1.71');
    console.log('   BASEROW_TOKEN=seu_token_aqui');
    console.log('   BASEROW_TABLE_ID=123');
    process.exit(1);
}

async function testRead() {
    try {
        console.log('📖 Tentando ler posts da tabela...');

        const response = await axios.get(
            `${BASEROW_URL}/api/database/rows/table/${BASEROW_TABLE_ID}/`,
            {
                headers: {
                    'Authorization': `Token ${BASEROW_TOKEN}`,
                }
            }
        );

        console.log('✅ Leitura bem-sucedida!');
        console.log(`📋 Total de posts: ${response.data.count}`);

        if (response.data.results && response.data.results.length > 0) {
            console.log('\n📝 Posts encontrados:\n');

            response.data.results.forEach((post: any, index: number) => {
                console.log(`   Post ${index + 1}:`);
                console.log(`   - ID: ${post.id}`);

                // Mostrar TODOS os campos do post
                console.log('   - Campos disponíveis:');
                Object.keys(post).forEach(key => {
                    if (key !== 'id' && key !== 'order') {
                        const value = post[key];
                        if (value !== null && value !== undefined && value !== '') {
                            console.log(`     • ${key}: ${JSON.stringify(value).substring(0, 100)}`);
                        } else {
                            console.log(`     • ${key}: (vazio)`);
                        }
                    }
                });
                console.log('');
            });
        } else {
            console.log('\nℹ️ Nenhum post encontrado. Adicione um post de teste no Baserow!');
        }

        console.log('🎉 Integração funcionando! O bot consegue ler do Baserow!');

    } catch (error: any) {
        console.error('❌ Erro ao ler posts:');
        if (error.response) {
            console.error(`   Status: ${error.response.status}`);
            console.error(`   Erro: ${JSON.stringify(error.response.data)}`);

            if (error.response.status === 404) {
                console.log('\n💡 Table ID incorreto! Verifique a URL da tabela no navegador.');
            } else if (error.response.status === 401) {
                console.log('\n💡 Token inválido! Gere um novo token no Baserow.');
            }
        } else {
            console.error(`   ${error.message}`);
        }
    }
}

testRead();
