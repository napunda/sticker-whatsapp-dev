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

## 🚀 Deploy em Produção

### ⚠️ **Netlify NÃO é compatível**

O Netlify Free Tier **não suporta** este tipo de aplicação porque:
- ❌ Não permite processos de longa duração (timeout de 10s)
- ❌ Não tem acesso a terminal interativo (necessário para QR code)
- ❌ Não suporta Puppeteer/Chrome headless adequadamente
- ❌ Não permite armazenamento persistente de sessão

### ✅ **Plataformas Recomendadas (Free Tier)**

#### **1. Railway (Recomendado) 🚂**

**Vantagens:**
- ✅ Free tier generoso ($5/mês de crédito)
- ✅ Suporta processos longos
- ✅ Terminal interativo para escanear QR code
- ✅ Armazenamento persistente
- ✅ Deploy automático via Git

**Como fazer deploy:**

1. Acesse [railway.app](https://railway.app) e crie uma conta
2. Clique em "New Project" → "Deploy from GitHub repo"
3. Selecione este repositório
4. Railway detectará automaticamente o `railway.json`
5. Após o deploy, acesse os logs para ver o QR code
6. Escaneie o QR code no terminal/logs do Railway

**Configuração necessária:**
- O arquivo `railway.json` já está configurado
- Railway instalará automaticamente FFmpeg via Nixpacks

---

#### **2. Render 🎨**

**Vantagens:**
- ✅ Free tier disponível
- ✅ Suporta processos longos
- ✅ Terminal interativo
- ✅ Deploy automático via Git

**Como fazer deploy:**

1. Acesse [render.com](https://render.com) e crie uma conta
2. Clique em "New" → "Web Service"
3. Conecte seu repositório GitHub
4. Configure:
   - **Build Command:** `npm install && npm run build:prod`
   - **Start Command:** `npm run start:prod`
   - **Plan:** Free
5. Render detectará automaticamente o `render.yaml`
6. Após o deploy, acesse os logs para ver o QR code

**⚠️ Importante no Render:**
- O serviço pode "dormir" após 15 minutos de inatividade (free tier)
- Para manter ativo, você pode usar um serviço de ping (ex: UptimeRobot)

---

#### **3. Fly.io 🪰**

**Vantagens:**
- ✅ Free tier disponível
- ✅ Suporta processos longos
- ✅ Terminal interativo
- ✅ Muito rápido

**Como fazer deploy:**

1. Instale o CLI: `curl -L https://fly.io/install.sh | sh`
2. Faça login: `fly auth login`
3. Crie o app: `fly launch`
4. Deploy: `fly deploy`

---

### 📋 **Checklist de Deploy**

- [ ] Repositório no GitHub/GitLab
- [ ] Conta criada na plataforma escolhida
- [ ] Variáveis de ambiente configuradas (se necessário)
- [ ] QR code escaneado após primeiro deploy
- [ ] Bot respondendo corretamente

### 🔐 **Segurança em Produção**

- ✅ A pasta `whatsapp-session/` já está no `.gitignore`
- ✅ As credenciais são armazenadas apenas no servidor
- ✅ Use variáveis de ambiente para configurações sensíveis

## 📚 Próximos Passos

O projeto está preparado para adicionar novas funcionalidades de forma modular e organizada.

