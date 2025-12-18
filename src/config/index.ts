import { WhatsAppConfig } from '../types';

export const whatsappConfig: WhatsAppConfig = {
  sessionName: 'whatsapp-session',
  puppeteerOptions: {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--no-first-run',
      '--no-zygote',
      '--single-process', // Importante para ambientes com pouca memória
      '--disable-gpu',
    ],
  },
};

