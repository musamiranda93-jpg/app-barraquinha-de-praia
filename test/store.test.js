import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarStore, ErroApi, lerNumeroPedido, isoBrasil } from '../src/store.js';

const MIN = 60_000;
const INICIO = Date.UTC(2026, 11, 6, 17, 0, 0); // 06/12/2026 14:00 em Brasília

function relogio() {
  let t = INICIO;
  const agora = () => t;
  agora.avancar = (ms) => { t += ms; };
  return agora;
}

function novoStore() {
  const agora = relogio();
  return { store: criarStore({ agora }), agora };
}

const pedido = (extra = {}) => ({ itens: [{ id: 'agua-coco', quantidade: 1 }], guardaSol: '9', ...extra });

function falhaCom(fn, status, campo) {
  assert.throws(fn, (e) => {
    assert.ok(e instanceof ErroApi, `esperava ErroApi, veio ${e}`);
    assert.equal(e.status, status);
    if (campo) assert.equal(e.body.campo, campo);
    return true;
  });
}

test('horário no fuso de Brasília', () => {
  assert.equal(isoBrasil(INICIO), '2026-12-06T14:00:00-03:00');
  assert.equal(Date.parse(isoBrasil(INICIO)), INICIO);
});

test('abre com os pedidos de exemplo 101, 102 e 103', () => {
  const { store } = novoStore();
  const lista = store.listar();
  assert.deepEqual(lista.map((p) => [p.numero, p.status, p.localizacao]), [
    [101, 'entregue', 'Guarda-sol 7'],
    [102, 'em preparo', 'Guarda-sol 15'],
    [103, 'recebido', 'Guarda-sol 22'],
  ]);
  assert.equal(Date.parse(lista[0].horario), INICIO - 40 * MIN);
  assert.equal(Date.parse(lista[1].horario), INICIO - 15 * MIN);
  assert.equal(Date.parse(lista[2].horario), INICIO - 3 * MIN);
  assert.equal(lista[1].total, 54);
  assert.deepEqual(lista[1].itens, [
    { nome: 'Batata frita', quantidade: 1, precoUnitario: 30 },
    { nome: 'Cerveja long neck', quantidade: 2, precoUnitario: 12 },
  ]);
});

test('números sequenciais, nunca repetidos, e pedidos sempre acrescentados', () => {
  const { store } = novoStore();
  const numeros = [];
  for (let i = 1; i <= 10; i++) numeros.push(store.criar(pedido({ guardaSol: String(i) })).numero);
  assert.deepEqual(numeros, [104, 105, 106, 107, 108, 109, 110, 111, 112, 113]);
  assert.equal(store.listar().length, 13);
});

test('o preço vem do cardápio, não do celular', () => {
  const { store } = novoStore();
  const p = store.criar({ itens: [{ id: 'cerveja', quantidade: 2, precoUnitario: 0.01 }], guardaSol: '3' });
  assert.equal(p.total, 24);
  assert.equal(p.itens[0].precoUnitario, 12);
});

test('itens repetidos são somados', () => {
  const { store } = novoStore();
  const p = store.criar({ itens: [{ id: 'cerveja', quantidade: 1 }, { id: 'cerveja', quantidade: 2 }], guardaSol: '3' });
  assert.deepEqual(p.itens, [{ nome: 'Cerveja long neck', quantidade: 3, precoUnitario: 12 }]);
});

test('guarda-sol é obrigatório e numérico', () => {
  const { store } = novoStore();
  for (const gs of [undefined, '', '   ', 'abc', '0', '12345', '1.5', null, {}]) {
    falhaCom(() => store.criar(pedido({ guardaSol: gs })), 400, 'guardaSol');
  }
  assert.equal(store.criar(pedido({ guardaSol: ' 09 ' })).localizacao, 'Guarda-sol 9');
  assert.equal(store.criar(pedido({ guardaSol: 12 })).localizacao, 'Guarda-sol 12');
});

test('não aceita carrinho vazio, item inexistente nem quantidade inválida', () => {
  const { store } = novoStore();
  falhaCom(() => store.criar(pedido({ itens: [] })), 400, 'itens');
  falhaCom(() => store.criar(pedido({ itens: undefined })), 400, 'itens');
  falhaCom(() => store.criar(pedido({ itens: [{ id: 'lagosta', quantidade: 1 }] })), 400, 'itens');
  for (const q of [0, -1, 1.5, '2', 51]) {
    falhaCom(() => store.criar(pedido({ itens: [{ id: 'cerveja', quantidade: q }] })), 400, 'itens');
  }
  falhaCom(() => store.criar(null), 400);
  falhaCom(() => store.criar([]), 400);
  assert.equal(store.listar().length, 3, 'pedido inválido não entra na lista');
});

test('nome ou referência é opcional e limpo', () => {
  const { store } = novoStore();
  assert.equal(store.criar(pedido({ guardaSol: '1' })).nomeCliente, null);
  assert.equal(store.criar(pedido({ guardaSol: '2', nomeCliente: '   ' })).nomeCliente, null);
  assert.equal(store.criar(pedido({ guardaSol: '3', nomeCliente: '  Ana,\n chapéu   amarelo ' })).nomeCliente, 'Ana, chapéu amarelo');
  assert.equal(Array.from(store.criar(pedido({ guardaSol: '4', nomeCliente: 'x'.repeat(100) })).nomeCliente).length, 40);
  falhaCom(() => store.criar(pedido({ guardaSol: '5', nomeCliente: 42 })), 400, 'nomeCliente');
});

