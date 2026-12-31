/* Simulador da busca em profundidade. Carregue comum.js antes.
 *
 *   <div class="sim" data-sim="busca-em-profundidade" data-grafo="lojas" data-origem="D"></div>
 *
 *   data-grafo    lojas | seguidores | esparso | simples | dirigido (os três últimos, sorteados)
 *   data-origem   nome do vértice em que a busca começa; sem ele, o primeiro
 *   data-semente  número do sorteio, para repetir o mesmo grafo
 *
 * A busca visita o grafo inteiro: quando a pilha esvazia, recomeça do primeiro
 * vértice ainda não visitado.
 */
(function (global) {
  "use strict";
  const naPagina = typeof document !== "undefined";
  const S = naPagina ? global.Simulador : require("./comum.js");

  // O código é o da seção 5.3 do livro.
  const CODIGO = [
    ["def", "def visitar(grafo, u, anterior, termino):"],
    ["for", "    for v in grafo[u]:"],
    ["se", "        if v not in anterior:"],
    ["anota", "            anterior[v] = u"],
    ["avanca", "            visitar(grafo, v, anterior, termino)"],
    ["termina", "    termino.append(u)"],
    ["", " "],
    ["completa", "def busca_completa(grafo):"],
    ["vazios", "    anterior, termino = {}, []"],
    ["origens", "    for origem in grafo:"],
    ["nova", "        if origem not in anterior:"],
    ["origem", "            anterior[origem] = None"],
    ["comeca", "            visitar(grafo, origem, anterior, termino)"],
    ["devolve", "    return anterior, termino"],
  ];

  /* ===== 1. A busca, quadro a quadro ===== */

  const lista = (quais) => (quais.length > 1 ? `${quais.slice(0, -1).join(", ")} e ${quais.at(-1)}` : quais[0]);

  // Além dos grafos comuns, um com 4 arestas para 6 vértices: tem sempre 2 componentes ou mais.
  const NOMES = {
    lojas: S.GRAFOS.lojas.nome, seguidores: S.GRAFOS.seguidores.nome,
    esparso: "Sorteado, com poucas ligações", simples: S.GRAFOS.simples.nome, dirigido: S.GRAFOS.dirigido.nome,
  };
  function criarGrafo(qual, semente) {
    if (qual !== "esparso") return S.criarGrafo(qual, semente);
    const grafo = S.criarGrafo("simples", semente);
    const sobram = new Set(S.embaralhar(grafo.arestas.map((_, k) => k), semente + 1).slice(0, 4));
    return { ...grafo, nome: NOMES.esparso, arestas: grafo.arestas.filter((_, k) => sobram.has(k)) };
  }

  // Os vizinhos ficam na ordem em que as arestas foram inseridas, como no livro.
  function criarVizinhos(grafo) {
    const vizinhos = new Map(grafo.vertices.map(([v]) => [v, []]));
    for (const [u, v] of grafo.arestas) {
      vizinhos.get(u).push(v);
      if (!grafo.dirigido) vizinhos.get(v).push(u);
    }
    return vizinhos;
  }

  // Em cada quadro: `pilha`, do fundo para o topo; `anterior`, na ordem da
  // visita; `termino`; `novo`, quem acabou de abrir ou de terminar; e `linha`,
  // a do código.
  function gerarQuadros(grafo, primeira) {
    const quadros = [];
    const perguntar = S.criarPerguntas();
    const vizinhos = criarVizinhos(grafo);
    const nomes = grafo.vertices.map((v) => v[0]);
    const anterior = new Map();
    const pilha = [];
    const termino = [];
    const origens = [];
    const quadro = (campos) => quadros.push({
      pilha: [...pilha], anterior: new Map(anterior), termino: [...termino], novo: null, linha: null, ...campos,
    });
    const naoVisitados = () => nomes.filter((v) => !anterior.has(v));

    const avanca = (v) => `Avança para ${v}`;
    const volta = (u, para) => (para ? `Termina ${u} e volta para ${para}` : `Termina ${u}, e a pilha esvazia`);

    function perguntaPasso(u, v) {
      const todos = vizinhos.get(u);
      const visitados = todos.filter((x) => anterior.has(x));
      const longe = nomes.filter((x) => x !== u && !todos.includes(x) && !anterior.has(x));
      const jaVisitado = visitados.map((x) => ({ texto: avanca(x), porque: `${x} já foi visitado.` }));
      const semAresta = longe.map((x) => ({ texto: avanca(x), porque: `Não há aresta de ${u} para ${x}.` }));
      const qualquer = nomes.filter((x) => x !== u && !todos.includes(x))
        .map((x) => ({ texto: avanca(x), porque: `Não há aresta de ${u} para ${x}.` }));
      const pai = pilha.at(-2);
      if (v) {
        const depois = todos.filter((x) => x !== v && !anterior.has(x))
          .map((x) => ({ texto: avanca(x), porque: `${x} também é vizinho, mas ${v} vem antes na lista.` }));
        const termina = { texto: volta(u, pai), porque: `${u} ainda tem um vizinho não visitado.` };
        return perguntar({
          situacao: "avança", tipo: "passo", enunciado: `${u} está no topo. O que a busca faz?`, certa: avanca(v),
          erradas: [termina, ...depois, ...jaVisitado, ...semAresta, ...qualquer],
          explicacao: `${v} é o primeiro vizinho de ${u} ainda não visitado.`,
        });
      }
      const pulou = pilha.length > 2
        ? [{ texto: volta(u, pilha[0]), porque: "A busca volta um vértice de cada vez, para quem está logo abaixo na pilha." }] : [];
      return perguntar({
        situacao: pai ? "volta" : "esvazia", tipo: "passo", enunciado: `${u} está no topo. O que a busca faz?`,
        certa: volta(u, pai), erradas: [...jaVisitado.slice(-1), ...pulou, ...semAresta, ...jaVisitado, ...qualquer],
        explicacao: `${todos.length ? `Os vizinhos de ${u} já foram todos visitados` : `${u} não tem vizinhos`}, e ele termina.`
          + (pai ? ` Abaixo dele na pilha está ${pai}.` : ""),
      });
    }

    function perguntaRecomeco() {
      const faltam = naoVisitados();
      const nenhum = "De nenhum: a busca acabou";
      const visitados = [origens.at(-1), ...termino].map((x) => ({ texto: `De ${x}`, porque: `${x} já foi visitado.` }));
      if (!faltam.length) {
        return perguntar({
          situacao: "acabou", tipo: "recomeco", enunciado: "A pilha está vazia. De onde a busca recomeça?", certa: nenhum,
          erradas: visitados, explicacao: "Todos os vértices já foram visitados.",
        });
      }
      return perguntar({
        situacao: "recomeça", tipo: "recomeco", enunciado: "A pilha está vazia. De onde a busca recomeça?", certa: `De ${faltam[0]}`,
        erradas: [
          { texto: nenhum, porque: `${lista(faltam)} ainda não ${faltam.length > 1 ? "foram visitados" : "foi visitado"}.` },
          ...faltam.slice(1).map((x) => ({ texto: `De ${x}`, porque: `${x} também não foi visitado, mas ${faltam[0]} vem antes.` })),
          ...visitados,
        ],
        explicacao: `${faltam[0]} é o primeiro ainda não visitado.`,
      });
    }

    function perguntaComponentes() {
      const c = origens.length;
      if (grafo.dirigido) return null;
      const opcoes = c === 1 ? [1, 2, 3] : [c - 1, c, c + 1];
      return perguntar({
        situacao: "componentes", tipo: "componentes", enunciado: "Quantos componentes conexos o grafo tem?", certa: `${c}`,
        erradas: opcoes.filter((x) => x !== c).map((x) => ({ texto: `${x}`, porque: "Conte quantas vezes a busca começou com a pilha vazia." })),
        explicacao: c === 1 ? `A busca só começou uma vez, em ${origens[0]}.` : `A busca começou ${c} vezes: em ${lista(origens)}.`,
        ordem: opcoes.map(String),
      });
    }

    for (let origem = primeira; origem; origem = naoVisitados()[0]) {
      const inicio = !origens.length;
      origens.push(origem);
      anterior.set(origem, null);
      pilha.push(origem);
      quadro({
        linha: "comeca", novo: origem,
        texto: inicio ? `A busca começa em ${origem}, que abre e vai para a pilha. Ele não tem anterior.`
          : `A busca recomeça em ${origem}, com a pilha vazia e os visitados de antes.`,
      });
      while (pilha.length) {
        const u = pilha.at(-1);
        const todos = vizinhos.get(u);
        const v = todos.find((x) => !anterior.has(x));
        quadro({
          linha: "for", texto: `${u} está no topo. ${todos.length ? `Vizinhos de ${u}, em ordem: ${todos.join(", ")}.` : "Ele não tem vizinhos para olhar."}`,
          pergunta: perguntaPasso(u, v),
        });
        if (v) {
          anterior.set(v, u);
          pilha.push(v);
          quadro({ linha: "avanca", novo: v, texto: `A busca avança para ${v}, que abre com o anterior ${u}.` });
        } else {
          pilha.pop();
          termino.push(u);
          quadro({
            linha: "termina", novo: u,
            texto: `${u} termina e sai da pilha. ${pilha.length ? `A busca volta para ${pilha.at(-1)}.` : "A pilha está vazia."}`,
          });
        }
      }
      quadros.at(-1).pergunta = perguntaRecomeco();
    }
    quadro({ linha: "devolve", texto: "Todos os vértices foram visitados e terminaram.", pergunta: perguntaComponentes() });
    const resultado = [`Ordem da visita: ${[...anterior.keys()].join(", ")}.`, `Ordem de término: ${termino.join(", ")}.`];
    resultado.push(grafo.dirigido
      ? `Origens: ${lista(origens)}. Com direção, elas não contam componentes.`
      : `Componentes conexos: ${origens.length}.`);
    quadro({ linha: "devolve", fimDeTudo: true, resultado, texto: `A busca começou em ${lista(origens)}.` });
    return quadros;
  }

  if (!naPagina) {
    module.exports = { CODIGO, NOMES, criarGrafo, criarVizinhos, gerarQuadros };
    return;
  }

  /* ===== 2. A interface ===== */

  S.definir("busca-em-profundidade", (pedido, reiniciar) => {
    const { el } = S;
    let semente = /^\d{1,6}$/.test(pedido.semente || "") ? Number(pedido.semente) : 1 + Math.floor(Math.random() * 9999);
    let grafo = null;
    let origemPedida = pedido.origem;

    const qual = S.escolha(NOMES, pedido.grafo, () => { grafo = null; reiniciar(); });
    const origem = el("select", { onchange: () => reiniciar() });
    const outro = S.botao("Sortear outro", () => { semente += 1; grafo = null; reiniciar(); });

    const desenho = S.svg("svg", { class: "sim-arvore" });
    const pilha = el("ol", { class: "sim-fileira", "aria-label": "Pilha, do fundo para o topo" });
    const termino = el("ol", { class: "sim-fileira", "aria-label": "Ordem de término" });
    const tabela = el("table", { class: "sim-matriz", "aria-label": "Ordem da visita, anterior e ordem de término de cada vértice" });
    const codigo = el("pre", { class: "sim-codigo", tabindex: "0", "aria-label": "Código em Python, com a linha do passo destacada" });

    // Um grafo novo traz outros vértices para o campo da origem.
    function trocarGrafo() {
      grafo = criarGrafo(qual.value, semente);
      const vertices = grafo.vertices.map((v) => v[0]);
      origem.replaceChildren(...vertices.map((v) => el("option", { value: v }, v)));
      if (vertices.includes(origemPedida)) origem.value = origemPedida;
      origemPedida = null;
    }

    const fileira = (onde, itens, classe) => onde.replaceChildren(...(itens.length
      ? itens.map((v) => el("li", { class: classe(v) }, v)) : [el("li", { class: "sim-vazia" }, "vazia")]));

    return {
      titulo: "Simulador de busca em profundidade",
      tipos: { passo: "Avança ou volta", recomeco: "De onde recomeça", componentes: "Componentes" },
      ajustes: [el("label", {}, "Grafo", qual), el("label", {}, "Origem", origem), outro],
      palco: [
        S.titulo("O grafo, com a ordem da visita"), desenho,
        S.titulo("Pilha. O topo fica à direita"), pilha,
        S.titulo("Ordem de término"), termino,
      ],
      bastidores: [
        el("div", {}, S.titulo("O que a busca anotou"), tabela),
        el("div", {}, S.titulo("Linha deste passo"), codigo),
      ],
      gerar() {
        outro.hidden = ["lojas", "seguidores"].includes(qual.value);
        if (!grafo) trocarGrafo();
        return gerarQuadros(grafo, origem.value);
      },
      desenhar(q) {
        const visita = [...q.anterior.keys()];
        const topo = q.pilha.at(-1);
        const situacao = (v) => (v === topo ? "sim-atual" : q.pilha.includes(v) ? "sim-espera" : q.termino.includes(v) ? "sim-feito" : "");
        const leitura = { "sim-atual": "no topo", "sim-espera": "aberto", "sim-feito": "terminado", "": "" };
        const naPilha = (a, b) => q.pilha.includes(b) && q.anterior.get(b) === a;
        S.desenharGrafo(desenho, { ...grafo, arestas: grafo.arestas.map(([u, v]) => [u, v]) }, {
          vertice: (v) => ({ classe: situacao(v), leitura: leitura[situacao(v)], nota: q.anterior.has(v) ? `${visita.indexOf(v) + 1}º` : null }),
          aresta: (k) => {
            const [u, v] = grafo.arestas[k];
            const [ida, volta] = [q.anterior.get(v) === u, !grafo.dirigido && q.anterior.get(u) === v];
            if (!ida && !volta) return { classe: "" };
            return { classe: (ida ? naPilha(u, v) : naPilha(v, u)) ? "sim-espera" : "sim-feito" };
          },
        });
        fileira(pilha, q.pilha, (v) => (v === topo ? "sim-atual" : "sim-espera"));
        fileira(termino, q.termino, () => "sim-feito");
        tabela.replaceChildren(
          el("thead", {}, el("tr", {}, ...["Vértice", "Visita", "Anterior", "Término"].map((nome) => el("th", { scope: "col" }, nome)))),
          el("tbody", {}, ...grafo.vertices.map(([v]) => {
            const aberto = q.anterior.has(v);
            const fim = q.termino.indexOf(v) + 1;
            const abriu = v === q.novo && !fim ? "sim-atual" : aberto ? "sim-feito" : "";
            return el("tr", {}, el("th", { scope: "row" }, v),
              el("td", { class: abriu }, aberto ? `${visita.indexOf(v) + 1}º` : ""),
              el("td", { class: abriu }, aberto ? q.anterior.get(v) || "–" : ""),
              el("td", { class: fim ? (v === q.novo ? "sim-atual" : "sim-feito") : "" }, fim ? `${fim}º` : ""));
          })));
        S.desenharCodigo(codigo, CODIGO, q.linha);
      },
      resumo: (q) => q.resultado,
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
