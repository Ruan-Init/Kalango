// Entrypoint serverless para o Vercel (fonte).
//
// Empacotado pelo build (esbuild, ver script "build:api") para
// api/index.mjs — um único arquivo ESM. O Vercel não consegue carregar
// api/index.ts direto porque transpila o .ts para .js e o carrega como
// CommonJS, o que quebra os `import`s ("Cannot use import statement
// outside a module"). Empacotando com esbuild o problema some.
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

export default function handler(request: Request): Response | Promise<Response> {
  return app.fetch(request);
}
