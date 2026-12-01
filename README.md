# Kalango Cafés Especiais

Loja virtual de cafés especiais com área do cliente, Clube de assinatura e painel de gestão.

**Stack:** React · TypeScript · Vite · Hono · oRPC · Drizzle · Turso

## Neste README

[Recursos](#recursos) · [Fluxo de pedido](#fluxo-de-pedido) · [Integrações](#integrações) · [Configuração](#configuração) · [Desenvolvimento](#desenvolvimento-local) · [Publicação](#publicação)

## Recursos

| Área | O que você pode fazer |
| --- | --- |
| 🛍️ **Loja** | Explorar cafés e produtos lifestyle, ver detalhes, adicionar ao carrinho e finalizar a compra. |
| 👤 **Área do cliente** | Entrar com Google, consultar pedidos e copiar o código de rastreio. Use a mesma conta Google do e-mail da compra. |
| ⚙️ **Gestão** (`/gestao`) | Acompanhar pedidos, atualizar etapas e rastreios; gerenciar cafés, receitas, conteúdo lifestyle, contatos e newsletter. Acesso protegido por `OPS_TOKEN`. |
| ☕ **Clube e atacado** | Assinar planos mensais ou enviar uma solicitação comercial para cafeterias. |
| ✉️ **E-mails** | Receber atualizações de pedido e envio e uma mensagem de boas-vindas após o primeiro pagamento do Clube. A newsletter é opcional. |

## Fluxo de pedido

1. O cliente escolhe os produtos; a loja calcula o frete e processa o pagamento.
2. O pedido fica disponível na Gestão para acompanhamento e despacho.
3. Ao marcar o pedido como enviado e cadastrar o rastreio, a loja salva o código e tenta avisar o cliente por e-mail.
4. O cliente pode consultar o pedido e o código na área do cliente. Para ver compras em outro dispositivo, entra com Google usando o e-mail da compra.

## Integrações

| Serviço | Para que serve |
| --- | --- |
| **Turso (libSQL)** | Armazena dados da loja, pedidos, assinaturas e contatos. |
| **Mercado Pago** | Checkout e Clube por Pix ou cartão. Os dados do cartão são cadastrados no ambiente seguro do Mercado Pago; as cobranças recorrentes do Clube são processadas por ele. |
| **Google Identity Services** | Login seguro e localização dos pedidos pelo e-mail Google confirmado. |
| **Melhor Envio** | Cotação de frete. Sem token, a loja usa uma estimativa. |
| **Resend** | E-mails de pedido, envio, Clube e newsletter. Requer domínio verificado. |
| **Bling** | Integração OAuth para configurar e sincronizar operações de pedidos pela Gestão. |
| **Tigris (compatível com S3)** | Guarda imagens em bucket privado; a API as entrega ao site sem tornar o bucket público. |

## Configuração

1. Copie `.env.template` para `.env` e preencha as variáveis do ambiente.
2. Configure os valores no servidor de hospedagem antes de publicar.
3. Nunca envie `.env` ao GitHub. Variáveis com prefixo `VITE_` ficam disponíveis no navegador; use-as somente para valores públicos.

### Google Sign-In

No Google Cloud Console, abra **APIs e Serviços > Tela de permissão OAuth** e a credencial do tipo **ID do cliente OAuth 2.0** usada pela loja.

Em **Origens JavaScript autorizadas**, cadastre somente a origem completa (protocolo, domínio e porta, quando houver):

- `https://kalangocafe.com.br`
- `https://www.kalangocafe.com.br`
- `http://localhost:4200` para desenvolvimento local
- Cada domínio de preview, como o endereço exibido no navegador

Preencha `VITE_GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_ID` com o mesmo Client ID público. Para um preview adicional, inclua sua origem em `VITE_GOOGLE_ALLOWED_ORIGINS`, separada por vírgulas, e também cadastre-a no Google Cloud. Reinicie ou reconstrua o servidor depois de alterar o ambiente.

<details>
<summary>Ver variáveis por integração</summary>


</details>

> **Pagamentos em produção:** use credenciais da mesma conta e ambiente. `MERCADOPAGO_SELLER_ID` é o ID da conta Mercado Pago, não do Mercado Livre. Configure o webhook em `https://SEU-DOMINIO/api/webhooks/mercadopago`; sem ele, a confirmação de pagamentos não chega à loja. Credenciais de produção podem movimentar dinheiro.

Para testar, use credenciais de sandbox e um banco separado. No Clube, a primeira cobrança por Pix gera um código enviado por e-mail; as próximas cobranças Pix precisam ser emitidas separadamente. No cartão, as cobranças recorrentes começam após a autorização e confirmação do primeiro pagamento. Assinar o Clube não inscreve automaticamente na newsletter.

## Desenvolvimento local

**Requisitos:** Bun 1.3.14 ou superior.

No PowerShell, na raiz do projeto:

```powershell
bun install --frozen-lockfile
if (!(Test-Path .env)) { Copy-Item .env.template .env }
bun run dev
```

Preencha no `.env` pelo menos as credenciais do banco, `OPS_TOKEN` e `ORDER_ACCESS_SECRET`. Abra <http://localhost:4200>.

Para criar um banco de desenvolvimento vazio e carregar o catálogo:

```powershell
bun run db:push
Push-Location .\packages\web
bun --env-file=..\..\.env .\src\api\database\seed.ts
Pop-Location
```

**Não rode `db:push` em produção.** Para adicionar as tabelas do Clube a um banco existente, use `bun run db:migrate:club`; a migração é aditiva.

Verificações disponíveis:

```powershell
bun run typecheck
bun run lint
```

## Publicação

O site e a API precisam rodar juntos: hospedagem apenas estática não é suficiente.

### Hostinger Web Apps (Node.js)

Use Node.js 22.12 ou superior, com a raiz do repositório como diretório da aplicação:

```sh
npm install
npm run build
npm run start
```

Se o painel pedir o arquivo de entrada, use `server.js`. Defina as variáveis no painel e `VITE_SITE_URL` antes do build. Após publicar, verifique `https://SEU-DOMINIO/api/health`.

O desenvolvimento usa Bun (`bun.lock`) e a hospedagem usa npm (`package-lock.json`). Ao mudar dependências com Bun, atualize também o lockfile do npm com `npm install --package-lock-only`. A publicação web usa `packages/web`; mobile e desktop são pacotes separados.

Para imagens na Gestão, configure um bucket Tigris privado e uma chave com permissões de leitura e gravação. O endpoint padrão é `https://t3.storage.dev`.

### VPS com Bun

Configure as variáveis de produção, use domínio HTTPS e encaminhe `/api/*` para a aplicação:

```powershell
bun install --frozen-lockfile
bun run build
bun run serve
```

Para PM2, use `bun run start:pm2`. Publicar no GitHub não publica nem inicia a aplicação. `.env.gpg` pode ser usado como cópia criptografada manual, mas não é carregado pela aplicação; nunca envie `.env` ou `.env.gpg` ao repositório.
