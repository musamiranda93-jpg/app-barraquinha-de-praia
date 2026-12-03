// Store de pedidos: a ÚNICA fonte de verdade. Fica na memória do servidor, então todos os
// aparelhos (celular do cliente, painel no balcão) veem os mesmos pedidos. Reiniciar o servidor
// apaga os pedidos novos e volta aos 3 de exemplo.

import { buscarItem } from './cardapio.js';

export const STATUS = Object.freeze(['recebido', 'em preparo', 'pronto', 'entregue', 'cancelado']);
export const PROXIMO_STATUS = Object.freeze({ recebido: 'em preparo', 'em preparo': 'pronto', pronto: 'entregue' });
const CANCELAVEIS = new Set(['recebido', 'em preparo']);
const NA_FILA = new Set(['recebido', 'em preparo']); // contam para a previsão de espera

const MIN = 60_000;
export const JANELA_CANCELAMENTO_MS = 2 * MIN;
export const JANELA_DUPLICADO_MS = 2 * MIN;
const MAX_QTD_ITEM = 50;
const MAX_NOME = 40;
const FUSO_BRASILIA_MS = -3 * 60 * MIN; // UTC-3 o ano todo (sem horário de verão desde 2019)

export class ErroApi extends Error {
  constructor(status, body, cabecalhos = {}) {
    super(body.erro);
    this.status = status;
    this.body = body;
    this.cabecalhos = cabecalhos;
  }
}

/** Data/hora ISO no horário de Brasília, ex: 2026-12-06T14:32:00-03:00 */
export function isoBrasil(ms) {
  return new Date(ms + FUSO_BRASILIA_MS).toISOString().replace(/\.\d{3}Z$/, '-03:00');
}

export function lerNumeroPedido(texto) {
  const s = String(texto ?? '').trim();
  if (!/^\d{1,9}$/.test(s)) throw new ErroApi(400, { erro: 'Número de pedido inválido' });
  return Number(s);
}

// Horários relativos ao momento em que o servidor sobe, para parecerem recentes em qualquer dia.
const EXEMPLOS = [
  { numero: 101, status: 'entregue', guardaSol: '7', nomeCliente: 'Carla', itens: [['agua-coco', 2], ['isca-peixe', 1]], criadoHaMin: 40, atualizadoHaMin: 22 },
  { numero: 102, status: 'em preparo', guardaSol: '15', nomeCliente: 'João', itens: [['batata-frita', 1], ['cerveja', 2]], criadoHaMin: 15, atualizadoHaMin: 8 },
  { numero: 103, status: 'recebido', guardaSol: '22', nomeCliente: null, itens: [['agua-mineral', 3], ['pastel-camarao', 1]], criadoHaMin: 3, atualizadoHaMin: 3 },
];

function validarItens(itens) {
  if (!Array.isArray(itens) || itens.length === 0) {
    throw new ErroApi(400, { erro: 'O pedido está vazio. Escolha pelo menos um item.', campo: 'itens' });
  }
  const quantidades = new Map();
  for (const entrada of itens) {
    const item = entrada && typeof entrada.id === 'string' ? buscarItem(entrada.id) : null;
    if (!item) throw new ErroApi(400, { erro: 'Item que não existe no cardápio', campo: 'itens' });
    const q = entrada.quantidade;
    if (!Number.isInteger(q) || q < 1) throw new ErroApi(400, { erro: `Quantidade inválida para ${item.nome}`, campo: 'itens' });
    quantidades.set(item.id, (quantidades.get(item.id) ?? 0) + q);
  }
  return [...quantidades].map(([id, quantidade]) => {
    const item = buscarItem(id);
    if (quantidade > MAX_QTD_ITEM) {
      throw new ErroApi(400, { erro: `No máximo ${MAX_QTD_ITEM} unidades de ${item.nome} por pedido`, campo: 'itens' });
    }
    return { id, nome: item.nome, quantidade, precoUnitario: item.preco };
  });
}

function validarGuardaSol(valor) {
  const s = typeof valor === 'number' || typeof valor === 'string' ? String(valor).trim() : '';
  if (!/^\d{1,4}$/.test(s) || Number(s) === 0) {
    throw new ErroApi(400, { erro: 'Informe o número do seu guarda-sol para sabermos onde entregar', campo: 'guardaSol' });
  }
  return String(Number(s)); // "09" vira "9"
}

function limparNome(valor) {
  if (valor == null || valor === '') return null;
  if (typeof valor !== 'string') throw new ErroApi(400, { erro: 'Nome ou referência inválido', campo: 'nomeCliente' });
  const limpo = valor.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return Array.from(limpo).slice(0, MAX_NOME).join('').trim() || null;
}

const somar = (itens) => Math.round(itens.reduce((s, i) => s + i.quantidade * i.precoUnitario, 0) * 100) / 100;

