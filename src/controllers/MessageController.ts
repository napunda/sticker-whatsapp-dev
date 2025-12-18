import { Message } from 'whatsapp-web.js';
import { MessageData } from '../types';
import { StickerService } from '../services/StickerService';
import { WhatsAppService } from '../services/WhatsAppService';

interface CachedMessage {
  timestamp: number;
  processed: boolean;
}

export class MessageController {
  private stickerService: StickerService;
  private whatsappService: WhatsAppService;
  private processedMessages: Map<string, CachedMessage>; // Cache de mensagens com timestamp
  private activeUsers: Set<string>; // Usuários que enviaram /start
  private readonly CACHE_EXPIRY_MS = 5 * 60 * 1000; // 5 minutos

  constructor(stickerService: StickerService, whatsappService: WhatsAppService) {
    this.stickerService = stickerService;
    this.whatsappService = whatsappService;
    this.processedMessages = new Map();
    this.activeUsers = new Set();
    
    // Limpa cache expirado a cada minuto
    setInterval(() => this.cleanExpiredCache(), 60 * 1000);
  }

  private cleanExpiredCache(): void {
    const now = Date.now();
    let cleaned = 0;
    
    for (const [messageId, cached] of this.processedMessages.entries()) {
      if (now - cached.timestamp > this.CACHE_EXPIRY_MS) {
        this.processedMessages.delete(messageId);
        cleaned++;
      }
    }
    
    if (cleaned > 0) {
      console.log(`🧹 Cache limpo: ${cleaned} mensagens expiradas removidas`);
    }
  }

  public async handleMessage(message: Message): Promise<void> {
    try {
      // Ignora mensagens de grupos - só processa mensagens privadas
      const isGroup = message.from.includes('@g.us');
      if (isGroup) {
        return; // Ignora grupos silenciosamente
      }

      const messageData = await this.parseMessage(message);
      this.logMessage(messageData);

      // Verifica se é comando /start
      const messageBody = message.body?.trim().toLowerCase();
      if (messageBody === '/start') {
        await this.handleStartCommand(message);
        return;
      }

      // Verifica se a mensagem contém uma imagem
      if (message.hasMedia) {
        const messageId = message.id._serialized || String(message.id);
        
        if (!messageId) {
          console.log('⚠️ Não foi possível obter ID da mensagem');
          await this.handleImageMessage(message);
          return;
        }
        
        // Verifica se já processamos esta mensagem recentemente (últimos 5 minutos)
        const cached = this.processedMessages.get(messageId);
        const now = Date.now();
        
        if (cached && (now - cached.timestamp) < this.CACHE_EXPIRY_MS && cached.processed) {
          console.log('⚠️ Mensagem processada recentemente, ignorando...');
          console.log(`⏰ Cache expira em ${Math.round((this.CACHE_EXPIRY_MS - (now - cached.timestamp)) / 1000)}s`);
          await this.whatsappService.sendMessage(
            message.from,
            '⚠️ Esta mídia foi processada recentemente.\n\n' +
            '💡 Aguarde alguns minutos ou envie uma nova mídia diferente.'
          );
          return;
        }
        
        // Limita o cache a 1000 mensagens
        if (this.processedMessages.size > 1000) {
          // Remove a mais antiga
          const oldest = Array.from(this.processedMessages.entries())
            .sort((a, b) => a[1].timestamp - b[1].timestamp)[0];
          if (oldest) {
            this.processedMessages.delete(oldest[0]);
          }
        }
        
        // Verifica se o usuário ativou o bot com /start
        if (!this.activeUsers.has(message.from)) {
          console.log('⚠️ Usuário não ativou o bot com /start');
          await this.whatsappService.sendMessage(
            message.from,
            '👋 Olá! Para usar o bot de stickers, envie o comando /start primeiro.\n\n' +
            'Depois disso, você pode enviar imagens ou vídeos que serão convertidos em stickers! 🎨'
          );
          return;
        }

        // Processa a mensagem (só adiciona ao cache se tiver sucesso)
        await this.handleImageMessage(message, messageId);
      }
    } catch (error) {
      console.error('Erro ao processar mensagem:', error);
    }
  }

