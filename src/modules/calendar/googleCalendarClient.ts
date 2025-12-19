import { google } from 'googleapis';
import * as fs from 'fs';
import * as path from 'path';

export interface CalendarEvent {
  id: string;
  summary: string;
  start: Date;
  end: Date;
  htmlLink: string;
  meetLink?: string;
}

export class GoogleCalendarClient {
  private calendar: any;
  private auth: any;
  private config: any;

  constructor(configPath: string = 'config/google-calendar.json') {
    const fullPath = path.join(process.cwd(), configPath);
    this.config = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
    
    this.auth = new google.auth.OAuth2(
      this.config.oauth2.clientId,
      this.config.oauth2.clientSecret,
      this.config.oauth2.redirectUri
    );

    const tokenPath = path.join(process.cwd(), this.config.oauth2.tokenPath);
    
    if (!fs.existsSync(tokenPath)) {
      throw new Error('Token não encontrado. Execute: npm run auth:google');
    }

    const token = JSON.parse(fs.readFileSync(tokenPath, 'utf-8'));
    this.auth.setCredentials(token);

    this.calendar = google.calendar({ version: 'v3', auth: this.auth });
  }

  async createEvent(
    summary: string,
    start: Date,
    end: Date,
    description?: string
  ): Promise<CalendarEvent> {
    try {
      const event = {
        summary,
        description,
        start: {
          dateTime: start.toISOString(),
          timeZone: 'America/Sao_Paulo',
        },
        end: {
          dateTime: end.toISOString(),
          timeZone: 'America/Sao_Paulo',
        },
        conferenceData: this.config.autoCreateMeet ? {
          createRequest: {
            requestId: `meet-${Date.now()}`,
            conferenceSolutionKey: { type: 'hangoutsMeet' },
          },
        } : undefined,
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'popup', minutes: 30 },
            { method: 'popup', minutes: 60 },
          ],
        },
      };

      const response = await this.calendar.events.insert({
        calendarId: this.config.calendarId,
        resource: event,
        conferenceDataVersion: this.config.autoCreateMeet ? 1 : 0,
      });

      return {
        id: response.data.id,
        summary: response.data.summary,
        start: new Date(response.data.start.dateTime),
        end: new Date(response.data.end.dateTime),
        htmlLink: response.data.htmlLink,
        meetLink: response.data.hangoutLink,
      };
    } catch (error: any) {
      console.error('❌ Erro ao criar evento:', error.message);
      throw error;
    }
  }

  async listEvents(maxResults: number = 10): Promise<CalendarEvent[]> {
    try {
      const response = await this.calendar.events.list({
        calendarId: this.config.calendarId,
        timeMin: new Date().toISOString(),
        maxResults,
        singleEvents: true,
        orderBy: 'startTime',
      });

      return response.data.items.map((item: any) => ({
        id: item.id,
        summary: item.summary,
        start: new Date(item.start.dateTime || item.start.date),
        end: new Date(item.end.dateTime || item.end.date),
        htmlLink: item.htmlLink,
        meetLink: item.hangoutLink,
      }));
    } catch (error: any) {
      console.error('❌ Erro ao listar eventos:', error.message);
      throw error;
    }
  }

  async deleteEvent(eventId: string): Promise<boolean> {
    try {
      await this.calendar.events.delete({
        calendarId: this.config.calendarId,
        eventId,
      });
      return true;
    } catch (error: any) {
      console.error('❌ Erro ao deletar evento:', error.message);
      return false;
    }
  }

  async checkConflicts(start: Date, end: Date): Promise<CalendarEvent[]> {
    try {
      // Adicionar buffer antes e depois
      const bufferMs = this.config.bufferMinutes * 60 * 1000;
      const startWithBuffer = new Date(start.getTime() - bufferMs);
      const endWithBuffer = new Date(end.getTime() + bufferMs);

      const response = await this.calendar.events.list({
        calendarId: this.config.calendarId,
        timeMin: startWithBuffer.toISOString(),
        timeMax: endWithBuffer.toISOString(),
        singleEvents: true,
      });

      return response.data.items.map((item: any) => ({
        id: item.id,
        summary: item.summary,
        start: new Date(item.start.dateTime || item.start.date),
        end: new Date(item.end.dateTime || item.end.date),
        htmlLink: item.htmlLink,
        meetLink: item.hangoutLink,
      }));
    } catch (error: any) {
      console.error('❌ Erro ao verificar conflitos:', error.message);
      return [];
    }
  }
}
