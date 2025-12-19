/**
 * Script para criar automaticamente a tabela "Posts Agendados" no Baserow
 * Uso: npm run baserow:setup
 */

import * as dotenv from 'dotenv';
dotenv.config();

import axios from 'axios';

const BASEROW_URL = process.env.BASEROW_URL || 'http://192.168.1.71';
const BASEROW_TOKEN = process.env.BASEROW_TOKEN || '';

async function createDatabase(name: string): Promise<number> {
    try {
        console.log(`📦 Criando database "${name}"...`);

        const response = await axios.post(
            `${BASEROW_URL}/api/applications/`,
            {
                name: name,
                type: 'database',
            },
            {
                headers: {
                    'Authorization': `Token ${BASEROW_TOKEN}`,
                    'Content-Type': 'application/json',
                }
            }
        );

        console.log(`✅ Database criado! ID: ${response.data.id}`);
        return response.data.id;
    } catch (error: any) {
        if (error.response?.data) {
            console.error('❌ Erro ao criar database:', error.response.data);
        } else {
            console.error('❌ Erro ao criar database:', error.message);
        }
        throw error;
    }
}

async function createTable(databaseId: number, name: string): Promise<number> {
    try {
        console.log(`📋 Criando tabela "${name}"...`);

        const response = await axios.post(
            `${BASEROW_URL}/api/database/tables/database/${databaseId}/`,
            {
                name: name,
            },
            {
                headers: {
                    'Authorization': `Token ${BASEROW_TOKEN}`,
                    'Content-Type': 'application/json',
                }
            }
        );

        console.log(`✅ Tabela criada! ID: ${response.data.id}`);
        return response.data.id;
    } catch (error: any) {
        if (error.response?.data) {
            console.error('❌ Erro ao criar tabela:', error.response.data);
        } else {
            console.error('❌ Erro ao criar tabela:', error.message);
        }
        throw error;
    }
}

async function createField(tableId: number, fieldData: any): Promise<void> {
    try {
        console.log(`  ➕ Criando campo "${fieldData.name}"...`);

        await axios.post(
            `${BASEROW_URL}/api/database/fields/table/${tableId}/`,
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

async function setupBaserow() {
    console.log('🚀 Iniciando configuração automática do Baserow...\n');

    if (!BASEROW_TOKEN) {
        console.error('❌ BASEROW_TOKEN não configurado no .env');
        console.log('\n💡 Como obter o token:');
        console.log('1. Acesse: ' + BASEROW_URL);
        console.log('2. Clique no avatar (canto superior direito)');
        console.log('3. Settings → API tokens → Create token');
        console.log('4. Copie o token e adicione no .env: BASEROW_TOKEN=seu_token_aqui\n');
        process.exit(1);
    }

    try {
        // 1. Criar Database
        const databaseId = await createDatabase('WhatsApp Bot');
        console.log('');

        // 2. Criar Table
        const tableId = await createTable(databaseId, 'Posts Agendados');
        console.log('');

        // 3. Criar Campos
        console.log('📝 Criando campos...');

        // Campo: imagem (File)
        await createField(tableId, {
            name: 'imagem',
            type: 'file',
        });

        // Campo: legenda (Long Text)
        await createField(tableId, {
            name: 'legenda',
            type: 'long_text',
        });

        // Campo: data_hora_agendada (Date)
        await createField(tableId, {
            name: 'data_hora_agendada',
            type: 'date',
            date_format: 'EU',
            date_include_time: true,
            date_time_format: '24',
        });

        // Campo: status (Single Select)
        await createField(tableId, {
            name: 'status',
            type: 'single_select',
            select_options: [
                { value: 'pendente', color: 'blue' },
                { value: 'postado', color: 'green' },
                { value: 'erro', color: 'red' },
            ],
        });

        // Campo: postado_em (Date)
        await createField(tableId, {
            name: 'postado_em',
            type: 'date',
            date_format: 'EU',
            date_include_time: true,
            date_time_format: '24',
        });

        // Campo: erro (Long Text)
        await createField(tableId, {
            name: 'erro',
            type: 'long_text',
        });

        console.log('');
        console.log('🎉 Configuração concluída com sucesso!\n');
        console.log('📊 Informações importantes:');
        console.log(`   Database ID: ${databaseId}`);
        console.log(`   Table ID: ${tableId}`);
        console.log('');
        console.log('📝 Adicione no seu .env:');
        console.log(`   BASEROW_TABLE_ID=${tableId}`);
        console.log('');
        console.log('🌐 Acesse a tabela em:');
        console.log(`   ${BASEROW_URL}/database/${databaseId}/table/${tableId}`);
        console.log('');

    } catch (error) {
        console.error('\n❌ Erro durante a configuração');
        process.exit(1);
    }
}

setupBaserow();
