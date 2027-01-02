/* Simulador de árvore geradora mínima. Carregue comum.js antes.
 *
 *   <div class="sim" data-sim="arvore-geradora" data-etapa="kruskal" data-grafo="fibra"></div>
 *
 *   data-etapa    kruskal (com os conjuntos disjuntos) | prim
 *   data-grafo    fibra | lojas (não conexo) | sorteado (sempre conexo)
 *   data-origem   nome do vértice, só para o Prim; sem ele, o primeiro
 *   data-semente  número do sorteio, para repetir o mesmo grafo
 */
(function (global) {
  "use strict";
  const naPagina = typeof document !== "undefined";
  const S = naPagina ? global.Simulador : require("./comum.js");

  // Os códigos são os da seção 6.3 do livro.
  const CODIGOS = {
    kruskal: [
      ["def-unir", "def unir(self, u, v):"],
      ["raizes", "    a, b = sorted([self.representante(u), self.representante(v)])"],
      ["iguais", "    if a == b:"],
      ["falso", "        return False"],
      ["menor", "    if self.tamanho[a] < self.tamanho[b]:"],
      ["troca", "        a, b = b, a"],
      ["pai", "    self.pai[b] = a"],
      ["soma", "    self.tamanho[a] += self.tamanho[b]"],
      ["verdadeiro", "    return True"],
      ["nada", " "],
      ["def", "def kruskal(grafo):"],
      ["conjuntos", "    conjuntos = ConjuntosDisjuntos(grafo)"],
      ["arvore", "    arvore = []"],
      ["ordena", "    arestas = sorted(listar_arestas(grafo), key=lambda a: (a[2], a[0], a[1]))"],
      ["for", "    for u, v, peso in arestas:"],
      ["se", "        if conjuntos.unir(u, v):"],
      ["aceita", "            arvore.append((u, v, peso))"],
      ["devolve", "    return arvore"],
    ],
    prim: [
      ["def", "def prim(grafo, origem):"],
      ["ligacao", "    ligacao = {origem: 0}"],
      ["anterior", "    anterior = {origem: None}"],
      ["fechados", "    fechados = set()"],
      ["heap", "    heap = [(0, origem)]"],
      ["while", "    while heap:"],
      ["sai", "        _, u = heapq.heappop(heap)"],
      ["velha", "        if u in fechados:"],
      ["ignora", "            continue"],
      ["fecha", "        fechados.add(u)"],
      ["for", "        for v, peso in grafo[u].items():"],
      ["dentro", "            if v in fechados:"],
      ["pula", "                continue"],
      ["se", "            if v not in ligacao or peso < ligacao[v]:"],
      ["anota", "                ligacao[v] = peso"],
      ["veio", "                anterior[v] = u"],
      ["entra", "                heapq.heappush(heap, (peso, v))"],
      ["devolve", "    return ligacao, anterior"],
    ],
  };

  // A figura da abertura da seção 6.3, em outra escala.
  const FIBRA = {
    nome: "Fibra entre as lojas", dirigido: false,
    vertices: [["A", 35, 120], ["B", 130, 45], ["C", 130, 205], ["D", 265, 45], ["E", 265, 205], ["F", 365, 120], ["G", 430, 205]],
    arestas: [["A", "B", 5], ["A", "C", 4], ["B", "C", 2], ["B", "D", 9], ["C", "D", 8], ["C", "E", 7],
      ["D", "E", 3], ["D", "F", 5], ["E", "F", 7], ["E", "G", 8], ["F", "G", 10]],
  };
  const NOMES = { fibra: FIBRA.nome, lojas: S.GRAFOS.lojas.nome, sorteado: "Sorteado" };

  /* ===== 1. Os algoritmos, quadro a quadro ===== */

  const lista = (quais) => (quais.length > 1 ? `${quais.slice(0, -1).join(", ")} e ${quais.at(-1)}` : quais[0] || "");
  const nomeDe = ([u, v]) => (u < v ? `${u}–${v}` : `${v}–${u}`);
  const somaDe = (arestas) => arestas.reduce((soma, a) => soma + a[2], 0);
  const antes = (a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0);
  const emOrdem = (grafo) => [...grafo.arestas].sort((a, b) => antes([a[2], a[0] + a[1]], [b[2], b[0] + b[1]]));

  // Como no livro: união por tamanho e, no empate, fica o nome menor.
  function criarConjuntos(nomes) {
    const pai = new Map(nomes.map((v) => [v, null]));
    const tamanho = new Map(nomes.map((v) => [v, 1]));
    const representante = (v) => { while (pai.get(v) !== null) v = pai.get(v); return v; };
    // Devolve null, se já estavam juntos, ou { fica, sai }, os dois representantes.
    function unir(u, v) {
      let [a, b] = [representante(u), representante(v)].sort();
      if (a === b) return null;
      if (tamanho.get(a) < tamanho.get(b)) [a, b] = [b, a];
      pai.set(b, a);
      tamanho.set(a, tamanho.get(a) + tamanho.get(b));
      return { fica: a, sai: b };
    }
    return { pai, tamanho, representante, unir };
  }

  function kruskal(grafo) {
    const nomes = grafo.vertices.map((v) => v[0]);
    const conjuntos = criarConjuntos(nomes);
    return emOrdem(grafo).filter(([u, v]) => conjuntos.unir(u, v));
  }

  function criarVizinhos(grafo) {
    const vizinhos = new Map(grafo.vertices.map(([v]) => [v, new Map()]));
    for (const [u, v, peso] of grafo.arestas) {
      vizinhos.get(u).set(v, peso);
      vizinhos.get(v).set(u, peso);
    }
    return vizinhos;
  }

  // Os trechos possíveis são os da fibra. Ficam de fora dois deles. O grafo é conexo,
  // tem pelo menos duas recusas antes do fim e, no Prim desde A, uma ligação que
  // melhora e um passo em que somar desde a origem daria outra resposta.
  function criarGrafo(qual, semente) {
    if (qual === "fibra") return FIBRA;
    if (qual === "lojas") return S.GRAFOS.lojas;
    for (let k = 0; ; k++) {
      const sortear = S.criarSorteio(semente + 10000 * k);
      const fora = S.embaralhar(FIBRA.arestas.map(nomeDe), semente + 10000 * k).slice(0, 2);
      const arestas = FIBRA.arestas.filter((a) => !fora.includes(nomeDe(a))).map(([u, v]) => [u, v, 1 + sortear(9)]);
      const grafo = { nome: NOMES.sorteado, dirigido: false, vertices: FIBRA.vertices, arestas };
      const arvore = kruskal(grafo);
      if (arvore.length < grafo.vertices.length - 1) continue;
      if (emOrdem(grafo).indexOf(arvore.at(-1)) < arvore.length + 1) continue;
      const quadros = quadrosDoPrim(grafo, "A");
      if (quadros.some((q) => q.melhorou) && quadros.some((q) => q.enganaria)) return grafo;
    }
  }

  // Em cada quadro: `arestas`, as do grafo na ordem de exame, cada uma com a situação
  // (null, "aceita" ou "recusada"); `exame`, a posição da aresta do momento;
  // `pai` e `tamanho`, como estão no passo; `mudou`, quem acabou de ganhar um pai.
  function quadrosDoKruskal(grafo) {
    const quadros = [];
    const perguntar = S.criarPerguntas();
    const nomes = grafo.vertices.map((v) => v[0]);
    const n = nomes.length;
    const arestas = emOrdem(grafo).map((a) => ({ a, situacao: null }));
    const conjuntos = criarConjuntos(nomes);
    const aceitas = [];
    const quadro = (campos) => quadros.push({
      arestas: arestas.map((x) => ({ ...x })), exame: null, pai: new Map(conjuntos.pai), tamanho: new Map(conjuntos.tamanho),
      representantes: new Map(nomes.map((v) => [v, conjuntos.representante(v)])), mudou: null, linha: null, ...campos,
    });
    const grupoDe = (v) => nomes.filter((x) => conjuntos.representante(x) === conjuntos.representante(v));

    function perguntaDecide([u, v, peso]) {
      const juntos = conjuntos.representante(u) === conjuntos.representante(v);
      const aceitar = "Aceitar";
      const ciclo = "Recusar, porque fecha um ciclo";
      const ligados = "Recusar, porque as duas já têm ligação";
      const erradas = juntos
        ? [{ texto: aceitar, porque: `Ela é a mais leve das que faltam, mas ${u} e ${v} já se comunicam.` },
          { texto: "Aceitar e retirar a mais pesada do grupo", porque: "As aceitas vieram antes e não são mais pesadas que esta. Nenhuma sai." }]
        : [{ texto: ciclo, porque: `Ainda não há caminho entre ${u} e ${v} pelas arestas aceitas.` }];
      if (!juntos && aceitas.length) {
        const ligadas = [u, v].filter((x) => grupoDe(x).length > 1).length;
        erradas.push(ligadas === 2 ? { texto: ligados, porque: "Cada uma está ligada ao seu grupo, e os dois grupos ainda estão separados." }
          : ligadas ? { texto: "Aceitar e retirar a mais pesada do grupo", porque: "Nenhuma aresta sobra. Todas as aceitas são necessárias para manter o grupo ligado." }
            : { texto: "Recusar, porque não toca nas já aceitas", porque: "Os pedaços podem crescer separados e se encontrar depois." });
      }
      return perguntar({
        situacao: juntos ? "recusa" : "aceita", tipo: "decide", enunciado: `O que fazemos com a aresta ${u}–${v}, de peso ${peso}?`,
        certa: juntos ? ciclo : aceitar, erradas,
        explicacao: juntos ? `${u} e ${v} têm o mesmo representante, ${conjuntos.representante(u)}.`
          : `O representante de ${u} é ${conjuntos.representante(u)}, e o de ${v} é ${conjuntos.representante(v)}.`,
      });
    }

    function perguntaFica(u, v) {
      const [a, b] = [conjuntos.representante(u), conjuntos.representante(v)].sort();
      const [ta, tb] = [conjuntos.tamanho.get(a), conjuntos.tamanho.get(b)];
      const [fica, sai] = ta < tb ? [b, a] : [a, b];
      const membro = [u, v].find((x) => x !== a && x !== b);
      const regra = ta === tb ? `Os dois grupos têm ${ta} ${ta > 1 ? "vértices" : "vértice"}. No empate, fica o nome menor.`
        : `O grupo de ${fica} tem ${Math.max(ta, tb)} vértices, e o de ${sai}, ${Math.min(ta, tb)}.`;
      return perguntar({
        situacao: ta === tb ? "empate" : "maior", tipo: "fica", enunciado: "Quem é o representante do grupo unido?", certa: fica,
        erradas: [
          { texto: sai, porque: ta === tb ? `${sai} vem depois de ${fica} na ordem alfabética.` : `O grupo de ${sai} é o menor, e por isso é ele que passa a apontar.` },
          ...(membro ? [{ texto: membro, porque: `${membro} é a ponta da aresta, mas não representa o grupo. A união liga as raízes.` }] : []),
        ],
        explicacao: regra,
      });
    }

    quadro({ linha: "ordena", texto: `As ${arestas.length} arestas estão em ordem de peso. Cada vértice começa em um grupo só dele. São ${n} vértices, e a árvore precisa de ${n - 1} arestas.` });
    for (let k = 0; k < arestas.length && aceitas.length < n - 1; k++) {
      const [u, v, peso] = arestas[k].a;
      quadro({ linha: "raizes", exame: k, texto: `A próxima aresta é ${u}–${v}, com peso ${peso}.`, pergunta: perguntaDecide(arestas[k].a) });
      if (conjuntos.representante(u) === conjuntos.representante(v)) {
        arestas[k].situacao = "recusada";
        quadro({ linha: "falso", exame: k, texto: `${u}–${v} é recusada. ${u} e ${v} já estão no grupo de ${conjuntos.representante(u)}, e a aresta fecharia um ciclo.` });
        continue;
      }
      arestas[k].situacao = "aceita";
      aceitas.push(arestas[k].a);
      quadro({ linha: "menor", exame: k, texto: `${u}–${v} é aceita. Agora unimos os dois grupos, pelas raízes.`, pergunta: perguntaFica(u, v) });
      const { fica, sai } = conjuntos.unir(u, v);
      quadro({ linha: "aceita", exame: k, mudou: sai, texto: `${sai} passa a apontar para ${fica}. O grupo é ${lista(grupoDe(fica))}. Aceitas: ${aceitas.length} de ${n - 1}.` });
    }
    const sobram = arestas.filter((x) => x.situacao === null).length;
    const grupos = new Set(nomes.map(conjuntos.representante)).size;
    const resultado = [`Arestas aceitas: ${aceitas.map(nomeDe).join(", ")}.`, `Soma: ${aceitas.map((a) => a[2]).join(" + ")} = ${somaDe(aceitas)}.`];
    if (grupos > 1) {
      quadros.at(-1).texto += " A lista acabou.";
      quadro({
        linha: "for", texto: `Não há mais arestas, e foram aceitas só ${aceitas.length}. Uma árvore geradora teria ${n - 1}.`,
        pergunta: perguntar({
          situacao: "floresta", tipo: "fim", enunciado: "O que o algoritmo encontrou?", certa: `Uma floresta, com ${grupos} árvores`,
          erradas: [{ texto: "Uma árvore geradora", porque: "Uma árvore geradora liga todos os vértices." },
            { texto: "Nada que sirva", porque: "Cada componente ficou ligado com a menor soma." }],
          explicacao: `Restaram ${grupos} grupos, porque o grafo não é conexo.`,
        }),
      });
      resultado.push(`O grafo não é conexo. O resultado é uma floresta geradora mínima, com ${grupos} árvores.`);
    } else if (sobram) resultado.push(sobram > 1 ? `As últimas ${sobram} arestas não precisaram ser examinadas.` : "A última aresta não precisou ser examinada.");
    quadro({
      linha: "devolve", fimDeTudo: true, resultado,
      texto: grupos > 1 ? "É a árvore geradora mínima de cada componente." : `São ${n - 1} arestas aceitas, e todos estão no mesmo grupo. A árvore geradora mínima está completa.`,
    });
    return quadros;
  }

  // Em cada quadro: `ligacao` e `anterior`, como estão no passo; `fechados`, quem
  // já está na árvore; `atual`, quem acabou de entrar; `novas`, quem teve a ligação
  // anotada neste passo; `melhorou` e `enganaria`, para escolher o grafo sorteado.
  function quadrosDoPrim(grafo, origem) {
    const quadros = [];
    const perguntar = S.criarPerguntas();
    const vizinhos = criarVizinhos(grafo);
    const nomes = grafo.vertices.map((v) => v[0]);
    const ligacao = new Map([[origem, 0]]);
    const anterior = new Map([[origem, null]]);
    const gasto = new Map([[origem, 0]]); // a soma desde a origem, pela árvore
    const fechados = [];
    const quadro = (campos) => quadros.push({
      ligacao: new Map(ligacao), anterior: new Map(anterior), fechados: [...fechados], atual: null, novas: [], linha: null, ...campos,
    });
    const abertos = () => [...ligacao.keys()].filter((v) => !fechados.includes(v));
    const menor = (quais, numero) => quais.reduce((a, b) => (antes([numero(b), b], [numero(a), a]) < 0 ? b : a));
    const desdeOrigem = (v) => gasto.get(anterior.get(v)) + ligacao.get(v);

    function perguntaEntra() {
      const quais = abertos();
      const certa = menor(quais, (v) => ligacao.get(v));
      const doDijkstra = menor(quais, desdeOrigem);
      const d = ligacao.get(certa);
      const outros = quais.filter((v) => v !== certa).sort((a, b) => ligacao.get(a) - ligacao.get(b));
      const pergunta = quais.length < 2 ? null : perguntar({
        situacao: "entra", tipo: "entra", enunciado: "Que vértice entra na árvore agora?", certa,
        erradas: [
          ...(doDijkstra !== certa ? [{ texto: doDijkstra, porque: `${doDijkstra} é o mais perto de ${origem}, e essa é a pergunta do Dijkstra. Aqui, só conta o peso da última aresta.` }] : []),
          ...outros.map((v) => ({ texto: v, porque: ligacao.get(v) === d ? `${v} empata com ${certa}. No empate, vale a ordem alfabética.` : `A ligação de ${v} pesa ${ligacao.get(v)}, e há uma mais leve.` })),
        ],
        explicacao: `${certa} tem a menor ligação entre os abertos, ${d}.`,
      });
      return { certa, pergunta, enganaria: doDijkstra !== certa };
    }

    function perguntaAnota(u) {
      const fora = [...vizinhos.get(u)].filter(([v]) => !fechados.includes(v));
      const dentro = [...vizinhos.get(u)].filter(([v]) => fechados.includes(v));
      const certas = fora.filter(([v, peso]) => !ligacao.has(v) || peso < ligacao.get(v));
      const texto = (quais) => (quais.length ? lista(quais.map(([v, peso]) => `${v} ${peso}`)) : "Nenhuma");
      const erradas = [
        ...(gasto.get(u) ? [{ texto: texto(certas.map(([v, peso]) => [v, peso + gasto.get(u)])), porque: `Não some o que foi gasto até ${u}. Esse trecho já está na árvore.` }] : []),
        { texto: texto(fora), porque: "Só muda a ligação de quem não tinha nenhuma ou tinha uma mais pesada." },
        { texto: texto(certas.filter(([v]) => !ligacao.has(v))), porque: "Uma ligação mais leve substitui a que estava anotada." },
        { texto: texto([...certas, ...dentro].sort()), porque: `${lista(dentro.map((e) => e[0]))} já ${dentro.length > 1 ? "estão" : "está"} na árvore.` },
        { texto: "Nenhuma", porque: "Há pelo menos uma ligação nova ou mais leve." },
      ].filter((e) => e.texto !== texto(certas));
      return fora.length ? perguntar({
        situacao: certas.length ? "anota" : "nada", tipo: "anota", enunciado: `Que ligações são anotadas, a partir de ${u}?`, certa: texto(certas), erradas,
        explicacao: `Fora da árvore, ${u} tem como ${fora.length > 1 ? "vizinhos" : "vizinho"} ${lista(fora.map(([v, peso]) => `${v}, ${peso}${ligacao.has(v) ? ` (tinha ${ligacao.get(v)})` : ""}`))}.`,
      }) : null;
    }

    quadro({ linha: "heap", texto: `A árvore vai crescer a partir de ${origem}. A ligação de ${origem} é 0, porque nada foi gasto.` });
    while (abertos().length) {
      const { certa: u, pergunta, enganaria } = perguntaEntra();
      if (fechados.length) quadro({ linha: "sai", enganaria, pergunta, texto: `Fora da árvore e com ligação: ${lista(abertos().map((v) => `${v} (${ligacao.get(v)})`))}.` });
      gasto.set(u, u === origem ? 0 : desdeOrigem(u));
      fechados.push(u);
      quadro({
        linha: "fecha", atual: u, pergunta: perguntaAnota(u),
        texto: u === origem ? `${u} entra na árvore.` : `${u} entra na árvore pela aresta ${nomeDe([anterior.get(u), u])}, de peso ${ligacao.get(u)}.`,
      });
      const frases = [];
      const novas = [];
      let melhorou = false;
      for (const [v, peso] of vizinhos.get(u)) {
        if (fechados.includes(v)) continue;
        const velha = ligacao.get(v);
        if (velha !== undefined && peso >= velha) {
          frases.push(`${v} continua com ${velha}.`);
          continue;
        }
        melhorou = melhorou || velha !== undefined;
        frases.push(velha === undefined ? `${v} recebe ${peso}.` : `${v} troca ${velha} por ${peso}.`);
        ligacao.set(v, peso);
        anterior.set(v, u);
        novas.push(v);
      }
      quadro({ linha: novas.length ? "veio" : "for", atual: u, novas, melhorou, texto: frases.length ? frases.join(" ") : `${u} não tem vizinhos fora da árvore.` });
    }
    const arestas = fechados.slice(1).map((v) => [anterior.get(v), v, ligacao.get(v)]);
    const fora = nomes.filter((v) => !ligacao.has(v));
    const resultado = [`Ordem de entrada: ${fechados.join(", ")}.`];
    if (arestas.length) resultado.push(`Arestas: ${arestas.map(nomeDe).join(", ")}.`, `Soma: ${arestas.map((a) => a[2]).join(" + ")} = ${somaDe(arestas)}.`);
    if (fora.length) resultado.push(`Fora do componente de ${origem}: ${lista(fora)}. O grafo não é conexo.`);
    quadro({ linha: "devolve", fimDeTudo: true, resultado, texto: fora.length ? "Não há mais ninguém para ligar. A árvore alcança só um componente." : "Todos os vértices estão na árvore geradora mínima." });
    return quadros;
  }

  if (!naPagina) {
    module.exports = { CODIGOS, FIBRA, kruskal, criarGrafo, quadrosDoKruskal, quadrosDoPrim };
    return;
  }

  /* ===== 2. A interface ===== */

  S.definir("arvore-geradora", (pedido, reiniciar) => {
    const { el } = S;
    let semente = /^\d{1,6}$/.test(pedido.semente || "") ? Number(pedido.semente) : 1 + Math.floor(Math.random() * 9999);
    let grafo = null;
    let origemPedida = pedido.origem;

    const etapa = S.escolha({ kruskal: "Kruskal", prim: "Prim" }, pedido.etapa, () => reiniciar());
    const qual = S.escolha(NOMES, pedido.grafo, () => { grafo = null; reiniciar(); });
    const origem = el("select", { onchange: () => reiniciar() });
    const campoDaOrigem = el("label", {}, "Origem", origem);
    const outro = S.botao("Sortear outro", () => { semente += 1; grafo = null; reiniciar(); });

    const desenho = S.svg("svg", { class: "sim-arvore" });
    const tituloDoDesenho = S.titulo("");
    const arestas = el("ol", { class: "sim-fileira sim-com-nota", "aria-label": "Arestas, da mais leve para a mais pesada" });
    const parteDasArestas = el("div", {}, S.titulo("Arestas, da mais leve para a mais pesada"), arestas);
    const tituloDaTabela = S.titulo("");
    const tabela = el("table", { class: "sim-matriz" });
    const codigo = el("pre", { class: "sim-codigo", tabindex: "0", "aria-label": "Código em Python, com a linha do passo destacada" });

    function trocarGrafo() {
      grafo = criarGrafo(qual.value, semente);
      const vertices = grafo.vertices.map((v) => v[0]);
      origem.replaceChildren(...vertices.map((v) => el("option", { value: v }, v)));
      origem.value = vertices.includes(origemPedida) ? origemPedida : vertices[0];
      origemPedida = null;
    }

    // Os vértices do alto levam a nota em cima, para não cobrir as arestas que descem.
    const acima = (v) => grafo.vertices.find((x) => x[0] === v)[2] < 100;
    const preencherTabela = (titulos, linhas) => tabela.replaceChildren(
      el("thead", {}, el("tr", {}, ...titulos.map((nome) => el("th", { scope: "col" }, nome)))),
      el("tbody", {}, ...linhas.map(([v, classe, ...celulas]) => el("tr", {}, el("th", { scope: "row" }, v),
        ...celulas.map((c) => el("td", { class: classe }, c))))));

    function desenharKruskal(q) {
      const exame = q.exame === null ? null : q.arestas[q.exame].a;
      S.desenharGrafo(desenho, grafo, {
        vertice: (v) => ({
          classe: exame && exame.includes(v) ? "sim-atual" : q.representantes.get(v) !== v || q.tamanho.get(v) > 1 ? "sim-feito" : "",
          acima: acima(v), nota: q.representantes.get(v), leitura: `grupo de ${q.representantes.get(v)}`,
        }),
        aresta: (k) => {
          const a = grafo.arestas[k];
          const { situacao } = q.arestas.find((x) => x.a === a);
          return {
            classe: situacao === "aceita" ? "sim-feito" : situacao === "recusada" ? "sim-recusada" : a === exame ? "sim-atual" : "",
            leitura: situacao,
          };
        },
      });
      arestas.replaceChildren(...q.arestas.map(({ a, situacao }, k) => el("li", {
        class: k === q.exame ? "sim-atual" : situacao === "aceita" ? "sim-feito" : situacao === "recusada" ? "sim-recusada" : "",
      }, nomeDe(a), el("small", {}, `${a[2]}${situacao === "aceita" ? " ✓" : situacao === "recusada" ? " ✗" : ""}`))));
      preencherTabela(["Vértice", "Pai", "Tamanho"], grafo.vertices.map(([v]) => {
        const raiz = q.pai.get(v) === null;
        return [v, v === q.mudou ? "sim-atual" : raiz ? "sim-espera" : "", q.pai.get(v) || "–", raiz ? q.tamanho.get(v) : ""];
      }));
    }

    function desenharPrim(q) {
      const situacao = (v) => (v === q.atual ? "sim-atual" : q.fechados.includes(v) ? "sim-feito" : q.ligacao.has(v) ? "sim-espera" : "");
      S.desenharGrafo(desenho, grafo, {
        vertice: (v) => ({ classe: situacao(v), acima: acima(v), nota: q.ligacao.has(v) ? String(q.ligacao.get(v)) : null }),
        aresta: (k) => {
          const [u, v] = grafo.arestas[k];
          const filho = q.anterior.get(v) === u ? v : q.anterior.get(u) === v ? u : null;
          return { classe: filho === null ? "" : q.fechados.includes(filho) ? "sim-feito" : "sim-espera" };
        },
      });
      preencherTabela(["Vértice", "Ligação", "Anterior", "Situação"], grafo.vertices.map(([v]) => {
        const tem = q.ligacao.has(v);
        const fechado = q.fechados.includes(v);
        return [v, q.novas.includes(v) ? "sim-atual" : fechado ? "sim-feito" : tem ? "sim-espera" : "",
          tem ? q.ligacao.get(v) : "", tem ? q.anterior.get(v) || "–" : "", fechado ? "fechado" : tem ? "aberto" : ""];
      }));
    }

    return {
      titulo: "Simulador de árvore geradora mínima",
      tipos: { decide: "Aceitar ou recusar", fica: "Representante", fim: "Resultado", entra: "Quem entra na árvore", anota: "Ligações" },
      ajustes: [el("label", {}, "Algoritmo", etapa), el("label", {}, "Grafo", qual), campoDaOrigem, outro],
      palco: [tituloDoDesenho, desenho, parteDasArestas],
      bastidores: [
        el("div", {}, tituloDaTabela, tabela),
        el("div", {}, S.titulo("Linha deste passo"), codigo),
      ],
      gerar() {
        const comKruskal = etapa.value === "kruskal";
        outro.hidden = qual.value !== "sorteado";
        campoDaOrigem.hidden = comKruskal;
        parteDasArestas.hidden = !comKruskal;
        tituloDoDesenho.textContent = comKruskal ? "O grafo, com o representante de cada vértice" : "O grafo, com a ligação de cada vértice";
        tituloDaTabela.textContent = comKruskal ? "Os conjuntos disjuntos" : "A tabela da busca";
        tabela.setAttribute("aria-label", comKruskal ? "Pai de cada vértice e tamanho do grupo de cada representante" : "Ligação, anterior e situação de cada vértice");
        if (!grafo) trocarGrafo();
        return comKruskal ? quadrosDoKruskal(grafo) : quadrosDoPrim(grafo, origem.value);
      },
      desenhar(q) {
        (etapa.value === "kruskal" ? desenharKruskal : desenharPrim)(q);
        S.desenharCodigo(codigo, CODIGOS[etapa.value], q.linha);
      },
      resumo: (q) => q.resultado,
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
