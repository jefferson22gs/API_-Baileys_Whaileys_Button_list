import * as cron from 'node-cron';
import { QueueManager } from './queueManager';
import { StatusPoster } from './statusPoster';
import { CaptionManager } from './captionManager';

export class SchedulerEngine {
  private queueManager: QueueManager;
  private statusPoster: StatusPoster;
  private captionManager: CaptionManager;
  private times: string[];
  private daysOfWeek: number[];
  private minInterval: number; // em minutos
  private cronJobs: cron.ScheduledTask[] = [];
  private isRunning: boolean = false;

  constructor(
    queueManager: QueueManager,
    statusPoster: StatusPoster,
    captionManager: CaptionManager,
    times: string[],
    daysOfWeek: number[],
    minInterval: number
  ) {
    this.queueManager = queueManager;
    this.statusPoster = statusPoster;
    this.captionManager = captionManager;
    this.times = times;
    this.daysOfWeek = daysOfWeek;
    this.minInterval = minInterval;
  }

  /**
   * Inicia o scheduler
   */
  public start(): void {
    if (this.isRunning) {
      console.log('⚠️  Scheduler já está rodando');
      return;
    }

    console.log('⏰ Iniciando Status Scheduler...');
    
    // Criar cron job para cada horário configurado
    for (const time of this.times) {
      const [hour, minute] = time.split(':');
      
      // Formato cron: minuto hora * * dia_da_semana
      // Converter dias da semana (0=domingo no JS, mas no cron 0=domingo também)
      const cronDays = this.daysOfWeek.join(',');
      const cronExpression = `${minute} ${hour} * * ${cronDays}`;

      try {
        const job = cron.schedule(cronExpression, async () => {
          await this.executeScheduledPost();
        }, {
          timezone: 'America/Sao_Paulo'
        });

        this.cronJobs.push(job);
        console.log(`✅ Agendamento criado: ${time} (dias: ${cronDays})`);
      } catch (error: any) {
        console.error(`❌ Erro ao criar agendamento para ${time}:`, error.message);
      }
    }

    this.isRunning = true;
    console.log(`⏰ Scheduler ativo com ${this.cronJobs.length} horários configurados`);
    this.logNextScheduledTime();
  }

  /**
   * Para o scheduler
   */
  public stop(): void {
    if (!this.isRunning) {
      console.log('⚠️  Scheduler já está parado');
      return;
    }

    console.log('⏹️  Parando Status Scheduler...');
    
    for (const job of this.cronJobs) {
      job.stop();
    }

    this.cronJobs = [];
    this.isRunning = false;
    console.log('✅ Scheduler parado');
  }

  /**
   * Pausa postagens automáticas
   */
  public pause(): void {
    this.queueManager.pause();
    console.log('⏸️  Postagens automáticas pausadas');
  }

  /**
   * Retoma postagens automáticas
   */
  public resume(): void {
    this.queueManager.resume();
    console.log('▶️  Postagens automáticas retomadas');
  }

  /**
   * Executa postagem agendada
   */
  private async executeScheduledPost(): Promise<void> {
    try {
      console.log('\n⏰ Horário de postagem atingido');

      // Verificar se está pausado
      if (this.queueManager.isPausedStatus()) {
        console.log('⏸️  Postagens pausadas, pulando...');
        return;
      }

      // Verificar intervalo mínimo
      const lastPosted = this.queueManager.getLastPostedAt();
      if (lastPosted) {
        const minutesSinceLastPost = (Date.now() - lastPosted.getTime()) / 1000 / 60;
        if (minutesSinceLastPost < this.minInterval) {
          console.log(`⏳ Intervalo mínimo não atingido (${minutesSinceLastPost.toFixed(0)}/${this.minInterval} min), pulando...`);
          return;
        }
      }

      // Postar próxima mídia
      await this.postNow();
    } catch (error: any) {
      console.error('❌ Erro ao executar postagem agendada:', error.message);
    }
  }

  /**
   * Posta imediatamente (comando manual ou agendado)
   */
  public async postNow(): Promise<boolean> {
    try {
      // Obter próxima mídia da fila
      const media = this.queueManager.getNext();

      if (!media) {
        console.log('📭 Fila vazia, nenhuma mídia para postar');
        return false;
      }

      // Obter legenda
      const caption = this.captionManager.getCaption(media);

      // Postar com retry
      const success = await this.statusPoster.retryPost(media, caption, 3);

      // Marcar como postada
      this.queueManager.markAsPosted(media.id, success, success ? undefined : 'Falha após 3 tentativas', success ? 0 : 3);

      if (success) {
        console.log(`✅ Status postado: ${media.metadata.filename}`);
        console.log(`📊 Fila restante: ${this.queueManager.getQueueSize()} itens`);
      }

      return success;
    } catch (error: any) {
      console.error('❌ Erro ao postar agora:', error.message);
      return false;
    }
  }

  /**
   * Retorna próximo horário agendado
   */
  public getNextScheduledTime(): Date | null {
    if (this.times.length === 0) {
      return null;
    }

    const now = new Date();
    const today = now.getDay();
    
    // Verificar se hoje é um dia válido
    if (!this.daysOfWeek.includes(today)) {
      // Encontrar próximo dia válido
      let daysToAdd = 1;
      while (daysToAdd <= 7) {
        const nextDay = (today + daysToAdd) % 7;
        if (this.daysOfWeek.includes(nextDay)) {
          const nextDate = new Date(now);
          nextDate.setDate(nextDate.getDate() + daysToAdd);
          nextDate.setHours(parseInt(this.times[0].split(':')[0]));
          nextDate.setMinutes(parseInt(this.times[0].split(':')[1]));
          nextDate.setSeconds(0);
          return nextDate;
        }
        daysToAdd++;
      }
      return null;
    }

    // Encontrar próximo horário hoje
    for (const time of this.times) {
      const [hour, minute] = time.split(':').map(Number);
      const scheduledTime = new Date(now);
      scheduledTime.setHours(hour);
      scheduledTime.setMinutes(minute);
      scheduledTime.setSeconds(0);

      if (scheduledTime > now) {
        return scheduledTime;
      }
    }

    // Se não há mais horários hoje, pegar primeiro horário do próximo dia válido
    let daysToAdd = 1;
    while (daysToAdd <= 7) {
      const nextDay = (today + daysToAdd) % 7;
      if (this.daysOfWeek.includes(nextDay)) {
        const nextDate = new Date(now);
        nextDate.setDate(nextDate.getDate() + daysToAdd);
        nextDate.setHours(parseInt(this.times[0].split(':')[0]));
        nextDate.setMinutes(parseInt(this.times[0].split(':')[1]));
        nextDate.setSeconds(0);
        return nextDate;
      }
      daysToAdd++;
    }

    return null;
  }

  /**
   * Loga próximo horário agendado
   */
  private logNextScheduledTime(): void {
    const nextTime = this.getNextScheduledTime();
    if (nextTime) {
      const formatted = nextTime.toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      console.log(`📅 Próxima postagem agendada: ${formatted}`);
    }
  }

  /**
   * Verifica se está rodando
   */
  public isActive(): boolean {
    return this.isRunning;
  }

  /**
   * Retorna estatísticas
   */
  public getStats() {
    return {
      isRunning: this.isRunning,
      scheduledTimes: this.times,
      daysOfWeek: this.daysOfWeek,
      minInterval: this.minInterval,
      nextScheduledTime: this.getNextScheduledTime(),
      queueStats: this.queueManager.getStats()
    };
  }
}
