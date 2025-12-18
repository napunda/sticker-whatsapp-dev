import { WhatsAppConfig } from '../types';

export const whatsappConfig: WhatsAppConfig = {
  sessionName: 'whatsapp-session',
  puppeteerOptions: {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  },
};

