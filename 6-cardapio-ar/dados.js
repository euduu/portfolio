// OS PRATOS. Para mudar nome, preço ou texto, é aqui. O 3D de cada um é modelos/<id>.glb.
// credito: {autor, licenca, link} dos modelos baixados; os copos são nossos.
(() => {
  const ITENS = [
    {id: 'tabua', secao: 'Entradas', nome: 'Tábua de queijos', preco: 96, descricao: 'Queijos da casa com uvas frescas e secas', harmonizacao: 'Espumante brut', credito: {autor: "Emm", licenca: 'CC BY 4.0 (tamanho ajustado)', link: "https://sketchfab.com/3d-models/none-1eec8ed7b73b4b9f869a1eb1c743f1ce"}},
    {id: 'linguica', secao: 'Entradas', nome: 'Linguiça artesanal', preco: 58, descricao: 'Feita na casa, finalizada na brasa', harmonizacao: 'Cerveja escura', credito: null},
    {id: 'ancho', secao: 'Da brasa', nome: 'Bisteca à fiorentina', preco: 189, descricao: 'Na brasa, servida fatiada no osso', harmonizacao: 'Malbec', credito: {autor: "Shahriar Shahrabi", licenca: 'CC BY 4.0 (tamanho ajustado)', link: "https://sketchfab.com/3d-models/none-969285ae788c41cd914387cecf088708"}},
    {id: 'picanha', secao: 'Da brasa', nome: 'Picanha', preco: 210, descricao: 'Fatiada na chapa, ao ponto', harmonizacao: 'Cabernet Sauvignon', credito: {autor: "ceroeurosproducciones", licenca: 'CC BY 4.0 (tamanho ajustado)', link: "https://sketchfab.com/3d-models/none-ebceabd3e6c94e28a8e9e8a7af839298"}},
    {id: 'costela', secao: 'Da brasa', nome: 'Costela braseada', preco: 168, descricao: 'Cozida lentamente, com purê e folhas refogadas', harmonizacao: 'Syrah', credito: {autor: "BrandXR", licenca: 'CC BY 4.0 (tamanho ajustado)', link: "https://sketchfab.com/3d-models/none-4d19b5aeb945402cb8c61ec50fff60c6"}},
    {id: 'bolo', secao: 'Sobremesa', nome: 'Bolo de chocolate e morangos', preco: 48, descricao: 'Inteiro, para a mesa', harmonizacao: 'Vinho do Porto', credito: {autor: 'Poly Haven', licenca: 'CC0', link: 'https://polyhaven.com/a/strawberry_chocolate_cake'}},
    {id: 'suco', secao: 'Bebidas', nome: 'Suco de laranja', preco: 22, descricao: 'Espremido na hora', harmonizacao: '', credito: null},
    {id: 'vinho', secao: 'Bebidas', nome: 'Taça de tinto', preco: 54, descricao: 'Rótulo escolhido pela casa', harmonizacao: '', credito: null}
  ];
  if (typeof module !== 'undefined') module.exports = ITENS; else window.ITENS = ITENS;
})();
