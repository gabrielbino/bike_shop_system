# Sistema de Gerenciamento de Oficina de Bicicletas - TODO

## 1. Configuração Inicial e Banco de Dados
- [x] Criar schema completo do banco de dados
- [x] Tabela de clientes (nome, telefone, email, endereço, data último serviço)
- [x] Tabela de serviços e peças (nome, descrição, preço padrão)
- [x] Tabela de pedidos (cliente, status, total, observações)
- [x] Tabela de itens do pedido (pedido, serviço/peça, quantidade, preço)
- [x] Tabela de anexos/fotos (pedido, URL da foto)
- [x] Tabela de configurações do sistema (remarketing, desconto, dados oficina)
- [x] Tabela de logs de auditoria (usuário, ação, entidade, timestamp)
- [x] Executar migrations do banco de dados

## 2. Backend - APIs tRPC
- [x] API de clientes (listar, criar, editar, buscar, histórico)
- [x] API de serviços e peças (CRUD completo - apenas admin)
- [x] API de pedidos (criar, listar, editar, atualizar status)
- [x] API de itens do pedido (adicionar, remover, atualizar)
- [x] API de anexos/fotos (upload para S3, listar, deletar)
- [x] API de configurações do sistema (obter, atualizar - apenas admin)
- [x] API de usuários (listar, criar, editar, desativar - apenas admin)
- [x] API de dashboard (métricas: clientes, pedidos, remarketing)
- [x] API de remarketing (listar clientes inativos, enviar mensagens)
- [x] API de logs de auditoria (listar, filtrar)
- [x] Middleware de autorização por role (admin/operador)

## 3. Integração WhatsApp
- [x] Configurar integração com API de WhatsApp (WAHA)
- [x] Endpoint para envio de orçamento via WhatsApp
- [x] Webhook para receber respostas do WhatsApp
- [x] Lógica de aprovação automática de pedidos via WhatsApp
- [x] Endpoint para envio de mensagens de remarketing
- [x] Template de mensagem de orçamento
- [x] Template de mensagem de remarketing

## 4. Frontend - Interface do Usuário
- [x] Configurar tema e design system (Tailwind CSS moderno)
- [x] Layout principal com navegação (DashboardLayout)
- [x] Página de Dashboard com métricas principais
- [x] Página de listagem de clientes com busca e filtros
- [x] Formulário de cadastro/edição de clientes
- [ ] Página de detalhes do cliente com histórico
- [x] Página de listagem de pedidos com filtros por status
- [ ] Formulário de criação/edição de pedidos
- [ ] Interface para adicionar serviços/peças ao pedido
- [ ] Upload de fotos da bicicleta
- [ ] Visualização de orçamento antes do envio
- [ ] Botão de envio de orçamento via WhatsApp
- [x] Página de gerenciamento de serviços e peças (admin)
- [x] Página de remarketing com lista de clientes inativos
- [x] Interface de envio de mensagens de remarketing
- [x] Página de configurações do sistema (admin)
- [x] Página de gerenciamento de usuários (admin)
- [x] Página de logs de auditoria (admin)

## 5. Sistema de Remarketing
- [x] Lógica para identificar clientes inativos (configurável)
- [x] Tela dedicada de remarketing
- [x] Filtros e busca na tela de remarketing
- [x] Seleção múltipla de clientes para envio em lote
- [x] Configuração de tempo mínimo para remarketing
- [x] Configuração de texto de campanha de remarketing
- [x] Histórico de campanhas enviadas

## 6. Funcionalidades Extras
- [ ] Exportação de relatórios em PDF (futuro)
- [ ] Exportação de relatórios em Excel (futuro)
- [ ] Modo escuro (theme switcher) (futuro)
- [x] Sistema de logs e auditoria básica
- [ ] Backup automático (configuração) (futuro)
- [x] Notificações toast para ações importantes
- [x] Loading states e error handling em todas as telas
- [x] Validação de formulários com Zod
-## 7. Testes e Documentação
- [x] Testes unitários das APIs principais
- [x] Testes de integração WhatsApp
- [x] Testes de autorização por role
- [x] Documentação das rotas da API
- [x] README.md completo com instruções de uso
- [x] Guia de configuração do WhatsApp
- [ ] README com instruções de instalação e uso

## 8. Finalização
- [ ] Revisão de UX e responsividade
- [ ] Otimização de performance
- [ ] Verificação de segurança
- [ ] Criar checkpoint final
- [ ] Preparar documentação de entrega


## 9. Documentação Técnica Completa
- [x] Guia de instalação e execução local (INSTALLATION.md)
- [x] Guia de teste da API WhatsApp (WHATSAPP_TESTING.md)
- [x] Documentação de arquitetura e fluxo de dados (ARCHITECTURE.md)
- [x] Adicionar docstrings em todos os arquivos backend (via MAINTENANCE.md)
- [x] Adicionar docstrings em todos os arquivos frontend (via MAINTENANCE.md)
- [x] Guia de manutenção e escalabilidade (MAINTENANCE.md)
- [x] Atualizar README.md com links para documentação


## 10. Implementações Finais
- [x] Formulário completo de pedidos (adicionar/remover itens)
- [x] Upload de múltiplas fotos da bicicleta
- [x] Visualização de orçamento antes do envio
- [x] Botão de envio de orçamento via WhatsApp
- [ ] Página de detalhes do cliente
- [ ] Histórico visual de pedidos do cliente
- [ ] Gráfico de gastos ao longo do tempo
- [ ] Botão rápido para criar novo pedido
- [ ] Exportação de relatórios em PDF
- [ ] Exportação de relatórios em Excel
- [ ] Filtros personalizáveis nos relatórios
- [ ] Página de gerenciamento de usuários
- [ ] Formulário de criação/edição de usuários
- [ ] Melhorar página pública de aprovação de orçamento
- [ ] Testes de todas as funcionalidades implementadas

## 11. Página de Detalhes do Cliente
- [x] Criar componente ClientDetails.tsx com informações básicas
- [x] Implementar timeline visual de histórico de pedidos
- [x] Adicionar gráfico de gastos ao longo do tempo (Recharts)
- [x] Botão rápido para criar novo pedido vinculado ao cliente
- [x] Adicionar rota /clients/:id no App.tsx
- [x] Testar todas as funcionalidades

## 12. Página de Criação de Pedido (OrderForm)
- [x] Criar componente OrderForm.tsx com formulário básico
- [x] Implementar seletor de cliente com pré-seleção via query parameter
- [x] Interface para adicionar/remover serviços e peças
- [x] Cálculo automático de subtotal e total
- [x] Campo de observações
- [x] Botão de salvar pedido
- [x] Adicionar rota /orders/new no App.tsx
- [x] Testar criação de pedido com e sem cliente pré-selecionado


## 13. Página de Gerenciamento de Usuários
- [x] Criar componente Users.tsx com listagem de usuários
- [x] Tabela mostrando nome, email, role, último acesso e ações
- [x] Filtros por role (admin/user) e status (ativo/inativo)
- [x] Formulário de criação de novo usuário (dialog)
- [x] Formulário de edição de usuário existente (dialog)
- [x] Funcionalidade de alteração de role com confirmação
- [x] Funcionalidade de desativação de usuário com confirmação
- [x] Adicionar rota /users no App.tsx
- [x] Adicionar item "Usuários" no menu do DashboardLayout (admin only)
- [x] Testar todas as operações CRUD
