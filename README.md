# Bot WhatsApp - TypeScript

Bot WhatsApp desenvolvido com TypeScript usando a biblioteca [whatsapp-web.js](https://wwebjs.dev/).

## 🚀 Como usar

### Opção 1: Executar Localmente (sem Docker)

#### 1. Instalar dependências

```bash
npm install
```

#### 2. Executar o bot

**Modo desenvolvimento (com hot-reload):**
```bash
npm run dev
```

**Modo produção:**
```bash
npm run build
npm start
```

### Opção 2: Executar com Docker 🐳

O projeto está configurado para rodar completamente no Docker, com suporte para modo desenvolvimento (hot-reload) e produção.

#### Pré-requisitos

- Docker instalado ([Download Docker](https://www.docker.com/get-started))
- Docker Compose instalado (geralmente vem com Docker Desktop)

#### Modo Desenvolvimento (com hot-reload)

Para desenvolvimento com hot-reload automático:

```bash
# Construir e iniciar o container em modo dev
docker-compose up dev

# Ou em background
docker-compose up -d dev

# Ver logs
docker-compose logs -f dev

# Parar o container
docker-compose stop dev
```

**Características do modo dev:**
- ✅ Hot-reload automático (alterações no código são refletidas automaticamente)
- ✅ Código fonte montado como volume (não precisa reconstruir a imagem)
- ✅ Sessão do WhatsApp persistida em volume Docker

#### Modo Produção

Para executar em modo produção:

```bash
# Construir e iniciar o container em modo prod
docker-compose up prod

# Ou em background
docker-compose up -d prod

# Ver logs
docker-compose logs -f prod

# Parar o container
docker-compose stop prod
```

**Características do modo prod:**
- ✅ Código compilado (TypeScript → JavaScript)
- ✅ Otimizado para performance
- ✅ Sessão do WhatsApp persistida em volume Docker

#### Comandos Úteis do Docker

```bash
# Reconstruir as imagens (após mudanças no Dockerfile)
docker-compose build

# Reconstruir e iniciar
docker-compose up --build

# Parar e remover containers
docker-compose down

# Parar, remover containers e volumes (⚠️ remove sessão do WhatsApp)
docker-compose down -v

# Ver logs em tempo real
docker-compose logs -f

# Executar comandos dentro do container
docker-compose exec dev npm run build
docker-compose exec prod npm run clean

# Ver status dos containers
docker-compose ps
```

#### Arquitetura Docker

O projeto utiliza:

- **Dockerfile**: Imagem base com Node.js 18, FFmpeg e dependências do Puppeteer
- **docker-compose.yml**: Orquestração com dois serviços:
  - `dev`: Modo desenvolvimento com hot-reload
  - `prod`: Modo produção otimizado
- **Volumes Docker**: 
  - `whatsapp-session-data`: Persiste a sessão do WhatsApp entre reinicializações
  - Em modo dev: código fonte montado para hot-reload

#### Primeira Execução

Na primeira vez que executar, você precisará:

1. Iniciar o container (dev ou prod)
2. Ver os logs para encontrar o QR Code
3. Escanear o QR Code com seu WhatsApp
4. A sessão será salva no volume Docker e persistirá entre reinicializações

```bash
# Exemplo: primeira execução em modo dev
docker-compose up dev

# Em outro terminal, ver os logs
docker-compose logs -f dev
```

### 3. Conectar ao WhatsApp (Local ou Docker)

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

- As credenciais de autenticação são armazenadas localmente na pasta `whatsapp-session/`
- Esta pasta está no `.gitignore` e não será commitada
- No Docker, a sessão é persistida em um volume Docker separado



