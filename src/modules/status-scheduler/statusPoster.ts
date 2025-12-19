import { WASocket } from 'whaileys';
import * as fs from 'fs';
import { MediaItem } from './queueManager';

export class StatusPoster {
  private sock: WASocket;

  constructor(sock: WASocket) {
    this.sock = sock;
  }

  /**
   * Posta mídia no status do WhatsApp
   */
  public async postToStatus(media: MediaItem, caption: string): Promise<boolean> {
    try {
      // Validar que arquivo existe
      if (!fs.existsSync(media.path)) {
        console.error(`❌ Arquivo não encontrado: ${media.path}`);
        return false;
      }

      // Validar que socket está conectado
      if (!this.sock) {
        console.error('❌ Socket do WhatsApp não está conectado');
        return false;
      }

      console.log(`📤 Postando ${media.type} no status: ${media.metadata.filename}`);

      // Ler arquivo como buffer
      const mediaBuffer = fs.readFileSync(media.path);

      // Tentar diferentes métodos de envio para status
      try {
        // Método 1: status@broadcast (padrão Baileys)
        if (media.type === 'image') {
          const result = await this.sock.sendMessage('status@broadcast', {
            image: mediaBuffer,
            caption: caption
          });
          console.log('📊 Resultado do envio:', JSON.stringify(result, null, 2));
        } else if (media.type === 'video') {
          const result = await this.sock.sendMessage('status@broadcast', {
            video: mediaBuffer,
            caption: caption
          });
          console.log('📊 Resultado do envio:', JSON.stringify(result, null, 2));
        } else {
          console.error(`❌ Tipo de mídia não suportado: ${media.type}`);
          return false;
        }
      } catch (statusError: any) {
        console.error('❌ Erro ao enviar para status@broadcast:', statusError.message);
        console.log('⚠️  Nota: A biblioteca Whaileys pode não suportar postagem de status.');
        console.log('⚠️  Alternativa: Use a biblioteca oficial @whiskeysockets/baileys');
        throw statusError;
      }

      console.log(`✅ Status postado com sucesso: ${media.metadata.filename}`);
      return true;
    } catch (error: any) {
      console.error(`❌ Erro ao postar status:`, error.message || error);
      console.error('Stack:', error.stack);
      return false;
    }
  }

  /**
   * Posta com retry logic
   */
  public async retryPost(media: MediaItem, caption: string, maxRetries: number = 3): Promise<boolean> {
    let retries = 0;
    let success = false;

    while (retries < maxRetries && !success) {
      if (retries > 0) {
        console.log(`🔄 Tentativa ${retries + 1}/${maxRetries} para ${media.metadata.filename}`);
        // Aguardar 30 segundos entre tentativas
        await this.wait(30000);
      }

      success = await this.postToStatus(media, caption);
      retries++;
    }

    if (!success) {
      console.error(`❌ Falha ao postar após ${maxRetries} tentativas: ${media.metadata.filename}`);
    }

    return success;
  }

  /**
   * Função auxiliar para aguardar
   */
  private wait(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Valida se pode postar (verifica conexão)
   */
  public canPost(): boolean {
    return this.sock !== null && this.sock !== undefined;
  }
}
