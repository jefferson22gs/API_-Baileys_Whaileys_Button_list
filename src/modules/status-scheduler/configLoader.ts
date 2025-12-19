import * as fs from 'fs';
import * as path from 'path';

export interface StatusConfig {
  enabled: boolean;
  localFolders: string[];
  googleDrive?: {
    enabled: boolean;
    folderId: string;
    credentialsPath: string;
  };
  schedule: {
    times: string[]; // ["08:00", "12:00", "18:00"]
    daysOfWeek: number[]; // [1,2,3,4,5] = seg-sex, 0 = domingo
    minInterval: number; // minutos entre posts
  };
  queue: {
    order: 'sequential' | 'random' | 'byDate';
    resetOnEmpty: boolean;
  };
  captions: {
    default: string;
    useMetadata: boolean;
  };
}

export class ConfigLoader {
  private configPath: string;
  private config: StatusConfig | null = null;

  constructor(configPath?: string) {
    this.configPath = configPath || path.join(__dirname, '../../../config/status-scheduler.json');
  }

  /**
   * Carrega configurações do arquivo JSON
   */
  public loadConfig(): StatusConfig {
    try {
      // Verificar se arquivo existe
      if (!fs.existsSync(this.configPath)) {
        console.warn(`⚠️  Arquivo de configuração não encontrado: ${this.configPath}`);
        console.log('📝 Usando configurações padrão');
        this.config = this.getDefaultConfig();
        return this.config;
      }

      // Ler e parsear arquivo
      const data = fs.readFileSync(this.configPath, 'utf-8');
      const loadedConfig = JSON.parse(data) as StatusConfig;

      // Validar configurações
      if (!this.validateConfig(loadedConfig)) {
        console.warn('⚠️  Configuração inválida, usando valores padrão');
        this.config = this.getDefaultConfig();
        return this.config;
      }

      this.config = loadedConfig;
      console.log('✅ Configurações do Status Scheduler carregadas');
      return this.config;
    } catch (error: any) {
      console.error('❌ Erro ao carregar configurações:', error.message);
      console.log('📝 Usando configurações padrão');
      this.config = this.getDefaultConfig();
      return this.config;
    }
  }

  /**
   * Valida configurações carregadas
   */
  public validateConfig(config: StatusConfig): boolean {
    try {
      // Validar campos obrigatórios
      if (typeof config.enabled !== 'boolean') {
        console.error('❌ Campo "enabled" inválido');
        return false;
      }

      if (!Array.isArray(config.localFolders)) {
        console.error('❌ Campo "localFolders" deve ser um array');
        return false;
      }

      if (!config.schedule || !Array.isArray(config.schedule.times)) {
        console.error('❌ Campo "schedule.times" inválido');
        return false;
      }

      // Validar formato de horários (HH:MM)
      const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;
      for (const time of config.schedule.times) {
        if (!timeRegex.test(time)) {
          console.error(`❌ Horário inválido: ${time}. Use formato HH:MM`);
          return false;
        }
      }

      // Validar dias da semana (0-6)
      if (!Array.isArray(config.schedule.daysOfWeek)) {
        console.error('❌ Campo "schedule.daysOfWeek" deve ser um array');
        return false;
      }

      for (const day of config.schedule.daysOfWeek) {
        if (day < 0 || day > 6) {
          console.error(`❌ Dia da semana inválido: ${day}. Use 0-6`);
          return false;
        }
      }

      // Validar ordem da fila
      const validOrders = ['sequential', 'random', 'byDate'];
      if (!validOrders.includes(config.queue.order)) {
        console.error(`❌ Ordem da fila inválida: ${config.queue.order}`);
        return false;
      }

      return true;
    } catch (error) {
      console.error('❌ Erro ao validar configurações:', error);
      return false;
    }
  }

  /**
   * Retorna configurações padrão
   */
  private getDefaultConfig(): StatusConfig {
    return {
      enabled: true,
      localFolders: ['media/status'],
      googleDrive: {
        enabled: false,
        folderId: '',
        credentialsPath: 'config/google-credentials.json'
      },
      schedule: {
        times: ['08:00', '12:00', '18:00', '21:00'],
        daysOfWeek: [1, 2, 3, 4, 5, 6, 0],
        minInterval: 60
      },
      queue: {
        order: 'sequential',
        resetOnEmpty: true
      },
      captions: {
        default: '📸 Código-Base | Tecnologia que Transforma',
        useMetadata: true
      }
    };
  }

  /**
   * Recarrega configurações do arquivo
   */
  public reloadConfig(): void {
    console.log('🔄 Recarregando configurações do Status Scheduler...');
    this.config = null;
    this.loadConfig();
  }

  /**
   * Retorna configurações em cache
   */
  public getConfig(): StatusConfig {
    if (!this.config) {
      return this.loadConfig();
    }
    return this.config;
  }
}
