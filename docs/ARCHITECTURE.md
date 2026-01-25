# Arquitetura e Fluxo de Dados do Sistema

Este documento descreve a arquitetura completa do **Sistema de Gerenciamento de Oficina de Bicicletas**, detalhando a estrutura de módulos, fluxo de dados, comunicação entre componentes e padrões de design utilizados. O objetivo é facilitar a manutenção, escalabilidade e adaptação do código.

---

## Visão Geral da Arquitetura

O sistema segue uma arquitetura **cliente-servidor** com separação clara entre frontend e backend. O frontend é uma aplicação React SPA (Single Page Application) que se comunica com o backend através de APIs tRPC type-safe. O backend é construído com Node.js e Express, utilizando tRPC como camada de comunicação e Drizzle ORM para acesso ao banco de dados.

A arquitetura pode ser dividida em cinco camadas principais:

**Camada de Apresentação (Frontend)** é responsável pela interface do usuário, renderização de componentes React, gerenciamento de estado local e comunicação com o backend via tRPC client.

**Camada de API (tRPC)** fornece endpoints type-safe para todas as operações do sistema. O tRPC elimina a necessidade de definir contratos de API manualmente, pois os tipos TypeScript são compartilhados automaticamente entre frontend e backend.

**Camada de Lógica de Negócio (Backend)** implementa as regras de negócio, validações, autorização por perfil e orquestração de operações complexas que envolvem múltiplas tabelas ou serviços externos.

**Camada de Acesso a Dados (Database Layer)** abstrai o acesso ao banco de dados através do Drizzle ORM, fornecendo query builders type-safe e helpers reutilizáveis.

**Camada de Integrações Externas** gerencia comunicação com serviços externos como WhatsApp (WAHA), S3 (storage de arquivos) e OAuth (autenticação Manus).

---

## Estrutura de Diretórios Detalhada

```
bike_shop_system/
├── client/                          # Frontend React
│   ├── public/                     # Assets estáticos (servidos diretamente)
│   │   └── favicon.ico
│   ├── src/
│   │   ├── _core/                  # Infraestrutura frontend
│   │   │   └── hooks/
│   │   │       └── useAuth.ts      # Hook de autenticação
│   │   ├── components/             # Componentes reutilizáveis
│   │   │   ├── ui/                 # Componentes shadcn/ui
│   │   │   ├── DashboardLayout.tsx # Layout com sidebar
│   │   │   └── ErrorBoundary.tsx   # Tratamento de erros
│   │   ├── contexts/               # React contexts
│   │   │   └── ThemeContext.tsx    # Gerenciamento de tema
│   │   ├── hooks/                  # Custom hooks
│   │   ├── lib/                    # Configurações e utilitários
│   │   │   └── trpc.ts             # Cliente tRPC
│   │   ├── pages/                  # Páginas da aplicação
│   │   │   ├── Dashboard.tsx       # Dashboard principal
│   │   │   ├── Clients.tsx         # Listagem de clientes
│   │   │   ├── ClientForm.tsx      # Formulário de cliente
│   │   │   ├── Orders.tsx          # Listagem de pedidos
│   │   │   ├── Services.tsx        # Gestão de serviços (admin)
│   │   │   ├── Remarketing.tsx     # Campanhas de remarketing
│   │   │   ├── AuditLogs.tsx       # Logs de auditoria (admin)
│   │   │   ├── Settings.tsx        # Configurações (admin)
│   │   │   ├── ApproveQuote.tsx    # Aprovação pública de orçamento
│   │   │   └── NotFound.tsx        # Página 404
│   │   ├── App.tsx                 # Rotas e layout principal
│   │   ├── main.tsx                # Entry point (providers)
│   │   ├── index.css               # Estilos globais + Tailwind
│   │   └── const.ts                # Constantes frontend
│   └── index.html                  # HTML template
│
├── server/                          # Backend Node.js
│   ├── _core/                      # Infraestrutura backend
│   │   ├── context.ts              # Contexto tRPC (user, req, res)
│   │   ├── cookies.ts              # Gerenciamento de cookies
│   │   ├── env.ts                  # Validação de variáveis de ambiente
│   │   ├── index.ts                # Entry point do servidor Express
│   │   ├── llm.ts                  # Integração LLM (Manus Forge)
│   │   ├── map.ts                  # Integração Google Maps
│   │   ├── notification.ts         # Notificações para owner
│   │   ├── oauth.ts                # Autenticação Manus OAuth
│   │   ├── systemRouter.ts         # Rotas do sistema
│   │   ├── trpc.ts                 # Configuração tRPC
│   │   └── voiceTranscription.ts   # Transcrição de áudio
│   ├── routers.ts                  # Rotas tRPC da aplicação
│   ├── db.ts                       # Helpers de acesso ao banco
│   ├── whatsapp.ts                 # Integração WhatsApp (WAHA)
│   ├── webhook.ts                  # Webhook WhatsApp
│   ├── *.test.ts                   # Testes unitários
│   └── storage.ts                  # Helpers S3
│
├── drizzle/                         # Schema e migrations
│   ├── schema.ts                   # Definição de todas as tabelas
│   └── migrations/                 # Arquivos de migration gerados
│
├── storage/                         # Helpers S3 (storage de arquivos)
│   └── index.ts
│
├── shared/                          # Código compartilhado frontend/backend
│   └── const.ts                    # Constantes compartilhadas
│
├── docs/                            # Documentação
│   ├── INSTALLATION.md             # Guia de instalação
│   ├── WHATSAPP_TESTING.md         # Guia de teste WhatsApp
│   ├── ARCHITECTURE.md             # Este documento
│   └── MAINTENANCE.md              # Guia de manutenção
│
├── package.json                     # Dependências e scripts
├── tsconfig.json                    # Configuração TypeScript
├── vite.config.ts                   # Configuração Vite
├── tailwind.config.js               # Configuração Tailwind CSS
├── drizzle.config.ts                # Configuração Drizzle ORM
└── README.md                        # Documentação principal
```

