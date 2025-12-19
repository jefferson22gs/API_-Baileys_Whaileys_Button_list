import * as fs from 'fs';
import * as path from 'path';
import { MediaItem } from './queueManager';

export class CaptionManager {
  private defaultCaption: string;
  private useMetadata: boolean;
  private customCaptions: { [filename: string]: string } = {};
  private captionsFilePath: string;

  constructor(defaultCaption: string, useMetadata: boolean = true, captionsFilePath?: string) {
    this.defaultCaption = defaultCaption;
    this.useMetadata = useMetadata;
    this.captionsFilePath = captionsFilePath || path.join(__dirname, '../../../media/status/captions.json');
    
    // Carregar legendas personalizadas
    this.loadCustomCaptions();
  }

  /**
   * Retorna legenda para uma mídia específica
   */
  public getCaption(media: MediaItem): string {
    let caption = this.defaultCaption;

    // Verificar se há legenda personalizada
    if (this.useMetadata) {
      const filename = media.metadata.filename;
      if (this.customCaptions[filename]) {
        caption = this.customCaptions[filename];
      }
    }

    // Substituir variáveis
    caption = this.parseVariables(caption, media);

    // Validar tamanho (WhatsApp tem limite de ~1024 caracteres para legenda)
    if (caption.length > 1024) {
      console.warn(`⚠️  Legenda muito longa (${caption.length} caracteres), truncando...`);
      caption = caption.substring(0, 1021) + '...';
    }

    return caption;
  }

  /**
   * Substitui variáveis na legenda
   */
  public parseVariables(template: string, media: MediaItem): string {
    const now = new Date();
    
    // Formatar data (DD/MM/YYYY)
    const date = now.toLocaleDateString('pt-BR');
    
    // Formatar hora (HH:MM)
    const time = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    
    // Dia da semana
    const daysOfWeek = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    const day = daysOfWeek[now.getDay()];
    
    // Nome do arquivo (sem extensão)
    const filename = path.basename(media.metadata.filename, path.extname(media.metadata.filename));

    // Substituir variáveis
    let result = template;
    result = result.replace(/{date}/g, date);
    result = result.replace(/{time}/g, time);
    result = result.replace(/{day}/g, day);
    result = result.replace(/{filename}/g, filename);

    return result;
  }

  /**
   * Carrega legendas personalizadas do arquivo JSON
   */
  private loadCustomCaptions(): void {
    try {
      if (fs.existsSync(this.captionsFilePath)) {
        const data = fs.readFileSync(this.captionsFilePath, 'utf-8');
        const captions = JSON.parse(data);
        
        // Filtrar apenas entradas válidas (ignorar _comment, _example, etc)
        for (const [key, value] of Object.entries(captions)) {
          if (!key.startsWith('_') && typeof value === 'string') {
            this.customCaptions[key] = value;
          }
        }
        
        const count = Object.keys(this.customCaptions).length;
        if (count > 0) {
          console.log(`📝 ${count} legendas personalizadas carregadas`);
        }
      }
    } catch (error: any) {
      console.error('❌ Erro ao carregar legendas personalizadas:', error.message);
    }
  }

  /**
   * Recarrega legendas personalizadas
   */
  public reloadCaptions(): void {
    console.log('🔄 Recarregando legendas personalizadas...');
    this.customCaptions = {};
    this.loadCustomCaptions();
  }

  /**
   * Adiciona ou atualiza legenda personalizada
   */
  public setCustomCaption(filename: string, caption: string): void {
    this.customCaptions[filename] = caption;
    this.saveCaptions();
  }

  /**
   * Remove legenda personalizada
   */
  public removeCustomCaption(filename: string): void {
    delete this.customCaptions[filename];
    this.saveCaptions();
  }

  /**
   * Salva legendas personalizadas no arquivo
   */
  private saveCaptions(): void {
    try {
      const data = {
        _comment: 'Adicione legendas personalizadas para suas fotos/vídeos aqui',
        ...this.customCaptions
      };
      
      fs.writeFileSync(this.captionsFilePath, JSON.stringify(data, null, 2), 'utf-8');
      console.log('✅ Legendas personalizadas salvas');
    } catch (error: any) {
      console.error('❌ Erro ao salvar legendas:', error.message);
    }
  }

  /**
   * Retorna todas as legendas personalizadas
   */
  public getCustomCaptions(): { [filename: string]: string } {
    return { ...this.customCaptions };
  }

  /**
   * Atualiza legenda padrão
   */
  public setDefaultCaption(caption: string): void {
    this.defaultCaption = caption;
  }

  /**
   * Retorna legenda padrão
   */
  public getDefaultCaption(): string {
    return this.defaultCaption;
  }
}
