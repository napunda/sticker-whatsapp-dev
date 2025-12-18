# Bot WhatsApp - TypeScript

Bot WhatsApp desenvolvido com TypeScript usando a biblioteca [whatsapp-web.js](https://wwebjs.dev/).

## 🚀 Como usar

### 1. Instalar dependências

```bash
npm install
```

### 2. Executar o bot

**Modo desenvolvimento (com hot-reload):**
```bash
npm run dev
```

**Modo produção:**
```bash
npm run build
npm start
```

### 3. Conectar ao WhatsApp

1. Ao executar o bot, um QR Code será exibido no terminal
2. Abra o WhatsApp no seu celular
3. Vá em **Configurações > Aparelhos conectados > Conectar um aparelho**
4. Escaneie o QR Code exibido no terminal
5. Aguarde a mensagem de confirmação: `✅ Cliente WhatsApp conectado e pronto!`

### 4. Testar

**Logging de mensagens:**
Envie uma mensagem para o número conectado e veja os logs no terminal!

**Gerador de Stickers:**
Envie uma **imagem** para o número conectado e o bot automaticamente converterá em uma figurinha/sticker e enviará de volta! 🎨

## 📁 Estrutura do Projeto

```
src/
├── config/          # Configurações do projeto
├── controllers/     # Controladores (lógica de negócio)
│   └── MessageController.ts  # Processa mensagens e imagens
├── services/        # Serviços (integrações externas)
│   ├── WhatsAppService.ts    # Gerencia conexão WhatsApp
│   └── StickerService.ts     # Converte imagens em stickers
├── types/           # Definições de tipos TypeScript
└── index.ts         # Arquivo principal
```

## 🛠️ Scripts Disponíveis

- `npm run dev` - Executa em modo desenvolvimento com hot-reload
- `npm run build` - Compila o TypeScript para JavaScript
- `npm start` - Executa a versão compilada
- `npm run clean` - Remove a pasta dist/

## 📝 Funcionalidades Atuais

- ✅ Leitura de mensagens recebidas
- ✅ Logging detalhado no terminal
- ✅ Suporte para mensagens privadas e grupos
- ✅ Autenticação persistente (não precisa escanear QR toda vez)
- ✅ **Conversor de Imagens para Stickers** 🎨
  - Recebe imagens automaticamente
  - Converte para formato WebP (512x512px)
  - Envia de volta como sticker/figurinha

## 🔒 Segurança

- As credenciais de autenticação são armazenadas localmente na pasta `.wwebjs_auth/`
- Esta pasta está no `.gitignore` e não será commitada

## 📚 Próximos Passos

O projeto está preparado para adicionar novas funcionalidades de forma modular e organizada.

