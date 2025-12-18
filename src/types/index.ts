export interface MessageData {
  from: string;
  body: string;
  timestamp: Date;
  isGroup: boolean;
  contactName?: string;
}

export interface WhatsAppConfig {
  sessionName?: string;
  puppeteerOptions?: any;
}

