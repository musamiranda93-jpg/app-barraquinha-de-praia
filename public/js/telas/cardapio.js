// Tela do cliente: cardápio por categoria, carrinho e gaveta "Ver pedido" → guarda-sol → "Enviar".

import { h, trocar, moeda, plural, memoria, redesenharMantendoFoco } from '../util.js';
import { getCardapio, criarPedido } from '../api.js';
import { navegar } from '../navegacao.js';

const MAX_QTD = 50;
let cardapio = null; // { categorias, porId } — carregado uma vez por visita

const carrinho = new Map(Object.entries(memoria.ler('carrinho') ?? {})); // id → quantidade
const salvarCarrinho = () => memoria.gravar('carrinho', Object.fromEntries(carrinho));

function resumoCarrinho() {
  let itens = 0;
  let total = 0;
  for (const [id, q] of carrinho) {
    const item = cardapio.porId.get(id);
    if (!item) continue;
    itens += q;
    total += q * item.preco;
  }
  return { itens, total };
}

export function telaCardapio(main) {
  let vivo = true;
  let fecharGaveta = null;
  let redesenharGaveta = null;
  const saidas = new Map(); // id → <output> da quantidade no cardápio

  const raiz = h('div', { class: 'cardapio' }, h('p', { class: 'carregando', role: 'status' }, 'Carregando cardápio…'));
  const botaoVer = h('button', { type: 'button', class: 'btn btn-primario btn-grande', onclick: () => abrirGaveta() });
  const barra = h('div', { class: 'barra-pedido', hidden: true }, botaoVer);
  main.append(raiz, barra);
  carregar();

  async function carregar() {
    if (!cardapio) {
      const r = await getCardapio();
      if (!vivo) return;
      if (r.status !== 200) {
        trocar(raiz, 
          h('div', { class: 'caixa-erro', role: 'alert' },
            h('p', null, `Não conseguimos carregar o cardápio. ${r.body?.erro ?? ''}`),
            h('button', { type: 'button', class: 'btn btn-primario', onclick: () => { trocar(raiz, h('p', { class: 'carregando' }, 'Tentando de novo…')); carregar(); } }, 'Tentar de novo')),
        );
        return;
      }
      cardapio = {
        categorias: r.body.categorias,
        porId: new Map(r.body.categorias.flatMap((c) => c.itens.map((i) => [i.id, i]))),
      };
    }
    for (const id of carrinho.keys()) if (!cardapio.porId.has(id)) carrinho.delete(id); // item saiu do cardápio
    montar();
  }

  function montar() {
    const ultimo = memoria.ler('ultimoPedido');
    trocar(raiz, 
      h('section', { class: 'boas-vindas' },
        h('h1', null, 'Peça daqui da areia'),
        h('p', null, 'Escolha, diga o número do seu guarda-sol e a gente leva até você.'),
        blocoAcompanhar(ultimo)),
      h('nav', { class: 'abas', 'aria-label': 'Categorias do cardápio' },
        cardapio.categorias.map((c) =>
          h('a', {
            href: `#cat-${c.id}`,
            class: 'aba',
            onclick: (e) => {
              e.preventDefault();
              const secao = document.getElementById(`cat-${c.id}`);
              secao.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
              secao.querySelector('h2').focus({ preventScroll: true });
            },
          }, c.nome))),
      cardapio.categorias.map((c) =>
        h('section', { class: 'categoria', id: `cat-${c.id}`, 'aria-labelledby': `tit-${c.id}` },
          h('h2', { id: `tit-${c.id}`, tabindex: '-1' }, c.nome),
          h('ul', { class: 'itens' }, c.itens.map(linhaItem)))),
    );
    atualizar();
  }

  function linhaItem(item) {
    const { el, saida } = controleQuantidade(item, 'm');
    saidas.set(item.id, saida);
    return h('li', { class: 'item', 'data-item': item.id },
      h('span', { class: 'item-emoji', 'aria-hidden': 'true' }, item.emoji),
      h('div', { class: 'item-info' },
        h('h3', { class: 'item-nome' }, item.nome),
        h('p', { class: 'item-desc' }, item.descricao),
        h('p', { class: 'item-preco' }, moeda(item.preco))),
      el);
  }

  function controleQuantidade(item, prefixo) {
    const saida = h('output', { class: 'qtd-valor', 'aria-label': `Quantidade de ${item.nome}` }, String(carrinho.get(item.id) ?? 0));
    const el = h('div', { class: 'qtd' },
      h('button', { type: 'button', class: 'qtd-btn', 'aria-label': `Tirar 1 ${item.nome}`, 'data-foco': `${prefixo}-menos-${item.id}`, onclick: () => mudar(item.id, -1) }, '−'),
      saida,
      h('button', { type: 'button', class: 'qtd-btn qtd-mais', 'aria-label': `Adicionar 1 ${item.nome}`, 'data-foco': `${prefixo}-mais-${item.id}`, onclick: () => mudar(item.id, +1) }, '+'));
    return { el, saida };
  }

  function mudar(id, delta) {
    const q = Math.min(MAX_QTD, Math.max(0, (carrinho.get(id) ?? 0) + delta));
    if (q === 0) carrinho.delete(id);
    else carrinho.set(id, q);
    salvarCarrinho();
    atualizar();
  }

  function atualizar() {
    for (const [id, saida] of saidas) {
      const q = carrinho.get(id) ?? 0;
      saida.textContent = String(q);
      saida.closest('.item')?.classList.toggle('escolhido', q > 0);
    }
    const { itens, total } = resumoCarrinho();
    barra.hidden = itens === 0;
    document.body.classList.toggle('com-barra', itens > 0);
    botaoVer.textContent = `Ver pedido (${plural(itens, 'item', 'itens')}) · ${moeda(total)}`;
    redesenharGaveta?.();
  }

  function blocoAcompanhar(ultimo) {
    const campo = h('input', { id: 'acompanhar-numero', type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: '9', 'aria-describedby': 'acompanhar-erro' });
    const erro = h('p', { id: 'acompanhar-erro', class: 'erro-campo' });
    const form = h('form', {
      class: 'acompanhar-form',
      hidden: true,
      onsubmit: (e) => {
        e.preventDefault();
        const n = campo.value.trim();
        if (!/^\d{1,9}$/.test(n)) {
          campo.setAttribute('aria-invalid', 'true');
          erro.textContent = 'Digite só o número do pedido, ex: 104';
          campo.focus();
          return;
        }
        navegar(`/pedido/${n}`);
      },
    },
      h('label', { for: 'acompanhar-numero' }, 'Número do pedido'),
      h('div', { class: 'linha-campo' }, campo, h('button', { type: 'submit', class: 'btn btn-primario' }, 'Ver')),
      erro);
    const abrir = h('button', {
      type: 'button',
      class: 'btn btn-secundario',
      'aria-expanded': 'false',
      onclick: () => {
        form.hidden = !form.hidden;
        abrir.setAttribute('aria-expanded', String(!form.hidden));
        if (!form.hidden) campo.focus();
      },
    }, 'Acompanhar meu pedido');
    return h('div', { class: 'bloco-acompanhar' },
      ultimo ? h('a', { href: `/pedido/${ultimo}`, 'data-link': '', class: 'btn btn-destaque' }, `Ver meu pedido #${ultimo}`) : null,
      abrir,
      form);
  }

  function abrirGaveta() {
    if (fecharGaveta) return;
    const focoAnterior = document.activeElement;
    let enviando = false;

    const lista = h('div', { class: 'gaveta-lista' });
    const campoGs = h('input', {
      id: 'guarda-sol', name: 'guardaSol', type: 'text', inputmode: 'numeric', pattern: '[0-9]*',
      maxlength: '4', autocomplete: 'off', enterkeyhint: 'send', 'aria-required': 'true',
      'aria-describedby': 'erro-guarda-sol', value: memoria.ler('guardaSol') ?? '',
      oninput: () => {
        campoGs.value = campoGs.value.replace(/\D/g, '');
        campoGs.removeAttribute('aria-invalid');
        erroGs.textContent = '';
      },
    });
    const erroGs = h('p', { id: 'erro-guarda-sol', class: 'erro-campo' });
    const campoNome = h('input', {
      id: 'nome-cliente', name: 'nomeCliente', type: 'text', maxlength: '40', autocomplete: 'off',
      placeholder: 'Ex: Ana, chapéu amarelo', value: memoria.ler('nomeCliente') ?? '',
    });
    const mensagem = h('div', { class: 'gaveta-mensagem', 'aria-live': 'assertive' });
    const enviar = h('button', { type: 'submit', class: 'btn btn-primario btn-grande' }, 'Enviar pedido');

    const form = h('form', { class: 'gaveta-form', novalidate: true, onsubmit: (e) => { e.preventDefault(); enviarPedido(false); } },
      h('label', { for: 'guarda-sol' }, 'Número do guarda-sol ', h('span', { class: 'marcador-campo' }, '(obrigatório)')),
      campoGs,
      erroGs,
      h('label', { for: 'nome-cliente' }, 'Seu nome ou referência ', h('span', { class: 'marcador-campo' }, '(opcional)')),
      campoNome,
      mensagem,
      enviar);

    const painel = h('section', { class: 'gaveta', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'titulo-gaveta' },
      h('div', { class: 'gaveta-topo' },
        h('h2', { id: 'titulo-gaveta', tabindex: '-1' }, 'Seu pedido'),
        h('button', { type: 'button', class: 'btn-fechar', 'aria-label': 'Fechar e continuar escolhendo', onclick: () => fecharGaveta() }, '✕')),
      lista,
      form,
      h('button', { type: 'button', class: 'btn btn-link', onclick: () => fecharGaveta() }, 'Continuar escolhendo'));
    const fundo = h('div', { class: 'gaveta-fundo', onclick: (e) => { if (e.target === fundo) fecharGaveta(); } }, painel);

    const aoTeclar = (e) => { if (e.key === 'Escape') fecharGaveta(); };
    document.addEventListener('keydown', aoTeclar);
    for (const el of document.querySelectorAll('body > header, body > main')) el.inert = true;
    document.body.classList.add('gaveta-aberta');
    document.body.append(fundo);

    redesenharGaveta = () => redesenharMantendoFoco(lista, desenharLista);
    desenharLista();
    painel.querySelector('h2').focus();

    fecharGaveta = ({ devolverFoco = true } = {}) => {
      document.removeEventListener('keydown', aoTeclar);
      for (const el of document.querySelectorAll('body > header, body > main')) el.inert = false;
      document.body.classList.remove('gaveta-aberta');
      fundo.remove();
      fecharGaveta = null;
      redesenharGaveta = null;
      if (devolverFoco && focoAnterior?.isConnected) focoAnterior.focus();
    };

    function desenharLista() {
      const { itens, total } = resumoCarrinho();
      if (itens === 0) {
        trocar(lista, h('p', { class: 'vazio-gaveta' }, 'Seu pedido está vazio. Escolha algo no cardápio.'));
        enviar.disabled = true;
        return;
      }
      enviar.disabled = enviando;
      trocar(lista, 
        h('ul', { class: 'resumo-itens' },
          [...carrinho].map(([id, q]) => {
            const item = cardapio.porId.get(id);
            return h('li', null,
              h('div', { class: 'resumo-info' },
                h('span', { class: 'resumo-nome' }, item.nome),
                h('span', { class: 'resumo-sub' }, `${moeda(item.preco)} cada · ${moeda(item.preco * q)}`)),
              controleQuantidade(item, 'g').el);
          })),
        h('p', { class: 'total' }, h('span', null, 'Total'), h('strong', null, moeda(total))));
    }

    function erroGuardaSol(texto) {
      campoGs.setAttribute('aria-invalid', 'true');
      erroGs.textContent = texto;
      campoGs.focus();
    }

    async function enviarPedido(forcar) {
      if (enviando) return;
      const gs = campoGs.value.trim();
      if (!/^\d{1,4}$/.test(gs) || Number(gs) === 0) {
        erroGuardaSol('Informe o número do seu guarda-sol para sabermos onde entregar');
        return;
      }
      if (carrinho.size === 0) return;

      enviando = true;
      enviar.disabled = true;
      enviar.textContent = 'Enviando…';
      trocar(mensagem);
      const nome = campoNome.value.trim();
      const r = await criarPedido({
        itens: [...carrinho].map(([id, quantidade]) => ({ id, quantidade })),
        guardaSol: gs,
        nomeCliente: nome || null,
        forcar,
      });
      enviando = false;
      enviar.textContent = 'Enviar pedido';
      enviar.disabled = carrinho.size === 0;
      if (!fecharGaveta) return; // gaveta fechada enquanto enviava

      if (r.status === 201) {
        memoria.gravar('guardaSol', gs);
        memoria.gravar('nomeCliente', nome);
        memoria.gravar('ultimoPedido', r.body.numero);
        carrinho.clear();
        salvarCarrinho();
        fecharGaveta({ devolverFoco: false });
        navegar(`/pedido/${r.body.numero}?novo=1`);
        return;
      }
      if (r.status === 409 && r.body.codigo === 'duplicado') {
        const n = r.body.pedidoExistente;
        const quando = r.body.haMinutos < 1 ? 'há menos de 1 min' : `há ${r.body.haMinutos} min`;
        const outro = h('button', { type: 'button', class: 'btn btn-primario', onclick: () => enviarPedido(true) }, 'Enviar outro');
        trocar(mensagem, 
          h('div', { class: 'caixa-alerta' },
            h('p', null, `O guarda-sol ${r.body.guardaSol} já fez o pedido #${n} ${quando}. Enviar outro mesmo assim?`),
            h('div', { class: 'acoes' },
              outro,
              h('button', { type: 'button', class: 'btn btn-secundario', onclick: () => { fecharGaveta({ devolverFoco: false }); navegar(`/pedido/${n}`); } }, `Ver pedido #${n}`))));
        outro.focus();
        return;
      }
      if (r.status === 400 && r.body.campo === 'guardaSol') {
        erroGuardaSol(r.body.erro);
        return;
      }
      const motivo = r.status === 0 ? r.body.erro : (r.body?.erro ?? 'Algo deu errado.');
      trocar(mensagem, 
        h('div', { class: 'caixa-erro', role: 'alert' },
          h('p', null, `${motivo} Seu pedido ainda NÃO foi enviado. Tente de novo.`)));
    }
  }

  return () => {
    vivo = false;
    fecharGaveta?.({ devolverFoco: false });
    document.body.classList.remove('com-barra');
  };
}
