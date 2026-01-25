# Guia de Teste da API WhatsApp

Este documento fornece instruções detalhadas para configurar, testar e validar a integração do **Sistema de Gerenciamento de Oficina de Bicicletas** com a API WhatsApp através do **WAHA (WhatsApp HTTP API)**.

---

## Visão Geral da Integração

O sistema utiliza o WAHA como intermediário para comunicação com o WhatsApp Business API. O WAHA fornece uma interface HTTP RESTful que abstrai a complexidade do protocolo WhatsApp, permitindo envio de mensagens, recebimento de respostas e gerenciamento de sessões através de requisições HTTP simples.

A integração implementa três funcionalidades principais: envio de orçamentos formatados para clientes, recebimento de aprovações via webhook e envio de campanhas de remarketing em lote. Todas as operações são registradas nos logs de auditoria do sistema para rastreabilidade completa.

---

## Pré-requisitos

Antes de iniciar os testes, certifique-se de ter:

**Uma instância WAHA rodando** pode ser local (via Docker) ou remota (cloud). A instância deve estar acessível através de uma URL HTTP/HTTPS válida.

**Um número de telefone WhatsApp** dedicado para testes é recomendado. Evite usar seu número pessoal para não misturar mensagens de teste com conversas reais.

**Acesso ao sistema** com perfil de Administrador ou Operador é necessário para criar pedidos e enviar orçamentos.

**Cliente cadastrado** no sistema com número de telefone válido no formato brasileiro (11 dígitos) é essencial para testar o envio de mensagens.

---

## Passo 1: Configurar Instância WAHA

### Opção A: Executar WAHA Localmente via Docker

Execute o comando abaixo para iniciar uma instância WAHA local na porta 3000:

```bash
docker run -it -p 3000:3000 devlikeapro/waha
```

O container WAHA iniciará e exibirá logs no terminal. Aguarde até ver a mensagem indicando que o servidor está pronto. Mantenha o terminal aberto enquanto realiza os testes.

Acesse `http://localhost:3000` no navegador. Você verá a interface web do WAHA com opções para gerenciar sessões WhatsApp.

### Opção B: Usar WAHA Cloud

