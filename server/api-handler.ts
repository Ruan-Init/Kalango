// Entrypoint serverless para o Vercel (fonte).
//
// Empacotado pelo build (esbuild, ver script "build:api") para
// api/index.js — um único arquivo CommonJS. O Vercel não consegue carregar
// api/index.ts direto porque transpila o .ts para .js e o carrega como
// CommonJS, o que quebra os `import`s ("Cannot use import statement
// outside a module"). A primeira tentativa com api/index.mjs (ESM) não
// gerou função no deploy — por isso o bundle agora é CommonJS, formato
// que o launcher do Vercel carrega sem ambiguidade.
//
// Reutiliza o app Hono de packages/web/src/api (o mesmo que o servidor
// Node/Bun usa na Hostinger) — nenhuma lógica da loja foi alterada aqui,
// só o adaptador de runtime.
//
// O Vercel roteia /api/* para esta função via rewrites no vercel.json.
// A função recebe a URL original da requisição, então todas as rotas
// /api/* funcionam como no servidor tradicional: oRPC em /api/rpc/*,
// /api/health, /api/photos/*, webhooks (/api/webhooks/*) e /api/bling/*.
import app from "../packages/web/src/api/index";

const handler = (request: Request): Response | Promise<Response> => {
  return app.fetch(request);
};

// `export =` faz o esbuild gerar `module.exports = handler` no bundle,
// que é o formato que o launcher do Vercel espera — funciona tanto via
// require() quanto via import().
export = handler;
