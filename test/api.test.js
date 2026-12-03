import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { criarServidor } from '../server.js';
import { criarStore } from '../src/store.js';

let servidor;
let base;

before(async () => {
  servidor = criarServidor({ store: criarStore() });
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${servidor.address().port}`;
});

after(() => {
  servidor.closeAllConnections();
  servidor.close();
});

const get = (caminho) => fetch(base + caminho);
const post = (caminho, corpo, bruto = false) =>
  fetch(base + caminho, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bruto ? corpo : JSON.stringify(corpo) });

test('GET /api/pedido/102 → 200 com número, itens, localização, status e horário', async () => {
  const r = await get('/api/pedido/102');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /application\/json/);
  const p = await r.json();
  assert.equal(p.numero, 102);
  assert.equal(p.localizacao, 'Guarda-sol 15');
  assert.equal(p.status, 'em preparo');
  assert.equal(p.total, 54);
  assert.equal(p.itens.length, 2);
  assert.match(p.horario, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d-03:00$/);
  assert.ok(p.atualizadoEm);
});

test('GET /api/pedido/999 → 404 com mensagem clara', async () => {
  const r = await get('/api/pedido/999');
  assert.equal(r.status, 404);
  assert.deepEqual(await r.json(), { erro: 'Pedido não encontrado', numero: 999 });
});

test('GET /api/pedido/abc → 400', async () => {
  for (const caminho of ['/api/pedido/abc', '/api/pedido/', '/api/pedido/%E0%A4%A']) {
    const r = await get(caminho);
    assert.equal(r.status, 400, caminho);
    assert.deepEqual(await r.json(), { erro: 'Número de pedido inválido' });
  }
});

test('fluxo completo: cria, consulta, avança status e aparece na lista', async () => {
  let r = await post('/api/pedidos', { itens: [{ id: 'agua-coco', quantidade: 2 }], guardaSol: '9', nomeCliente: 'Ana' });
  assert.equal(r.status, 201);
  const criado = await r.json();
  assert.ok(criado.numero >= 104);
  assert.equal(criado.status, 'recebido');
  assert.equal(criado.total, 20);
  assert.equal(r.headers.get('location'), `/api/pedido/${criado.numero}`);

  r = await get(`/api/pedido/${criado.numero}`);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).localizacao, 'Guarda-sol 9');

  r = await post(`/api/pedido/${criado.numero}/status`, { status: 'em preparo' });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).status, 'em preparo');

  r = await post(`/api/pedido/${criado.numero}/status`, { status: 'entregue' });
  assert.equal(r.status, 409);

  r = await get('/api/pedidos');
  const { agora, pedidos } = await r.json();
  assert.ok(agora);
  assert.equal(pedidos.at(-1).numero, criado.numero);
});

test('POST /api/pedidos valida guarda-sol, corpo e tamanho', async () => {
  let r = await post('/api/pedidos', { itens: [{ id: 'agua-coco', quantidade: 1 }], guardaSol: '' });
  assert.equal(r.status, 400);
  assert.equal((await r.json()).campo, 'guardaSol');

  r = await post('/api/pedidos', '{isto não é json', true);
  assert.equal(r.status, 400);

  r = await post('/api/pedidos', JSON.stringify({ lixo: 'x'.repeat(20_000) }), true);
  assert.equal(r.status, 413);
});

test('pedido duplicado → 409 com o pedido existente', async () => {
  const corpo = { itens: [{ id: 'cerveja', quantidade: 1 }], guardaSol: '44' };
  const primeiro = await (await post('/api/pedidos', corpo)).json();
  const r = await post('/api/pedidos', corpo);
  assert.equal(r.status, 409);
  const b = await r.json();
  assert.equal(b.codigo, 'duplicado');
  assert.equal(b.pedidoExistente, primeiro.numero);
  assert.equal((await post('/api/pedidos', { ...corpo, forcar: true })).status, 201);
});

test('cancelamento pelo cliente', async () => {
  const p = await (await post('/api/pedidos', { itens: [{ id: 'cerveja', quantidade: 1 }], guardaSol: '55' })).json();
  const r = await post(`/api/pedido/${p.numero}/cancelar`);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).status, 'cancelado');
  assert.equal((await post(`/api/pedido/${p.numero}/cancelar`)).status, 409);
});

test('método errado → 405 e rota desconhecida → 404 em JSON', async () => {
  let r = await post('/api/pedido/102', {});
  assert.equal(r.status, 405);
  assert.equal(r.headers.get('allow'), 'GET');
  r = await get('/api/nada');
  assert.equal(r.status, 404);
  assert.equal((await r.json()).erro, 'Rota da API não encontrada');
});

test('GET /api/cardapio → 11 itens em 3 categorias', async () => {
  const { categorias } = await (await get('/api/cardapio')).json();
  assert.equal(categorias.length, 3);
  assert.equal(categorias.flatMap((c) => c.itens).length, 11);
});

test('telas: as rotas entregam a página com política de segurança', async () => {
  for (const caminho of ['/', '/barraca', '/teste-api', '/pedido/104', '/barraca/']) {
    const r = await get(caminho);
    assert.equal(r.status, 200, caminho);
    assert.match(r.headers.get('content-type'), /text\/html/);
    assert.match(r.headers.get('content-security-policy'), /default-src 'self'/);
    assert.match(await r.text(), /Barraca do Sol/);
  }
  const js = await get('/js/main.js');
  assert.equal(js.status, 200);
  assert.match(js.headers.get('content-type'), /javascript/);
  assert.equal((await get('/nao-existe')).status, 404);
});

test('não entrega arquivos de fora da pasta public', async () => {
  for (const caminho of ['/../server.js', '/%2e%2e/server.js', '/server.js', '/package.json', '/src/store.js', '/..%2fserver.js']) {
    const r = await get(caminho);
    const texto = await r.text();
    assert.equal(r.status, 404, caminho);
    assert.doesNotMatch(texto, /criarServidor|criarStore/, caminho);
  }
});

test('GET /api/eventos avisa em tempo real quando chega pedido', async () => {
  const ctrl = new AbortController();
  const r = await fetch(base + '/api/eventos', { signal: ctrl.signal });
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /text\/event-stream/);
  const leitor = r.body.getReader();
  const decoder = new TextDecoder();

  const criado = await (await post('/api/pedidos', { itens: [{ id: 'caipirinha', quantidade: 1 }], guardaSol: '77' })).json();
  let recebido = '';
  while (!recebido.includes('"tipo":"novo"')) {
    const { value, done } = await leitor.read();
    if (done) break;
    recebido += decoder.decode(value);
  }
  ctrl.abort();
  assert.match(recebido, new RegExp(`"numero":${criado.numero}`));
});
