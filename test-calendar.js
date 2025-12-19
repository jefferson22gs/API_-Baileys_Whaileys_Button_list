const { GoogleCalendarClient } = require('./dist/modules/calendar/googleCalendarClient');

async function test() {
  try {
    console.log('🧪 Testando Google Calendar...');
    const client = new GoogleCalendarClient();
    
    console.log('📅 Listando eventos...');
    const events = await client.listEvents(3);
    console.log(`✅ Encontrados ${events.length} eventos`);
    
    events.forEach((e, i) => {
      console.log(`${i + 1}. ${e.summary} - ${e.start.toLocaleString('pt-BR')}`);
    });
  } catch (error) {
    console.error('❌ Erro:', error.message);
  }
}

test();
