// Servidor da Barraca do Sol: API JSON + telas. Só Node.js, sem dependências.
//   npm start        → http://localhost:3000
//   PORT=8080 npm start

import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATEGORIAS } from './src/cardapio.js';
import { criarStore, ErroApi, lerNumeroPedido } from './src/store.js';

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
// Na Vercel o código pode ser empacotado em outra pasta; aí os arquivos ficam na pasta de trabalho.
const PUBLICO = [path.join(RAIZ, 'public'), path.join(process.cwd(), 'public')].find((d) => existsSync(d)) ?? path.join(RAIZ, 'public');
const LIMITE_CORPO = 10_000; // bytes
const MAX_CONEXOES_TEMPO_REAL = 500;

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
};

const SEGURANCA = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
};
const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; " +
  "font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

// Rotas das telas: todas entregam o index.html e o JavaScript decide qual tela mostrar.
const ROTAS_TELA = [/^\/$/, /^\/pedido\/[^/]+$/, /^\/barraca$/, /^\/teste-api$/];

const TEXTO_HTTP = { 200: 'OK', 201: 'Created', 400: 'Bad Request', 404: 'Not Found', 405: 'Method Not Allowed', 409: 'Conflict', 413: 'Payload Too Large', 500: 'Internal Server Error' };

// Lê public/ uma vez. Só o que está neste mapa é servido: nenhum caminho da URL chega ao disco.
function carregarArquivos(dir) {
  const arquivos = new Map();
  const visitar = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const completo = path.join(d, e.name);
      if (e.isDirectory()) { visitar(completo); continue; }
      const tipo = TIPOS[path.extname(e.name).toLowerCase()];
      if (!e.isFile() || !tipo) continue;
      const conteudo = readFileSync(completo);
      const url = '/' + path.relative(dir, completo).split(path.sep).join('/');
      arquivos.set(url, {
        tipo,
        conteudo,
        gzip: zlib.gzipSync(conteudo, { level: 9 }),
        etag: `"${crypto.createHash('sha1').update(conteudo).digest('base64url').slice(0, 16)}"`,
      });
    }
  };
  visitar(dir);
  return arquivos;
}

function decodificar(trecho) {
  try { return decodeURIComponent(trecho); } catch { return trecho; }
}

function exigirMetodo(req, ...metodos) {
  if (!metodos.includes(req.method)) {
    throw new ErroApi(405, { erro: 'Método não permitido' }, { Allow: metodos.join(', ') });
  }
}

function lerCorpoJson(req) {
  return new Promise((resolve, reject) => {
    const partes = [];
    let tamanho = 0;
    req.on('data', (parte) => {
      tamanho += parte.length;
      if (tamanho <= LIMITE_CORPO) partes.push(parte);
    });
    req.on('end', () => {
      if (tamanho > LIMITE_CORPO) return reject(new ErroApi(413, { erro: 'Requisição grande demais' }));
      if (tamanho === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(partes).toString('utf8')));
      } catch {
        reject(new ErroApi(400, { erro: 'JSON inválido no corpo da requisição' }));
      }
    });
    req.on('error', reject);
  });
}

function enviarJson(res, status, corpo, extra = {}) {
  const texto = JSON.stringify(corpo, null, 2);
  res.writeHead(status, {
    ...SEGURANCA,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(texto),
    ...extra,
  });
  res.end(texto);
}

