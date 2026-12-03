// Cardápio da Barraca do Sol. Para mudar preço, nome ou incluir item, edite só este arquivo
// e reinicie o servidor. O preço cobrado é sempre o daqui: o servidor ignora preço enviado pelo celular.

export const CATEGORIAS = Object.freeze([
  {
    id: 'bebidas',
    nome: 'Bebidas',
    itens: [
      { id: 'agua-coco', nome: 'Água de coco', descricao: 'Coco gelado, servido na fruta', preco: 10, emoji: '🥥' },
      { id: 'agua-mineral', nome: 'Água mineral', descricao: 'Garrafa 500 ml, sem gás', preco: 5, emoji: '💧' },
      { id: 'refrigerante', nome: 'Refrigerante lata', descricao: 'Coca, Guaraná ou Sprite', preco: 7, emoji: '🥤' },
      { id: 'cerveja', nome: 'Cerveja long neck', descricao: 'Bem gelada', preco: 12, emoji: '🍺' },
      { id: 'caipirinha', nome: 'Caipirinha', descricao: 'Limão, cachaça e gelo', preco: 22, emoji: '🍹' },
    ],
  },
  {
    id: 'petiscos',
    nome: 'Petiscos',
    itens: [
      { id: 'queijo-coalho', nome: 'Queijo coalho', descricao: 'Espeto na brasa com orégano', preco: 15, emoji: '🧀' },
      { id: 'pastel-camarao', nome: 'Pastel de camarão', descricao: 'Unidade, massa crocante', preco: 14, emoji: '🥟' },
      { id: 'batata-frita', nome: 'Batata frita', descricao: 'Porção para 2 pessoas', preco: 30, emoji: '🍟' },
      { id: 'isca-peixe', nome: 'Isca de peixe', descricao: 'Porção com limão e molho', preco: 45, emoji: '🐟' },
    ],
  },
  {
    id: 'refeicoes',
    nome: 'Refeições',
    itens: [
      { id: 'peixe-frito', nome: 'Peixe frito com arroz', descricao: 'Prato individual com salada', preco: 48, emoji: '🍽️' },
      { id: 'moqueca', nome: 'Moqueca de camarão', descricao: 'Prato individual com arroz', preco: 62, emoji: '🍲' },
    ],
  },
]);

const POR_ID = new Map(CATEGORIAS.flatMap((c) => c.itens.map((i) => [i.id, i])));

export function buscarItem(id) {
  return POR_ID.get(id) ?? null;
}
