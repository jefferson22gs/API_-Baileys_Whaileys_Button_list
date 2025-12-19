import { google } from 'googleapis';
import * as fs from 'fs';
import * as path from 'path';
import * as http from 'http';
import { URL } from 'url';

const configPath = path.join(__dirname, '../config/google-calendar.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));

const oauth2Client = new google.auth.OAuth2(
  config.oauth2.clientId,
  config.oauth2.clientSecret,
  config.oauth2.redirectUri
);

const SCOPES = ['https://www.googleapis.com/auth/calendar'];

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  scope: SCOPES,
});

console.log('\n════════════════════════════════════════');
console.log('📅 AUTENTICAÇÃO GOOGLE CALENDAR');
console.log('════════════════════════════════════════\n');
console.log('1. Abrindo navegador automaticamente...');
console.log('2. Faça login e autorize o acesso');
console.log('3. Aguarde o redirecionamento automático\n');
console.log('Se o navegador não abrir, acesse:\n');
console.log(authUrl);
console.log('\n⏳ Aguardando autorização...\n');

// Criar servidor HTTP temporário para receber o callback
const server = http.createServer(async (req, res) => {
  if (req.url && req.url.indexOf('/oauth2callback') > -1) {
    const qs = new URL(req.url, 'http://localhost:3000').searchParams;
    const code = qs.get('code');
    
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`
      <html>
        <body style="font-family: Arial; text-align: center; padding: 50px;">
          <h1>✅ Autenticação Concluída!</h1>
          <p>Você pode fechar esta janela e voltar ao terminal.</p>
        </body>
      </html>
    `);

    server.close();

    if (code) {
      try {
        const { tokens } = await oauth2Client.getToken(code);
        const tokenPath = path.join(__dirname, '../', config.oauth2.tokenPath);
        fs.writeFileSync(tokenPath, JSON.stringify(tokens, null, 2));
        
        console.log('\n✅ Token salvo com sucesso!');
        console.log('📁 Localização:', tokenPath);
        console.log('\n🚀 Agora você pode iniciar o bot com: npm run dev\n');
        process.exit(0);
      } catch (error) {
        console.error('\n❌ Erro ao obter token:', error);
        process.exit(1);
      }
    }
  }
});

server.listen(3000, () => {
  // Tentar abrir navegador automaticamente
  const start = process.platform === 'darwin' ? 'open' : 
                process.platform === 'win32' ? 'start' : 'xdg-open';
  require('child_process').exec(`${start} "${authUrl}"`);
});
