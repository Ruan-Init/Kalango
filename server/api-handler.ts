// Entrypoint serverless para o Vercel (fonte).
//
// Empacotado pelo build (esbuild, ver script "build:api") para
// api/index.js — um único arquivo CommonJS. O Vercel não consegue carregar
// api/index.ts direto porque transpila o .ts para .js e o carrega como
// CommonJS, o que quebra os `import`s ("Cannot use import statement
// outside a module"). A primeira tentativa com api/index.mjs (ESM) não
// gerou função no deploy — por isso o bundle agora é CommonJS, formato
// que o launcher do Vercel espera.
//
// Reutiliza o app Hono de packages/web/src/api (o mesmo que o servidor
// Node/Bun usa na Hostinger) — nenhuma lógica da loja foi alterada aqui,
// só o adaptador de runtime.
//
// O Vercel roteia /api/* para esta função via rewrites no vercel.json.
// A função recebe a URL original da requisição, então todas as rotas
// /api/* funcionam como no servidor tradicional: oRPC em /api/rpc/*,
// /api/health, /api/photos/*, webhooks (/api/webhooks/*) e /api/bling/*.
//
// O runtime Node do Vercel invoca a função como (req, res), com
// IncomingMessage/ServerResponse. Por isso o handler é o adaptador
// `getRequestListener` de @hono/node-server (mesma dependência que o
// servidor tradicional já usa em packages/web/src/server.ts): ele monta
// um Request Web a partir do IncomingMessage, chama app.fetch e escreve
// o Response no `res`, garantindo que a invocação se complete.
//
// NÃO basta exportar um handler estilo Web Fetch, como
// (request: Request) => app.fetch(request), nem `handle` de "hono/vercel":
// o `handle` do hono 4.13 instalado é só `(req) => app.fetch(req)` — um
// passthrough depreciado que devolve o Response sem escrever no `res`.
// Na tentativa anterior isso fez o Hono quebrar no middleware de CORS
// (TypeError: this.raw.headers.get is not a function, porque o
// IncomingMessage não tem headers.get) e a invocação nunca se completar:
// TODAS as chamadas a /api/* travavam sem resposta (HTTP 000 após 60s).
import app from "../packages/web/src/api/index";
import { getRequestListener } from "@hono/node-server";

// `export =` faz o esbuild gerar `module.exports = handler` no bundle,
// que é o formato que o launcher do Vercel espera.
export = getRequestListener((request, env) => app.fetch(request, env));
