# Sistema de Gerenciamento de Oficina de Bicicletas 🚴

Sistema web completo para gestão de oficinas de bicicletas, com cadastro de clientes, criação de pedidos, envio de orçamentos via WhatsApp e remarketing automático.

## 📋 Funcionalidades Principais

### 1. Gestão de Clientes
- ✅ Cadastro completo com nome, telefone (WhatsApp), email, endereço
- ✅ Histórico de pedidos vinculado a cada cliente
- ✅ Busca e filtros avançados
- ✅ Rastreamento da data do último serviço

### 2. Gestão de Serviços e Peças
- ✅ Catálogo de serviços com preços padrão
- ✅ Catálogo de peças com preços padrão
- ✅ CRUD completo (apenas administradores)
- ✅ Tipos: Serviço ou Peça

### 3. Gestão de Pedidos e Orçamentos
- ✅ Criação de pedidos vinculados a clientes
- ✅ Adição de serviços e peças ao pedido
- ✅ Cálculo automático de total com desconto
- ✅ Status do pedido: Em Orçamento, Aprovado, Em Execução, Concluído, Cancelado
- ✅ Campo de observações
- ✅ Upload de fotos da bicicleta (armazenamento em S3)
- ✅ Envio de orçamento via WhatsApp
- ✅ Link de aprovação digital
- ✅ Aprovação automática via resposta "APROVO" no WhatsApp

### 4. Sistema de Remarketing
- ✅ Identificação automática de clientes inativos (configurável)
- ✅ Tela dedicada com lista de clientes inativos
- ✅ Seleção múltipla para envio em lote
- ✅ Mensagens personalizadas via WhatsApp
- ✅ Histórico de campanhas enviadas
- ✅ Configuração de tempo mínimo de inatividade

### 5. Painel Administrativo
- ✅ Dashboard com métricas principais
- ✅ Gestão de usuários (criar, editar, desativar)
- ✅ Controle de perfis: Administrador e Operador
- ✅ Configurações do sistema
- ✅ Logs de auditoria completos

### 6. Integração WhatsApp
- ✅ Envio de orçamentos formatados
- ✅ Webhook para receber respostas
- ✅ Aprovação automática de pedidos
- ✅ Mensagens de remarketing personalizadas
- ✅ Integração via WAHA (WhatsApp HTTP API)

## 🏗️ Arquitetura Técnica

### Stack Tecnológica
- **Frontend**: React 19 + Tailwind CSS 4 + TypeScript
- **Backend**: Node.js + Express + tRPC 11
- **Banco de Dados**: MySQL/TiDB (via Drizzle ORM)
- **Autenticação**: Manus OAuth
- **Storage**: AWS S3 (para fotos e anexos)
- **WhatsApp**: WAHA (WhatsApp HTTP API)

### Estrutura do Projeto
```
bike_shop_system/
├── client/                    # Frontend React
│   ├── src/
│   │   ├── pages/            # Páginas da aplicação
│   │   ├── components/       # Componentes reutilizáveis
│   │   ├── lib/              # Configurações (tRPC, etc)
│   │   └── App.tsx           # Rotas principais
│   └── public/               # Assets estáticos
├── server/                    # Backend Node.js
│   ├── routers.ts            # Rotas tRPC
│   ├── db.ts                 # Helpers do banco de dados
│   ├── whatsapp.ts           # Integração WhatsApp
│   ├── webhook.ts            # Webhook WhatsApp
│   └── _core/                # Infraestrutura
├── drizzle/                   # Schema e migrations
│   └── schema.ts             # Definição das tabelas
└── storage/                   # Helpers S3
```

## 🗄️ Modelo de Dados

### Tabelas Principais

**users** - Usuários do sistema
- Campos: id, openId, name, email, role (admin/operator/user), isActive

**clients** - Clientes da oficina
- Campos: id, name, phone, email, address, lastServiceDate, notes

