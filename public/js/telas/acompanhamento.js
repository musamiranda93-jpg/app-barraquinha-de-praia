// Tela do cliente: confirmação e acompanhamento do pedido. Lê o pedido SÓ pela API
// (GET /api/pedido/:numero) e consulta de novo a cada 5 segundos.

import { h, trocar, moeda, hora } from '../util.js';
import { getPedido, cancelarPedido } from '../api.js';

const INTERVALO_MS = 5000;
const ETAPAS = ['recebido', 'em preparo', 'pronto', 'entregue'];
const NOME_ETAPA = { recebido: 'Recebido', 'em preparo': 'Em preparo', pronto: 'Pronto', entregue: 'Entregue' };
const FRASE = {
  recebido: 'A barraca recebeu seu pedido.',
  'em preparo': 'Seu pedido está sendo preparado.',
  pronto: 'Pronto! O garçom já vai levar até você.',
  entregue: 'Pedido entregue. Bom proveito! 🌴',
  cancelado: 'Este pedido foi cancelado.',
};

const mmss = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function telaAcompanhamento(main, match, params) {
  let numero = match[1];
  try { numero = decodeURIComponent(numero); } catch { /* fica como veio */ }
  const recemFeito = params.has('novo');
  if (recemFeito) history.replaceState(null, '', `/pedido/${encodeURIComponent(numero)}`);

  let vivo = true;
  let timer = null;
  let buscando = false;
  let pedido = null;
  let chaveAtual = null;
  let prazoCancelar = 0;
  let confirmando = false;
  let cancelando = false;

  const estadoRede = h('p', { class: 'estado-rede', role: 'status', hidden: true });
  const anuncio = h('p', { class: 'so-leitor', 'aria-live': 'polite' });
  const corpo = h('div', { class: 'acompanhamento' }, h('p', { class: 'carregando', role: 'status' }, 'Carregando seu pedido…'));
  main.append(estadoRede, anuncio, corpo);

  async function consultar() {
    if (buscando || !vivo) return;
    buscando = true;
    clearTimeout(timer);
    const r = await getPedido(numero);
    buscando = false;
    if (!vivo) return;

    if (r.status === 200) {
      estadoRede.hidden = true;
      const anterior = pedido?.status;
      pedido = r.body;
      prazoCancelar = Date.now() + pedido.cancelamentoRestanteSeg * 1000;
      const chave = `${pedido.status}|${pedido.atualizadoEm}|${pedido.previsaoMinutos}`;
      if (chave !== chaveAtual) {
        chaveAtual = chave;
        if (anterior && anterior !== pedido.status) anuncio.textContent = `Pedido #${pedido.numero}: ${FRASE[pedido.status]}`;
        desenhar();
      }
    } else if (r.status === 404 || r.status === 400) {
      pedido = null;
      chaveAtual = null;
      trocar(corpo, naoEncontrado(r.status));
      return; // não adianta continuar consultando
    } else {
      estadoRede.hidden = false;
      estadoRede.textContent = r.status === 0
        ? `${r.body.erro} Tentando de novo…`
        : 'O servidor não respondeu. Tentando de novo…';
      if (!pedido) trocar(corpo, h('p', { class: 'carregando' }, 'Ainda não conseguimos carregar seu pedido.'));
    }
    timer = setTimeout(() => (document.hidden ? null : consultar()), INTERVALO_MS);
  }

  // Volta a consultar na hora quando o cliente reabre o app (e não gasta 4G com ele fechado).
  const aoVoltar = () => { if (!document.hidden) consultar(); };
  document.addEventListener('visibilitychange', aoVoltar);

  // Contagem regressiva do cancelamento, sem chamar o servidor a cada segundo.
  const relogio = setInterval(() => {
    if (!pedido || pedido.status !== 'recebido') return;
    const resta = prazoCancelar - Date.now();
    const botao = corpo.querySelector('[data-contagem]');
    if (resta <= 0 && (botao || confirmando)) {
      confirmando = false;
      desenhar();
    } else if (botao) {
      botao.textContent = `Cancelar pedido (${mmss(resta)})`;
    }
  }, 1000);

  function desenhar() {
    const p = pedido;
    const atual = ETAPAS.indexOf(p.status);
    trocar(corpo, 
      recemFeito && p.status === 'recebido'
        ? h('div', { class: 'confirmacao', role: 'status' },
          h('p', { class: 'confirmacao-titulo' }, `Pedido #${p.numero} recebido!`),
          h('p', null, 'Guarde este número. Esta tela se atualiza sozinha.'))
        : null,
      h('h1', { class: 'numero-pedido' }, h('span', { class: 'numero-rotulo' }, 'Pedido'), ` #${p.numero}`),
      h('p', { class: 'local' }, h('span', { 'aria-hidden': 'true' }, '📍 '), p.localizacao, p.nomeCliente ? ` · ${p.nomeCliente}` : ''),
      p.status === 'cancelado'
        ? h('p', { class: 'faixa-cancelado' }, FRASE.cancelado)
        : h('ol', { class: 'linha-tempo', 'aria-label': 'Andamento do pedido' },
          ETAPAS.map((etapa, i) => {
            const feito = i < atual || (i === atual && etapa === 'entregue');
            return h('li', { class: feito ? 'feito' : i === atual ? 'atual' : 'pendente', 'aria-current': i === atual ? 'step' : null },
              h('span', { class: 'marcador', 'aria-hidden': 'true' }, feito ? '✓' : String(i + 1)),
              h('span', { class: 'etapa-nome' }, NOME_ETAPA[etapa]));
          })),
      p.status !== 'cancelado' ? h('p', { class: 'status-frase' }, FRASE[p.status]) : null,
      p.previsaoMinutos ? h('p', { class: 'previsao' }, 'Previsão: ', h('strong', null, `~${p.previsaoMinutos} min`)) : null,
      blocoCancelar(),
      h('section', { class: 'resumo', 'aria-labelledby': 'tit-itens' },
        h('h2', { id: 'tit-itens' }, 'Itens'),
        h('ul', { class: 'resumo-pedido' },
          p.itens.map((i) => h('li', null, h('span', null, `${i.quantidade}× ${i.nome}`), h('span', null, moeda(i.quantidade * i.precoUnitario))))),
        h('p', { class: 'total' }, h('span', null, 'Total'), h('strong', null, moeda(p.total)))),
      h('p', { class: 'rodape-pedido' }, `Pedido feito às ${hora(p.horario)} · atualiza sozinho a cada 5 s`),
      h('a', { href: '/', 'data-link': '', class: 'btn btn-secundario' }, 'Voltar ao cardápio'),
    );
    corpo.querySelector('[data-autofoco]')?.focus();
  }

  function blocoCancelar() {
    if (pedido.status !== 'recebido' && pedido.status !== 'em preparo') return null;
    const resta = prazoCancelar - Date.now();
    if (pedido.status !== 'recebido' || resta <= 0) {
      return h('p', { class: 'dica' }, 'Para cancelar, fale com o garçom.');
    }
    if (confirmando) {
      return h('div', { class: 'caixa-alerta' },
        h('p', null, 'Cancelar este pedido?'),
        h('div', { class: 'acoes' },
          h('button', { type: 'button', class: 'btn btn-perigo', 'data-autofoco': '', disabled: cancelando, onclick: cancelar }, cancelando ? 'Cancelando…' : 'Sim, cancelar'),
          h('button', { type: 'button', class: 'btn btn-secundario', onclick: () => { confirmando = false; desenhar(); } }, 'Não, manter')));
    }
    return h('button', {
      type: 'button',
      class: 'btn btn-perigo-contorno',
      'data-contagem': '',
      onclick: () => { confirmando = true; desenhar(); },
    }, `Cancelar pedido (${mmss(resta)})`);
  }

  async function cancelar() {
    cancelando = true;
    desenhar();
    const r = await cancelarPedido(pedido.numero);
    cancelando = false;
    confirmando = false;
    if (!vivo) return;
    if (r.status === 200) {
      pedido = r.body;
      chaveAtual = `${pedido.status}|${pedido.atualizadoEm}|${pedido.previsaoMinutos}`;
      anuncio.textContent = FRASE.cancelado;
      desenhar();
    } else {
      estadoRede.hidden = false;
      estadoRede.textContent = r.body?.erro ?? 'Não foi possível cancelar.';
      chaveAtual = null;
      consultar();
    }
  }

  function naoEncontrado(status) {
    return h('section', { class: 'vazio' },
      h('h1', null, status === 404 ? `Não encontramos o pedido #${numero}.` : 'Número de pedido inválido.'),
      h('p', null, 'Confira o número que apareceu quando você fez o pedido.'),
      h('a', { href: '/', 'data-link': '', class: 'btn btn-primario' }, 'Voltar ao cardápio'));
  }

  consultar();

  return () => {
    vivo = false;
    clearTimeout(timer);
    clearInterval(relogio);
    document.removeEventListener('visibilitychange', aoVoltar);
  };
}
