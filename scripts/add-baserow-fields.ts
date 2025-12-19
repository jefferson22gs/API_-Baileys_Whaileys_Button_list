/**
 * Script para adicionar campos na tabela existente do Baserow
 * Uso: npm run baserow:add-fields
 */

import * as dotenv from 'dotenv';
dotenv.config();

import axios from 'axios';

const BASEROW_URL = process.env.BASEROW_URL || 'http://192.168.1.71';
const BASEROW_TOKEN = process.env.BASEROW_TOKEN || '';
const BASEROW_TABLE_ID = process.env.BASEROW_TABLE_ID || '';

console.log('🚀 Adicionando campos na tabela do Baserow...\n');

if (!BASEROW_TOKEN || !BASEROW_TABLE_ID) {
    console.error('❌ Configuração incompleta!');
    console.log('\n💡 Certifique-se de ter no .env:');
    console.log('   BASEROW_TOKEN=seu_token_aqui');
    console.log('   BASEROW_TABLE_ID=225');
    process.exit(1);
}

console.log('📊 Configuração:');
console.log(`   URL: ${BASEROW_URL}`);
console.log(`   Table ID: ${BASEROW_TABLE_ID}`);
console.log('');

async function createField(fieldData: any): Promise<void> {
    try {
        console.log(`  ➕ Criando campo "${fieldData.name}"...`);

        await axios.post(
            `${BASEROW_URL}/api/database/fields/table/${BASEROW_TABLE_ID}/`,
            fieldData,
            {
                headers: {
                    'Authorization': `Token ${BASEROW_TOKEN}`,
                    'Content-Type': 'application/json',
                }
            }
        );

        console.log(`  ✅ Campo "${fieldData.name}" criado!`);
    } catch (error: any) {
        if (error.response?.data) {
            console.error(`  ❌ Erro ao criar campo "${fieldData.name}":`, error.response.data);
        } else {
            console.error(`  ❌ Erro ao criar campo "${fieldData.name}":`, error.message);
        }
    }
}

async function addFields() {
    try {
        console.log('📝 Criando campos...\n');

        // Campo: imagem (File)
        await createField({
            name: 'imagem',
            type: 'file',
        });

        // Campo: legenda (Long Text)
        await createField({
            name: 'legenda',
            type: 'long_text',
        });

        // Campo: data_hora_agendada (Date)
        await createField({
            name: 'data_hora_agendada',
            type: 'date',
            date_format: 'EU',
            date_include_time: true,
            date_time_format: '24',
        });

        // Campo: status (Single Select)
        await createField({
            name: 'status',
            type: 'single_select',
            select_options: [
                { value: 'pendente', color: 'blue' },
                { value: 'postado', color: 'green' },
                { value: 'erro', color: 'red' },
            ],
        });

        // Campo: postado_em (Date)
        await createField({
            name: 'postado_em',
            type: 'date',
            date_format: 'EU',
            date_include_time: true,
            date_time_format: '24',
        });

        // Campo: erro (Long Text)
        await createField({
            name: 'erro',
            type: 'long_text',
        });

        console.log('');
        console.log('🎉 Campos criados com sucesso!');
        console.log('');
        console.log('📋 Campos adicionados:');
        console.log('   1. imagem (File)');
        console.log('   2. legenda (Long Text)');
        console.log('   3. data_hora_agendada (Date com hora)');
        console.log('   4. status (Single Select)');
        console.log('   5. postado_em (Date com hora)');
        console.log('   6. erro (Long Text)');
        console.log('');
        console.log('✅ Tabela pronta para uso!');
        console.log('');
        console.log('🧪 Teste agora:');
        console.log('   npm run baserow:read');
        console.log('');

    } catch (error) {
        console.error('\n❌ Erro durante a criação dos campos');
        process.exit(1);
    }
}

addFields();
