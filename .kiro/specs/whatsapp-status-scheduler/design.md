# Design Document - WhatsApp Status Scheduler

## Overview

Sistema de postagem automática de fotos e vídeos no status do WhatsApp. O sistema monitora pastas locais e/ou Google Drive, gerencia uma fila de mídia e posta automaticamente em horários programados.

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    WhatsApp Bot                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │         Status Scheduler Module                   │  │
│  │  ┌────────────────┐  ┌────────────────┐          │  │
│  │  │  Config Loader │  │  Queue Manager │          │  │
│  │  └────────┬───────┘  └────────┬───────┘          │  │
│  │           │                    │                   │  │
│  │  ┌────────▼────────────────────▼───────┐          │  │
│  │  │      Scheduler Engine               │          │  │
│  │  │  - Cron Jobs                        │          │  │
│  │  │  - Time-based triggers              │          │  │
│  │  └────────┬────────────────────────────┘          │  │
│  │           │                                        │  │
│  │  ┌────────▼────────────────────────────┐          │  │
│  │  │      Media Providers                │          │  │
│  │  │  ┌──────────┐  ┌──────────────┐    │          │  │
│  │  │  │  Local   │  │ Google Drive │    │          │  │
│  │  │  │  Folder  │  │   Provider   │    │          │  │
│  │  │  └──────────┘  └──────────────┘    │          │  │
│  │  └────────┬────────────────────────────┘          │  │
│  │           │                                        │  │
│  │  ┌────────▼────────────────────────────┐          │  │
│  │  │      Status Poster                  │          │  │
│  │  │  - Upload media                     │          │  │
│  │  │  - Add caption                      │          │  │
│  │  │  - Retry logic                      │          │  │
│  │  └─────────────────────────────────────┘          │  │
│  └──────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
         │                           │
         ▼                           ▼
