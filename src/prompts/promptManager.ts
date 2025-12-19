import * as fs from 'fs';
import * as path from 'path';

/**
 * PromptManager - Gerencia o carregamento e cache do system prompt
 */
export class PromptManager {
  private prompt: string | null = null;
  private promptPath: string;
  private fallbackPrompt: string = `Você é um assistente de atendimento da Código-Base.
Responda de forma profissional e direcione o cliente para contato direto.
Telefones: 11 98626-2240 / 11 95164-5271
E-mail: Projetosti.jgs@gmail.com`;

  constructor(promptPath?: string) {
    // Caminho padrão para o prompt
    this.promptPath = promptPath || path.join(__dirname, '../../prompts/jefferson.txt');
  }

  /**
   * Carrega o system prompt do arquivo
   * @returns O conteúdo do prompt
   */
  public loadPrompt(): string {
    try {
      // Verificar se arquivo existe
      if (!fs.existsSync(this.promptPath)) {
        console.error(`❌ Arquivo de prompt não encontrado: ${this.promptPath}`);
        console.log('⚠️  Usando prompt fallback');
        this.prompt = this.fallbackPrompt;
        return this.prompt;
      }

      // Ler conteúdo do arquivo
      const content = fs.readFileSync(this.promptPath, 'utf-8');

      // Validar que não está vazio
      if (!content || content.trim().length === 0) {
        console.error('❌ Arquivo de prompt está vazio');
        console.log('⚠️  Usando prompt fallback');
        this.prompt = this.fallbackPrompt;
        return this.prompt;
      }

      // Validar tamanho (aproximadamente 4000 tokens = ~16000 caracteres)
      if (content.length > 16000) {
        console.warn(`⚠️  Prompt muito grande (${content.length} caracteres). Pode exceder limite de tokens.`);
      }

      // Armazenar em cache
      this.prompt = content;
      
      // Estimar tokens (aproximadamente 1 token = 4 caracteres em português)
      const estimatedTokens = Math.ceil(content.length / 4);
      console.log(`✅ System prompt carregado: ~${estimatedTokens} tokens`);

      return this.prompt;
    } catch (error: any) {
      console.error('❌ Erro ao carregar system prompt:', error.message);
      console.log('⚠️  Usando prompt fallback');
      this.prompt = this.fallbackPrompt;
      return this.prompt;
    }
  }

  /**
   * Retorna o prompt em cache (carrega se necessário)
   * @returns O conteúdo do prompt
   */
  public getPrompt(): string {
    if (!this.prompt) {
      return this.loadPrompt();
    }
    return this.prompt;
  }

  /**
   * Recarrega o prompt do arquivo (útil para atualizações sem reiniciar)
   */
  public reloadPrompt(): void {
    console.log('🔄 Recarregando system prompt...');
    this.prompt = null;
    this.loadPrompt();
  }

  /**
   * Retorna o prompt fallback
   */
  public getFallbackPrompt(): string {
    return this.fallbackPrompt;
  }
}
