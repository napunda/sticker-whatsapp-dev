import sharp from 'sharp';
import { MessageMedia } from 'whatsapp-web.js';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const ffprobeInstaller = require('@ffprobe-installer/ffprobe');
import { promises as fs } from 'fs';
import { existsSync } from 'fs';
import * as path from 'path';
import * as os from 'os';

// Configura variáveis de ambiente ANTES de importar fluent-ffmpeg
// Isso garante que o caminho seja usado desde o início
if (existsSync(ffmpegInstaller.path)) {
  process.env.FFMPEG_PATH = ffmpegInstaller.path;
  console.log('✅ FFmpeg configurado:', ffmpegInstaller.path);
} else {
  console.error('❌ FFmpeg não encontrado em:', ffmpegInstaller.path);
}

if (existsSync(ffprobeInstaller.path)) {
  process.env.FFPROBE_PATH = ffprobeInstaller.path;
  console.log('✅ FFprobe configurado:', ffprobeInstaller.path);
} else {
  console.error('❌ FFprobe não encontrado em:', ffprobeInstaller.path);
}

// Importa fluent-ffmpeg DEPOIS de configurar as variáveis de ambiente
import ffmpeg from 'fluent-ffmpeg';

// Configura explicitamente também (para garantir)
if (existsSync(ffmpegInstaller.path)) {
  ffmpeg.setFfmpegPath(ffmpegInstaller.path);
}

if (existsSync(ffprobeInstaller.path)) {
  ffmpeg.setFfprobePath(ffprobeInstaller.path);
}

export class StickerService {
  private readonly MAX_VIDEO_DURATION = 10; // segundos
  /**
   * Converte uma imagem em sticker (WebP formatado para WhatsApp)
   * @param imageBuffer Buffer da imagem original
   * @returns MessageMedia pronto para ser enviado como sticker
   */
  public async convertImageToSticker(imageBuffer: Buffer, caption?: string): Promise<MessageMedia> {
    try {
      // Processa a imagem para o formato de sticker do WhatsApp
      // WhatsApp requer: WebP, máximo 512x512px
      // Usa 'inside' para redimensionar mantendo proporção original (não força quadrado)
      // A imagem será redimensionada para caber dentro de 512x512, mantendo suas proporções
      let processedImage = sharp(imageBuffer)
        .resize(512, 512, {
          fit: 'inside', // Redimensiona mantendo proporção, sem cortar
          withoutEnlargement: true, // Não aumenta imagens menores que 512px
        });

      // Se houver legenda, adiciona o texto sobreposto
      if (caption) {
        processedImage = await this.addCaptionToImage(processedImage, caption);
      }

      const webpBuffer = await processedImage
        .webp({ quality: 100 }) // Qualidade máxima
        .toBuffer();

      // Cria MessageMedia no formato correto para sticker
      const sticker = new MessageMedia(
        'image/webp',
        webpBuffer.toString('base64')
      );

      return sticker;
    } catch (error) {
      console.error('Erro ao converter imagem para sticker:', error);
      throw new Error('Falha ao processar imagem para sticker');
    }
  }

