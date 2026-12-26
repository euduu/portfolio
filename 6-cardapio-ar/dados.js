// OS PRATOS. Para mudar nome, preço ou texto, é aqui. O 3D de cada um é modelos/<id>.glb.
// credito: {autor, licenca, link} dos modelos baixados; os copos são nossos.
(() => {
  const ITENS = [
    {id: 'tabua', secao: 'Entradas', nome: 'Tábua de queijos', preco: 96, descricao: 'Seleção da casa, mel de florada e castanhas', harmonizacao: 'Espumante brut', credito: null},
    {id: 'linguica', secao: 'Entradas', nome: 'Linguiça artesanal', preco: 58, descricao: 'Feita na casa, finalizada na brasa', harmonizacao: 'Cerveja escura', credito: null},
    {id: 'ancho', secao: 'Da brasa', nome: 'Ancho maturado', preco: 189, descricao: '400 g, 30 dias de maturação, manteiga de ervas', harmonizacao: 'Malbec', credito: null},
    {id: 'picanha', secao: 'Da brasa', nome: 'Picanha', preco: 210, descricao: 'Capa dourada e flor de sal', harmonizacao: 'Cabernet Sauvignon', credito: null},
    {id: 'costela', secao: 'Da brasa', nome: 'Costela no fogo', preco: 168, descricao: 'Horas de fogo baixo, até soltar do osso', harmonizacao: 'Syrah', credito: null},
    {id: 'bolo', secao: 'Sobremesa', nome: 'Bolo de chocolate', preco: 48, descricao: 'Chocolate intenso e cobertura cremosa', harmonizacao: 'Vinho do Porto', credito: null},
    {id: 'suco', secao: 'Bebidas', nome: 'Suco de laranja', preco: 22, descricao: 'Espremido na hora', harmonizacao: '', credito: null},
    {id: 'vinho', secao: 'Bebidas', nome: 'Taça de tinto', preco: 54, descricao: 'Rótulo escolhido pela casa', harmonizacao: '', credito: null}
  ];
  if (typeof module !== 'undefined') module.exports = ITENS; else window.ITENS = ITENS;
})();