---

## Fluxo de Dados: Início, Meio e Fim

Vamos analisar o fluxo completo de dados para três operações principais do sistema: autenticação de usuário, criação de pedido e envio de orçamento via WhatsApp.

### Fluxo 1: Autenticação de Usuário

**Início:** O usuário acessa a aplicação pela primeira vez em `http://localhost:3000`.

**Passo 1 - Frontend:** O componente `App.tsx` renderiza e o hook `useAuth()` (definido em `client/src/_core/hooks/useAuth.ts`) executa uma query tRPC `trpc.auth.me.useQuery()` para verificar se existe uma sessão ativa.

**Passo 2 - tRPC Client:** A query é enviada para o backend através de uma requisição HTTP POST para `/api/trpc/auth.me`.

**Passo 3 - Backend Context:** O middleware de contexto (`server/_core/context.ts`) intercepta a requisição e verifica se existe um cookie de sessão. Se existir, decodifica o JWT e busca o usuário no banco de dados através de `getUserByOpenId()`.

**Passo 4 - Database:** A função `getUserByOpenId()` (em `server/db.ts`) executa uma query Drizzle ORM: `db.select().from(users).where(eq(users.openId, openId))`.

**Passo 5 - Resposta:** Se o usuário for encontrado, seus dados são retornados através do contexto tRPC. Caso contrário, `ctx.user` é `null`.

**Passo 6 - Frontend:** O hook `useAuth()` recebe a resposta. Se `user` for `null`, exibe o botão de login que redireciona para `getLoginUrl()` (URL do portal OAuth Manus).

**Passo 7 - OAuth:** O usuário é redirecionado para o portal Manus, faz login e é redirecionado de volta para `/api/oauth/callback` com um código de autorização.

**Passo 8 - Callback:** O handler OAuth (`server/_core/oauth.ts`) troca o código por um token de acesso, busca os dados do usuário na API Manus e chama `upsertUser()` para criar ou atualizar o registro no banco.

**Passo 9 - Sessão:** Um cookie de sessão é criado com JWT assinado e enviado ao navegador. O usuário é redirecionado para a página inicial.

**Fim:** O frontend executa novamente `trpc.auth.me.useQuery()`, agora com o cookie de sessão, e recebe os dados do usuário autenticado. O dashboard é renderizado.

### Fluxo 2: Criação de Pedido

**Início:** O usuário autenticado (operador ou admin) acessa a página **Pedidos** e clica em **Novo Pedido**.

**Passo 1 - Frontend:** O componente `ClientForm.tsx` renderiza um formulário React Hook Form com validação Zod.