**services** - Serviços e peças
- Campos: id, name, description, type (service/part), defaultPrice

**orders** - Pedidos
- Campos: id, clientId, status, totalAmount, discount, finalAmount, notes

**order_items** - Itens do pedido
- Campos: id, orderId, serviceId, quantity, unitPrice, totalPrice

**attachments** - Fotos e anexos
- Campos: id, orderId, fileUrl, fileKey, fileName, mimeType

**remarketing_campaigns** - Campanhas de remarketing
- Campos: id, name, message, recipientCount, successCount, sentAt

**settings** - Configurações do sistema
- Campos: id, key, value, description

**audit_logs** - Logs de auditoria
- Campos: id, userId, action, entity, entityId, changes, ipAddress

## 👥 Perfis de Usuário

### Administrador
- Acesso completo ao sistema
- Gerenciar serviços e peças
- Gerenciar usuários
- Configurar sistema
- Visualizar logs de auditoria
- Criar e gerenciar pedidos
- Enviar orçamentos e remarketing

### Operador
- Criar e gerenciar pedidos
- Gerenciar clientes
- Enviar orçamentos via WhatsApp
- Visualizar dashboard
- **Não pode**: gerenciar serviços, usuários ou configurações

## 🚀 Como Usar

### 1. Configuração Inicial

#### Variáveis de Ambiente (já configuradas automaticamente)
- `DATABASE_URL` - Conexão com banco de dados
- `JWT_SECRET` - Segredo para sessões
- `OAUTH_SERVER_URL` - URL do servidor OAuth
- `VITE_APP_ID` - ID da aplicação

#### Variáveis WhatsApp (configurar manualmente)
- `WAHA_API_URL` - URL da instância WAHA
- `WAHA_API_KEY` - Token de autenticação (opcional)
- `WAHA_SESSION_NAME` - Nome da sessão (padrão: "default")

### 2. Configurar WhatsApp (WAHA)

1. Acesse https://waha.devlike.pro/docs/
2. Configure sua instância WAHA (self-hosted ou cloud)
3. Configure as variáveis de ambiente no painel de Configurações
4. Escaneie o QR Code para conectar o WhatsApp

### 3. Primeiro Acesso

1. Faça login com sua conta Manus
2. O primeiro usuário é automaticamente definido como **Administrador**
3. Acesse **Configurações** para definir dados da oficina
4. Cadastre serviços e peças no menu **Serviços**
5. Comece a cadastrar clientes e criar pedidos!

### 4. Fluxo de Trabalho Típico

#### Criar um Pedido
1. Acesse **Clientes** e cadastre ou selecione um cliente
2. Acesse **Pedidos** → **Novo Pedido**
3. Selecione o cliente
4. Adicione serviços e/ou peças
5. Adicione observações e fotos (opcional)
6. Salve o pedido (status: Em Orçamento)

#### Enviar Orçamento via WhatsApp
1. Abra o pedido criado
2. Clique em **Enviar Orçamento via WhatsApp**
3. O cliente receberá:
   - Orçamento formatado com todos os itens
   - Link para aprovação digital
   - Opção de responder "APROVO" para aprovar

#### Aprovação Automática
- Quando o cliente responde "APROVO" no WhatsApp, o pedido muda automaticamente para status **Aprovado**
- Quando o cliente clica no link de aprovação, o pedido também é aprovado automaticamente

#### Remarketing
1. Acesse **Remarketing**
2. Configure o período de inatividade (padrão: 180 dias)
3. Selecione clientes inativos
4. Crie uma campanha com mensagem personalizada
5. Envie em lote via WhatsApp

## 📊 Dashboard e Métricas

O dashboard exibe:
- Total de clientes cadastrados
- Total de pedidos
- Pedidos em orçamento
- Pedidos concluídos
- Pedidos aprovados
- Pedidos em execução
- Clientes em remarketing

## 🔒 Segurança e Auditoria

