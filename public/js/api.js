// Cliente da API. Todas as telas falam com o servidor só por aqui.
// Cada chamada devolve { status, body, ms }; status 0 = sem conexão ou tempo esgotado.

const TEMPO_LIMITE_MS = 12_000;

export async function chamar(metodo, caminho, corpo) {
  const inicio = performance.now();
  const ms = () => Math.round(performance.now() - inicio);
  let resposta;
  try {
    resposta = await fetch(caminho, {
      method: metodo,
      headers: corpo ? { 'Content-Type': 'application/json' } : undefined,
      body: corpo ? JSON.stringify(corpo) : undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    });
  } catch (e) {
    const lento = e?.name === 'TimeoutError';
    return {
      status: 0,
      body: { erro: lento ? 'A conexão está muito lenta.' : 'Sem conexão com a internet.' },
      ms: ms(),
    };
  }
  let body;
  try { body = await resposta.json(); } catch { body = { erro: 'Resposta inválida do servidor' }; }
  return { status: resposta.status, body, ms: ms() };
}

/** GET /api/pedido/:numero → 200 com o pedido, 404 se não existe, 400 se o número é inválido */
export const getPedido = (numero) => chamar('GET', `/api/pedido/${encodeURIComponent(String(numero).trim())}`);
export const getCardapio = () => chamar('GET', '/api/cardapio');
export const listarPedidos = () => chamar('GET', '/api/pedidos');
export const criarPedido = (dados) => chamar('POST', '/api/pedidos', dados);
export const mudarStatus = (numero, status) => chamar('POST', `/api/pedido/${numero}/status`, { status });
export const cancelarPedido = (numero) => chamar('POST', `/api/pedido/${numero}/cancelar`);
export const restaurarExemplos = () => chamar('POST', '/api/restaurar');