**Passo 2 - Seleção de Cliente:** O usuário seleciona um cliente existente através de um dropdown que busca dados via `trpc.clients.list.useQuery()`.

**Passo 3 - Submissão:** O usuário preenche os campos (status, observações) e clica em **Salvar**. O formulário chama `trpc.orders.create.useMutation()`.

**Passo 4 - tRPC Mutation:** A mutation envia uma requisição HTTP POST para `/api/trpc/orders.create` com os dados do pedido no body.

**Passo 5 - Backend Validation:** O procedimento `orders.create` (em `server/routers.ts`) valida os dados de entrada usando Zod schema. Se inválido, retorna erro 400.

**Passo 6 - Authorization:** O middleware `protectedProcedure` verifica se o usuário está autenticado. Se não, retorna erro 401 UNAUTHORIZED.

**Passo 7 - Database Insert:** O procedimento chama `createOrder()` (em `server/db.ts`) que executa: `db.insert(orders).values({...})`.

**Passo 8 - Audit Log:** Após inserir o pedido, o sistema registra a ação nos logs de auditoria chamando `createAuditLog()` com os dados da operação.

**Passo 9 - Resposta:** O pedido criado é retornado ao frontend com todos os campos (incluindo ID auto-gerado).

**Passo 10 - Frontend Update:** A mutation tem um callback `onSuccess` que invalida a cache da query `orders.list` através de `utils.orders.list.invalidate()`, forçando uma nova busca.

**Fim:** A lista de pedidos é atualizada automaticamente e o novo pedido aparece na tabela. O usuário é redirecionado para a página de detalhes do pedido.

### Fluxo 3: Envio de Orçamento via WhatsApp

**Início:** O usuário está na página de detalhes de um pedido e clica em **Enviar Orçamento via WhatsApp**.

**Passo 1 - Frontend:** O botão chama `trpc.whatsapp.sendQuote.useMutation()` passando o ID do pedido.

**Passo 2 - tRPC Mutation:** Requisição HTTP POST para `/api/trpc/whatsapp.sendQuote` com `{ orderId: 1 }`.

**Passo 3 - Backend Authorization:** O procedimento `whatsapp.sendQuote` verifica se o usuário está autenticado via `protectedProcedure`.

**Passo 4 - Buscar Dados Completos:** O procedimento chama `getOrderWithDetails(orderId)` que executa queries Drizzle ORM com joins para buscar:
- Dados do pedido (orders)
- Dados do cliente (clients)
- Itens do pedido (order_items)
- Serviços/peças vinculados (services)

**Passo 5 - Validação:** Verifica se o pedido existe, se o cliente tem telefone cadastrado e se o pedido está em status válido para envio.

**Passo 6 - Gerar Link de Aprovação:** Chama `generateApprovalLink(orderId)` que cria uma URL pública: `https://dominio.com/approve/1?token=abc123`.

**Passo 7 - Formatar Mensagem:** Chama `whatsappService.sendQuote()` (em `server/whatsapp.ts`) que formata a mensagem com todos os itens, valores e link de aprovação.

**Passo 8 - Enviar para WAHA:** O método `sendQuote()` chama internamente `sendMessage()` que faz uma requisição HTTP POST para a API WAHA: `POST http://localhost:3000/api/sendText`.

**Passo 9 - WAHA Processa:** O WAHA recebe a requisição, valida a sessão WhatsApp e envia a mensagem através do protocolo WhatsApp Business API.

**Passo 10 - Resposta WAHA:** O WAHA retorna um objeto com `{ id: "message-id", timestamp: 1234567890 }` indicando que a mensagem foi enviada com sucesso.

**Passo 11 - Audit Log:** O backend registra a ação "SEND_QUOTE_WHATSAPP" nos logs de auditoria com detalhes do pedido e cliente.

**Passo 12 - Resposta Frontend:** A mutation retorna `{ success: true, messageId: "..." }` ao frontend.

**Passo 13 - Feedback Visual:** O frontend exibe um toast de sucesso: "Orçamento enviado via WhatsApp com sucesso!".

**Fim:** O cliente recebe a mensagem no WhatsApp com o orçamento formatado e pode aprovar respondendo "APROVO" ou clicando no link.

---

## Comunicação Entre Módulos

