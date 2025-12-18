import { WhatsAppService } from './services/WhatsAppService';
import { StickerService } from './services/StickerService';
import { MessageController } from './controllers/MessageController';
import { whatsappConfig } from './config';

class WhatsAppBot {
  private whatsappService: WhatsAppService;
  private stickerService: StickerService;
  private messageController: MessageController;

  constructor() {
    this.whatsappService = new WhatsAppService(whatsappConfig);
    this.stickerService = new StickerService();
    this.messageController = new MessageController(
      this.stickerService,
      this.whatsappService
    );
  }

  public async start(): Promise<void> {
    try {
      console.log('🚀 Iniciando bot WhatsApp...');
      
      // Inicializa o serviço WhatsApp
      await this.whatsappService.initialize();

      // Configura o listener de mensagens
      this.whatsappService.onMessage(async (message) => {
        // Ignora mensagens próprias
        if (message.fromMe) {
          return;
        }

        // Processa a mensagem
        await this.messageController.handleMessage(message);
      });

      console.log('👂 Aguardando mensagens...');
    } catch (error) {
      console.error('❌ Erro ao iniciar bot:', error);
      process.exit(1);
    }
  }

  public async stop(): Promise<void> {
    console.log('🛑 Encerrando bot...');
    await this.whatsappService.destroy();
  }
}

// Inicializa o bot
const bot = new WhatsAppBot();
bot.start();

// Tratamento de encerramento gracioso
process.on('SIGINT', async () => {
  await bot.stop();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await bot.stop();
  process.exit(0);
});