Acesse [waha.devlike.pro](https://waha.devlike.pro) e crie uma conta. Após o login, crie uma nova sessão WhatsApp e obtenha a URL da API (geralmente no formato `https://api.waha.devlike.pro`) e o token de autenticação fornecido no painel.

### Configurar Variáveis de Ambiente

Edite o arquivo `.env` na raiz do projeto e configure as variáveis WAHA:

```env
WAHA_API_URL=http://localhost:3000
WAHA_API_KEY=seu-api-key-opcional
WAHA_SESSION_NAME=default
```

Se você estiver usando WAHA Cloud, substitua `WAHA_API_URL` pela URL fornecida e `WAHA_API_KEY` pelo token de autenticação.

Reinicie o servidor de desenvolvimento para aplicar as mudanças:

```bash
pnpm dev
```

---

## Passo 2: Conectar WhatsApp ao WAHA

### Escanear QR Code

Acesse a interface web do WAHA em `http://localhost:3000` (ou a URL da sua instância cloud). Navegue até a seção de sessões e clique em **Start Session** ou **Create Session**.

O WAHA gerará um QR Code na tela. Abra o aplicativo WhatsApp no seu celular, vá em **Configurações** → **Aparelhos conectados** → **Conectar um aparelho** e escaneie o QR Code exibido.

Após escanear o QR Code, o WhatsApp será conectado ao WAHA e o status da sessão mudará para **WORKING** ou **READY**. Isso indica que a sessão está ativa e pronta para enviar e receber mensagens.

### Verificar Status da Sessão

Você pode verificar o status da sessão através da API WAHA ou diretamente no sistema. No sistema, acesse **Configurações** → **WhatsApp** e verifique se o status da sessão está ativo.

Alternativamente, execute uma requisição HTTP diretamente para a API WAHA:

```bash
curl http://localhost:3000/api/sessions/default
```

A resposta deve incluir um campo `status` com valor `WORKING` ou `READY`:

```json
{
  "name": "default",
  "status": "WORKING",
  "config": {...}
}
```

---

## Passo 3: Testar Envio de Mensagem Simples

Antes de testar o envio de orçamentos, valide que a integração básica está funcionando enviando uma mensagem de teste.

### Via Interface do Sistema

Acesse **Remarketing** no menu lateral. Crie uma nova campanha de teste com uma mensagem simples (ex: "Teste de integração WhatsApp"). Selecione um cliente cadastrado e clique em **Enviar**.

Se a integração estiver configurada corretamente, o cliente receberá a mensagem no WhatsApp. Verifique o telefone do cliente para confirmar o recebimento.

### Via API Direta (cURL)

Você também pode testar enviando uma mensagem diretamente para a API WAHA:

```bash
curl -X POST http://localhost:3000/api/sendText \
  -H "Content-Type: application/json" \
  -d '{
    "session": "default",
    "chatId": "5511999999999@c.us",
    "text": "Teste de mensagem via WAHA"
  }'
```

Substitua `5511999999999` pelo número de telefone do destinatário (formato: código do país + DDD + número, sem espaços ou caracteres especiais).

A resposta deve incluir um `id` da mensagem:

```json
{
  "id": "true_5511999999999@c.us_3EB0XXXXX",
  "timestamp": 1706198400
}
```

---

## Passo 4: Testar Envio de Orçamento

Agora vamos testar o fluxo completo de envio de orçamento via WhatsApp.

### Criar Cliente de Teste

Acesse **Clientes** → **Novo Cliente** e cadastre um cliente com os seguintes dados:

- **Nome:** Cliente Teste
- **Telefone:** 11999999999 (substitua por um número real para receber a mensagem)
- **Email:** teste@example.com
- **Endereço:** Rua Teste, 123

Salve o cliente.

### Criar Serviços de Teste

Acesse **Serviços** (apenas administradores) e cadastre alguns serviços de exemplo:

- **Nome:** Revisão Completa | **Tipo:** Serviço | **Preço:** R$ 150,00
- **Nome:** Troca de Corrente | **Tipo:** Serviço | **Preço:** R$ 80,00
- **Nome:** Câmara de Ar | **Tipo:** Peça | **Preço:** R$ 25,00

### Criar Pedido de Teste

Acesse **Pedidos** → **Novo Pedido** e preencha:

- **Cliente:** Selecione o cliente de teste criado
- **Status:** Em Orçamento
- **Observações:** Pedido de teste para validar integração WhatsApp

Salve o pedido. Você será redirecionado para a página de detalhes do pedido.

### Adicionar Itens ao Pedido

Na página de detalhes do pedido, adicione os serviços criados:

- Revisão Completa (1x) - R$ 150,00
- Troca de Corrente (1x) - R$ 80,00
- Câmara de Ar (2x) - R$ 50,00

O sistema calculará automaticamente o total: R$ 280,00.

### Enviar Orçamento via WhatsApp

Clique no botão **Enviar Orçamento via WhatsApp**. O sistema formatará uma mensagem com todos os itens do pedido e enviará para o número de telefone do cliente.

A mensagem enviada terá o seguinte formato:

```
🚴 *Orçamento da Oficina de Bicicletas*

Olá *Cliente Teste*!

Segue o orçamento do pedido #1:

*Serviços e Peças:*
• Revisão Completa (1x) - R$ 150,00
• Troca de Corrente (1x) - R$ 80,00
• Câmara de Ar (2x) - R$ 50,00

*Subtotal:* R$ 280,00
*Desconto:* R$ 0,00
*TOTAL:* R$ 280,00

*Observações:* Pedido de teste para validar integração WhatsApp

Para aprovar este orçamento, clique no link abaixo:
https://seu-dominio.com/approve/1?token=abc123

Ou responda esta mensagem com *"APROVO"* para confirmar.

Qualquer dúvida, estamos à disposição!
```

### Verificar Recebimento

Abra o WhatsApp no telefone do cliente de teste e verifique se a mensagem foi recebida. O orçamento deve estar formatado corretamente com todos os itens e valores.

### Verificar Logs de Auditoria

Acesse **Logs** no menu lateral e verifique se a ação de envio foi registrada. Você deve ver uma entrada com:

- **Ação:** Enviar Orçamento via WhatsApp
- **Usuário:** Seu nome de usuário
- **Entidade:** order #1
- **Detalhes:** Informações sobre o pedido e cliente

---

## Passo 5: Testar Aprovação de Pedido via WhatsApp

O sistema suporta dois métodos de aprovação: resposta direta "APROVO" no WhatsApp ou clique no link de aprovação.

### Método 1: Resposta "APROVO"

No telefone do cliente de teste, responda a mensagem do orçamento com a palavra **APROVO** (em letras maiúsculas).

O WAHA receberá a mensagem e enviará um webhook para o sistema. O webhook está configurado em `server/webhook.ts` e processa automaticamente respostas contendo "APROVO".

Aguarde alguns segundos e recarregue a página de detalhes do pedido no sistema. O status deve ter mudado automaticamente de **Em Orçamento** para **Aprovado**.

Verifique os logs de auditoria. Você deve ver uma nova entrada:

- **Ação:** Aprovar Pedido via WhatsApp
- **Entidade:** order #1
- **Detalhes:** Aprovação automática via resposta WhatsApp

### Método 2: Link de Aprovação

Clique no link de aprovação enviado na mensagem. Você será redirecionado para uma página pública do sistema (`/approve/:orderId`) que exibe os detalhes do orçamento.

Clique no botão **Aprovar Orçamento**. O sistema atualizará o status do pedido para **Aprovado** e exibirá uma mensagem de confirmação.

Retorne ao sistema e verifique que o status do pedido foi atualizado.

---

## Passo 6: Testar Webhook do WhatsApp

O webhook permite que o sistema receba notificações em tempo real quando o cliente responde mensagens. Para testar o webhook localmente, você precisará expor seu servidor local para a internet.

### Expor Servidor Local com ngrok

Instale o [ngrok](https://ngrok.com/) e execute:

```bash
ngrok http 3000
```

O ngrok fornecerá uma URL pública (ex: `https://abc123.ngrok.io`) que redireciona para seu servidor local.

### Configurar Webhook no WAHA

Acesse a interface web do WAHA e configure o webhook para a sessão:

```bash
curl -X POST http://localhost:3000/api/sessions/default/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://abc123.ngrok.io/api/webhook/whatsapp",
    "events": ["message"]
  }'
```

Substitua `https://abc123.ngrok.io` pela URL fornecida pelo ngrok.

### Testar Recebimento de Webhook

Envie uma mensagem de teste do telefone do cliente para o número WhatsApp conectado ao WAHA. O WAHA enviará um webhook para o sistema com os dados da mensagem.

Verifique os logs do servidor (`pnpm dev`) para confirmar que o webhook foi recebido. Você deve ver uma entrada no console:

```
[Webhook] Received message from 5511999999999: Teste de webhook
```

Se a mensagem contiver "APROVO" e estiver relacionada a um pedido existente, o sistema atualizará automaticamente o status do pedido.

---

## Passo 7: Testar Envio de Remarketing em Lote

O sistema permite enviar mensagens de remarketing para múltiplos clientes inativos simultaneamente.

### Configurar Período de Inatividade

Acesse **Configurações** → **Geral** e defina o campo **Dias para Remarketing** como `1` (para fins de teste). Salve as configurações.

### Criar Cliente Inativo

Edite o cliente de teste criado anteriormente e altere o campo **Data do Último Serviço** para uma data há mais de 1 dia (ex: 2 dias atrás). Salve as alterações.

### Acessar Página de Remarketing

Acesse **Remarketing** no menu lateral. O sistema listará todos os clientes inativos há mais de 1 dia. Você deve ver o cliente de teste na lista.

### Criar Campanha de Remarketing

Clique em **Nova Campanha**. Preencha:

- **Nome da Campanha:** Campanha de Teste
- **Mensagem:** Olá {nome}! Sentimos sua falta! Aproveite 10% de desconto na próxima revisão.

A variável `{nome}` será substituída automaticamente pelo nome de cada cliente.

Selecione o cliente de teste na lista e clique em **Enviar Campanha**.

### Verificar Envio

O sistema enviará a mensagem para o cliente selecionado. Verifique o WhatsApp do cliente para confirmar o recebimento. A mensagem deve ter o nome do cliente personalizado.

Acesse **Logs** para verificar o registro da campanha. Você deve ver:

- **Ação:** Enviar Remarketing via WhatsApp
- **Entidade:** remarketing_campaign #1
- **Detalhes:** Número de clientes, mensagem enviada

---

## Passo 8: Validar Tratamento de Erros

É importante testar como o sistema se comporta quando ocorrem erros na integração WhatsApp.

### Teste 1: WAHA Offline

Pare o container Docker do WAHA (`docker stop <container-id>`) ou desconecte a instância cloud.

Tente enviar um orçamento via WhatsApp. O sistema deve exibir uma mensagem de erro indicando que não foi possível conectar ao WAHA.

Verifique os logs do servidor. Você deve ver uma mensagem de erro detalhada:

```
[WhatsApp] Error sending message: connect ECONNREFUSED 127.0.0.1:3000
```

Reinicie o WAHA e tente novamente. O envio deve funcionar normalmente.

### Teste 2: Número Inválido

Edite um cliente e altere o telefone para um número inválido (ex: `123`). Tente enviar um orçamento para esse cliente.

O sistema deve exibir uma mensagem de erro indicando que o número de telefone é inválido. O erro deve ser registrado nos logs de auditoria.

### Teste 3: Sessão WhatsApp Desconectada

Desconecte a sessão WhatsApp no aplicativo (vá em **Aparelhos conectados** e remova o WAHA).

Tente enviar um orçamento. O WAHA retornará um erro indicando que a sessão não está ativa. O sistema deve capturar esse erro e exibir uma mensagem apropriada ao usuário.

Reconecte a sessão escaneando o QR Code novamente.

---

## Estrutura de Código da Integração WhatsApp

A integração WhatsApp está implementada em três arquivos principais:

### `server/whatsapp.ts`

Este arquivo contém a classe `WhatsAppService` que encapsula toda a lógica de comunicação com a API WAHA. Os principais métodos são:

**`sendMessage(params)`** envia uma mensagem de texto simples para um número de telefone. Recebe como parâmetros o número do destinatário e o texto da mensagem. Retorna um objeto com `success` (boolean) e `messageId` (string) ou `error` (string).

**`sendQuote(params)`** envia um orçamento formatado com todos os detalhes do pedido. Recebe informações do cliente, itens do pedido, valores e link de aprovação. Formata a mensagem com emojis e markdown do WhatsApp e chama `sendMessage` internamente.

**`sendRemarketingMessage(params)`** envia uma mensagem de remarketing personalizada substituindo a variável `{nome}` pelo nome do cliente.

**`checkSession()`** verifica se a sessão WhatsApp está ativa consultando o endpoint `/api/sessions/{sessionName}` do WAHA. Retorna um objeto com `active` (boolean) e `error` (string opcional).

**`formatPhoneNumber(phone)`** é um método privado que normaliza números de telefone brasileiros para o formato esperado pelo WAHA (`5511999999999@c.us`).

### `server/webhook.ts`

Este arquivo implementa o endpoint `/api/webhook/whatsapp` que recebe notificações do WAHA quando mensagens são recebidas. O webhook processa mensagens contendo "APROVO" e atualiza automaticamente o status dos pedidos correspondentes.

O webhook extrai o número do remetente, busca pedidos pendentes de aprovação vinculados a clientes com aquele número e atualiza o status para "Aprovado". Todas as ações são registradas nos logs de auditoria.

### `server/routers.ts`

As rotas tRPC relacionadas ao WhatsApp estão definidas no router `whatsapp`:

- **`whatsapp.sendQuote`** (protectedProcedure) recebe o ID do pedido, busca os dados completos no banco, formata o orçamento e envia via WhatsApp
- **`whatsapp.sendRemarketingBatch`** (protectedProcedure) recebe uma lista de IDs de clientes e uma mensagem, envia para todos em lote e registra a campanha
- **`whatsapp.checkStatus`** (protectedProcedure) verifica o status da sessão WhatsApp e retorna para o frontend

---

## Monitoramento e Logs

Todas as operações relacionadas ao WhatsApp são registradas em dois locais:

**Logs do Servidor** são exibidos no console durante o desenvolvimento (`pnpm dev`). Mensagens de erro detalhadas incluem stack traces completos para facilitar debugging.

**Logs de Auditoria** no banco de dados registram todas as ações importantes (envio de orçamentos, campanhas de remarketing, aprovações via WhatsApp) com timestamp, usuário responsável, entidade afetada e detalhes da operação.

Para visualizar logs de auditoria, acesse **Logs** no menu lateral do sistema (apenas administradores).

---

## Solução de Problemas

### Mensagens não são recebidas pelo cliente

**Possíveis causas:** Número de telefone formatado incorretamente, sessão WhatsApp desconectada, WAHA offline.

**Solução:** Verifique o formato do número (deve ter 13 dígitos: 55 + DDD + número). Confirme que a sessão está ativa acessando **Configurações** → **WhatsApp**. Verifique se o container WAHA está rodando (`docker ps`).

### Webhook não está funcionando

**Possíveis causas:** Webhook não configurado no WAHA, URL do webhook incorreta, ngrok desconectado (ambiente local).

**Solução:** Verifique se o webhook foi configurado corretamente no WAHA usando `curl http://localhost:3000/api/sessions/default/webhook`. Confirme que a URL aponta para o endpoint correto (`/api/webhook/whatsapp`). Se estiver usando ngrok, verifique se ainda está ativo.

### Aprovação automática não funciona

**Possíveis causas:** Webhook não configurado, mensagem não contém exatamente "APROVO", pedido já foi aprovado.

**Solução:** Verifique os logs do servidor para confirmar que o webhook foi recebido. A palavra deve ser exatamente "APROVO" em letras maiúsculas. Confirme que o pedido está com status "Em Orçamento".

### Erro "Invalid URL" ao enviar mensagem

**Possíveis causas:** Variável `WAHA_API_URL` não está configurada ou está vazia.

**Solução:** Verifique o arquivo `.env` e confirme que `WAHA_API_URL` está definida com uma URL válida (ex: `http://localhost:3000`). Reinicie o servidor após alterar variáveis de ambiente.

---

## Próximos Passos

Após validar a integração WhatsApp com sucesso, você pode:

- Configurar webhooks em produção usando uma URL pública permanente
- Implementar templates de mensagem personalizados para diferentes tipos de orçamento
- Adicionar suporte para envio de imagens (fotos da bicicleta) junto com orçamentos
- Implementar confirmação de leitura de mensagens
- Criar relatórios de taxa de aprovação de orçamentos enviados via WhatsApp

Para informações sobre a arquitetura completa do sistema, consulte [ARCHITECTURE.md](./ARCHITECTURE.md).

---

**Autor:** Manus AI  
**Última Atualização:** Janeiro 2026