### Frontend ↔ Backend (tRPC)

A comunicação entre frontend e backend é exclusivamente através de tRPC, que fornece type-safety end-to-end. Não há chamadas REST tradicionais ou Axios.

**Queries** são usadas para buscar dados (GET-like). Exemplo: `trpc.clients.list.useQuery()` busca todos os clientes. O tRPC Client gerencia automaticamente cache, loading states e refetching.

**Mutations** são usadas para modificar dados (POST/PUT/DELETE-like). Exemplo: `trpc.orders.create.useMutation()` cria um novo pedido. Mutations podem invalidar queries relacionadas através de `utils.invalidate()`.

**Superjson** é usado para serialização, permitindo que tipos complexos (Date, BigInt, Map, Set) sejam transmitidos automaticamente sem conversão manual.

### Backend ↔ Banco de Dados (Drizzle ORM)

O acesso ao banco de dados é feito exclusivamente através do Drizzle ORM, que fornece query builders type-safe.

**Schema-first:** Todas as tabelas são definidas em `drizzle/schema.ts` usando funções do Drizzle (mysqlTable, int, varchar, timestamp, etc).

**Type inference:** O Drizzle infere automaticamente os tipos TypeScript a partir do schema. Exemplo: `typeof users.$inferSelect` gera o tipo `User`.

**Query builders:** Queries são construídas usando métodos encadeados: `db.select().from(users).where(eq(users.id, 1))`.

**Helpers reutilizáveis:** Funções comuns de acesso a dados são encapsuladas em `server/db.ts` (ex: `getClientById()`, `createOrder()`, `listServices()`).

### Backend ↔ WhatsApp (WAHA API)

A integração com WhatsApp é feita através da API HTTP do WAHA.

**WhatsAppService:** Classe singleton (`whatsappService`) encapsula toda a lógica de comunicação. Todos os métodos retornam objetos padronizados com `{ success, error, data }`.

**Axios:** Usado para fazer requisições HTTP para o WAHA. Timeouts de 30 segundos são configurados para evitar travamentos.

**Formatação de número:** Números brasileiros são automaticamente convertidos para o formato WAHA (`5511999999999@c.us`).

**Error handling:** Erros da API WAHA são capturados, logados no console e retornados de forma estruturada ao frontend.

### Backend ↔ S3 (Storage)

O armazenamento de arquivos (fotos de bicicletas) é feito no S3 através de helpers pré-configurados.

**storagePut():** Faz upload de um arquivo para o S3 e retorna a URL pública. Recebe o file key, buffer de dados e content type.

**storageGet():** Gera uma URL pré-assinada para download de arquivo privado (não usado atualmente, pois o bucket é público).

**Metadata no banco:** A URL do arquivo e o file key são salvos na tabela `attachments` vinculados ao pedido correspondente.

---

## Padrões de Design Utilizados

### Repository Pattern (Camada de Acesso a Dados)

Todas as queries ao banco de dados são encapsuladas em funções helpers em `server/db.ts`. Isso permite:

- **Reutilização:** A mesma query pode ser usada em múltiplos procedimentos tRPC
- **Testabilidade:** Funções podem ser testadas isoladamente
- **Manutenibilidade:** Mudanças no schema requerem alterações apenas nos helpers

Exemplo:

```typescript
export async function getClientById(id: number) {
  const db = await getDb();
  const result = await db.select().from(clients).where(eq(clients.id, id)).limit(1);
  return result[0];
}
```

### Middleware Pattern (Autorização)

O tRPC utiliza middlewares para implementar autorização baseada em perfil.

**publicProcedure:** Permite acesso sem autenticação (ex: página pública de aprovação de orçamento).

**protectedProcedure:** Requer autenticação. Verifica se `ctx.user` existe, caso contrário retorna erro 401.

**adminProcedure:** Requer autenticação E perfil admin. Verifica se `ctx.user.role === 'admin'`, caso contrário retorna erro 403 FORBIDDEN.

Exemplo:

```typescript
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
  }
  return next({ ctx });
});
```

### Service Layer Pattern (Lógica de Negócio)

Operações complexas que envolvem múltiplas tabelas ou serviços externos são encapsuladas em classes de serviço.

**WhatsAppService:** Encapsula toda a lógica de comunicação com WAHA, formatação de mensagens e tratamento de erros.

