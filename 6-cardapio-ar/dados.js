// OS PRATOS. Para mudar nome, preço ou texto, é aqui. O 3D de cada um é modelos/<id>.glb.
// credito: {autor, licenca, link} dos modelos baixados; os copos são nossos.
(() => {
  const ITENS = [
    {id: 'ancho', secao: 'Da brasa', nome: 'Bisteca à fiorentina', preco: 189, descricao: 'Na brasa, servida fatiada no osso', harmonizacao: 'Malbec', credito: {autor: "Shahriar Shahrabi", licenca: 'CC BY 4.0 (tamanho ajustado)', link: "https://sketchfab.com/3d-models/none-969285ae788c41cd914387cecf088708"}},
    {id: 'picanha', secao: 'Da brasa', nome: 'Picanha', preco: 210, descricao: 'Fatiada na chapa, ao ponto', harmonizacao: 'Cabernet Sauvignon', credito: {autor: "ceroeurosproducciones", licenca: 'CC BY 4.0 (tamanho ajustado)', link: "https://sketchfab.com/3d-models/none-ebceabd3e6c94e28a8e9e8a7af839298"}},
    {id: 'costela', secao: 'Da brasa', nome: 'Costela braseada', preco: 168, descricao: 'Cozida lentamente, com purê e folhas refogadas', harmonizacao: 'Syrah', credito: {autor: "BrandXR", licenca: 'CC BY 4.0 (tamanho ajustado)', link: "https://sketchfab.com/3d-models/none-4d19b5aeb945402cb8c61ec50fff60c6"}},
    {id: 'burger', secao: 'Lanches', nome: 'Hambúrguer da casa', preco: 72, descricao: 'No pão dourado, com alface e fritas na tábua', harmonizacao: '', credito: {autor: "Keith Ito", licenca: 'CC BY 4.0 (tamanho ajustado)', link: "https://sketchfab.com/3d-models/none-0d339a3a91304192b4fc8d61ebd48bb1"}},
    {id: 'frango', secao: 'Lanches', nome: 'Sanduíche de frango crocante', preco: 64, descricao: 'Frango empanado, tomate, picles e batatas', harmonizacao: '', credito: {autor: "Spenser C Dickerson", licenca: 'CC BY 4.0 (tamanho ajustado)', link: "https://sketchfab.com/3d-models/none-206269c3186c48ababd247d017a9fca6"}},
    {id: 'suco', secao: 'Bebidas', nome: 'Suco de laranja', preco: 22, descricao: 'Espremido na hora', harmonizacao: '', credito: null},
    {id: 'jarra', secao: 'Bebidas', nome: 'Jarra de suco de laranja', preco: 48, descricao: 'Um litro, para a mesa', harmonizacao: '', credito: null}
  ];
  if (typeof module !== 'undefined') module.exports = ITENS; else window.ITENS = ITENS;
})();
