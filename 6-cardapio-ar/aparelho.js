// QUAL APARELHO está aberto, e se o navegador dele consegue abrir a câmera.
(() => {
  // ua: navigator.userAgent; toques: navigator.maxTouchPoints; quickLook: se o navegador aceita o AR do iPhone.
  function aparelho(ua, toques, quickLook) {
    // O iPad se apresenta como Mac; a diferença é a tela de toque.
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && toques > 1)) {
      // Chrome, Edge, Firefox e DuckDuckGo abrem a câmera mesmo sem avisar que aceitam.
      const camera = quickLook || /CriOS|EdgiOS|FxiOS|DuckDuckGo/.test(ua);
      return {sistema: 'iphone', camera, aviso: camera ? 'Versão para iPhone: toque em "Ver na sua mesa".'
        : 'Neste navegador a câmera não abre. Copie o link e abra no Safari.'};
    }
    if (/Android/.test(ua)) {
      const camera = !/Firefox/.test(ua);
      return {sistema: 'android', camera, aviso: camera ? 'Versão para Android: toque em "Ver na sua mesa".'
        : 'Neste navegador a câmera não abre. Copie o link e abra no Chrome.'};
    }
    return {sistema: 'outro', camera: false, aviso: 'Para ver o prato na mesa, abra este link no celular.'};
  }
  if (typeof module !== 'undefined') module.exports = aparelho; else window.aparelho = aparelho;
})();