export function criarStore({ agora = Date.now } = {}) {
  let pedidos = [];
  const ouvintes = new Set();

  function emitir(evento) {
    for (const fn of ouvintes) {
      try { fn(evento); } catch (e) { console.error('Erro ao avisar ouvinte:', e); }
    }
  }

  function achar(numero) {
    const p = pedidos.find((x) => x.numero === numero);
    if (!p) throw new ErroApi(404, { erro: 'Pedido não encontrado', numero });
    return p;
  }

  // Formato público do pedido: é o que GET /api/pedido/:numero devolve.
  function serializar(p, t = agora()) {
    const restanteCancelar = p.status === 'recebido' ? JANELA_CANCELAMENTO_MS - (t - p.criadoEm) : 0;
    return {
      numero: p.numero,
      itens: p.itens.map(({ nome, quantidade, precoUnitario }) => ({ nome, quantidade, precoUnitario })),
      total: p.total,
      localizacao: `Guarda-sol ${p.guardaSol}`,
      nomeCliente: p.nomeCliente,
      status: p.status,
      horario: isoBrasil(p.criadoEm),
      atualizadoEm: isoBrasil(p.atualizadoEm),
      // 5 min + 3 min por pedido ainda na fila (recebido ou em preparo) feito antes deste
      previsaoMinutos: NA_FILA.has(p.status)
        ? 5 + 3 * pedidos.filter((o) => o.numero < p.numero && NA_FILA.has(o.status)).length
        : null,
      cancelamentoRestanteSeg: restanteCancelar > 0 ? Math.ceil(restanteCancelar / 1000) : 0,
    };
  }

  function restaurar() {
    const t = agora();
    pedidos = EXEMPLOS.map((e) => {
      const itens = validarItens(e.itens.map(([id, quantidade]) => ({ id, quantidade })));
      return {
        numero: e.numero,
        itens,
        total: somar(itens),
        guardaSol: e.guardaSol,
        nomeCliente: e.nomeCliente,
        status: e.status,
        criadoEm: t - e.criadoHaMin * MIN,
        atualizadoEm: t - e.atualizadoHaMin * MIN,
      };
    });
    emitir({ tipo: 'restaurado' });
  }

  function criar(entrada) {
    if (entrada === null || typeof entrada !== 'object' || Array.isArray(entrada)) {
      throw new ErroApi(400, { erro: 'Corpo do pedido inválido' });
    }
    const itens = validarItens(entrada.itens);
    const guardaSol = validarGuardaSol(entrada.guardaSol);
    const nomeCliente = limparNome(entrada.nomeCliente);
    const t = agora();

    // Mesmo guarda-sol há menos de 2 min: pergunta antes (podem ser duas pessoas, então não bloqueia).
    if (entrada.forcar !== true) {
      const recente = pedidos.findLast(
        (p) => p.guardaSol === guardaSol && p.status !== 'cancelado' && t - p.criadoEm < JANELA_DUPLICADO_MS,
      );
      if (recente) {
        throw new ErroApi(409, {
          erro: 'Este guarda-sol fez um pedido há pouco',
          codigo: 'duplicado',
          guardaSol,
          pedidoExistente: recente.numero,
          haMinutos: Math.floor((t - recente.criadoEm) / MIN),
        });
      }
    }

    // O número nasce aqui, num passo síncrono: dois pedidos nunca recebem o mesmo número.
    const numero = pedidos.reduce((maior, p) => Math.max(maior, p.numero), 100) + 1;
    const pedido = { numero, itens, total: somar(itens), guardaSol, nomeCliente, status: 'recebido', criadoEm: t, atualizadoEm: t };
    pedidos.push(pedido);
    emitir({ tipo: 'novo', numero, localizacao: `Guarda-sol ${guardaSol}` });
    return serializar(pedido, t);
  }

  function mudarStatus(numero, novo) {
    if (!STATUS.includes(novo)) throw new ErroApi(400, { erro: 'Status inválido', permitidos: STATUS });
    const p = achar(numero);
    const permitido = PROXIMO_STATUS[p.status] === novo || (novo === 'cancelado' && CANCELAVEIS.has(p.status));
    if (!permitido) {
      throw new ErroApi(409, {
        erro: `O pedido #${numero} está "${p.status}" e não pode passar para "${novo}"`,
        statusAtual: p.status,
      });
    }
    p.status = novo;
    p.atualizadoEm = agora();
    emitir({ tipo: 'status', numero, status: novo });
    return serializar(p);
  }

  function cancelarPeloCliente(numero) {
    const p = achar(numero);
    const t = agora();
    if (p.status !== 'recebido' || t - p.criadoEm >= JANELA_CANCELAMENTO_MS) {
      throw new ErroApi(409, {
        erro: 'Este pedido não pode mais ser cancelado pelo app. Para cancelar, fale com o garçom.',
        statusAtual: p.status,
      });
    }
    p.status = 'cancelado';
    p.atualizadoEm = t;
    emitir({ tipo: 'status', numero, status: 'cancelado' });
    return serializar(p, t);
  }

  restaurar();

  return {
    agoraIso: () => isoBrasil(agora()),
    listar: () => {
      const t = agora();
      return pedidos.map((p) => serializar(p, t));
    },
    buscar: (numero) => serializar(achar(numero)),
    criar,
    mudarStatus,
    cancelarPeloCliente,
    restaurar,
    assinar(fn) {
      ouvintes.add(fn);
      return () => ouvintes.delete(fn);
    },
  };
}
