// Utilitários das telas. Todo texto vai para a página como texto puro (nunca como HTML),
// então um nome digitado pelo cliente não consegue injetar nada na tela do garçom.

export function h(tag, props, ...filhos) {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else el.setAttribute(k, v === true ? '' : String(v));
    }
  }
  for (const f of filhos.flat(Infinity)) {
    if (f != null && f !== false) el.append(f instanceof Node ? f : String(f));
  }
  return el;
}

/** Troca o conteúdo de um elemento. Aceita listas e ignora null/false (que o DOM viraria texto). */
export function trocar(el, ...filhos) {
  el.replaceChildren(...filhos.flat(Infinity).filter((f) => f != null && f !== false));
}

const fmtMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const moeda = (valor) => fmtMoeda.format(valor);

const fmtHora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
export const hora = (iso) => fmtHora.format(new Date(iso));

export function haQuanto(minutos) {
  if (minutos < 1) return 'agora mesmo';
  if (minutos < 60) return `há ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto ? `há ${horas} h ${resto} min` : `há ${horas} h`;
}

export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

export const ROTULO_STATUS = {
  recebido: 'Recebido',
  'em preparo': 'Em preparo',
  pronto: 'Pronto',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
};
export const classeStatus = (status) => `st-${status.replace(' ', '-')}`;

export function avisar(texto, tipo = 'info', duracaoMs = 5000) {
  const caixa = document.getElementById('avisos');
  const el = h('div', { class: `aviso aviso-${tipo}` }, texto);
  caixa.append(el);
  setTimeout(() => el.remove(), duracaoMs);
}

// Guarda carrinho, guarda-sol e último pedido nesta aba (sobrevive a recarregar a página).
export const memoria = {
  ler(chave) {
    try { return JSON.parse(sessionStorage.getItem(chave)); } catch { return null; }
  },
  gravar(chave, valor) {
    try { sessionStorage.setItem(chave, JSON.stringify(valor)); } catch { /* modo privado sem espaço: segue sem guardar */ }
  },
};

// Redesenhar a tela perde o foco do teclado/leitor de tela; isto o devolve ao mesmo botão.
export function redesenharMantendoFoco(raiz, desenhar) {
  const chave = document.activeElement?.dataset?.foco;
  desenhar();
  if (chave) raiz.querySelector(`[data-foco="${CSS.escape(chave)}"]`)?.focus({ preventScroll: true });
}
