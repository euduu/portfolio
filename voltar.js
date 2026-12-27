// COMO LER: as linhas que começam com // são explicações para você. O computador ignora.
// Barra "Voltar aos projetos" no topo de cada demonstração. O montar_site.py coloca este arquivo nas páginas.
// Tudo fica dentro deste bloco para não misturar com o código de cada projeto.
(() => {
  // dentro da moldura da vitrine não precisa; ?limpo é usado para gerar as imagens do perfil
  // Se a página está aparecendo dentro da vitrine, não coloca a barra.
  if (window.top !== window || /[?&]limpo/.test(location.search)) return;
  // De qual pasta é cada projeto, para o botão voltar na parte certa da página inicial.
  const secoes = {'1-gastos': 'gastos', '2-barbearia': 'barbearia', '3-agendamento': 'agenda', '4-cardapio': 'cardapio', '5-painel-vendas': 'painel', '6-cardapio-ar': 'casanorte'};
  const pasta = location.pathname.split('/').find(p => secoes[p]);
  // [fundo da barra, fundo do botão, texto do botão]: as cores que cada projeto já define
  // Cores da barra em cada projeto, para combinar com o site.
  const cores = {
    '1-gastos': ['var(--solido)', 'var(--s1)', '#fff'], // acompanha o tema claro ou escuro
    '2-barbearia': ['var(--noite)', 'var(--latao)', 'var(--noite)'], '3-agendamento': ['var(--noite)', 'var(--latao)', 'var(--noite)'],
    '4-cardapio': ['var(--tomate)', 'var(--mostarda)', 'var(--molho)'], '5-painel-vendas': ['var(--fundo)', 'var(--serie)', 'var(--fundo)'],
    '6-cardapio-ar': ['var(--fundo)', 'var(--ouro)', 'var(--fundo)']};
  const [fundo, botao, texto] = cores[pasta] || ['#222', '#eee', '#111'];
  // O visual da barra: tamanho, posição e formato do botão.
  const estilo = document.createElement('style');
  // os ajustes abaixo descem o que já ficava preso no topo de cada projeto
  estilo.textContent = `
    .voltar{position:sticky;top:0;z-index:50;display:flex;align-items:center;height:44px;padding:0 14px;background:${fundo};font:700 15px/1 "Segoe UI",system-ui,sans-serif}
    .voltar a{display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 14px;border-radius:20px;background:${botao};color:${texto};text-decoration:none}
    .voltar a:focus-visible{outline:3px solid #6fb1ff;outline-offset:2px}
    body>nav{top:44px!important}
    @media(min-width:861px){main>aside#pedido{top:120px;max-height:calc(100vh - 136px)}}
    #pedido{scroll-margin-top:128px!important}
    ${pasta === '4-cardapio' ? '#cardapio section{scroll-margin-top:108px!important}' : ''}
    .lateral{top:44px!important}`;
  // Cria a barra e o botão, e coloca no topo da página.
  const barra = document.createElement('div'), link = document.createElement('a');
  barra.className = 'voltar';
  link.href = '../index.html' + (pasta ? '#' + secoes[pasta] : '');
  link.textContent = '← Voltar aos projetos';
  barra.append(link);
  document.head.append(estilo);
  document.body.prepend(barra);
})();
