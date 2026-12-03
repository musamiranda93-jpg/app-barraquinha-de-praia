// Painel da barraca: fila de pedidos por ordem de chegada, mudança de status com 1 toque,
// contadores/filtro, histórico, alerta de pedido parado e aviso (com som) de pedido novo.

import { h, trocar, moeda, hora, haQuanto, avisar, ROTULO_STATUS, classeStatus, redesenharMantendoFoco } from '../util.js';
import { listarPedidos, mudarStatus, restaurarExemplos } from '../api.js';

const ACAO = {
  recebido: { proximo: 'em preparo', texto: 'Começar preparo' },
  'em preparo': { proximo: 'pronto', texto: 'Marcar pronto' },
  pronto: { proximo: 'entregue', texto: 'Marcar entregue' },
};
const ATIVOS = ['recebido', 'em preparo', 'pronto'];
const FINAIS = ['entregue', 'cancelado'];
const CANCELAVEIS = ['recebido', 'em preparo'];
const CONTADORES = [['recebido', 'Recebidos'], ['em preparo', 'Em preparo'], ['pronto', 'Prontos'], ['entregue', 'Entregues'], ['cancelado', 'Cancelados']];
const PARADO_MS = 15 * 60_000;
const DESTAQUE_NOVO_MS = 15_000;

// O som continua ligado ao trocar de tela (o navegador só deixa tocar depois de um toque).
let somLigado = false;
let audio = null;

function bipe() {
  if (!somLigado || !audio) return;
  const t = audio.currentTime;
  for (const atraso of [0, 0.22]) {
    const osc = audio.createOscillator();
    const ganho = audio.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    ganho.gain.setValueAtTime(0.0001, t + atraso);
    ganho.gain.exponentialRampToValueAtTime(0.35, t + atraso + 0.02);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t + atraso + 0.18);
    osc.connect(ganho).connect(audio.destination);
    osc.start(t + atraso);
    osc.stop(t + atraso + 0.2);
  }
}