test('pedido duplicado do mesmo guarda-sol: pergunta, mas não bloqueia', () => {
  const { store, agora } = novoStore();
  const primeiro = store.criar(pedido({ guardaSol: '15' })); // 102 (15 min atrás) não conta: passou da janela
  agora.avancar(MIN + 5_000);
  assert.throws(() => store.criar(pedido({ guardaSol: '15' })), (e) => {
    assert.equal(e.status, 409);
    assert.equal(e.body.codigo, 'duplicado');
    assert.equal(e.body.pedidoExistente, primeiro.numero);
    assert.equal(e.body.haMinutos, 1);
    return true;
  });
  assert.equal(store.criar(pedido({ guardaSol: '15', forcar: true })).numero, primeiro.numero + 1);
  assert.ok(store.criar(pedido({ guardaSol: '16' })), 'outro guarda-sol passa direto');
  agora.avancar(2 * MIN);
  assert.ok(store.criar(pedido({ guardaSol: '15' })), 'depois de 2 min passa direto');
});

test('pedido cancelado não conta como duplicado', () => {
  const { store } = novoStore();
  const p = store.criar(pedido({ guardaSol: '8' }));
  store.cancelarPeloCliente(p.numero);
  assert.ok(store.criar(pedido({ guardaSol: '8' })));
});

test('status só avança na ordem e cancela só de recebido ou em preparo', () => {
  const { store, agora } = novoStore();
  falhaCom(() => store.mudarStatus(103, 'pronto'), 409);
  falhaCom(() => store.mudarStatus(103, 'entregue'), 409);
  falhaCom(() => store.mudarStatus(103, 'recebido'), 409);
  falhaCom(() => store.mudarStatus(103, 'voando'), 400);
  falhaCom(() => store.mudarStatus(103, undefined), 400);
  falhaCom(() => store.mudarStatus(999, 'pronto'), 404);

  agora.avancar(MIN);
  const p = store.mudarStatus(103, 'em preparo');
  assert.equal(p.status, 'em preparo');
  assert.equal(Date.parse(p.atualizadoEm), INICIO + MIN);
  assert.equal(store.mudarStatus(103, 'pronto').status, 'pronto');
  falhaCom(() => store.mudarStatus(103, 'cancelado'), 409);
  assert.equal(store.mudarStatus(103, 'entregue').status, 'entregue');
  falhaCom(() => store.mudarStatus(103, 'cancelado'), 409);
  falhaCom(() => store.mudarStatus(101, 'cancelado'), 409);

  assert.equal(store.mudarStatus(102, 'cancelado').status, 'cancelado');
  falhaCom(() => store.mudarStatus(102, 'pronto'), 409);
});

test('cliente cancela só nos 2 primeiros minutos e enquanto está "recebido"', () => {
  const { store, agora } = novoStore();
  const a = store.criar(pedido({ guardaSol: '1' }));
  assert.equal(a.cancelamentoRestanteSeg, 120);
  agora.avancar(90_000);
  assert.equal(store.buscar(a.numero).cancelamentoRestanteSeg, 30);
  assert.equal(store.cancelarPeloCliente(a.numero).status, 'cancelado');

  const b = store.criar(pedido({ guardaSol: '2' }));
  agora.avancar(2 * MIN);
  assert.equal(store.buscar(b.numero).cancelamentoRestanteSeg, 0);
  falhaCom(() => store.cancelarPeloCliente(b.numero), 409);

  const c = store.criar(pedido({ guardaSol: '3' }));
  store.mudarStatus(c.numero, 'em preparo');
  assert.equal(store.buscar(c.numero).cancelamentoRestanteSeg, 0);
  falhaCom(() => store.cancelarPeloCliente(c.numero), 409);
  falhaCom(() => store.cancelarPeloCliente(999), 404);
});

test('previsão: 5 min + 3 min por pedido na fila antes deste', () => {
  const { store } = novoStore();
  assert.equal(store.buscar(102).previsaoMinutos, 5);
  assert.equal(store.buscar(103).previsaoMinutos, 8);
  const novo = store.criar(pedido());
  assert.equal(novo.previsaoMinutos, 11);
  store.mudarStatus(102, 'pronto'); // saiu da fila
  assert.equal(store.buscar(novo.numero).previsaoMinutos, 8);
  assert.equal(store.buscar(102).previsaoMinutos, null);
  assert.equal(store.buscar(101).previsaoMinutos, null);
});

test('avisa os ouvintes a cada mudança', () => {
  const { store } = novoStore();
  const eventos = [];
  const parar = store.assinar((e) => eventos.push(e));
  const p = store.criar(pedido());
  store.mudarStatus(p.numero, 'em preparo');
  parar();
  store.mudarStatus(p.numero, 'pronto');
  assert.deepEqual(eventos, [
    { tipo: 'novo', numero: 104, localizacao: 'Guarda-sol 9' },
    { tipo: 'status', numero: 104, status: 'em preparo' },
  ]);
});

test('restaurar volta aos 3 pedidos de exemplo', () => {
  const { store } = novoStore();
  store.criar(pedido());
  store.mudarStatus(103, 'em preparo');
  store.restaurar();
  assert.deepEqual(store.listar().map((p) => [p.numero, p.status]), [[101, 'entregue'], [102, 'em preparo'], [103, 'recebido']]);
  assert.equal(store.criar(pedido()).numero, 104);
});

test('buscar: 404 com mensagem clara; número inválido: 400', () => {
  const { store } = novoStore();
  assert.throws(() => store.buscar(999), (e) => e.status === 404 && e.body.erro === 'Pedido não encontrado' && e.body.numero === 999);
  assert.equal(lerNumeroPedido('102'), 102);
  assert.equal(lerNumeroPedido(' 7 '), 7);
  for (const v of ['abc', '', '1.5', '-1', '12a', '9999999999']) falhaCom(() => lerNumeroPedido(v), 400);
});
