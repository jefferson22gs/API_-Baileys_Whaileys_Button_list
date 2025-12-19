import { WASocket } from 'whaileys';
import * as fs from 'fs';
import * as cron from 'node-cron';
import { BaserowClient, BaserowPost } from './BaserowClient';

export class BaserowStatusScheduler {
    private baserowClient: BaserowClient;
    private socket: WASocket;
    private cronJob: cron.ScheduledTask | null = null;
    private checkInterval: number; // em minutos

    constructor(
        socket: WASocket,
        baserowUrl: string,
        baserowToken: string,
        baserowTableId: string,
        checkInterval: number = 5 // verificar a cada 5 minutos
    ) {
        this.socket = socket;
        this.baserowClient = new BaserowClient(baserowUrl, baserowToken, baserowTableId);
        this.checkInterval = checkInterval;
    }

    /**
     * Inicia o scheduler
     */
    async start(): Promise<void> {
        // Testar conexão
        const connected = await this.baserowClient.testConnection();
        if (!connected) {
            console.error('❌ Não foi possível conectar ao Baserow');
            return;
        }

        console.log(`🚀 Baserow Status Scheduler iniciado (verificando a cada ${this.checkInterval} min)`);

        // Criar cron job para verificar posts pendentes
        this.cronJob = cron.schedule(`*/${this.checkInterval} * * * *`, async () => {
            await this.checkAndPostPending();
        });

        // Executar imediatamente na inicialização
        await this.checkAndPostPending();
    }

    /**
     * Para o scheduler
     */
    stop(): void {
        if (this.cronJob) {
            this.cronJob.stop();
            console.log('⏸️ Baserow Status Scheduler parado');
        }
    }

    /**
     * Verifica e posta posts pendentes
     */
    private async checkAndPostPending(): Promise<void> {
        try {
            console.log('🔍 Verificando posts pendentes no Baserow...');

            const pendingPosts = await this.baserowClient.getPendingPosts();

            if (pendingPosts.length === 0) {
                console.log('ℹ️ Nenhum post pendente');
                return;
            }

            console.log(`📋 ${pendingPosts.length} post(s) pendente(s) encontrado(s)`);

            for (const post of pendingPosts) {
                await this.processPost(post);
            }
        } catch (error) {
            console.error('❌ Erro ao verificar posts pendentes:', error);
        }
    }

    /**
     * Processa um post individual
     */
    private async processPost(post: BaserowPost): Promise<void> {
        let imagePath: string | null = null;

        try {
            console.log(`📤 Processando post ${post.id}...`);

            // Baixar imagem
            imagePath = await this.baserowClient.downloadImage(post);
            if (!imagePath) {
                throw new Error('Falha ao baixar imagem');
            }

            // Ler arquivo
            const imageBuffer = fs.readFileSync(imagePath);

            // Determinar tipo de mídia
            const mimeType = post.imagem[0].mime_type;
            const isVideo = mimeType.startsWith('video/');

            // Postar no WhatsApp Status
            if (isVideo) {
                await this.socket.sendMessage('status@broadcast', {
                    video: imageBuffer,
                    caption: post.legenda || '',
                });
            } else {
                await this.socket.sendMessage('status@broadcast', {
                    image: imageBuffer,
                    caption: post.legenda || '',
                });
            }

            console.log(`✅ Post ${post.id} publicado com sucesso!`);

            // Atualizar status no Baserow
            await this.baserowClient.updatePostStatus(post.id, 'postado');

        } catch (error: any) {
            console.error(`❌ Erro ao processar post ${post.id}:`, error.message);

            // Atualizar status de erro no Baserow
            await this.baserowClient.updatePostStatus(
                post.id,
                'erro',
                error.message
            );
        } finally {
            // Limpar arquivo temporário
            if (imagePath) {
                this.baserowClient.cleanupTempFile(imagePath);
            }
        }
    }

    /**
     * Posta manualmente um post específico
     */
    async postNow(postId: number): Promise<boolean> {
        try {
            const posts = await this.baserowClient.getPendingPosts();
            const post = posts.find(p => p.id === postId);

            if (!post) {
                console.error(`❌ Post ${postId} não encontrado ou não está pendente`);
                return false;
            }

            await this.processPost(post);
            return true;
        } catch (error) {
            console.error(`❌ Erro ao postar manualmente:`, error);
            return false;
        }
    }
}