export function telaBarraca(main) {
  let vivo = true;
  let pedidos = [];
  let carregou = false;
  let erroCarga = null;
  let desvioRelogio = 0; // diferença entre o relógio do servidor e o deste aparelho
  let aba = 'ativos';
  let filtro = 'todos';
  let confirmandoCancelar = null;
  let confirmandoRestaurar = false;
  let conexao = 'conectando';
  const ocupados = new Set();
  const destaques = new Map(); // número → até quando fica destacado
  let conhecidos = null;
  let carregandoAgora = false;
  let carregarDeNovo = false;

  const raiz = h('div', { class: 'painel' });
  main.append(raiz);
  const agora = () => Date.now() + desvioRelogio;

  async function carregar() {
    if (carregandoAgora) { carregarDeNovo = true; return; }
    carregandoAgora = true;
    const r = await listarPedidos();
    carregandoAgora = false;
    if (!vivo) return;
    if (r.status === 200) {
      erroCarga = null;
      carregou = true;
      desvioRelogio = Date.parse(r.body.agora) - Date.now();
      pedidos = r.body.pedidos;
      anunciarNovos();
    } else {
      erroCarga = r.body?.erro ?? 'Erro ao carregar os pedidos.';
    }
    desenhar();
    if (carregarDeNovo) { carregarDeNovo = false; carregar(); }
  }

  function anunciarNovos() {
    const numeros = new Set(pedidos.map((p) => p.numero));
    if (conhecidos) {
      for (const p of pedidos) {
        if (conhecidos.has(p.numero) || p.status !== 'recebido') continue;
        destaques.set(p.numero, Date.now() + DESTAQUE_NOVO_MS);
        avisar(`Novo pedido #${p.numero} — ${p.localizacao}`, 'novo', 6000);
        bipe();
      }
    }
    conhecidos = numeros;
  }

  // Tempo real: o servidor avisa a cada mudança. Consulta a cada 15 s fica de reserva.
  let atraso = null;
  const carregarEmBreve = () => { clearTimeout(atraso); atraso = setTimeout(carregar, 120); };
  const fonte = 'EventSource' in window ? new EventSource('/api/eventos') : null;
  if (fonte) {
    fonte.onopen = () => { conexao = 'ok'; carregar(); };
    fonte.onmessage = carregarEmBreve;
    fonte.onerror = () => { conexao = 'reconectando'; desenhar(); };
  }
  const reserva = setInterval(carregar, 15_000);
  const relogio = setInterval(() => desenhar(), 30_000); // atualiza "há X min" e os alertas de parado
  carregar();

  function desenhar() {
    if (!vivo) return;
    redesenharMantendoFoco(raiz, () => trocar(raiz, cabecalho(), contadores(), abas(), lista()));
  }

  function cabecalho() {
    const estado = conexao === 'ok'
      ? h('span', { class: 'conexao ok' }, '● Ao vivo')
      : h('span', { class: 'conexao falha' }, conexao === 'conectando' ? 'Conectando…' : 'Reconectando…');
    return h('div', { class: 'painel-topo' },
      h('div', { class: 'painel-titulo' }, h('h1', null, 'Painel da barraca'), estado),
      h('div', { class: 'painel-ferramentas' },
        h('button', {
          type: 'button',
          class: 'btn btn-secundario',
          'aria-pressed': String(somLigado),
          'data-foco': 'som',
          onclick: () => {
            if (!somLigado) {
              audio ??= new (window.AudioContext || window.webkitAudioContext)();
              audio.resume();
              somLigado = true;
              bipe();
            } else {
              somLigado = false;
            }
            desenhar();
          },
        }, somLigado ? '🔔 Som ligado' : '🔕 Ativar som'),
        confirmandoRestaurar
          ? h('span', { class: 'confirmar-inline' },
            'Apagar todos os pedidos e voltar aos de exemplo? ',
            h('button', { type: 'button', class: 'btn btn-perigo', 'data-foco': 'restaurar-sim', onclick: restaurar }, 'Sim, restaurar'),
            h('button', { type: 'button', class: 'btn btn-secundario', 'data-foco': 'restaurar-nao', onclick: () => { confirmandoRestaurar = false; desenhar(); } }, 'Voltar'))
          : h('button', {
            type: 'button',
            class: 'btn btn-link',
            'data-foco': 'restaurar',
            onclick: () => { confirmandoRestaurar = true; desenhar(); raiz.querySelector('[data-foco="restaurar-nao"]')?.focus(); },
          }, 'Restaurar dados de exemplo')));
  }

  async function restaurar() {
    confirmandoRestaurar = false;
    const r = await restaurarExemplos();
    if (r.status !== 200) avisar(r.body?.erro ?? 'Não foi possível restaurar.', 'erro');
    else { conhecidos = null; avisar('Pedidos de exemplo restaurados (101, 102 e 103).'); }
    await carregar();
  }

  function contadores() {
    const total = Object.fromEntries(CONTADORES.map(([s]) => [s, 0]));
    for (const p of pedidos) total[p.status]++;
    const botao = (valor, rotulo, numero, classe = '') =>
      h('button', {
        type: 'button',
        class: `contador ${classe}`,
        'aria-pressed': String(filtro === valor),
        'data-foco': `filtro-${valor}`,
        onclick: () => {
          filtro = valor;
          if (FINAIS.includes(valor)) aba = 'historico';
          else if (ATIVOS.includes(valor)) aba = 'ativos';
          desenhar();
        },
      }, h('span', { class: 'contador-num' }, numero), h('span', { class: 'contador-rotulo' }, rotulo));
    return h('div', { class: 'contadores', role: 'group', 'aria-label': 'Filtrar pedidos por status' },
      botao('todos', 'Todos', pedidos.length),
      CONTADORES.map(([s, rotulo]) => botao(s, rotulo, total[s], classeStatus(s))));
  }

  function abas() {
    const qtdAtivos = pedidos.filter((p) => ATIVOS.includes(p.status)).length;
    const qtdHistorico = pedidos.length - qtdAtivos;
    const botao = (valor, rotulo) =>
      h('button', {
        type: 'button',
        class: 'aba-painel',
        'aria-pressed': String(aba === valor),
        'data-foco': `aba-${valor}`,
        onclick: () => {
          aba = valor;
          const grupo = valor === 'ativos' ? ATIVOS : FINAIS;
          if (filtro !== 'todos' && !grupo.includes(filtro)) filtro = 'todos';
          desenhar();
        },
      }, rotulo);
    return h('div', { class: 'abas-painel', role: 'group', 'aria-label': 'Lista' },
      botao('ativos', `Ativos (${qtdAtivos})`),
      botao('historico', `Histórico (${qtdHistorico})`));
  }

  function lista() {
    if (!carregou) {
      return erroCarga
        ? h('div', { class: 'caixa-erro', role: 'alert' }, h('p', null, erroCarga), h('button', { type: 'button', class: 'btn btn-primario', onclick: carregar }, 'Tentar de novo'))
        : h('p', { class: 'carregando', role: 'status' }, 'Carregando pedidos…');
    }
    let itens = pedidos.filter((p) => (aba === 'ativos' ? ATIVOS : FINAIS).includes(p.status));
    if (filtro !== 'todos') itens = itens.filter((p) => p.status === filtro);
    // Ativos: quem pediu primeiro é atendido primeiro. Histórico: o que terminou por último no topo.
    itens.sort(aba === 'ativos'
      ? (a, b) => Date.parse(a.horario) - Date.parse(b.horario) || a.numero - b.numero
      : (a, b) => Date.parse(b.atualizadoEm) - Date.parse(a.atualizadoEm) || b.numero - a.numero);

    const avisoErro = erroCarga ? h('p', { class: 'estado-rede' }, `${erroCarga} Mostrando a última lista recebida.`) : null;
    if (!itens.length) {
      const texto = aba === 'ativos' ? 'Nenhum pedido na fila. 🌊' : 'Nenhum pedido finalizado ainda.';
      return h('div', null, avisoErro, h('p', { class: 'lista-vazia' }, filtro === 'todos' ? texto : `Nenhum pedido "${ROTULO_STATUS[filtro].toLowerCase()}" aqui.`));
    }
    return h('div', null, avisoErro, h('div', { class: 'cartoes' }, itens.map(cartao)));
  }

  function cartao(p) {
    const t = agora();
    const minutos = Math.max(0, Math.floor((t - Date.parse(p.horario)) / 60_000));
    const parado = ATIVOS.includes(p.status) && t - Date.parse(p.atualizadoEm) > PARADO_MS;
    const minutosParado = Math.floor((t - Date.parse(p.atualizadoEm)) / 60_000);
    const finalizado = FINAIS.includes(p.status);
    const novo = (destaques.get(p.numero) ?? 0) > Date.now();
    const classes = ['cartao', classeStatus(p.status), parado && 'parado', finalizado && 'finalizado', novo && 'novo'].filter(Boolean).join(' ');

    return h('article', { class: classes, 'aria-labelledby': `cartao-${p.numero}` },
      h('div', { class: 'cartao-topo' },
        h('h2', { id: `cartao-${p.numero}`, class: 'cartao-num' }, `#${p.numero}`),
        h('span', { class: `etiqueta ${classeStatus(p.status)}` }, ROTULO_STATUS[p.status])),
      h('p', { class: 'cartao-local' }, p.localizacao, p.nomeCliente ? h('span', { class: 'cartao-nome' }, ` · ${p.nomeCliente}`) : null),
      h('ul', { class: 'cartao-itens' }, p.itens.map((i) => h('li', null, h('strong', null, `${i.quantidade}×`), ` ${i.nome}`))),
      h('p', { class: 'cartao-hora' }, `Pedido às ${hora(p.horario)} · ${haQuanto(minutos)} · ${moeda(p.total)}`),
      parado ? h('p', { class: 'cartao-alerta' }, `⚠ Parado há ${minutosParado} min em "${ROTULO_STATUS[p.status].toLowerCase()}"`) : null,
      finalizado
        ? h('p', { class: 'cartao-fim' }, `${ROTULO_STATUS[p.status]} às ${hora(p.atualizadoEm)}`)
        : acoes(p));
  }

  function acoes(p) {
    const ocupado = ocupados.has(p.numero);
    if (confirmandoCancelar === p.numero) {
      return h('div', { class: 'cartao-acoes confirmando' },
        h('p', null, `Cancelar o pedido #${p.numero}?`),
        h('button', { type: 'button', class: 'btn btn-perigo', 'data-foco': `sim-${p.numero}`, onclick: () => executar(p, 'cancelado') }, 'Sim, cancelar'),
        h('button', { type: 'button', class: 'btn btn-secundario', 'data-foco': `nao-${p.numero}`, onclick: () => { confirmandoCancelar = null; desenhar(); } }, 'Voltar'));
    }
    const acao = ACAO[p.status];
    return h('div', { class: 'cartao-acoes' },
      h('button', { type: 'button', class: 'btn btn-primario', disabled: ocupado, 'data-foco': `acao-${p.numero}`, onclick: () => executar(p, acao.proximo) },
        ocupado ? 'Salvando…' : acao.texto),
      CANCELAVEIS.includes(p.status)
        ? h('button', {
          type: 'button',
          class: 'btn btn-cancelar',
          disabled: ocupado,
          'data-foco': `cancelar-${p.numero}`,
          onclick: () => {
            confirmandoCancelar = p.numero;
            desenhar();
            raiz.querySelector(`[data-foco="nao-${p.numero}"]`)?.focus();
          },
        }, 'Cancelar')
        : null);
  }

  async function executar(p, novoStatus) {
    ocupados.add(p.numero);
    confirmandoCancelar = null;
    desenhar();
    const r = await mudarStatus(p.numero, novoStatus);
    ocupados.delete(p.numero);
    if (!vivo) return;
    if (r.status !== 200) avisar(r.body?.erro ?? 'Não foi possível mudar o status.', 'erro', 7000);
    await carregar();
  }

  return () => {
    vivo = false;
    fonte?.close();
    clearInterval(reserva);
    clearInterval(relogio);
    clearTimeout(atraso);
  };
}
