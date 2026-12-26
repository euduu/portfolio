// Esta é a parte mais técnica do portfólio: monta o arquivo do Excel do zero.
// Gera e lê arquivos .xlsx sem bibliotecas: um .xlsx é um ZIP com arquivos XML.
(() => {
  // Nomes e endereços fixos que o Excel exige.
  const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const COLUNAS = ['Data', 'Produto', 'Quantidade', 'Valor unitário', 'Total', 'Dia da semana', 'Mês'];
  const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const NS = 'http://schemas.openxmlformats.org';
  const REL = NS + '/officeDocument/2006/relationships';
  // Protege o texto para não quebrar o arquivo, converte datas e indica como as partes internas do arquivo se ligam.
  const esc = t => String(t).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const serial = data => Math.round((Date.parse(data) - Date.UTC(1899, 11, 30)) / 864e5);
  const relacoes = lista => `${XML}<Relationships xmlns="${NS}/package/2006/relationships">` +
    lista.map(([tipo, alvo], i) => `<Relationship Id="rId${i + 1}" Type="${REL}/${tipo}" Target="${alvo}"/>`).join('') + '</Relationships>';

  // ---------- ZIP ----------
  const TABELA_CRC = Array.from({length: 256}, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = b => { let c = 0xffffffff; for (const x of b) c = TABELA_CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function zip(arquivos) {
    const partes = [], indice = [];
    let posicao = 0;
    const bloco = (tamanho, campos) => {
      const b = new Uint8Array(tamanho), v = new DataView(b.buffer);
      for (const [em, valor, bytes] of campos) bytes === 4 ? v.setUint32(em, valor, true) : v.setUint16(em, valor, true);
      return b;
    };
    for (const [nome, texto] of arquivos) {
      const n = new TextEncoder().encode(nome), d = new TextEncoder().encode(texto), c = crc(d);
      const comum = base => [[base, 20, 2], [base + 2, 0x800, 2], [base + 8, 0x21, 2], [base + 10, c, 4], [base + 14, d.length, 4], [base + 18, d.length, 4], [base + 22, n.length, 2]];
      partes.push(bloco(30, [[0, 0x04034b50, 4], ...comum(4)]), n, d);
      indice.push(bloco(46, [[0, 0x02014b50, 4], [4, 20, 2], ...comum(6), [42, posicao, 4]]), n);
      posicao += 30 + n.length + d.length;
    }
    const tamanhoIndice = indice.reduce((s, p) => s + p.length, 0);
    const fim = bloco(22, [[0, 0x06054b50, 4], [8, arquivos.length, 2], [10, arquivos.length, 2], [12, tamanhoIndice, 4], [16, posicao, 4]]);
    const tudo = [...partes, ...indice, fim], saida = new Uint8Array(tudo.reduce((s, p) => s + p.length, 0));
    let i = 0;
    for (const p of tudo) { saida.set(p, i); i += p.length; }
    return saida;
  }

  // Cores, letras, bordas e formatos (dinheiro, data) das células.
  // ---------- Estilos (o número é o índice usado nas células) ----------
  const E = {titulo: 1, sub: 2, cabeca: 3, texto: 4, data: 5, inteiro: 6, reais: 7, mes: 8, pct: 9, rotulo: 10, kpiReais: 11, kpiInteiro: 12, secao: 13, longo: 14};
  function estilos() {
    const fonte = (tam, cor, extra = '') => `<font>${extra}<sz val="${tam}"/><color rgb="FF${cor}"/><name val="Calibri"/><family val="2"/></font>`;
    const cheio = cor => `<fill><patternFill patternType="solid"><fgColor rgb="FF${cor}"/><bgColor indexed="64"/></patternFill></fill>`;
    const linha = l => `<${l} style="thin"><color rgb="FFE3D5C8"/></${l}>`;
    const fontes = [fonte(11, '2B1D14'), fonte(20, '4A2C1D', '<b/>'), fonte(11, '7A6A5E', '<i/>'), fonte(11, 'FFFFFF', '<b/>'), fonte(11, '7A6A5E', '<b/>'), fonte(18, '4A2C1D', '<b/>'), fonte(14, '4A2C1D', '<b/>')];
    const fundos = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>', cheio('4A2C1D'), cheio('F6EDE3')];
    const bordas = ['<border><left/><right/><top/><bottom/><diagonal/></border>', `<border>${linha('left')}${linha('right')}${linha('top')}${linha('bottom')}<diagonal/></border>`];
    const x = (num, f, fundo, borda, alinhar = 'vertical="center"') =>
      `<xf numFmtId="${num}" fontId="${f}" fillId="${fundo}" borderId="${borda}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment ${alinhar}/></xf>`;
    const celulas = [x(0, 0, 0, 0), x(0, 1, 0, 0), x(0, 2, 0, 0), x(0, 3, 2, 1, 'horizontal="center" vertical="center"'), x(0, 0, 0, 1), x(14, 0, 0, 1),
      x(3, 0, 0, 1), x(164, 0, 0, 1), x(165, 0, 0, 1, 'horizontal="left" vertical="center"'), x(10, 0, 0, 1), x(0, 4, 3, 1, 'horizontal="center" vertical="center"'),
      x(164, 5, 3, 1, 'horizontal="center" vertical="center"'), x(3, 5, 3, 1, 'horizontal="center" vertical="center"'), x(0, 6, 0, 0), x(0, 0, 0, 1, 'vertical="top" wrapText="1"')];
    return `${XML}<styleSheet xmlns="${NS}/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;R$&quot;\\ #,##0.00"/><numFmt numFmtId="165" formatCode="mmm/yyyy"/></numFmts>` +
      `<fonts count="${fontes.length}">${fontes.join('')}</fonts><fills count="${fundos.length}">${fundos.join('')}</fills><borders count="2">${bordas.join('')}</borders>` +
      `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${celulas.length}">${celulas.join('')}</cellXfs>` +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  }

  // ---------- Planilhas ----------
  // célula: texto, número, ou {f: fórmula, v: valor já calculado}; sempre acompanhada do estilo
  function celula(ref, [valor, estilo]) {
    const s = estilo ? ` s="${estilo}"` : '';
    if (valor && typeof valor === 'object')
      return typeof valor.v === 'string' ? `<c r="${ref}"${s} t="str"><f>${esc(valor.f)}</f><v>${esc(valor.v)}</v></c>` : `<c r="${ref}"${s}><f>${esc(valor.f)}</f><v>${valor.v}</v></c>`;
    if (typeof valor === 'number') return `<c r="${ref}"${s}><v>${valor}</v></c>`;
    return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${esc(valor)}</t></is></c>`;
  }
  // Monta uma aba da planilha.
  function folha({linhas, larguras, alturas = {}, fixar, depois = '', paisagem = true}) {
    const dados = linhas.map((l, i) => l ? `<row r="${i + 1}"${alturas[i + 1] ? ` ht="${alturas[i + 1]}" customHeight="1"` : ''}>${l.map((c, j) => c ? celula(String.fromCharCode(65 + j) + (i + 1), c) : '').join('')}</row>` : '').join('');
    const painel = fixar ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' : '';
    const [antes, fim] = depois.split('|');
    return `${XML}<worksheet xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${REL}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>` +
      `<sheetViews><sheetView workbookViewId="0" showGridLines="${fixar ? 1 : 0}">${painel}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18" customHeight="1"/>` +
      `<cols>${larguras.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${dados}</sheetData>${antes || ''}` +
      `<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="${paisagem ? 'landscape' : 'portrait'}" fitToHeight="0"/>${fim || ''}</worksheet>`;
  }

  // Monta o gráfico "Vendas por mês" dentro do Excel.
  function grafico(ultimaLinha, primeira, meses) {
    const pontos = f => `<c:ptCount val="${meses.length}"/>` + meses.map((m, i) => `<c:pt idx="${i}"><c:v>${f(m)}</c:v></c:pt>`).join('');
    const texto = t => `<c:tx><c:rich><a:bodyPr/><a:p><a:pPr><a:defRPr sz="1300" b="1"/></a:pPr><a:r><a:rPr lang="pt-BR" sz="1300" b="1"/><a:t>${t}</a:t></a:r></a:p></c:rich></c:tx>`;
    const eixo = (tag, id, outro, pos, extra) => `<c:${tag}><c:axId val="${id}"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="${pos}"/>${extra}<c:crossAx val="${outro}"/></c:${tag}>`;
    return `${XML}<c:chartSpace xmlns:c="${NS}/drawingml/2006/chart" xmlns:a="${NS}/drawingml/2006/main" xmlns:r="${REL}"><c:roundedCorners val="0"/><c:chart><c:title>${texto('Vendas por mês')}<c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>` +
      '<c:barChart><c:barDir val="col"/><c:grouping val="clustered"/><c:varyColors val="0"/><c:ser><c:idx val="0"/><c:order val="0"/><c:spPr><a:solidFill><a:srgbClr val="C98500"/></a:solidFill></c:spPr><c:invertIfNegative val="0"/>' +
      `<c:cat><c:numRef><c:f>Resumo!$A$${primeira}:$A$${ultimaLinha}</c:f><c:numCache><c:formatCode>mmm/yyyy</c:formatCode>${pontos(m => serial(m[0] + '-01'))}</c:numCache></c:numRef></c:cat>` +
      `<c:val><c:numRef><c:f>Resumo!$C$${primeira}:$C$${ultimaLinha}</c:f><c:numCache><c:formatCode>General</c:formatCode>${pontos(m => m[2] / 100)}</c:numCache></c:numRef></c:val></c:ser>` +
      '<c:gapWidth val="60"/><c:axId val="1"/><c:axId val="2"/></c:barChart>' +
      `<c:dateAx><c:axId val="1"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/><c:numFmt formatCode="mmm/yy" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="2"/><c:crosses val="autoZero"/><c:auto val="0"/><c:lblOffset val="100"/><c:baseTimeUnit val="months"/></c:dateAx>` +
      eixo('valAx', 2, 1, 'l', '<c:majorGridlines><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="E3D5C8"/></a:solidFill></a:ln></c:spPr></c:majorGridlines><c:numFmt formatCode="&quot;R$&quot;\\ #,##0" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>') +
      '</c:plotArea><c:plotVisOnly val="1"/></c:chart></c:chartSpace>';
  }

  // Monta o relatório completo: abas Resumo, Vendas e Como usar.
  function gerarXLSX({vendas, periodo}) {
    const reais = c => c / 100;
    const soma = lista => lista.reduce((s, v) => s + v.total, 0);
    const agrupar = chave => { const g = new Map(); for (const v of vendas) g.set(chave(v), [...(g.get(chave(v)) || []), v]); return g; };
    const diaDe = v => new Date(v.data + 'T00:00:00Z').getUTCDay();
    const ordenadas = [...vendas].sort((a, b) => a.data.localeCompare(b.data));
    const total = soma(vendas), itens = vendas.reduce((s, v) => s + v.qtd, 0);

    // aba Vendas
    const nomesDias = DIAS.map(d => `"${d}"`).join(',');
    const linhasVendas = [COLUNAS.map(c => [c, E.cabeca]), ...ordenadas.map((v, i) => {
      const n = i + 2;
      return [[serial(v.data), E.data], [v.produto, E.texto], [v.qtd, E.inteiro], [reais(v.total / v.qtd), E.reais],
        [{f: `C${n}*D${n}`, v: reais(v.total)}, E.reais], [{f: `CHOOSE(WEEKDAY(A${n}),${nomesDias})`, v: DIAS[diaDe(v)]}, E.texto],
        [{f: `DATE(YEAR(A${n}),MONTH(A${n}),1)`, v: serial(v.data.slice(0, 7) + '-01')}, E.mes]];
    })];
    const ref = `A1:G${linhasVendas.length}`;
    const daLinha = c => `Vendas[[#This Row],[${c}]]`;
    const calculadas = {Total: `${daLinha('Quantidade')}*${daLinha('Valor unitário')}`, 'Dia da semana': `CHOOSE(WEEKDAY(${daLinha('Data')}),${nomesDias})`, 'Mês': `DATE(YEAR(${daLinha('Data')}),MONTH(${daLinha('Data')}),1)`};
    const tabela = `${XML}<table xmlns="${NS}/spreadsheetml/2006/main" id="1" name="Vendas" displayName="Vendas" ref="${ref}" totalsRowShown="0"><autoFilter ref="${ref}"/><tableColumns count="${COLUNAS.length}">` +
      COLUNAS.map((c, i) => `<tableColumn id="${i + 1}" name="${c}">${calculadas[c] ? `<calculatedColumnFormula>${esc(calculadas[c])}</calculatedColumnFormula>` : ''}</tableColumn>`).join('') +
      '</tableColumns><tableStyleInfo name="TableStyleLight10" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>';

    // aba Resumo
    const r = [];
    const datas = ordenadas.map(v => v.data.split('-').reverse().join('/'));
    r[0] = [['Café Aurora: relatório de vendas', E.titulo]];
    r[1] = [[`De ${datas[0]} a ${datas.at(-1)} · Filtro: ${periodo} · Dados de demonstração`, E.sub]];
    r[3] = ['Total vendido', 'Vendas', 'Itens vendidos', 'Média por venda'].map(t => [t, E.rotulo]);
    r[4] = [[{f: 'SUM(Vendas!E:E)', v: reais(total)}, E.kpiReais], [{f: 'COUNT(Vendas!A:A)', v: vendas.length}, E.kpiInteiro],
      [{f: 'SUM(Vendas!C:C)', v: itens}, E.kpiInteiro], [{f: 'IF(B5=0,0,A5/B5)', v: reais(total) / vendas.length}, E.kpiReais]];
    const secao = (titulo, cabecas) => { r[r.length + 1] = [[titulo, E.secao]]; r[r.length] = cabecas.map(c => [c, E.cabeca]); return r.length + 1; };

    const produtos = [...agrupar(v => v.produto)].sort((a, b) => soma(b[1]) - soma(a[1]));
    const p1 = secao('Por produto (do que mais vende ao que menos vende)', ['Produto', 'Itens', 'Total', '% do total']);
    for (const [nome, l] of produtos) {
      const n = r.length + 1;
      r.push([[nome, E.texto], [{f: `SUMIFS(Vendas!$C:$C,Vendas!$B:$B,A${n})`, v: l.reduce((s, v) => s + v.qtd, 0)}, E.inteiro],
        [{f: `SUMIFS(Vendas!$E:$E,Vendas!$B:$B,A${n})`, v: reais(soma(l))}, E.reais], [{f: `IF($A$5=0,0,C${n}/$A$5)`, v: soma(l) / total}, E.pct]]);
    }
    const p2 = r.length;
    const meses = [...agrupar(v => v.data.slice(0, 7))].sort((a, b) => a[0].localeCompare(b[0])).map(([m, l]) => [m, l.length, soma(l)]);
    const m1 = secao('Por mês', ['Mês', 'Vendas', 'Total']);
    for (const [mes, qtd, valor] of meses) {
      const n = r.length + 1;
      r.push([[serial(mes + '-01'), E.mes], [{f: `COUNTIFS(Vendas!$G:$G,A${n})`, v: qtd}, E.inteiro], [{f: `SUMIFS(Vendas!$E:$E,Vendas!$G:$G,A${n})`, v: reais(valor)}, E.reais]]);
    }
    const m2 = r.length;
    const semana = agrupar(diaDe);
    const s1 = secao('Por dia da semana', ['Dia', 'Vendas', 'Total']);
    for (const d of [1, 2, 3, 4, 5, 6, 0]) {
      const n = r.length + 1, l = semana.get(d) || [];
      r.push([[DIAS[d], E.texto], [{f: `COUNTIFS(Vendas!$F:$F,A${n})`, v: l.length}, E.inteiro], [{f: `SUMIFS(Vendas!$E:$E,Vendas!$F:$F,A${n})`, v: reais(soma(l))}, E.reais]]);
    }
    const s2 = r.length;
    const barra = (de, ate, i) => `<conditionalFormatting sqref="C${de}:C${ate}"><cfRule type="dataBar" priority="${i}"><dataBar minLength="0" maxLength="90"><cfvo type="num" val="0"/><cfvo type="max"/><color rgb="FFE8B04B"/></dataBar></cfRule></conditionalFormatting>`;

    // aba Como usar
    const ajuda = [['Aba ou coluna', 'O que é'],
      ['Aba Resumo', 'Os totais, o ranking de produtos, as vendas por mês e por dia da semana. Tudo é calculado a partir da aba Vendas.'],
      ['Aba Vendas', 'Uma linha para cada venda. Use as setas do cabeçalho para filtrar ou ordenar.'],
      ['Data', 'Dia da venda, no formato dia/mês/ano.'], ['Produto', 'Nome do que foi vendido. Escreva sempre do mesmo jeito.'],
      ['Quantidade', 'Número inteiro de unidades.'], ['Valor unitário', 'Preço de uma unidade, em reais.'],
      ['Total, Dia da semana e Mês', 'Calculados sozinhos. Não precisa digitar.'],
      ['Para lançar uma venda', 'Escreva na primeira linha vazia logo abaixo da tabela, na aba Vendas: ela cresce sozinha.'],
      ['Produto ou mês novo', 'No Resumo, acrescente uma linha na tabela e copie as fórmulas da linha de cima. No painel isso é automático.'],
      ['Ver no painel', 'Salve o arquivo e use o botão "Abrir minha planilha" na página do painel.']];
    const linhasAjuda = [[['Como usar esta planilha', E.titulo]], undefined, ...ajuda.map(([a, b], i) => i ? [[a, E.longo], [b, E.longo]] : [[a, E.cabeca], [b, E.cabeca]])];

    const tipo = (parte, t) => `<Override PartName="/${parte}" ContentType="application/vnd.openxmlformats-officedocument.${t}+xml"/>`;
    const abas = ['Resumo', 'Vendas', 'Como usar'];
    // Junta todas as peças em um único arquivo .xlsx.
    return zip([
      ['[Content_Types].xml', `${XML}<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>` +
        tipo('xl/workbook.xml', 'spreadsheetml.sheet.main') + tipo('xl/styles.xml', 'spreadsheetml.styles') + abas.map((_, i) => tipo(`xl/worksheets/sheet${i + 1}.xml`, 'spreadsheetml.worksheet')).join('') +
        tipo('xl/tables/table1.xml', 'spreadsheetml.table') + tipo('xl/drawings/drawing1.xml', 'drawing') + tipo('xl/charts/chart1.xml', 'drawingml.chart') + '</Types>'],
      ['_rels/.rels', relacoes([['officeDocument', 'xl/workbook.xml']])],
      ['xl/workbook.xml', `${XML}<workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${REL}"><bookViews><workbookView/></bookViews><sheets>${abas.map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><calcPr fullCalcOnLoad="1"/></workbook>`],
      ['xl/_rels/workbook.xml.rels', relacoes([...abas.map((_, i) => ['worksheet', `worksheets/sheet${i + 1}.xml`]), ['styles', 'styles.xml']])],
      ['xl/styles.xml', estilos()],
      ['xl/worksheets/sheet1.xml', folha({linhas: r, larguras: [24, 17, 19, 19, 3], alturas: {1: 32, 4: 20, 5: 34}, paisagem: true,
        depois: `<mergeCells count="2"><mergeCell ref="A1:D1"/><mergeCell ref="A2:D2"/></mergeCells>${barra(p1, p2, 1)}${barra(m1, m2, 2)}${barra(s1, s2, 3)}|<drawing r:id="rId1"/>`})],
      ['xl/worksheets/sheet2.xml', folha({linhas: linhasVendas, larguras: [14, 24, 14, 17, 15, 17, 12], fixar: true, paisagem: false, depois: '|<tableParts count="1"><tablePart r:id="rId1"/></tableParts>'})],
      ['xl/worksheets/sheet3.xml', folha({linhas: linhasAjuda, larguras: [28, 90], alturas: Object.fromEntries([1, ...ajuda.map((_, i) => i + 3)].map(n => [n, n === 3 ? 22 : 34]))})],
      ['xl/worksheets/_rels/sheet1.xml.rels', relacoes([['drawing', '../drawings/drawing1.xml']])],
      ['xl/worksheets/_rels/sheet2.xml.rels', relacoes([['table', '../tables/table1.xml']])],
      ['xl/tables/table1.xml', tabela],
      ['xl/drawings/drawing1.xml', `${XML}<xdr:wsDr xmlns:xdr="${NS}/drawingml/2006/spreadsheetDrawing" xmlns:a="${NS}/drawingml/2006/main" xmlns:r="${REL}" xmlns:c="${NS}/drawingml/2006/chart"><xdr:twoCellAnchor>` +
        '<xdr:from><xdr:col>5</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>3</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>14</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>20</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>' +
        '<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="2" name="Vendas por mês"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm>' +
        `<a:graphic><a:graphicData uri="${NS}/drawingml/2006/chart"><c:chart r:id="rId1"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor></xdr:wsDr>`],
      ['xl/drawings/_rels/drawing1.xml.rels', relacoes([['chart', '../charts/chart1.xml']])],
      ['xl/charts/chart1.xml', grafico(m2, m1, meses)]]);
  }

  // ---------- Leitura: devolve a aba "Vendas" como CSV para o painel ----------
  async function abrirZip(buffer) {
    const b = new Uint8Array(buffer), v = new DataView(buffer);
    let fim = b.length - 22;
    while (fim >= 0 && v.getUint32(fim, true) !== 0x06054b50) fim--;
    if (fim < 0) throw new Error('Este arquivo não é uma planilha do Excel válida.');
    const entradas = new Map();
    for (let p = v.getUint32(fim + 16, true), i = 0; i < v.getUint16(fim + 10, true); i++) {
      const n = v.getUint16(p + 28, true), local = v.getUint32(p + 42, true);
      const inicio = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
      entradas.set(new TextDecoder().decode(b.subarray(p + 46, p + 46 + n)), [v.getUint16(p + 10, true), b.subarray(inicio, inicio + v.getUint32(p + 20, true))]);
      p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return async nome => {
      const e = entradas.get(nome);
      if (!e) return '';
      if (e[0] === 0) return new TextDecoder().decode(e[1]);
      return new Response(new Blob([e[1]]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    };
  }
  const solto = t => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&amp;/g, '&');
  const textos = xml => solto([...xml.matchAll(/<t(?:\s[^>]*)?>([^<]*)<\/t>/g)].map(m => m[1]).join(''));
  const atributo = (tag, nome) => (tag.match(new RegExp(`\\s${nome}="([^"]*)"`)) || [])[1];

  // Lê um Excel aberto pelo usuário e transforma em texto que o painel entende.
  async function lerXLSX(buffer) {
    const ler = await abrirZip(buffer);
    const abas = (await ler('xl/workbook.xml')).match(/<sheet\s[^>]*>/g) || [];
    const aba = abas.find(a => atributo(a, 'name') === 'Vendas') || abas[0];
    const rels = (await ler('xl/_rels/workbook.xml.rels')).match(/<Relationship\s[^>]*>/g) || [];
    const rel = aba && rels.find(r => atributo(r, 'Id') === atributo(aba, 'r:id'));
    if (!rel) throw new Error('Este arquivo não é uma planilha do Excel válida.');
    const alvo = atributo(rel, 'Target');
    const xml = await ler(alvo.startsWith('/') ? alvo.slice(1) : 'xl/' + alvo);
    const comuns = [...(await ler('xl/sharedStrings.xml')).matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => textos(m[1]));

    let colunaData = 0;
    return [...xml.matchAll(/<row[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)].map((linha, n) => {
      const campos = [];
      for (const [, atributos, corpo = ''] of (linha[1] || '').matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const tag = ' ' + atributos, letras = atributo(tag, 'r').match(/[A-Z]+/)[0];
        const coluna = [...letras].reduce((s, l) => s * 26 + l.charCodeAt(0) - 64, 0) - 1;
        const tipo = atributo(tag, 't'), valor = (corpo.match(/<v>([^<]*)<\/v>/) || [])[1];
        let texto = tipo === 's' ? comuns[valor] : tipo === 'inlineStr' ? textos(corpo) : solto(valor || '');
        if (n && !tipo && valor !== undefined) { // número: data ou dinheiro
          const x = Number(valor);
          texto = coluna === colunaData ? new Date(Date.UTC(1899, 11, 30) + Math.floor(x) * 864e5).toISOString().slice(0, 10).split('-').reverse().join('/')
            : Number.isInteger(x) ? String(x) : x.toFixed(2).replace('.', ',');
        }
        campos[coluna] = String(texto ?? '').replace(/[;\r\n]+/g, ' ');
      }
      if (!n) colunaData = Math.max(0, campos.findIndex(c => c && c.toLowerCase().startsWith('data')));
      return Array.from(campos, c => c || '').join(';');
    }).filter(l => l.replace(/;/g, '').trim()).join('\n');
  }

  const P = {gerarXLSX, lerXLSX};
  if (typeof module !== 'undefined') module.exports = P; else window.Planilha = P;
})();
