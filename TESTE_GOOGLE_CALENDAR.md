# 🧪 Teste Google Calendar - Guia Rápido

## ✅ O Que Já Está Pronto

1. ✅ Dependência `googleapis` instalada
2. ✅ Configuração com suas credenciais
3. ✅ Script de autenticação criado
4. ✅ Cliente do Google Calendar implementado
5. ✅ Comando `npm run auth:google` configurado

## 🚀 Passo a Passo para Testar

### Passo 1: Autenticar com Google

```bash
npm run auth:google
```

Vai aparecer:
1. Uma URL longa
2. Copie e cole no navegador
3. Faça login com sua conta Google
4. Autorize o acesso
5. Copie o código que aparece
6. Cole no terminal

✅ Token será salvo em `config/google-token.json`

### Passo 2: Testar Criação de Evento

Crie um arquivo de teste `test-calendar.ts`:

```typescript
import { GoogleCalendarClient } from './src/modules/calendar/googleCalendarClient';

async function test() {
  try {
    const client = new GoogleCalendarClient();
    
    // Criar evento para daqui a 1 hora
    const start = new Date();
    start.setHours(start.getHours() + 1);
    
    const end = new Date(start);
    end.setHours(end.getHours() + 1);
    
    const event = await client.createEvent(
      'Teste WhatsApp Bot',
      start,
      end,
      'Evento de teste criado pelo bot'
    );
    
    console.log('✅ Evento criado!');
    console.log('📅 ID:', event.id);
    console.log('🔗 Link:', event.htmlLink);
    console.log('📹 Meet:', event.meetLink);
    
    // Listar próximos eventos
    const events = await client.listEvents(5);
    console.log('\n📋 Próximos eventos:');
    events.forEach(e => {
      console.log(`- ${e.summary} em ${e.start.toLocaleString('pt-BR')}`);
    });
    
  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

test();
```

Execute:
```bash
ts-node test-calendar.ts
```

### Passo 3: Verificar no Google Calendar

1. Abra https://calendar.google.com
2. Veja se o evento "Teste WhatsApp Bot" apareceu
3. Clique nele e veja se tem link do Google Meet

---

## 🎯 Próximo: Integrar no Bot

Depois de testar e confirmar que funciona, vou integrar no bot para:
- Detectar quando cliente quer agendar
- Extrair data/hora com Gemini
- Criar evento automaticamente
- Enviar confirmação com link do Meet

**Funcionou o teste?** Me avise para eu integrar no bot! 🚀