### Logs de Auditoria
Todas as ações importantes são registradas:
- Criação/edição/exclusão de clientes
- Criação/edição de pedidos
- Envio de orçamentos
- Envio de campanhas de remarketing
- Alterações em configurações
- Mudanças de perfil de usuários

### Controle de Acesso
- Autenticação via Manus OAuth
- Autorização baseada em roles (admin/operator)
- Middleware de proteção em todas as rotas sensíveis

## 🧪 Testes

O projeto inclui testes unitários para validar:
- APIs de clientes
- APIs de serviços
- APIs de dashboard
- Integração WhatsApp
- Autorização por perfil

Execute os testes:
```bash
pnpm test
```

## 📱 Responsividade

O sistema é totalmente responsivo e funciona perfeitamente em:
- Desktop (1920x1080+)
- Laptop (1366x768+)
- Tablet (768x1024+)
- Mobile (375x667+)

## 🎨 Design

- Design moderno e minimalista
- Tema claro (pode ser expandido para modo escuro)
- Paleta de cores profissional
- Ícones Lucide React
- Componentes shadcn/ui
- Tailwind CSS 4

## 📚 Documentação Técnica Completa

Para desenvolvedores e mantenedores do sistema, consulte a documentação técnica detalhada:

### [📖 INSTALLATION.md](./docs/INSTALLATION.md)
Guia completo de instalação e execução local do projeto após clonar do GitHub. Inclui:
- Pré-requisitos e dependências
- Configuração do ambiente de desenvolvimento
- Execução local do frontend e backend
- Configuração do banco de dados
- Troubleshooting de problemas comuns

### [📱 WHATSAPP_TESTING.md](./docs/WHATSAPP_TESTING.md)
Guia detalhado de teste da integração WhatsApp. Inclui:
- Configuração da instância WAHA (local e cloud)
- Conexão do WhatsApp via QR Code
- Testes de envio de mensagens
- Testes de envio de orçamentos
- Testes de aprovação via webhook
- Testes de remarketing em lote
- Validação de tratamento de erros
- Solução de problemas comuns

### [🏗️ ARCHITECTURE.md](./docs/ARCHITECTURE.md)
Documentação completa da arquitetura e fluxo de dados. Inclui:
- Visão geral da arquitetura em camadas
- Estrutura de diretórios detalhada
- Fluxo de dados completo (início, meio e fim)
- Comunicação entre módulos
- Padrões de design utilizados
- Modelo de dados completo com relacionamentos
- Estratégias de escalabilidade
- Considerações de segurança

### [🔧 MAINTENANCE.md](./docs/MAINTENANCE.md)
Guia de manutenção, escalabilidade e documentação de código. Inclui:
- Documentação de todos os módulos principais
- Explicação detalhada de cada função e método
- Boas práticas de código
- Padrões de nomenclatura
- Tratamento de erros e validação
- Estratégias de escalabilidade (horizontal e vertical)
- Monitoramento e observabilidade
- Troubleshooting comum
- Roadmap de evolução do sistema

## 🔧 Manutenção

### Backup do Banco de Dados
Recomenda-se fazer backup regular do banco de dados através do painel de gerenciamento do Manus.

### Logs do Sistema
Os logs de auditoria são mantidos permanentemente e podem ser consultados na página **Logs**.

### Atualizações
O sistema é atualizado automaticamente quando você faz deploy de uma nova versão através do painel Manus.

### Desenvolvimento Local
Para executar o projeto localmente após clonar do GitHub, consulte [INSTALLATION.md](./docs/INSTALLATION.md).

## 📞 Suporte

Para suporte técnico ou dúvidas sobre o sistema:
- Acesse https://help.manus.im
- Consulte a documentação do Manus
- Consulte a documentação do WAHA: https://waha.devlike.pro/docs/

## 📝 Licença

MIT License - Sistema desenvolvido para uso em oficinas de bicicletas.

---

**Desenvolvido com ❤️ usando Manus Platform**