  private async handleStartCommand(message: Message): Promise<void> {
    const userId = message.from;
    
    // Adiciona usuário à lista de ativos
    this.activeUsers.add(userId);
    
    console.log(`✅ Usuário ${userId} ativou o bot com /start`);
    
    await this.whatsappService.sendMessage(
      message.from,
      '🎉 Bot ativado com sucesso!\n\n' +
      '📸 Agora você pode:\n' +
      '• Enviar imagens (JPG, PNG, GIF) para converter em stickers\n' +
      '• Enviar vídeos (MP4, até 10 segundos) para stickers animados\n' +
      '• Adicionar texto junto com a mídia para criar legendas\n\n' +
      '✨ Envie uma imagem ou vídeo para começar!'
    );
  }

  private async handleImageMessage(message: Message, messageId?: string): Promise<void> {
    try {
      console.log('🖼️ Mídia detectada, processando...');

      // Aguarda mais tempo para garantir que a mídia está disponível
      // Isso é especialmente importante quando há texto junto com a mídia
      // e quando a mesma mídia é enviada novamente
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Tenta baixar a mídia (com retry se necessário)
      let media;
      let attempts = 0;
      const maxAttempts = 5; // Aumentado de 3 para 5 tentativas

      while (attempts < maxAttempts) {
        try {
          console.log(`📥 Tentativa ${attempts + 1}/${maxAttempts} de baixar mídia...`);
          
          // Verifica se a mensagem ainda tem mídia disponível
          if (!message.hasMedia) {
            console.log('⚠️ Mensagem não tem mais mídia disponível');
            await new Promise(resolve => setTimeout(resolve, 2000));
            attempts++;
            continue;
          }
          
          // Tenta baixar a mídia
          media = await message.downloadMedia();
          
          // Verifica se a mídia foi baixada corretamente
          if (media && media.mimetype && media.data && media.data.length > 0) {
            console.log('✅ Mídia baixada com sucesso!');
            console.log(`📊 Tamanho: ${(media.data.length / 1024).toFixed(2)} KB`);
            break; // Sucesso
          } else {
            // downloadMedia() retornou undefined - isso acontece quando:
            // 1. A mesma mensagem é reenviada (cache do WhatsApp)
            // 2. A mídia não está mais disponível no servidor
            if (!media) {
              console.log(`⚠️ downloadMedia() retornou undefined (tentativa ${attempts + 1})`);
              console.log('💡 Isso geralmente acontece quando a mesma mídia é enviada novamente.');
            } else {
              console.log(`⚠️ Mídia incompleta (tentativa ${attempts + 1})`);
            }
          }
        } catch (error: any) {
          console.log(`❌ Tentativa ${attempts + 1} falhou:`, error.message || error);
        }
        
        attempts++;
        if (attempts < maxAttempts) {
          // Aumenta o delay progressivamente: 2s, 3s, 4s, 5s
          const delay = (attempts + 1) * 1000;
          console.log(`⏳ Aguardando ${delay/1000}s antes da próxima tentativa...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }

      // Verifica se a mídia foi baixada com sucesso
      if (!media || !media.mimetype || !media.data) {
        // Remove do cache se estava lá (para permitir tentar novamente depois)
        if (messageId) {
          this.processedMessages.delete(messageId);
        }
        
        const errorMsg = '❌ Não foi possível baixar a mídia.\n\n' +
          '💡 Isso geralmente acontece quando:\n' +
          '• A mesma mídia é reenviada (o WhatsApp não permite baixar novamente)\n' +
          '• A mídia expirou ou não está mais disponível\n\n' +
          '✅ Solução: Aguarde alguns minutos e tente novamente, ou envie uma nova mídia.';
        console.error('❌ Mídia não foi baixada após', maxAttempts, 'tentativas');
        await this.whatsappService.sendMessage(message.from, errorMsg);
        return;
      }

      console.log('🖼️ Mídia baixada, mimetype:', media.mimetype);

      // Verifica se é uma mídia válida
      if (!this.stickerService.isValidMedia(media.mimetype)) {
        const errorMsg = '⚠️ Tipo de mídia não suportado. Envie uma imagem (JPG, PNG, GIF) ou vídeo (MP4).';
        console.log(errorMsg);
        await this.whatsappService.sendMessage(message.from, errorMsg);
        return;
      }

      // Verifica se há texto na mensagem para usar como legenda
      const caption = message.body && message.body.trim() !== '' ? message.body.trim() : undefined;
      if (caption) {
        console.log('📝 Legenda detectada:', caption);
      }

      // Converte a mídia para buffer
      const mediaBuffer = Buffer.from(media.data, 'base64');

      let sticker: any;

      // Verifica se é vídeo ou imagem
      if (this.stickerService.isVideo(media.mimetype)) {
        console.log('🎬 Vídeo detectado, convertendo para sticker animado...');
        
        try {
          sticker = await this.stickerService.convertVideoToSticker(mediaBuffer, caption);
          console.log('✨ Sticker animado gerado, enviando...');
        } catch (error: any) {
          const errorMessage = error.message || 'Erro ao processar vídeo';
          console.error('❌ Erro ao processar vídeo:', errorMessage);
          
          // Envia mensagem de erro para o usuário
          let userMessage = '❌ Erro ao processar o vídeo: ';
          if (errorMessage.includes('muito longo')) {
            userMessage += `\n\n${errorMessage}\n\nPor favor, envie um vídeo com no máximo 10 segundos.`;
          } else if (errorMessage.includes('duração')) {
            userMessage += `\n\n${errorMessage}`;
          } else {
            userMessage += `\n\n${errorMessage}\n\nVerifique se o arquivo é um vídeo válido.`;
          }
          
          await this.whatsappService.sendMessage(message.from, userMessage);
          return;
        }
      } else {
        console.log('📥 Imagem detectada, convertendo para sticker...');
        
        try {
          sticker = await this.stickerService.convertImageToSticker(mediaBuffer, caption);
          console.log('✨ Sticker gerado, enviando...');
        } catch (error: any) {
          const errorMessage = error.message || 'Erro ao processar imagem';
          console.error('❌ Erro ao processar imagem:', errorMessage);
          
          // Envia mensagem de erro para o usuário
          const userMessage = `❌ Erro ao processar a imagem:\n\n${errorMessage}\n\nPor favor, tente enviar outra imagem.`;
          await this.whatsappService.sendMessage(message.from, userMessage);
          return;
        }
      }

      // Envia o sticker de volta
      await this.whatsappService.sendSticker(message.from, sticker);

      // Só adiciona ao cache DEPOIS de processar com sucesso
      if (messageId) {
        this.processedMessages.set(messageId, {
          timestamp: Date.now(),
          processed: true,
        });
        console.log('✅ Mensagem adicionada ao cache (expira em 5 minutos)');
      }

      console.log('🎉 Sticker enviado com sucesso!');
    } catch (error: any) {
      const errorMessage = error.message || 'Erro desconhecido ao processar mídia';
      console.log(error);
      console.error('❌ Erro ao processar mídia:', errorMessage);
      
      // Tenta enviar mensagem de erro para o usuário
      try {
        await this.whatsappService.sendMessage(
          message.from,
          `❌ Erro ao processar a mídia:\n\n${errorMessage}\n\nPor favor, tente novamente.`
        );
      } catch (sendError) {
        console.error('❌ Erro ao enviar mensagem de erro:', sendError);
      }
    }
  }

  private async parseMessage(message: Message): Promise<MessageData> {
    // Detecta se é grupo pelo formato do ID (@g.us indica grupo)
    const isGroup = message.from.includes('@g.us');
    
    // Tenta obter o nome do contato de várias formas
    let contactName = 'Desconhecido';
    
    // Primeiro tenta usar notifyName se disponível (mais confiável e não requer chamada assíncrona)
    const notifyName = (message as any).notifyName;
    if (notifyName && notifyName.trim() !== '') {
      contactName = notifyName;
    } else {
      // Se não tiver notifyName, tenta obter do contato (pode falhar em algumas versões)
      try {
        const contact = await message.getContact();
        contactName = contact.pushname || contact.name || contact.number || 'Desconhecido';
      } catch (error) {
        // Se falhar, extrai o número do ID como fallback
        const number = message.from.split('@')[0];
        contactName = number || 'Desconhecido';
      }
    }
    
    return {
      from: message.from,
      body: message.body,
      timestamp: new Date(message.timestamp * 1000),
      isGroup: isGroup,
      contactName: contactName,
    };
  }

  private logMessage(messageData: MessageData): void {
    const timestamp = messageData.timestamp.toLocaleString('pt-BR');
    const type = messageData.isGroup ? '👥 GRUPO' : '💬 PRIVADO';
    
    console.log('\n' + '='.repeat(60));
    console.log(`📨 Nova Mensagem Recebida [${type}]`);
    console.log('='.repeat(60));
    console.log(`👤 Contato: ${messageData.contactName}`);
    console.log(`📱 Número: ${messageData.from}`);
    console.log(`🕐 Data/Hora: ${timestamp}`);
    console.log(`💬 Mensagem: ${messageData.body}`);
    console.log('='.repeat(60) + '\n');
  }
}