**Benefícios:** Separação de responsabilidades, testabilidade, reutilização de código.

### Optimistic Updates (Frontend)

Para melhorar a UX, o frontend utiliza optimistic updates em operações frequentes (adicionar item ao pedido, marcar como concluído, etc).

**onMutate:** Atualiza a cache local imediatamente antes da requisição ser enviada ao backend.

**onError:** Reverte a mudança local se a requisição falhar.

**onSettled:** Invalida a cache e força refetch para garantir consistência.

Exemplo:

```typescript
const mutation = trpc.orders.updateStatus.useMutation({
  onMutate: async (newData) => {
    // Cancela queries em andamento
    await utils.orders.list.cancel();
    // Salva snapshot da cache atual
    const previousOrders = utils.orders.list.getData();
    // Atualiza cache otimisticamente
    utils.orders.list.setData(undefined, (old) => 
      old?.map(order => order.id === newData.id ? { ...order, status: newData.status } : order)
    );
    return { previousOrders };
  },
  onError: (err, newData, context) => {
    // Reverte para snapshot anterior
    utils.orders.list.setData(undefined, context?.previousOrders);
  },
  onSettled: () => {
    // Refetch para garantir consistência
    utils.orders.list.invalidate();
  },
});
```

---

## Modelo de Dados Completo

### Tabela: users

Armazena todos os usuários do sistema (administradores, operadores e usuários comuns).

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | INT AUTO_INCREMENT | Chave primária |
| openId | VARCHAR(64) UNIQUE | Identificador OAuth Manus |
| name | TEXT | Nome completo do usuário |
| email | VARCHAR(320) | Email do usuário |
| loginMethod | VARCHAR(64) | Método de login (manus, google, etc) |
| role | ENUM('admin', 'operator', 'user') | Perfil de acesso |
| isActive | BOOLEAN DEFAULT true | Status ativo/inativo |
| createdAt | TIMESTAMP | Data de criação |
| updatedAt | TIMESTAMP | Data de última atualização |
| lastSignedIn | TIMESTAMP | Data de último login |

**Relacionamentos:** Um usuário pode criar múltiplos pedidos (orders), campanhas de remarketing (remarketing_campaigns) e logs de auditoria (audit_logs).

### Tabela: clients

Armazena informações dos clientes da oficina.

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | INT AUTO_INCREMENT | Chave primária |
| name | VARCHAR(255) | Nome completo do cliente |
| phone | VARCHAR(20) | Telefone WhatsApp (formato: 11999999999) |
| email | VARCHAR(320) | Email do cliente |
| address | TEXT | Endereço completo |
| lastServiceDate | TIMESTAMP | Data do último serviço realizado |
| notes | TEXT | Observações sobre o cliente |
| createdAt | TIMESTAMP | Data de cadastro |
| updatedAt | TIMESTAMP | Data de última atualização |

**Relacionamentos:** Um cliente pode ter múltiplos pedidos (orders).

### Tabela: services

Catálogo de serviços e peças oferecidos pela oficina.

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | INT AUTO_INCREMENT | Chave primária |
| name | VARCHAR(255) | Nome do serviço ou peça |
| description | TEXT | Descrição detalhada |
| type | ENUM('service', 'part') | Tipo: serviço ou peça |
| defaultPrice | DECIMAL(10,2) | Preço padrão em reais |
| isActive | BOOLEAN DEFAULT true | Status ativo/inativo |
| createdAt | TIMESTAMP | Data de criação |
| updatedAt | TIMESTAMP | Data de última atualização |

**Relacionamentos:** Um serviço pode aparecer em múltiplos itens de pedido (order_items).

### Tabela: orders

Pedidos criados para clientes.

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | INT AUTO_INCREMENT | Chave primária |
| clientId | INT | FK para clients.id |
| userId | INT | FK para users.id (quem criou) |
| status | ENUM('quote', 'approved', 'in_progress', 'completed', 'cancelled') | Status do pedido |
| totalAmount | DECIMAL(10,2) | Valor total sem desconto |
| discount | DECIMAL(10,2) DEFAULT 0 | Valor do desconto |
| finalAmount | DECIMAL(10,2) | Valor final após desconto |
| notes | TEXT | Observações do pedido |
| quoteSentAt | TIMESTAMP | Data de envio do orçamento |
| approvedAt | TIMESTAMP | Data de aprovação |
| completedAt | TIMESTAMP | Data de conclusão |
| createdAt | TIMESTAMP | Data de criação |
| updatedAt | TIMESTAMP | Data de última atualização |

