# Guia de Instalação e Execução Local

Este documento fornece instruções detalhadas para configurar e executar o **Sistema de Gerenciamento de Oficina de Bicicletas** em sua máquina local após clonar o repositório do GitHub.

---

## Pré-requisitos

Antes de iniciar, certifique-se de ter as seguintes ferramentas instaladas em seu sistema:

### Requisitos Obrigatórios

**Node.js** (versão 22.x ou superior) é necessário para executar o servidor backend e o ambiente de desenvolvimento frontend. Você pode verificar a versão instalada executando `node --version` no terminal. Caso não tenha o Node.js instalado, faça o download em [nodejs.org](https://nodejs.org/).

**pnpm** (versão 10.x ou superior) é o gerenciador de pacotes utilizado neste projeto. Ele oferece melhor performance e gerenciamento de dependências comparado ao npm tradicional. Para instalar o pnpm globalmente, execute `npm install -g pnpm` após instalar o Node.js.

**Git** é necessário para clonar o repositório. Verifique se está instalado executando `git --version`. Caso não esteja, baixe em [git-scm.com](https://git-scm.com/).

### Requisitos Opcionais

**MySQL** (versão 8.0 ou superior) ou **TiDB** pode ser usado como banco de dados. Se você já possui uma instância MySQL rodando localmente ou em um servidor remoto, pode utilizá-la. Alternativamente, o sistema pode ser configurado para usar o banco de dados gerenciado pela plataforma Manus durante o desenvolvimento.

**Docker** (opcional) pode ser usado para executar uma instância local do MySQL sem instalação direta. Execute `docker run --name mysql-bike-shop -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=bike_shop -p 3306:3306 -d mysql:8.0` para criar um container MySQL.

---

## Passo 1: Clonar o Repositório

Abra o terminal e navegue até o diretório onde deseja armazenar o projeto. Execute o comando abaixo para clonar o repositório do GitHub:

```bash
git clone https://github.com/seu-usuario/bike_shop_system.git
cd bike_shop_system
```

Substitua `seu-usuario` pelo nome de usuário ou organização do GitHub onde o repositório está hospedado.

---

## Passo 2: Instalar Dependências

O projeto utiliza **pnpm** como gerenciador de pacotes. Execute o comando abaixo na raiz do projeto para instalar todas as dependências necessárias:

```bash
pnpm install
```

Este comando instalará todas as dependências listadas no arquivo `package.json`, incluindo bibliotecas do frontend (React, Tailwind CSS) e backend (Express, tRPC, Drizzle ORM).

O processo de instalação pode levar alguns minutos dependendo da velocidade da sua conexão com a internet. Você verá uma saída detalhada no terminal indicando o progresso da instalação.

---

## Passo 3: Configurar Variáveis de Ambiente

O sistema utiliza variáveis de ambiente para configurar conexões com banco de dados, autenticação, storage e integração WhatsApp. Crie um arquivo `.env` na raiz do projeto com as seguintes variáveis:

```env
# Banco de Dados
DATABASE_URL=mysql://usuario:senha@localhost:3306/bike_shop

# Autenticação Manus OAuth
JWT_SECRET=seu-secret-jwt-aleatorio-seguro
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://portal.manus.im
VITE_APP_ID=seu-app-id-manus
OWNER_OPEN_ID=seu-open-id
OWNER_NAME=Seu Nome

# Storage S3 (configurado automaticamente pela plataforma Manus)
# Não é necessário configurar manualmente se estiver usando a plataforma Manus

# WhatsApp WAHA API
WAHA_API_URL=http://localhost:3000
WAHA_API_KEY=seu-api-key-opcional
WAHA_SESSION_NAME=default

# Manus Built-in APIs (configurado automaticamente pela plataforma)
BUILT_IN_FORGE_API_URL=https://forge.manus.im
BUILT_IN_FORGE_API_KEY=seu-forge-api-key
VITE_FRONTEND_FORGE_API_KEY=seu-frontend-forge-api-key
VITE_FRONTEND_FORGE_API_URL=https://forge.manus.im
```

### Detalhamento das Variáveis

**DATABASE_URL** define a string de conexão com o banco de dados MySQL. O formato é `mysql://usuario:senha@host:porta/nome_do_banco`. Substitua `usuario`, `senha`, `localhost`, `3306` e `bike_shop` pelos valores correspondentes à sua configuração.

**JWT_SECRET** é uma string aleatória e segura usada para assinar tokens de sessão. Você pode gerar uma usando `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

**OAUTH_SERVER_URL** e **VITE_OAUTH_PORTAL_URL** são URLs do servidor OAuth da plataforma Manus. Se você estiver desenvolvendo localmente sem a plataforma Manus, pode usar um servidor OAuth próprio ou mockar a autenticação.

**WAHA_API_URL** é a URL da sua instância WAHA (WhatsApp HTTP API). Se você estiver executando o WAHA localmente via Docker, use `http://localhost:3000`. Para instâncias remotas, use a URL completa (ex: `https://waha.seudominio.com`).

**WAHA_API_KEY** é o token de autenticação da API WAHA. Este campo é opcional se sua instância WAHA não requer autenticação.

**WAHA_SESSION_NAME** é o nome da sessão WhatsApp configurada no WAHA. O valor padrão é `default`.

---

## Passo 4: Configurar o Banco de Dados

Após configurar a variável `DATABASE_URL`, execute as migrations do banco de dados para criar todas as tabelas necessárias:

```bash
pnpm db:push
```

Este comando executa dois processos sequencialmente: primeiro, o **Drizzle Kit** gera os arquivos de migration baseados no schema definido em `drizzle/schema.ts`; em seguida, aplica essas migrations ao banco de dados, criando todas as tabelas (users, clients, services, orders, order_items, attachments, settings, remarketing_campaigns, audit_logs).

Se o comando for executado com sucesso, você verá uma mensagem indicando que as migrations foram aplicadas. Caso ocorra algum erro, verifique se a string de conexão `DATABASE_URL` está correta e se o banco de dados está acessível.

### Verificar Tabelas Criadas

Você pode conectar ao banco de dados usando um cliente MySQL (como MySQL Workbench, DBeaver ou linha de comando) para verificar se as tabelas foram criadas corretamente:

```bash
mysql -u usuario -p -h localhost bike_shop
SHOW TABLES;
```

Você deverá ver as seguintes tabelas: `users`, `clients`, `services`, `orders`, `order_items`, `attachments`, `settings`, `remarketing_campaigns`, `audit_logs`.

---

## Passo 5: Executar o Servidor de Desenvolvimento

Com as dependências instaladas, variáveis de ambiente configuradas e banco de dados preparado, você está pronto para iniciar o servidor de desenvolvimento:

```bash
pnpm dev
```

Este comando inicia simultaneamente o **servidor backend** (Express + tRPC) e o **servidor de desenvolvimento frontend** (Vite). O backend roda na porta **3000** e o frontend é servido através do Vite com hot module replacement (HMR) habilitado.

Você verá uma saída no terminal similar a:

```
Server running on http://localhost:3000/
[OAuth] Initialized with baseURL: https://api.manus.im
```

### Acessar a Aplicação

Abra seu navegador e acesse `http://localhost:3000`. Você será redirecionado para a página de login do Manus OAuth. Após autenticar, você será redirecionado de volta para o sistema e terá acesso ao dashboard.

O primeiro usuário a fazer login é automaticamente definido como **Administrador** (role: admin) e tem acesso completo ao sistema.

---

## Passo 6: Executar Testes

O projeto inclui testes unitários para validar as principais funcionalidades do backend. Para executar os testes:

```bash
pnpm test
```

Este comando executa o **Vitest**, que roda todos os arquivos de teste localizados em `server/*.test.ts`. Os testes cobrem:

- APIs de clientes (listar, criar, editar)
- APIs de serviços (CRUD com autorização por role)
- APIs de dashboard (métricas)
- Integração WhatsApp (verificação de sessão)
- Autorização por perfil (admin vs operador)

Se todos os testes passarem, você verá uma saída indicando o número de testes executados e o tempo de execução. Caso algum teste falhe, revise a configuração das variáveis de ambiente e a conexão com o banco de dados.

---

## Passo 7: Configurar WhatsApp (WAHA)

Para habilitar o envio de orçamentos e mensagens de remarketing via WhatsApp, você precisa configurar uma instância do **WAHA (WhatsApp HTTP API)**.

### Opção 1: Executar WAHA via Docker (Recomendado)

Execute o comando abaixo para iniciar uma instância WAHA local:

```bash
docker run -it -p 3000:3000 devlikeapro/waha
```

Após iniciar o container, acesse `http://localhost:3000` no navegador para ver a interface do WAHA. Você precisará escanear um QR Code com o aplicativo WhatsApp para conectar sua conta.

### Opção 2: Usar WAHA Cloud

Você pode usar uma instância gerenciada do WAHA em `https://waha.devlike.pro`. Crie uma conta, configure uma sessão e obtenha a URL da API e o token de autenticação.

### Configurar Variáveis de Ambiente

Após configurar o WAHA, atualize as variáveis de ambiente no arquivo `.env`:

```env
WAHA_API_URL=http://localhost:3000
WAHA_API_KEY=seu-api-key-se-configurado
WAHA_SESSION_NAME=default
```

Reinicie o servidor de desenvolvimento (`pnpm dev`) para aplicar as mudanças.

### Testar Integração WhatsApp

Acesse a página de **Configurações** no sistema e verifique o status da sessão WhatsApp. Se a sessão estiver ativa, você poderá enviar orçamentos e mensagens de remarketing.

Para testar o envio de uma mensagem, crie um pedido, adicione itens e clique em **Enviar Orçamento via WhatsApp**. O cliente receberá uma mensagem formatada com o orçamento completo.

---

## Estrutura de Diretórios

Após clonar o repositório, você encontrará a seguinte estrutura de diretórios:

```
bike_shop_system/
├── client/                    # Frontend React
│   ├── public/               # Assets estáticos
│   ├── src/
│   │   ├── pages/           # Páginas da aplicação
│   │   ├── components/      # Componentes reutilizáveis
│   │   ├── lib/             # Configurações (tRPC, etc)
│   │   ├── hooks/           # Custom hooks
│   │   ├── contexts/        # React contexts
│   │   ├── App.tsx          # Rotas principais
│   │   ├── main.tsx         # Entry point
│   │   └── index.css        # Estilos globais
│   └── index.html           # HTML template
├── server/                    # Backend Node.js
│   ├── _core/               # Infraestrutura (OAuth, context, etc)
│   ├── routers.ts           # Rotas tRPC
│   ├── db.ts                # Helpers do banco de dados
│   ├── whatsapp.ts          # Integração WhatsApp
│   ├── webhook.ts           # Webhook WhatsApp
│   └── *.test.ts            # Testes unitários
├── drizzle/                   # Schema e migrations
│   └── schema.ts            # Definição das tabelas
├── storage/                   # Helpers S3
├── shared/                    # Constantes e tipos compartilhados
├── docs/                      # Documentação
├── package.json              # Dependências e scripts
├── tsconfig.json             # Configuração TypeScript
├── vite.config.ts            # Configuração Vite
├── tailwind.config.js        # Configuração Tailwind CSS
└── README.md                 # Documentação principal
```

---

## Solução de Problemas Comuns

### Erro: "Cannot connect to database"

**Causa:** A string de conexão `DATABASE_URL` está incorreta ou o banco de dados não está acessível.

**Solução:** Verifique se o MySQL está rodando (`systemctl status mysql` no Linux ou `brew services list` no macOS). Confirme que o usuário, senha, host e porta estão corretos no arquivo `.env`. Teste a conexão manualmente usando `mysql -u usuario -p -h localhost`.

### Erro: "Port 3000 is already in use"

**Causa:** Outro processo está usando a porta 3000.

**Solução:** Identifique o processo usando `lsof -i :3000` (Linux/macOS) ou `netstat -ano | findstr :3000` (Windows). Encerre o processo ou altere a porta do servidor editando `server/_core/index.ts`.

### Erro: "WAHA API connection failed"

**Causa:** A instância WAHA não está rodando ou a URL está incorreta.

**Solução:** Verifique se o container Docker do WAHA está ativo (`docker ps`). Confirme que `WAHA_API_URL` no arquivo `.env` está correto. Teste acessando a URL no navegador.

### Erro: "OAuth callback failed"

**Causa:** As variáveis de ambiente OAuth não estão configuradas corretamente.

**Solução:** Verifique se `OAUTH_SERVER_URL`, `VITE_OAUTH_PORTAL_URL` e `VITE_APP_ID` estão corretos. Se você não estiver usando a plataforma Manus, pode ser necessário implementar um servidor OAuth próprio ou mockar a autenticação para desenvolvimento local.

---

## Próximos Passos

Após executar o sistema localmente com sucesso, você pode:

- Cadastrar serviços e peças no menu **Serviços**
- Criar clientes no menu **Clientes**
- Criar pedidos vinculados a clientes
- Configurar o remarketing na página **Configurações**
- Testar o envio de orçamentos via WhatsApp
- Explorar os logs de auditoria na página **Logs**

Para informações sobre a arquitetura do sistema e fluxo de dados, consulte o documento [ARCHITECTURE.md](./ARCHITECTURE.md).

Para instruções detalhadas sobre como testar a API WhatsApp, consulte [WHATSAPP_TESTING.md](./WHATSAPP_TESTING.md).

---

**Autor:** Manus AI  
**Última Atualização:** Janeiro 2026
