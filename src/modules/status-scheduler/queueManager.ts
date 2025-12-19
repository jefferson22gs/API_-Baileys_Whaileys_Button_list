import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

export interface MediaItem {
  id: string;
  path: string;
  type: 'image' | 'video';
  source: 'local' | 'drive';
  caption?: string;
  metadata: {
    filename: string;
    size: number;
    createdAt: Date;
    mimeType: string;
  };
}

export interface PostHistory {
  id: string;
  mediaId: string;
  mediaPath: string;
  postedAt: Date;
  success: boolean;
  error?: string;
  retries: number;
}

interface QueueState {
  items: MediaItem[];
  currentIndex: number;
  lastPostedAt: Date | null;
  isPaused: boolean;
}

export class QueueManager {
  private queue: MediaItem[] = [];
  private currentIndex: number = 0;
  private lastPostedAt: Date | null = null;
  private isPaused: boolean = false;
  private history: PostHistory[] = [];
  private order: 'sequential' | 'random' | 'byDate';
  private resetOnEmpty: boolean;
  
  private queueStatePath: string;
  private historyPath: string;

  constructor(order: 'sequential' | 'random' | 'byDate' = 'sequential', resetOnEmpty: boolean = true) {
    this.order = order;
    this.resetOnEmpty = resetOnEmpty;
    this.queueStatePath = path.join(__dirname, '../../../data/queue-state.json');
    this.historyPath = path.join(__dirname, '../../../data/post-history.json');
    
    // Criar diretório data se não existir
    const dataDir = path.dirname(this.queueStatePath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    
    // Carregar estado e histórico
    this.loadState();
    this.loadHistory();
  }

  /**
   * Adiciona mídia à fila
   */
  public addToQueue(media: MediaItem): void {
    // Verificar se já existe na fila
    const exists = this.queue.some(item => item.path === media.path);
    if (exists) {
      return;
    }

    // Verificar se já foi postada recentemente
    const wasPosted = this.history.some(
      entry => entry.mediaPath === media.path && entry.success
    );
    
    if (wasPosted && !this.resetOnEmpty) {
      return; // Não adicionar se já foi postada e não deve resetar
    }

    this.queue.push(media);
    this.saveState();
  }

  /**
   * Adiciona múltiplas mídias à fila
   */
  public addMultipleToQueue(mediaList: MediaItem[]): void {
    for (const media of mediaList) {
      this.addToQueue(media);
    }
  }

  /**
   * Retorna próxima mídia da fila
   */
  public getNext(): MediaItem | null {
    if (this.queue.length === 0) {
      return null;
    }

    if (this.isPaused) {
      return null;
    }

    let nextItem: MediaItem | null = null;

    switch (this.order) {
      case 'sequential':
        nextItem = this.queue[this.currentIndex];
        this.currentIndex = (this.currentIndex + 1) % this.queue.length;
        break;

      case 'random':
        const randomIndex = Math.floor(Math.random() * this.queue.length);
        nextItem = this.queue[randomIndex];
        break;

      case 'byDate':
        // Ordenar por data de criação e pegar o mais antigo
        const sorted = [...this.queue].sort((a, b) => 
          new Date(a.metadata.createdAt).getTime() - new Date(b.metadata.createdAt).getTime()
        );
        nextItem = sorted[0];
        break;
    }

    this.saveState();
    return nextItem;
  }

  /**
   * Marca mídia como postada
   */
  public markAsPosted(mediaId: string, success: boolean, error?: string, retries: number = 0): void {
    const media = this.queue.find(item => item.id === mediaId);
    
    if (!media) {
      return;
    }

    const historyEntry: PostHistory = {
      id: uuidv4(),
      mediaId: mediaId,
      mediaPath: media.path,
      postedAt: new Date(),
      success: success,
      error: error,
      retries: retries
    };

    this.history.push(historyEntry);
    this.lastPostedAt = new Date();
    
    // Salvar histórico
    this.saveHistory();
    this.saveState();
  }

  /**
   * Retorna tamanho da fila
   */
  public getQueueSize(): number {
    return this.queue.length;
  }

  /**
   * Reseta a fila
   */
  public resetQueue(): void {
    this.queue = [];
    this.currentIndex = 0;
    this.lastPostedAt = null;
    this.saveState();
    console.log('🔄 Fila de status resetada');
  }

  /**
   * Reseta o histórico
   */
  public resetHistory(): void {
    this.history = [];
    this.saveHistory();
    console.log('🔄 Histórico de postagens resetado');
  }

  /**
   * Pausa a fila
   */
  public pause(): void {
    this.isPaused = true;
    this.saveState();
    console.log('⏸️  Postagens automáticas pausadas');
  }

  /**
   * Retoma a fila
   */
  public resume(): void {
    this.isPaused = false;
    this.saveState();
    console.log('▶️  Postagens automáticas retomadas');
  }

  /**
   * Verifica se está pausado
   */
  public isPausedStatus(): boolean {
    return this.isPaused;
  }

  /**
   * Retorna última data de postagem
   */
  public getLastPostedAt(): Date | null {
    return this.lastPostedAt;
  }

  /**
   * Retorna histórico de postagens
   */
  public getHistory(): PostHistory[] {
    return this.history;
  }

  /**
   * Retorna estatísticas
   */
  public getStats() {
    const totalPosts = this.history.length;
    const successfulPosts = this.history.filter(h => h.success).length;
    const failedPosts = this.history.filter(h => !h.success).length;
    
    return {
      queueSize: this.queue.length,
      totalPosts,
      successfulPosts,
      failedPosts,
      successRate: totalPosts > 0 ? (successfulPosts / totalPosts * 100).toFixed(1) + '%' : '0%',
      lastPostedAt: this.lastPostedAt,
      isPaused: this.isPaused
    };
  }

  /**
   * Carrega estado da fila
   */
  private loadState(): void {
    try {
      if (fs.existsSync(this.queueStatePath)) {
        const data = fs.readFileSync(this.queueStatePath, 'utf-8');
        const state: QueueState = JSON.parse(data);
        
        this.queue = state.items || [];
        this.currentIndex = state.currentIndex || 0;
        this.lastPostedAt = state.lastPostedAt ? new Date(state.lastPostedAt) : null;
        this.isPaused = state.isPaused || false;
        
        console.log(`📋 Estado da fila carregado: ${this.queue.length} itens`);
      }
    } catch (error) {
      console.error('❌ Erro ao carregar estado da fila:', error);
    }
  }

  /**
   * Salva estado da fila
   */
  private saveState(): void {
    try {
      const state: QueueState = {
        items: this.queue,
        currentIndex: this.currentIndex,
        lastPostedAt: this.lastPostedAt,
        isPaused: this.isPaused
      };
      
      fs.writeFileSync(this.queueStatePath, JSON.stringify(state, null, 2), 'utf-8');
    } catch (error) {
      console.error('❌ Erro ao salvar estado da fila:', error);
    }
  }

  /**
   * Carrega histórico de postagens
   */
  private loadHistory(): void {
    try {
      if (fs.existsSync(this.historyPath)) {
        const data = fs.readFileSync(this.historyPath, 'utf-8');
        this.history = JSON.parse(data);
        console.log(`📜 Histórico carregado: ${this.history.length} postagens`);
      }
    } catch (error) {
      console.error('❌ Erro ao carregar histórico:', error);
    }
  }

  /**
   * Salva histórico de postagens
   */
  private saveHistory(): void {
    try {
      fs.writeFileSync(this.historyPath, JSON.stringify(this.history, null, 2), 'utf-8');
    } catch (error) {
      console.error('❌ Erro ao salvar histórico:', error);
    }
  }
}