**Relacionamentos:** Um pedido pertence a um cliente (clients), foi criado por um usuário (users), pode ter múltiplos itens (order_items) e múltiplos anexos (attachments).

### Tabela: order_items

Itens individuais de cada pedido (serviços ou peças).

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | INT AUTO_INCREMENT | Chave primária |
| orderId | INT | FK para orders.id |
| serviceId | INT | FK para services.id |
| quantity | INT DEFAULT 1 | Quantidade |
| unitPrice | DECIMAL(10,2) | Preço unitário no momento do pedido |
| totalPrice | DECIMAL(10,2) | Preço total (quantity * unitPrice) |
| createdAt | TIMESTAMP | Data de criação |

**Relacionamentos:** Um item pertence a um pedido (orders) e referencia um serviço/peça (services).

### Tabela: attachments

Fotos e anexos vinculados a pedidos.

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | INT AUTO_INCREMENT | Chave primária |
| orderId | INT | FK para orders.id |
| fileUrl | TEXT | URL pública do arquivo no S3 |
| fileKey | TEXT | Chave do arquivo no S3 |
| fileName | VARCHAR(255) | Nome original do arquivo |
| mimeType | VARCHAR(100) | Tipo MIME (image/jpeg, image/png, etc) |
| fileSize | INT | Tamanho em bytes |
| createdAt | TIMESTAMP | Data de upload |

**Relacionamentos:** Um anexo pertence a um pedido (orders).

### Tabela: settings

Configurações globais do sistema.

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | INT AUTO_INCREMENT | Chave primária |
| key | VARCHAR(100) UNIQUE | Chave da configuração |
| value | TEXT | Valor da configuração |
| description | TEXT | Descrição da configuração |
| updatedAt | TIMESTAMP | Data de última atualização |

**Configurações padrão:**
- `shop_name`: Nome da oficina
- `shop_phone`: Telefone da oficina
- `shop_email`: Email da oficina
- `shop_address`: Endereço da oficina
- `remarketing_days_threshold`: Dias para considerar cliente inativo
- `default_discount`: Desconto padrão em percentual

### Tabela: remarketing_campaigns

Histórico de campanhas de remarketing enviadas.

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | INT AUTO_INCREMENT | Chave primária |
| userId | INT | FK para users.id (quem criou) |
| name | VARCHAR(255) | Nome da campanha |
| message | TEXT | Mensagem enviada |
| recipientCount | INT | Número de destinatários |
| successCount | INT | Número de envios bem-sucedidos |
| failureCount | INT | Número de envios falhados |
| sentAt | TIMESTAMP | Data de envio |

**Relacionamentos:** Uma campanha foi criada por um usuário (users).

### Tabela: audit_logs

Logs de auditoria de todas as ações importantes do sistema.

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | INT AUTO_INCREMENT | Chave primária |
| userId | INT | FK para users.id (quem executou) |
| userName | VARCHAR(255) | Nome do usuário (snapshot) |
| action | VARCHAR(100) | Ação executada (CREATE_CLIENT, UPDATE_ORDER, etc) |
| entity | VARCHAR(100) | Entidade afetada (client, order, service, etc) |
| entityId | INT | ID da entidade afetada |
| changes | TEXT | Detalhes das mudanças (JSON) |
| ipAddress | VARCHAR(45) | Endereço IP do usuário |
| createdAt | TIMESTAMP | Data da ação |

**Relacionamentos:** Um log foi criado por um usuário (users).

---

## Escalabilidade e Manutenção

### Adicionar Nova Funcionalidade

Para adicionar uma nova funcionalidade ao sistema, siga este fluxo:

**1. Definir Schema (se necessário):** Se a funcionalidade requer novas tabelas, adicione-as em `drizzle/schema.ts` e execute `pnpm db:push`.

**2. Criar Helpers de Banco:** Adicione funções de acesso a dados em `server/db.ts` (ex: `createInvoice()`, `getInvoicesByClient()`).

**3. Criar Procedimentos tRPC:** Adicione novos routers ou procedimentos em `server/routers.ts`. Use `protectedProcedure` ou `adminProcedure` conforme necessário.

