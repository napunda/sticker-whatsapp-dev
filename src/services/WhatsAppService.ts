import { Client, LocalAuth, Message, MessageMedia } from 'whatsapp-web.js';
import * as qrcode from 'qrcode-terminal';
import { WhatsAppConfig } from '../types';

export class WhatsAppService {
  private client: Client;
  private isReady: boolean = false;

  constructor(config: WhatsAppConfig) {
    this.client = new Client({
      authStrategy: new LocalAuth({
        dataPath: config.sessionName || 'whatsapp-session',
      }),
      puppeteer: config.puppeteerOptions || {},
    });

    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.client.on('qr', (qr) => {
      console.log('📱 Escaneie o QR Code abaixo para conectar:');
      qrcode.generate(qr, { small: true });
    });

    this.client.on('ready', () => {
      console.log('✅ Cliente WhatsApp conectado e pronto!');
      this.isReady = true;
    });

    this.client.on('authenticated', () => {
      console.log('🔐 Autenticação realizada com sucesso!');
    });

    this.client.on('auth_failure', (msg) => {
      console.error('❌ Falha na autenticação:', msg);
    });

    this.client.on('disconnected', (reason) => {
      console.log('⚠️ Cliente desconectado:', reason);
      this.isReady = false;
    });
  }

  public async initialize(): Promise<void> {
    try {
      await this.client.initialize();
    } catch (error) {
      console.error('Erro ao inicializar cliente WhatsApp:', error);
      throw error;
    }
  }

  public onMessage(callback: (message: Message) => void): void {
    this.client.on('message', callback);
  }

  public isClientReady(): boolean {
    return this.isReady;
  }

  public getClient(): Client {
    return this.client;
  }

  public async destroy(): Promise<void> {
    await this.client.destroy();
  }

  /**
   * Envia uma mensagem de mídia como sticker
   * @param chatId ID do chat (número ou grupo)
   * @param media MessageMedia a ser enviado
   */
  public async sendSticker(chatId: string, media: MessageMedia): Promise<void> {
    try {
      // Verifica se a mídia tem dados válidos
      if (!media || !media.data) {
        throw new Error('Mídia inválida: dados ausentes');
      }

      // Verifica o tamanho do base64
      const dataSize = media.data.length;
      const estimatedSizeMB = (dataSize * 3) / 4 / (1024 * 1024); // Aproximação do tamanho real
      
      if (estimatedSizeMB > 1.5) {
        throw new Error(`Sticker muito grande (${estimatedSizeMB.toFixed(2)}MB). Limite do WhatsApp é ~1MB.`);
      }

      await this.client.sendMessage(chatId, media, {
        sendMediaAsSticker: true,
      });
      console.log(`✅ Sticker enviado para ${chatId}`);
    } catch (error: any) {
      console.error('Erro ao enviar sticker:', error);
      const errorMessage = error.message || 'Erro desconhecido ao enviar sticker';
      
      // Tenta enviar mensagem de erro mais amigável
      if (errorMessage.includes('muito grande')) {
        throw new Error('O sticker gerado é muito grande. Tente com um vídeo mais curto ou menor.');
      }
      
      throw error;
    }
  }

  /**
   * Envia uma mensagem de texto
   * @param chatId ID do chat (número ou grupo)
   * @param text Texto da mensagem
   */
  public async sendMessage(chatId: string, text: string): Promise<void> {
    try {
      await this.client.sendMessage(chatId, text);
      console.log(`✅ Mensagem enviada para ${chatId}`);
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      throw error;
    }
  }
}