  /**
   * Verifica se uma mídia é válida para conversão em sticker
   * @param mimetype Tipo MIME da mídia
   * @returns true se a mídia pode ser convertida
   */
  public isValidMedia(mimetype: string): boolean {
    const validTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'image/gif',
      'video/mp4',
      'video/gif',
    ];
    return validTypes.some(type => mimetype.toLowerCase().includes(type));
  }

  /**
   * Verifica se a mídia é um vídeo
   * @param mimetype Tipo MIME da mídia
   * @returns true se for vídeo
   */
  public isVideo(mimetype: string): boolean {
    return mimetype.toLowerCase().includes('video/');
  }

  /**
   * Adiciona legenda a uma imagem usando SVG
   * @param image Sharp image instance
   * @param caption Texto da legenda
   * @returns Sharp image com legenda adicionada
   */
  private async addCaptionToImage(image: sharp.Sharp, caption: string): Promise<sharp.Sharp> {
    // Escapa caracteres especiais para SVG
    const escapedCaption = caption
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

    // Quebra o texto em linhas se for muito longo (máximo ~30 caracteres por linha)
    const maxCharsPerLine = 16;
    const words = escapedCaption.split(' ');
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      if ((currentLine + word).length <= maxCharsPerLine) {
        currentLine += (currentLine ? ' ' : '') + word;
      } else {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) lines.push(currentLine);

    // Limita a 3 linhas máximo
    const displayLines = lines.slice(0, 3);
    if (lines.length > 3) {
      displayLines[2] = displayLines[2].substring(0, maxCharsPerLine - 3) + '...';
    }

    // Cria SVG com texto (fonte branca com borda preta)
    // Ajusta lineHeight para fonte maior (50px)
    const lineHeight = 55;
    const padding = 15;
    const startY = 512 - (displayLines.length * lineHeight) - padding;
    
    const textElements = displayLines
      .map((line, index) => {
        const y = startY + (index * lineHeight);
        // Texto com borda preta (stroke) e preenchimento branco
        return `
          <text 
            x="256" 
            y="${y}" 
            font-family="Impact, Arial Black, sans-serif" 
            font-size="50" 
            font-weight="bold"
            fill="white" 
            stroke="black" 
            stroke-width="4"
            stroke-linejoin="round"
            text-anchor="middle"
            dominant-baseline="middle"
          >${line}</text>
        `;
      })
      .join('');

    const svgOverlay = Buffer.from(`
      <svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">
        ${textElements}
      </svg>
    `);

    return image.composite([
      {
        input: svgOverlay,
        top: 0,
        left: 0,
      },
    ]);
  }

  /**
   * Converte um vídeo/GIF em sticker animado (WebP animado)
   * @param videoBuffer Buffer do vídeo original
   * @param caption Texto da legenda (opcional)
   * @returns MessageMedia pronto para ser enviado como sticker animado
   */
  public async convertVideoToSticker(videoBuffer: Buffer, caption?: string): Promise<MessageMedia> {
    const tempDir = os.tmpdir();
    const inputPath = path.join(tempDir, `input_${Date.now()}.mp4`);
    const outputPath = path.join(tempDir, `output_${Date.now()}.webp`);

    try {
      // Salva o buffer em arquivo temporário
      await fs.writeFile(inputPath, videoBuffer);

      // Obtém a duração do vídeo
      const duration = await this.getVideoDuration(inputPath);

      // Verifica se o vídeo excede o limite
      if (duration > this.MAX_VIDEO_DURATION) {
        throw new Error(
          `Vídeo muito longo (${duration.toFixed(1)}s). O limite é ${this.MAX_VIDEO_DURATION} segundos.`
        );
      }

      // Converte o vídeo para WebP animado
      // Garante que o caminho do ffmpeg está configurado antes de usar
      if (!existsSync(ffmpegInstaller.path)) {
        throw new Error('FFmpeg não encontrado. Por favor, reinstale as dependências.');
      }
      
      // Garante que o caminho está configurado antes de usar
      ffmpeg.setFfmpegPath(ffmpegInstaller.path);
      
      await new Promise<void>((resolve, reject) => {
        // Filtro de vídeo que:
        // 1. Escala mantendo proporção para cobrir 512x512 (increase)
        // 2. Corta (crop) para 512x512 no centro, removendo bordas
        // Isso evita bordas pretas e mantém o vídeo quadrado
        let videoFilter = 'scale=512:512:force_original_aspect_ratio=increase,crop=512:512';
        
        // Se houver legenda, adiciona drawtext ao filtro
        if (caption) {
          // Escapa caracteres especiais para o filtro drawtext
          const escapedCaption = caption
            .replace(/\\/g, '\\\\')
            .replace(/:/g, '\\:')
            .replace(/'/g, "\\'")
            .replace(/\n/g, ' '); // Remove quebras de linha
          
          // Limita o tamanho do texto (máximo ~30 caracteres)
          const maxLength = 30;
          const displayText = escapedCaption.length > maxLength 
            ? escapedCaption.substring(0, maxLength - 3) + '...' 
            : escapedCaption;
          
          // Adiciona drawtext: texto branco com borda preta na parte inferior
          // x=(w-text_w)/2: centraliza horizontalmente
          // y=h-th-10: posiciona 10px acima da parte inferior
          // Tenta usar fonte Impact se disponível, senão usa padrão
          // Sem box (fundo) - apenas texto com borda
          // fontsize=50 para fonte maior estilo meme
          videoFilter += `,drawtext=text='${displayText}':fontcolor=white:fontsize=50:x=(w-text_w)/2:y=h-th-10:borderw=4:bordercolor=black`;
        }
        
        ffmpeg(inputPath)
          .outputOptions([
            '-vf', videoFilter,
            '-loop', '0',
            '-preset', 'default',
            '-an', // Remove áudio
            '-vsync', '0',
            '-t', `${duration}`, // Limita a duração
          ])
          .output(outputPath)
          .format('webp')
          .on('end', () => resolve())
          .on('error', (err: Error) => reject(err))
          .run();
      });

      // Lê o arquivo WebP gerado
      let webpBuffer = await fs.readFile(outputPath);
      
      // Verifica o tamanho do arquivo (WhatsApp tem limite de ~1MB para stickers)
      let fileSizeMB = webpBuffer.length / (1024 * 1024);
      console.log(`📊 Tamanho do sticker: ${fileSizeMB.toFixed(2)} MB`);
      
      // Se muito grande, tenta reduzir qualidade
      if (fileSizeMB > 1) {
        console.warn('⚠️ Sticker muito grande, tentando reduzir qualidade...');
        
        let videoFilter = 'scale=512:512:force_original_aspect_ratio=increase,crop=512:512';
        
        if (caption) {
          const escapedCaption = caption
            .replace(/\\/g, '\\\\')
            .replace(/:/g, '\\:')
            .replace(/'/g, "\\'")
            .replace(/\n/g, ' ');
          
          const maxLength = 30;
          const displayText = escapedCaption.length > maxLength 
            ? escapedCaption.substring(0, maxLength - 3) + '...' 
            : escapedCaption;
          
          videoFilter += `,drawtext=text='${displayText}':fontcolor=white:fontsize=50:x=(w-text_w)/2:y=h-th-10:borderw=4:bordercolor=black`;
        }
        
        // Regenera com qualidade reduzida
        await new Promise<void>((resolve, reject) => {
          ffmpeg(inputPath)
            .outputOptions([
              '-vf', videoFilter,
              '-loop', '0',
              '-preset', 'default',
              '-quality', '75', // Reduz qualidade para diminuir tamanho
              '-compression_level', '6',
              '-an',
              '-vsync', '0',
              '-t', `${duration}`,
            ])
            .output(outputPath)
            .format('webp')
            .on('end', () => resolve())
            .on('error', (err: Error) => reject(err))
            .run();
        });
        
        webpBuffer = await fs.readFile(outputPath);
        fileSizeMB = webpBuffer.length / (1024 * 1024);
        console.log(`📊 Tamanho após redução: ${fileSizeMB.toFixed(2)} MB`);
        
        // Se ainda muito grande, reduz ainda mais
        if (fileSizeMB > 1) {
          console.warn('⚠️ Ainda muito grande, reduzindo ainda mais...');
          await new Promise<void>((resolve, reject) => {
            ffmpeg(inputPath)
              .outputOptions([
                '-vf', videoFilter,
                '-loop', '0',
                '-preset', 'default',
                '-quality', '60', // Qualidade ainda menor
                '-compression_level', '6',
                '-r', '15', // Reduz FPS para 15
                '-an',
                '-vsync', '0',
                '-t', `${duration}`,
              ])
              .output(outputPath)
              .format('webp')
              .on('end', () => resolve())
              .on('error', (err: Error) => reject(err))
              .run();
          });
          
          webpBuffer = await fs.readFile(outputPath);
          fileSizeMB = webpBuffer.length / (1024 * 1024);
          console.log(`📊 Tamanho final: ${fileSizeMB.toFixed(2)} MB`);
        }
      }

      // Cria MessageMedia no formato correto para sticker animado
      const sticker = new MessageMedia(
        'image/webp',
        webpBuffer.toString('base64')
      );

      return sticker;
    } catch (error) {
      console.error('Erro ao converter vídeo para sticker:', error);
      throw error;
    } finally {
      // Limpa arquivos temporários
      try {
        await fs.unlink(inputPath).catch(() => {});
        await fs.unlink(outputPath).catch(() => {});
      } catch (error) {
        // Ignora erros ao deletar arquivos temporários
      }
    }
  }

  /**
   * Obtém a duração de um vídeo em segundos
   * @param videoPath Caminho do arquivo de vídeo
   * @returns Duração em segundos
   */
  private async getVideoDuration(videoPath: string): Promise<number> {
    // Garante que o caminho do ffprobe está configurado antes de usar
    if (!existsSync(ffprobeInstaller.path)) {
      throw new Error('FFprobe não encontrado. Por favor, reinstale as dependências.');
    }
    
    return new Promise((resolve, reject) => {
      // Configura o caminho novamente para garantir
      ffmpeg.setFfprobePath(ffprobeInstaller.path);
      
      ffmpeg.ffprobe(videoPath, (err: Error | null, metadata: any) => {
        if (err) {
          reject(new Error(`Erro ao obter duração do vídeo: ${err.message}`));
          return;
        }

        const duration = metadata.format?.duration || 0;
        resolve(duration);
      });
    });
  }
}

