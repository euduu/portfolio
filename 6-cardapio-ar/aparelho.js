// QUAL APARELHO está aberto, e se o navegador dele consegue abrir a câmera.
(() => {
  // ua: navigator.userAgent; toques: navigator.maxTouchPoints; quickLook: se o navegador aceita o AR do iPhone.
  function aparelho(ua, toques, quickLook) {
    // O iPad se apresenta como Mac; a diferença é a tela de toque.
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && toques > 1)) {
      // Chrome, Edge, Firefox e o app do Google abrem a câmera mesmo sem avisar que aceitam.
      const camera = quickLook || /CriOS|EdgiOS|FxiOS|GSA|DuckDuckGo/.test(ua);
      return {sistema: 'iphone', camera, aviso: camera ? 'Versão para iPhone: toque em um prato e veja na sua mesa.'
        : 'Neste navegador a câmera não abre. Copie o link e abra no Safari.'};
    }
    if (/Android/.test(ua)) return {sistema: 'android', camera: true, aviso: 'Versão para Android: toque em um prato e veja na sua mesa.'};
    return {sistema: 'outro', camera: false, aviso: 'Para ver o prato na mesa, abra este link no celular.'};
  }
  if (typeof module !== 'undefined') module.exports = aparelho; else window.aparelho = aparelho;
})();
