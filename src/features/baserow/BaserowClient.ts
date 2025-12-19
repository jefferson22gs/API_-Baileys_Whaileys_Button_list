import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';

export interface BaserowPost {
    id: number;
    imagem: Array<{
        url: string;
        name: string;
        size: number;
        mime_type: string;
    }>;
    legenda: string;
    data_hora_agendada: string;
    status: string;
    postado_em?: string;
    erro?: string;
}

export class BaserowClient {
    private baseUrl: string;
    private apiToken: string;
    private tableId: string;
    private tempDir: string;

    constructor(baseUrl: string, apiToken: string, tableId: string) {
        this.baseUrl = baseUrl;
        this.apiToken = apiToken;
        this.tableId = tableId;
        this.tempDir = path.join(__dirname, '../../temp/baserow');

        // Criar diretório temporário
        if (!fs.existsSync(this.tempDir)) {
            fs.mkdirSync(this.tempDir, { recursive: true });
        }
    }

    /**
     * Busca posts pendentes que devem ser postados agora
     */
    async getPendingPosts(): Promise<BaserowPost[]> {
        try {
            const now = new Date().toISOString();

            const response = await axios.get(
                `${this.baseUrl}/api/database/rows/table/${this.tableId}/`,
                {
                    headers: {
                        'Authorization': `Token ${this.apiToken}`,
                    }
                }
            );

            // Filtrar posts pendentes manualmente (já que filtros da API podem não funcionar com field IDs)
            const allPosts = response.data.results || [];
            console.log(`📊 Total de posts na tabela: ${allPosts.length}`);

            const pendingPosts = allPosts.filter((post: any) => {
                const status = post.field_1926?.value || post.field_1926;
                const dataAgendada = post.field_1927;

                console.log(`\n🔍 Verificando post ${post.id}:`);
                console.log(`   Status: ${status}`);
                console.log(`   Data agendada: ${dataAgendada}`);
                console.log(`   Data atual: ${new Date().toISOString()}`);
                console.log(`   Passou do horário? ${dataAgendada && new Date(dataAgendada) <= new Date()}`);

                return status === 'pendente' && dataAgendada && new Date(dataAgendada) <= new Date();
            });

            console.log(`\n✅ Posts pendentes filtrados: ${pendingPosts.length}\n`);

            // Mapear campos com IDs para nomes
            return pendingPosts.map((post: any) => ({
                id: post.id,
                imagem: post.field_1930 || [],
                legenda: post.field_1925 || '',
                data_hora_agendada: post.field_1927 || '',
                status: post.field_1926?.value || post.field_1926 || '',
                postado_em: post.field_1928 || '',
                erro: post.field_1929 || ''
            }));
        } catch (error: any) {
            console.error('❌ Erro ao buscar posts do Baserow:', error.message);
            return [];
        }
    }

    /**
     * Baixa imagem do Baserow
     */
    async downloadImage(post: BaserowPost): Promise<string | null> {
        try {
            if (!post.imagem || post.imagem.length === 0) {
                console.error('❌ Post sem imagem:', post.id);
                return null;
            }

            const imageUrl = post.imagem[0].url;
            const fileName = post.imagem[0].name;
            const filePath = path.join(this.tempDir, `${post.id}_${fileName}`);

            // Baixar imagem
            const response = await axios.get(imageUrl, {
                responseType: 'arraybuffer',
                headers: {
                    'Authorization': `Token ${this.apiToken}`,
                }
            });

            // Salvar arquivo
            fs.writeFileSync(filePath, response.data);

            console.log(`✅ Imagem baixada: ${fileName}`);
            return filePath;
        } catch (error: any) {
            console.error('❌ Erro ao baixar imagem:', error.message);
            return null;
        }
    }

    /**
     * Atualiza status do post
     */
    async updatePostStatus(
        postId: number,
        status: 'postado' | 'erro',
        error?: string
    ): Promise<void> {
        try {
            const data: any = {
                field_1926: status, // status
            };

            if (status === 'postado') {
                data.field_1928 = new Date().toISOString(); // postado_em
            }

            if (error) {
                data.field_1929 = error; // erro
            }

            await axios.patch(
                `${this.baseUrl}/api/database/rows/table/${this.tableId}/${postId}/`,
                data,
                {
                    headers: {
                        'Authorization': `Token ${this.apiToken}`,
                        'Content-Type': 'application/json',
                    }
                }
            );

            console.log(`✅ Status atualizado: Post ${postId} -> ${status}`);
        } catch (error: any) {
            console.error('❌ Erro ao atualizar status:', error.message);
        }
    }

    /**
     * Limpa arquivo temporário
     */
    cleanupTempFile(filePath: string): void {
        try {
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
                console.log(`🗑️ Arquivo temporário removido: ${filePath}`);
            }
        } catch (error) {
            console.error('⚠️ Erro ao remover arquivo temporário:', error);
        }
    }

    /**
     * Testa conexão com Baserow
     */
    async testConnection(): Promise<boolean> {
        try {
            const response = await axios.get(
                `${this.baseUrl}/api/database/rows/table/${this.tableId}/`,
                {
                    headers: {
                        'Authorization': `Token ${this.apiToken}`,
                    },
                    params: {
                        size: 1,
                    }
                }
            );

            console.log('✅ Conexão com Baserow OK');
            return true;
        } catch (error: any) {
            console.error('❌ Erro ao conectar com Baserow:', error.message);
            return false;
        }
    }
}