export function criarServidor({ store = criarStore(), publico = PUBLICO, log = false } = {}) {
  const arquivos = carregarArquivos(publico);
  const conexoes = new Set();

  function enviarArquivo(req, res, url, status = 200) {
    const a = arquivos.get(url);
    const cabecalhos = { ...SEGURANCA, 'Content-Type': a.tipo, 'Cache-Control': 'no-cache', ETag: a.etag, Vary: 'Accept-Encoding' };
    if (a.tipo.startsWith('text/html')) cabecalhos['Content-Security-Policy'] = CSP;
    if (status === 200 && req.headers['if-none-match'] === a.etag) {
      res.writeHead(304, cabecalhos);
      return res.end();
    }
    const gzip = /\bgzip\b/.test(req.headers['accept-encoding'] ?? '');
    const corpo = gzip ? a.gzip : a.conteudo;
    if (gzip) cabecalhos['Content-Encoding'] = 'gzip';
    cabecalhos['Content-Length'] = corpo.length;
    res.writeHead(status, cabecalhos);
    res.end(req.method === 'HEAD' ? undefined : corpo);
  }

  // Tempo real (Server-Sent Events): o painel recebe um aviso a cada mudança, sem recarregar.
  function abrirEventos(req, res) {
    if (conexoes.size >= MAX_CONEXOES_TEMPO_REAL) {
      throw new ErroApi(503, { erro: 'Muitas conexões abertas. Tente de novo em instantes.' });
    }
    res.writeHead(200, {
      ...SEGURANCA,
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write('retry: 3000\n\n');
    const parar = store.assinar((evento) => res.write(`data: ${JSON.stringify(evento)}\n\n`));
    const batimento = setInterval(() => res.write(': ping\n\n'), 25_000);
    conexoes.add(res);
    req.on('close', () => {
      parar();
      clearInterval(batimento);
      conexoes.delete(res);
    });
  }

  async function tratarApi(req, res, caminho) {
    if (caminho === '/api/cardapio') {
      exigirMetodo(req, 'GET');
      return enviarJson(res, 200, { categorias: CATEGORIAS });
    }
    if (caminho === '/api/pedidos') {
      exigirMetodo(req, 'GET', 'POST');
      if (req.method === 'GET') return enviarJson(res, 200, { agora: store.agoraIso(), pedidos: store.listar() });
      const pedido = store.criar(await lerCorpoJson(req));
      return enviarJson(res, 201, pedido, { Location: `/api/pedido/${pedido.numero}` });
    }

    let m = caminho.match(/^\/api\/pedido\/([^/]*)$/);
    if (m) {
      exigirMetodo(req, 'GET');
      return enviarJson(res, 200, store.buscar(lerNumeroPedido(decodificar(m[1]))));
    }
    m = caminho.match(/^\/api\/pedido\/([^/]*)\/status$/);
    if (m) {
      exigirMetodo(req, 'POST');
      const numero = lerNumeroPedido(decodificar(m[1]));
      const corpo = await lerCorpoJson(req);
      return enviarJson(res, 200, store.mudarStatus(numero, corpo?.status));
    }
    m = caminho.match(/^\/api\/pedido\/([^/]*)\/cancelar$/);
    if (m) {
      exigirMetodo(req, 'POST');
      return enviarJson(res, 200, store.cancelarPeloCliente(lerNumeroPedido(decodificar(m[1]))));
    }
    if (caminho === '/api/restaurar') {
      exigirMetodo(req, 'POST');
      store.restaurar();
      return enviarJson(res, 200, { ok: true, pedidos: store.listar() });
    }
    if (caminho === '/api/eventos') {
      exigirMetodo(req, 'GET');
      return abrirEventos(req, res);
    }
    throw new ErroApi(404, { erro: 'Rota da API não encontrada' });
  }

  const servidor = http.createServer(async (req, res) => {
    const inicio = Date.now();
    let caminho = '/';
    try {
      caminho = new URL(req.url, 'http://local').pathname;
      if (caminho.startsWith('/api/')) {
        await tratarApi(req, res, caminho);
      } else {
        exigirMetodo(req, 'GET', 'HEAD');
        const tela = caminho.length > 1 ? caminho.replace(/\/+$/, '') : caminho;
        if (ROTAS_TELA.some((r) => r.test(tela))) enviarArquivo(req, res, '/index.html');
        else if (arquivos.has(caminho)) enviarArquivo(req, res, caminho);
        else enviarArquivo(req, res, '/index.html', 404); // a tela mostra "página não encontrada"
      }
    } catch (e) {
      if (res.headersSent) { res.destroy(); return; }
      if (e instanceof ErroApi) enviarJson(res, e.status, e.body, e.cabecalhos);
      else {
        console.error(e);
        enviarJson(res, 500, { erro: 'Erro interno do servidor' });
      }
    } finally {
      if (log && caminho !== '/api/eventos') {
        console.log(`${req.method} ${caminho} → ${res.statusCode} ${TEXTO_HTTP[res.statusCode] ?? ''} (${Date.now() - inicio} ms)`);
      }
    }
  });

  servidor.on('close', () => { for (const r of conexoes) r.end(); });
  return servidor;
}

function enderecosNaRede() {
  return Object.values(os.networkInterfaces())
    .flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal)
    .map((i) => i.address);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const porta = Number(process.env.PORT) || 3000;
  // Por padrão só este computador acessa (o painel não tem login). `npm run rede` libera para o Wi-Fi.
  const host = process.argv.includes('--rede') ? '0.0.0.0' : process.env.HOST || '127.0.0.1';
  const servidor = criarServidor({ log: true });
  servidor.listen(porta, host, () => {
    console.log(`Barraca do Sol no ar`);
    console.log(`   Neste computador:  http://localhost:${porta}`);
    if (host === '0.0.0.0') {
      for (const ip of enderecosNaRede()) console.log(`   Na rede (celular no mesmo Wi-Fi): http://${ip}:${porta}`);
    } else {
      console.log('   Para abrir no celular (mesmo Wi-Fi), use: npm run rede');
    }
    console.log(`   Painel: /barraca · Teste da API: /teste-api · API: /api/pedido/102`);
  });
  const desligar = () => { servidor.close(); process.exit(0); };
  process.on('SIGINT', desligar);
  process.on('SIGTERM', desligar);
}

// Uso como função da Vercel (ou outra hospedagem que chama um handler por pedido).
let servidorDaFuncao;
export default function handler(req, res) {
  servidorDaFuncao ??= criarServidor({ log: false });
  servidorDaFuncao.emit('request', req, res);
}