┌─────────────────┐         ┌─────────────────┐
│  Local Folders  │         │  Google Drive   │
│  - media/       │         │  - Photos/      │
│  - images/      │         │  - Videos/      │
└─────────────────┘         └─────────────────┘
```

## Components and Interfaces

### 1. Config Loader

**Responsabilidade**: Carregar e validar configurações do sistema

**Interface**:
```typescript
interface StatusConfig {
  enabled: boolean;
  localFolders: string[];
  googleDrive?: {
    enabled: boolean;
    folderId: string;
    credentialsPath: string;
  };
  schedule: {
    times: string[]; // ["08:00", "12:00", "18:00"]
    daysOfWeek: number[]; // [1,2,3,4,5] = seg-sex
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

class ConfigLoader {
  loadConfig(): StatusConfig;
  validateConfig(config: StatusConfig): boolean;
  reloadConfig(): void;
}
```

**Arquivo de Configuração**: `config/status-scheduler.json`

```json
{
  "enabled": true,
  "localFolders": [
    "media/status",
    "images/posts"
  ],
  "googleDrive": {
    "enabled": false,
    "folderId": "",
    "credentialsPath": "config/google-credentials.json"
  },
  "schedule": {
    "times": ["08:00", "12:00", "18:00", "21:00"],
    "daysOfWeek": [1, 2, 3, 4, 5, 6, 0],
    "minInterval": 60
  },
  "queue": {
    "order": "sequential",
    "resetOnEmpty": true
  },
  "captions": {
    "default": "📸 Código-Base | Tecnologia que Transforma",
    "useMetadata": true
  }
}
```

### 2. Queue Manager

**Responsabilidade**: Gerenciar fila de mídia e histórico de postagens

**Interface**:
```typescript
interface MediaItem {
  id: string;
  path: string;
  type: 'image' | 'video';
  source: 'local' | 'drive';
  caption?: string;
  metadata?: {
    filename: string;
    size: number;
    createdAt: Date;
  };
}

interface PostHistory {
  mediaId: string;
  postedAt: Date;
  success: boolean;
  error?: string;
}

class QueueManager {
  addToQueue(media: MediaItem): void;
  getNext(): MediaItem | null;
  markAsPosted(mediaId: string, success: boolean): void;
  getQueueSize(): number;
  resetQueue(): void;
  loadHistory(): PostHistory[];
  saveHistory(): void;
}
```

**Arquivo de Histórico**: `data/post-history.json`

### 3. Scheduler Engine

**Responsabilidade**: Gerenciar agendamento e execução de postagens

**Interface**:
```typescript
class SchedulerEngine {
  start(): void;
  stop(): void;
  pause(): void;
  resume(): void;
  postNow(): Promise<boolean>;
  getNextScheduledTime(): Date;
}
```

**Implementação**: Usar `node-cron` para agendamento

### 4. Media Providers

#### Local Folder Provider

**Responsabilidade**: Escanear pastas locais e listar mídia

**Interface**:
```typescript
class LocalFolderProvider {
  constructor(folders: string[]);
  scanFolders(): Promise<MediaItem[]>;
  watchForChanges(callback: (newMedia: MediaItem) => void): void;
  validateMedia(filePath: string): boolean;
}
```

**Formatos Suportados**:
- Imagens: `.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`
- Vídeos: `.mp4`, `.mov`, `.avi` (limitado a 16MB pelo WhatsApp)

#### Google Drive Provider (Opcional - Fase 2)

**Responsabilidade**: Integrar com Google Drive API

**Interface**:
```typescript
class GoogleDriveProvider {
  constructor(credentials: any, folderId: string);
  authenticate(): Promise<boolean>;
  listFiles(): Promise<MediaItem[]>;
  downloadFile(fileId: string): Promise<string>;
  cleanupTemp(): void;
}
```

### 5. Status Poster

**Responsabilidade**: Postar mídia no status do WhatsApp

**Interface**:
```typescript
class StatusPoster {
  constructor(sock: WASocket);
  postToStatus(media: MediaItem, caption: string): Promise<boolean>;
  retryPost(media: MediaItem, maxRetries: number): Promise<boolean>;
}
```

**Implementação WhatsApp**:
```typescript
// Postar imagem no status
await sock.sendMessage('status@broadcast', {
  image: { url: imagePath },
  caption: caption
});

// Postar vídeo no status
await sock.sendMessage('status@broadcast', {
  video: { url: videoPath },
  caption: caption
});
```

### 6. Caption Manager

**Responsabilidade**: Gerenciar legendas das postagens

**Interface**:
```typescript
class CaptionManager {
  getCaption(media: MediaItem): string;
  parseVariables(template: string, media: MediaItem): string;
  loadMetadata(mediaPath: string): any;
}
```

**Variáveis Suportadas**:
- `{date}` - Data atual
- `{time}` - Hora atual
- `{filename}` - Nome do arquivo
- `{day}` - Dia da semana

**Arquivo de Metadados**: `media/status/captions.json`
```json
{
  "foto1.jpg": "🚀 Novidade na Código-Base!",
  "foto2.jpg": "💻 Tecnologia que funciona"
}
```

## Data Models

### Media Item
```typescript
interface MediaItem {
  id: string;              // UUID
  path: string;            // Caminho completo
  type: 'image' | 'video'; // Tipo de mídia
  source: 'local' | 'drive'; // Origem
  caption?: string;        // Legenda personalizada
  metadata: {
    filename: string;
    size: number;
    createdAt: Date;
    mimeType: string;
  };
}
```

### Post History Entry
```typescript
interface PostHistoryEntry {
  id: string;
  mediaId: string;
  mediaPath: string;
  postedAt: Date;
  success: boolean;
  error?: string;
  retries: number;
}
```

### Queue State
```typescript
interface QueueState {
  items: MediaItem[];
  currentIndex: number;
  lastPostedAt: Date | null;
  isPaused: boolean;
}
```

## Error Handling

### Postagem Falha
1. Tentar novamente (máximo 3 vezes)
2. Aguardar 30 segundos entre tentativas
3. Se todas falharem, registrar erro e pular
4. Notificar usuário via log

### Pasta Não Encontrada
1. Log de warning
2. Continuar com outras pastas
3. Não interromper bot

### Mídia Corrompida
1. Validar arquivo antes de adicionar à fila
2. Ignorar arquivos inválidos
3. Log de warning com nome do arquivo

### Google Drive Indisponível
1. Usar apenas fontes locais
2. Tentar reconectar a cada 5 minutos
3. Log de status de conexão

## Testing Strategy

### Unit Tests

**Arquivo**: `src/__tests__/queueManager.test.ts`
- ✅ Adicionar mídia à fila
- ✅ Obter próximo item
- ✅ Marcar como postado
- ✅ Resetar fila

**Arquivo**: `src/__tests__/captionManager.test.ts`
- ✅ Substituir variáveis
- ✅ Carregar metadados
- ✅ Usar legenda padrão

### Integration Tests

**Arquivo**: `src/__tests__/statusScheduler.test.ts`
- ✅ Escanear pastas e criar fila
- ✅ Agendar postagem
- ✅ Postar no status (mock)
- ✅ Gerenciar histórico

### Manual Tests

1. ✅ Adicionar fotos em pasta monitorada
2. ✅ Verificar se aparecem na fila
3. ✅ Usar comando !statusnext para postar
4. ✅ Verificar status no WhatsApp
5. ✅ Testar agendamento automático
6. ✅ Testar comandos de controle

## Implementation Plan

### Phase 1: Core Infrastructure (MVP)
1. Config loader
2. Queue manager
3. Local folder provider
4. Status poster básico
5. Comandos manuais

### Phase 2: Scheduling
1. Scheduler engine com node-cron
2. Postagem automática
3. Controle de intervalo
4. Pause/Resume

### Phase 3: Advanced Features
1. Caption manager com variáveis
2. Metadata support
3. Histórico persistente
4. Retry logic robusto

### Phase 4: Google Drive (Opcional)
1. OAuth2 authentication
2. Drive provider
3. Download temporário
4. Cleanup automático

## Configuration Files

### Estrutura de Diretórios
```
project/
├── config/
│   ├── status-scheduler.json
│   └── google-credentials.json (opcional)
├── media/
│   └── status/
│       ├── foto1.jpg
│       ├── foto2.jpg
│       └── captions.json
├── data/
│   ├── post-history.json
│   └── queue-state.json
└── src/
    └── modules/
        └── status-scheduler/
```

## Performance Considerations

### Scan de Pastas
- Escanear apenas na inicialização e quando detectar mudanças
- Usar file watcher para detectar novos arquivos
- Cache de lista de arquivos

### Memória
- Não carregar todas as imagens em memória
- Processar uma por vez
- Limpar cache após postagem

### Limites do WhatsApp
- Status: máximo 16MB por arquivo
- Vídeos: máximo 30 segundos recomendado
- Intervalo mínimo: 30 segundos entre posts

## Security Considerations

### Google Drive Credentials
- Armazenar em arquivo separado
- Não versionar no Git
- Usar OAuth2 com refresh token

### Validação de Arquivos
- Verificar tipo MIME
- Validar tamanho
- Sanitizar nomes de arquivo

### Acesso a Pastas
- Validar que pastas existem
- Verificar permissões de leitura
- Não permitir acesso fora do projeto

## Monitoring and Logging

### Logs Importantes
```typescript
console.log('📸 Status Scheduler iniciado');
console.log('📁 Escaneando pastas: X fotos encontradas');
console.log('⏰ Próxima postagem agendada para: HH:MM');
console.log('✅ Status postado com sucesso: foto.jpg');
console.error('❌ Erro ao postar status: erro');
```

### Métricas
- Total de fotos na fila
- Total de postagens realizadas
- Taxa de sucesso/falha
- Próximo horário agendado

## Future Enhancements

1. **Suporte a múltiplas contas**: Postar em diferentes números
2. **Analytics**: Visualizações de status (se API permitir)
3. **Templates de legenda**: Biblioteca de legendas prontas
4. **Integração com Canva**: Gerar imagens automaticamente
5. **Webhook notifications**: Notificar sistema externo após post
6. **A/B Testing**: Testar diferentes horários e legendas
