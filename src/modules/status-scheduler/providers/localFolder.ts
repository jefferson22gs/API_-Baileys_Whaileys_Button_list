import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { MediaItem } from '../queueManager';

export class LocalFolderProvider {
  private folders: string[];
  private supportedImageFormats = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
  private supportedVideoFormats = ['.mp4', '.mov', '.avi'];
  private maxFileSize = 16 * 1024 * 1024; // 16MB (limite do WhatsApp)

  constructor(folders: string[]) {
    this.folders = folders;
  }

  /**
   * Escaneia todas as pastas configuradas e retorna lista de mídia
   */
  public async scanFolders(): Promise<MediaItem[]> {
    const allMedia: MediaItem[] = [];

    for (const folder of this.folders) {
      try {
        const folderPath = path.resolve(folder);
        
        // Verificar se pasta existe
        if (!fs.existsSync(folderPath)) {
          console.warn(`⚠️  Pasta não encontrada: ${folderPath}`);
          continue;
        }

        // Ler arquivos da pasta
        const files = fs.readdirSync(folderPath);
        
        for (const file of files) {
          const filePath = path.join(folderPath, file);
          
          // Ignorar diretórios e arquivos especiais
          if (fs.statSync(filePath).isDirectory()) {
            continue;
          }

          if (file.startsWith('.') || file === 'README.md' || file === 'captions.json') {
            continue;
          }

          // Validar mídia
          if (this.validateMedia(filePath)) {
            const mediaItem = this.createMediaItem(filePath);
            if (mediaItem) {
              allMedia.push(mediaItem);
            }
          }
        }
      } catch (error: any) {
        console.error(`❌ Erro ao escanear pasta ${folder}:`, error.message);
      }
    }

    console.log(`📁 Escaneamento completo: ${allMedia.length} arquivos de mídia encontrados`);
    return allMedia;
  }

  /**
   * Valida se arquivo é uma mídia válida
   */
  public validateMedia(filePath: string): boolean {
    try {
      // Verificar se arquivo existe
      if (!fs.existsSync(filePath)) {
        return false;
      }

      // Obter extensão
      const ext = path.extname(filePath).toLowerCase();
      
      // Verificar formato
      const isImage = this.supportedImageFormats.includes(ext);
      const isVideo = this.supportedVideoFormats.includes(ext);
      
      if (!isImage && !isVideo) {
        return false;
      }

      // Verificar tamanho
      const stats = fs.statSync(filePath);
      if (stats.size > this.maxFileSize) {
        console.warn(`⚠️  Arquivo muito grande (${(stats.size / 1024 / 1024).toFixed(2)}MB): ${path.basename(filePath)}`);
        return false;
      }

      if (stats.size === 0) {
        console.warn(`⚠️  Arquivo vazio: ${path.basename(filePath)}`);
        return false;
      }

      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Cria objeto MediaItem a partir de arquivo
   */
  private createMediaItem(filePath: string): MediaItem | null {
    try {
      const stats = fs.statSync(filePath);
      const ext = path.extname(filePath).toLowerCase();
      const filename = path.basename(filePath);

      // Determinar tipo
      const isImage = this.supportedImageFormats.includes(ext);
      const type: 'image' | 'video' = isImage ? 'image' : 'video';

      // Determinar MIME type
      const mimeTypes: { [key: string]: string } = {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.gif': 'image/gif',
        '.webp': 'image/webp',
        '.mp4': 'video/mp4',
        '.mov': 'video/quicktime',
        '.avi': 'video/x-msvideo'
      };

      const mediaItem: MediaItem = {
        id: uuidv4(),
        path: filePath,
        type: type,
        source: 'local',
        metadata: {
          filename: filename,
          size: stats.size,
          createdAt: stats.birthtime,
          mimeType: mimeTypes[ext] || 'application/octet-stream'
        }
      };

      return mediaItem;
    } catch (error: any) {
      console.error(`❌ Erro ao criar MediaItem para ${filePath}:`, error.message);
      return null;
    }
  }

  /**
   * Monitora pastas por mudanças (file watcher)
   */
  public watchForChanges(callback: (newMedia: MediaItem) => void): void {
    for (const folder of this.folders) {
      try {
        const folderPath = path.resolve(folder);
        
        if (!fs.existsSync(folderPath)) {
          console.warn(`⚠️  Não é possível monitorar pasta inexistente: ${folderPath}`);
          continue;
        }

        fs.watch(folderPath, (eventType, filename) => {
          if (!filename) return;

          const filePath = path.join(folderPath, filename);

          // Ignorar arquivos especiais
          if (filename.startsWith('.') || filename === 'README.md' || filename === 'captions.json') {
            return;
          }

          // Verificar se é adição de arquivo
          if (eventType === 'rename' && fs.existsSync(filePath)) {
            // Aguardar um pouco para garantir que arquivo foi completamente copiado
            setTimeout(() => {
              if (this.validateMedia(filePath)) {
                const mediaItem = this.createMediaItem(filePath);
                if (mediaItem) {
                  console.log(`📸 Nova mídia detectada: ${filename}`);
                  callback(mediaItem);
                }
              }
            }, 1000);
          }
        });

        console.log(`👁️  Monitorando pasta: ${folderPath}`);
      } catch (error: any) {
        console.error(`❌ Erro ao monitorar pasta ${folder}:`, error.message);
      }
    }
  }

  /**
   * Retorna estatísticas das pastas
   */
  public async getFolderStats(): Promise<any> {
    const stats: any = {
      totalFolders: this.folders.length,
      folders: []
    };

    for (const folder of this.folders) {
      try {
        const folderPath = path.resolve(folder);
        
        if (!fs.existsSync(folderPath)) {
          stats.folders.push({
            path: folder,
            exists: false,
            fileCount: 0
          });
          continue;
        }

        const files = fs.readdirSync(folderPath);
        const validFiles = files.filter(file => {
          const filePath = path.join(folderPath, file);
          return this.validateMedia(filePath);
        });

        stats.folders.push({
          path: folder,
          exists: true,
          fileCount: validFiles.length
        });
      } catch (error) {
        stats.folders.push({
          path: folder,
          exists: false,
          fileCount: 0,
          error: 'Erro ao acessar pasta'
        });
      }
    }

    return stats;
  }
}
