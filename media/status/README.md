# Pasta de Mídia para Status

Esta pasta contém fotos e vídeos que serão postados automaticamente no status do WhatsApp.

## Como Usar

1. **Adicione suas fotos/vídeos** nesta pasta
2. O bot irá escaneá-las automaticamente
3. Elas serão postadas nos horários configurados em `config/status-scheduler.json`

## Formatos Suportados

### Imagens
- `.jpg` / `.jpeg`
- `.png`
- `.gif`
- `.webp`

### Vídeos
- `.mp4`
- `.mov`
- `.avi`

**Limite de tamanho:** 16MB (limite do WhatsApp)

## Legendas Personalizadas

Edite o arquivo `captions.json` para adicionar legendas específicas:

```json
{
  "minha-foto.jpg": "🚀 Minha legenda personalizada",
  "outro-video.mp4": "💻 Outra legenda"
}
```

Se não houver legenda personalizada, será usada a legenda padrão configurada.

## Variáveis Disponíveis

Você pode usar variáveis nas legendas:

- `{date}` - Data atual (ex: 22/11/2025)
- `{time}` - Hora atual (ex: 14:30)
- `{filename}` - Nome do arquivo
- `{day}` - Dia da semana (ex: Sábado)

Exemplo:
```json
{
  "foto.jpg": "📸 Postado em {date} às {time}"
}
```