**4. Criar Página Frontend:** Adicione um novo componente em `client/src/pages/` e registre a rota em `App.tsx`.

**5. Adicionar ao Menu:** Atualize `DashboardLayout.tsx` para incluir o novo item no menu de navegação.

**6. Escrever Testes:** Crie testes unitários em `server/*.test.ts` para validar a nova funcionalidade.

**7. Documentar:** Atualize o README.md e adicione docstrings nos novos métodos.

### Adicionar Novo Perfil de Usuário

Para adicionar um novo perfil (ex: "gerente"):

**1. Atualizar Schema:** Edite `drizzle/schema.ts` e adicione "gerente" ao enum do campo `role`.

**2. Executar Migration:** Execute `pnpm db:push` para aplicar a mudança.

**3. Criar Middleware:** Adicione um novo middleware em `server/routers.ts`:

```typescript
const managerProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (!['admin', 'manager'].includes(ctx.user.role)) {
    throw new TRPCError({ code: 'FORBIDDEN' });
  }
  return next({ ctx });
});
```

**4. Atualizar Frontend:** Adicione lógica de filtro de menu em `DashboardLayout.tsx` para exibir itens específicos para gerentes.

### Adicionar Nova Integração Externa

Para integrar um novo serviço externo (ex: email marketing):

**1. Criar Módulo de Integração:** Crie um novo arquivo `server/email-marketing.ts` com uma classe de serviço similar a `WhatsAppService`.

**2. Adicionar Variáveis de Ambiente:** Adicione as credenciais necessárias em `server/_core/env.ts` e `.env`.

**3. Criar Procedimentos tRPC:** Adicione routers em `server/routers.ts` para expor funcionalidades da integração.

**4. Testar Integração:** Crie testes unitários em `server/email-marketing.test.ts`.

### Otimizar Performance

**Paginação:** Adicione suporte a paginação em listagens grandes modificando os procedimentos para aceitar `{ page, limit }` e usar `.limit()` e `.offset()` no Drizzle.

**Índices de Banco:** Adicione índices em colunas frequentemente consultadas (ex: `clients.phone`, `orders.clientId`) editando o schema e executando migration.

**Cache de Queries:** Configure cache mais agressivo no tRPC Client para queries que mudam raramente (ex: lista de serviços).

**Lazy Loading:** Implemente lazy loading de componentes React usando `React.lazy()` e `Suspense` para reduzir o bundle inicial.

---

## Segurança

### Autenticação e Autorização

**JWT Sessions:** Sessões são gerenciadas via cookies HTTP-only assinados com JWT. O token contém apenas o `openId` do usuário, não dados sensíveis.

**CSRF Protection:** Cookies são configurados com `sameSite: 'none'` e `secure: true` para prevenir ataques CSRF.

**Role-based Access Control:** Todos os procedimentos sensíveis verificam o perfil do usuário antes de executar operações.

### Validação de Dados

**Zod Schemas:** Todos os inputs de procedimentos tRPC são validados usando schemas Zod. Dados inválidos retornam erro 400 automaticamente.

**SQL Injection:** O Drizzle ORM usa prepared statements, prevenindo SQL injection automaticamente.

**XSS Protection:** O React escapa automaticamente strings renderizadas. Para renderizar HTML, use bibliotecas como `DOMPurify`.

### Logs de Auditoria

Todas as ações importantes são registradas em `audit_logs` incluindo:
- Quem executou a ação (userId, userName)
- O que foi feito (action, entity, entityId)
- Quando foi feito (createdAt)
- De onde foi feito (ipAddress)
- Detalhes da mudança (changes em JSON)

Os logs são imutáveis e podem ser consultados apenas por administradores.

---

## Próximos Passos

Após entender a arquitetura completa, você pode:

- Implementar novas funcionalidades seguindo os padrões estabelecidos
- Otimizar queries do banco de dados adicionando índices
- Adicionar testes de integração end-to-end usando Playwright
- Implementar cache distribuído usando Redis
- Configurar CI/CD para deploy automático

Para informações sobre manutenção e boas práticas, consulte [MAINTENANCE.md](./MAINTENANCE.md).

---

**Autor:** Manus AI  
**Última Atualização:** Janeiro 2026
