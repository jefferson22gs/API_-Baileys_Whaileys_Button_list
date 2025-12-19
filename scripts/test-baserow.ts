/**
 * Script de teste para verificar conexão com Baserow
 */

import * as dotenv from 'dotenv';
dotenv.config();

import axios from 'axios';

const BASEROW_URL = process.env.BASEROW_URL || '';
const BASEROW_TOKEN = process.env.BASEROW_TOKEN || '';

console.log('🔍 Testando configuração do Baserow...\n');
console.log('📊 Variáveis de ambiente:');
console.log(`   BASEROW_URL: ${BASEROW_URL}`);
console.log(`   BASEROW_TOKEN: ${BASEROW_TOKEN ? BASEROW_TOKEN.substring(0, 10) + '...' : 'NÃO CONFIGURADO'}`);
console.log('');

if (!BASEROW_TOKEN) {
    console.error('❌ BASEROW_TOKEN não está configurado!');
    console.log('\n💡 Verifique se o .env contém:');
    console.log('   BASEROW_TOKEN=TT8Ede22pIIKxCScZufpVTR3Eyde6GsU');
    process.exit(1);
}

async function testConnection() {
    // Teste 1: Token com prefixo "Token"
    try {
        console.log('🔌 Teste 1: Autenticação com "Token" prefix...');

        const response = await axios.get(
            `${BASEROW_URL}/api/applications/`,
            {
                headers: {
                    'Authorization': `Token ${BASEROW_TOKEN}`,
                }
            }
        );

        console.log('✅ Teste 1: Sucesso!');
        console.log(`📦 Databases encontrados: ${response.data.length}`);

        if (response.data.length > 0) {
            console.log('\n📋 Databases existentes:');
            response.data.forEach((db: any) => {
                console.log(`   - ${db.name} (ID: ${db.id})`);
            });
        }
        return;

    } catch (error: any) {
        console.log('❌ Teste 1: Falhou');
        if (error.response) {
            console.log(`   Status: ${error.response.status}`);
            console.log(`   Erro: ${JSON.stringify(error.response.data)}`);
        }
    }

    // Teste 2: Bearer token
    try {
        console.log('\n🔌 Teste 2: Autenticação com "Bearer" prefix...');

        const response = await axios.get(
            `${BASEROW_URL}/api/applications/`,
            {
                headers: {
                    'Authorization': `Bearer ${BASEROW_TOKEN}`,
                }
            }
        );

        console.log('✅ Teste 2: Sucesso!');
        console.log(`📦 Databases encontrados: ${response.data.length}`);
        return;

    } catch (error: any) {
        console.log('❌ Teste 2: Falhou');
        if (error.response) {
            console.log(`   Status: ${error.response.status}`);
            console.log(`   Erro: ${JSON.stringify(error.response.data)}`);
        }
    }

    console.log('\n❌ Todos os testes falharam!');
    console.log('\n💡 Possíveis problemas:');
    console.log('   1. Token inválido ou expirado');
    console.log('   2. Token não tem permissões suficientes');
    console.log('   3. Versão do Baserow incompatível');
    console.log('\n🔧 Solução:');
    console.log('   1. Gere um NOVO token no Baserow');
    console.log('   2. Vá em: Avatar → Settings → API tokens');
    console.log('   3. Delete o token antigo');
    console.log('   4. Crie um novo token');
    console.log('   5. Atualize o .env com o novo token');
}

testConnection();
