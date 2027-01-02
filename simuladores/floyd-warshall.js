/* Simulador do algoritmo de Floyd-Warshall. Carregue comum.js antes.
 *
 *   <div class="sim" data-sim="floyd-warshall" data-grafo="fretes"></div>
 *
 *   data-grafo    fretes | ciclo (com ciclo negativo) | sorteado (com ou sem)
 *   data-semente  número do sorteio, para repetir o mesmo grafo
 */
(function (global) {
  "use strict";
  const naPagina = typeof document !== "undefined";
  const S = naPagina ? global.Simulador : require("./comum.js");

  // O código é o da seção 6.4 do livro.
  const CODIGO = [
    ["def", "def floyd_warshall(grafo):"],
    ["matriz", "    vertices, d = criar_matriz(grafo)"],
    ["n", "    n = len(vertices)"],
    ["for-zero", "    for i in range(n):"],
    ["zero", "        d[i][i] = 0"],
    ["for-k", "    for k in range(n):"],
    ["for-i", "        for i in range(n):"],
    ["sem-ik", "            if d[i][k] is None:"],
    ["pula-i", "                continue"],
    ["for-j", "            for j in range(n):"],
    ["sem-kj", "                if d[k][j] is None:"],
    ["pula-j", "                    continue"],
    ["novo", "                novo = d[i][k] + d[k][j]"],
    ["se", "                if d[i][j] is None or novo < d[i][j]:"],
    ["anota", "                    d[i][j] = novo"],
    ["diagonal", "        if any(d[i][i] < 0 for i in range(n)):"],
    ["none", "            return None"],
    ["devolve", "    return vertices, d"],
  ];

  // Os dois primeiros são os grafos da seção 6.2.
  const FRETES = {
    nome: "Fretes", dirigido: true,
    vertices: [["A", 35, 120], ["B", 375, 205], ["C", 185, 205], ["D", 185, 45], ["E", 375, 45]],
    arestas: [["A", "C", 7], ["A", "D", 8], ["B", "E", 2], ["C", "B", -4], ["C", "E", 5], ["D", "C", -2], ["D", "E", 5]],
  };
  const CICLO = {
    nome: "Com ciclo negativo", dirigido: true,
    vertices: [["A", 35, 120], ["B", 205, 45], ["C", 205, 205], ["D", 375, 45]],
    arestas: [["A", "B", 2], ["A", "C", 5], ["B", "D", 3], ["C", "B", -4], ["D", "C", 0]],
  };
  const NOMES = { fretes: FRETES.nome, ciclo: CICLO.nome, sorteado: "Sorteado" };
  // Cinco lugares; B–E e C–D se cruzariam, e por isso só uma das duas entra.
  const LUGARES = [["A", 35, 120], ["B", 185, 45], ["C", 185, 205], ["D", 375, 45], ["E", 375, 205]];
  const LIGACOES = ["AB", "AC", "BC", "BD", "CE", "DE"];

  /* ===== 1. As rodadas, quadro a quadro ===== */

  const lista = (quais) => (quais.length > 1 ? `${quais.slice(0, -1).join(", ")} e ${quais.at(-1)}` : quais[0] || "ninguém");
  const numero = (x) => `${x}`.replace("-", "−");
  const conta = (a, b) => (b < 0 ? `${numero(a)} − ${-b}` : `${numero(a)} + ${b}`);

  // A matriz do começo: pesos, 0 na diagonal e null onde não há aresta.
  function criarMatriz(grafo) {
    const nomes = grafo.vertices.map((v) => v[0]);
    const d = nomes.map((_, i) => nomes.map((_, j) => (i === j ? 0 : null)));
    for (const [u, v, peso] of grafo.arestas) d[nomes.indexOf(u)][nomes.indexOf(v)] = peso;
    return d;
  }

  // O algoritmo inteiro, sem quadros: para escolher o grafo e para os testes.
  // `trocas` conta os números substituídos; `mantidas`, as contas que não melhoram.
  function calcular(grafo) {
    const d = criarMatriz(grafo);
    const n = d.length;
    let [pares, trocas, mantidas] = [0, 0, 0];
    for (let k = 0; k < n; k++) {
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          if (i === k || j === k || d[i][k] === null || d[k][j] === null) continue;
          const novo = d[i][k] + d[k][j];
          pares += 1;
          if (d[i][j] !== null && novo >= d[i][j]) { mantidas += 1; continue; }
          if (d[i][j] !== null) trocas += 1;
          d[i][j] = novo;
        }
      }
      if (d.some((linha, i) => linha[i] < 0)) return { d: null, pares, trocas, mantidas };
    }
    return { d, pares, trocas, mantidas };
  }

  // Seis ou sete setas, com um ou dois pesos negativos. A semente decide se há
  // ciclo negativo. Ficam de fora os grafos sem trocas ou com perguntas demais.
  function criarGrafo(qual, semente) {
    if (qual === "fretes") return FRETES;
    if (qual === "ciclo") return CICLO;
    const comCiclo = S.criarSorteio(semente + 77)(100) < 30;
    for (let k = 0; ; k++) {
      const sortear = S.criarSorteio(semente + 10000 * k + 1);
      const arestas = [...LIGACOES, sortear(2) ? "BE" : "CD"].map((par) => {
        const peso = sortear(4) ? 1 + sortear(9) : -1 - sortear(4);
        return sortear(2) ? [par[0], par[1], peso] : [par[1], par[0], peso];
      }).sort((a, b) => (a[0] + a[1] < b[0] + b[1] ? -1 : 1));
      const negativos = arestas.filter((a) => a[2] < 0).length;
      if (negativos < 1 || negativos > 2) continue;
      const grafo = { nome: "Sorteado", dirigido: true, vertices: LUGARES, arestas };
      const c = calcular(grafo);
      if (c.trocas && c.mantidas && c.pares >= 5 && c.pares <= 13 && (c.d === null) === comCiclo) return grafo;
    }
  }

  // Em cada quadro: `d`, a matriz como está no passo; `k`, a posição do vértice
  // liberado; `par`, [i, j] do momento; `mudaram`, as posições "i,j" que mudaram
  // nesta rodada.
  function gerarQuadros(grafo) {
    const quadros = [];
    const perguntar = S.criarPerguntas();
    const nomes = grafo.vertices.map((v) => v[0]);
    const n = nomes.length;
    const d = criarMatriz(grafo);
    let mudaram = new Set();
    let k = null;
    const quadro = (campos) => quadros.push({
      d: d.map((linha) => [...linha]), k, mudaram: new Set(mudaram), par: null, linha: null, ...campos,
    });

    function perguntaChega(chegam, saem) {
      const v = nomes[k];
      const diretos = grafo.arestas.filter((a) => a[1] === v).map((a) => a[0]).sort();
      const erradas = [
        { texto: lista(saem), porque: `Essa é a linha de ${v}: aonde se vai a partir de ${v}. Quem chega está na coluna.` },
        { texto: lista(diretos), porque: `Não é só quem tem uma seta até ${v}. A coluna já traz caminhos por vértices liberados antes.` },
        { texto: lista(nomes.filter((x) => x !== v)), porque: `Uma posição vazia na coluna de ${v} quer dizer que ainda não há caminho.` },
        { texto: "ninguém", porque: `A coluna de ${v} tem números além do 0 da diagonal.` },
      ];
      const certa = lista(chegam);
      return perguntar({
        situacao: "chega", tipo: "chega", enunciado: `Pela matriz, quem já chega a ${v}?`, certa,
        erradas: erradas.filter((e) => e.texto !== certa),
        explicacao: `Na coluna de ${v}, fora da diagonal, ${chegam.length ? `há números nas linhas de ${certa}` : "não há números"}.`,
      });
    }

    function perguntaPar(i, j) {
      const [u, v, meio] = [nomes[i], nomes[j], nomes[k]];
      const [a, b, velha] = [d[i][k], d[k][j], d[i][j]];
      const novo = a + b;
      const melhora = velha === null || novo < velha;
      const recebe = (x) => `${velha === null ? "Recebe" : "Troca por"} ${numero(x)}`;
      const fica = velha === null ? "Continua vazia" : `Continua com ${numero(velha)}`;
      const certa = melhora ? recebe(novo) : fica;
      const erradas = [];
      if (melhora) erradas.push({ texto: fica, porque: velha === null ? `Há caminho de ${u} até ${meio} e de ${meio} até ${v}.` : `Por ${meio}, a conta dá ${numero(novo)}, que é menor.` });
      else erradas.push({ texto: recebe(novo), porque: novo === velha ? "A conta empata. Só trocamos quando melhora." : `${numero(novo)} é pior que ${numero(velha)}.` });
      if (b < 0) erradas.push({ texto: recebe(a - b), porque: `O número é ${numero(b)}, e somar um negativo diminui.` });
      erradas.push({ texto: recebe(b), porque: `Falta somar o caminho de ${u} até ${meio}, ${numero(a)}.` });
      erradas.push({ texto: recebe(a), porque: `Falta somar o caminho de ${meio} até ${v}, ${numero(b)}.` });
      return perguntar({
        situacao: velha === null ? "nova" : melhora ? "melhora" : "fica", tipo: "par",
        enunciado: i === j ? `Ir de ${u} até ${meio} e voltar. O que acontece com a posição de ${u} até ${u}?` : `O que acontece com a posição de ${u} até ${v}?`,
        certa, erradas: erradas.filter((e) => e.texto !== certa),
        explicacao: `Por ${meio}, são ${conta(a, b)} = ${numero(novo)}. ${velha === null ? "A posição estava vazia." : melhora ? `É menor que ${numero(velha)}.` : novo === velha ? `É igual a ${numero(velha)}, e não melhora.` : `É maior que ${numero(velha)}.`}`,
      });
    }

    function perguntaDiagonal(negativos) {
      const textos = ["Podemos continuar", "Há um ciclo negativo"];
      const certa = textos[negativos.length ? 1 : 0];
      return perguntar({
        situacao: certa, tipo: "diagonal", enunciado: "Olhe a diagonal. O que ela diz?", certa,
        erradas: [negativos.length
          ? { texto: textos[0], porque: "Há um número menor que 0 na diagonal." }
          : { texto: textos[1], porque: "Todos os números da diagonal são 0." }],
        ordem: textos,
        explicacao: negativos.length ? `Ir de ${negativos[0]} até ${negativos[0]} custa menos que 0: cada volta diminui a conta.` : "Nenhuma volta conhecida até agora custa menos que 0.",
      });
    }

    quadro({ linha: "zero", texto: "A matriz do começo só conhece as setas. A diagonal tem 0, e uma posição vazia quer dizer que ainda não há caminho." });
    for (k = 0; k < n; k++) {
      const v = nomes[k];
      mudaram = new Set();
      const outros = nomes.map((_, x) => x).filter((x) => x !== k);
      const chegam = outros.filter((i) => d[i][k] !== null);
      const saem = outros.filter((j) => d[k][j] !== null);
      const [de, para] = [chegam, saem].map((quais) => quais.map((x) => nomes[x]));
      quadro({ linha: "for-k", texto: `Liberamos ${v} como intermediário. A linha e a coluna de ${v} ficam destacadas.`, pergunta: perguntaChega(de, para) });
      const pares = chegam.flatMap((i) => saem.map((j) => [i, j]));
      quadro({
        linha: chegam.length ? "sem-kj" : "sem-ik",
        texto: `Quem chega a ${v}: ${lista(de)}. De ${v}, vai-se a: ${lista(para)}. ${pares.length ? `${pares.length > 1 ? `São ${pares.length} pares` : "É um par"} para testar.` : "Não há pares para testar, e nada muda."}`,
      });
      for (const [i, j] of pares) {
        const [u, w] = [nomes[i], nomes[j]];
        quadro({ linha: "novo", par: [i, j], texto: `De ${u} até ${w}, passando por ${v}.`, pergunta: perguntaPar(i, j) });
        const velha = d[i][j];
        const novo = d[i][k] + d[k][j];
        const c = `${conta(d[i][k], d[k][j])} = ${numero(novo)}`;
        if (velha !== null && novo >= velha) {
          quadro({ linha: "se", par: [i, j], texto: `De ${u} até ${w}, continua ${numero(velha)}, porque ${c} não é menor.` });
          continue;
        }
        d[i][j] = novo;
        mudaram.add(`${i},${j}`);
        quadro({ linha: "anota", par: [i, j], texto: velha === null ? `De ${u} até ${w}, a matriz recebe ${c}.` : `De ${u} até ${w}, ${numero(velha)} dá lugar a ${c}.` });
      }
      const negativos = nomes.filter((_, i) => d[i][i] < 0);
      if (pares.some(([i, j]) => i === j)) {
        quadro({ linha: "diagonal", texto: `Fim da rodada de ${v}. Houve contas na diagonal.`, pergunta: perguntaDiagonal(negativos) });
      }
      if (negativos.length) {
        quadro({
          linha: "none", fimDeTudo: true, texto: "Há um número negativo na diagonal. A função devolve None.",
          resultado: [`Há um ciclo negativo que passa por ${lista(negativos)}.`, "Com ele, não há caminho mais barato para quem passa pela volta, e a matriz não traz distâncias."],
        });
        return quadros;
      }
    }
    k = null;
    mudaram = new Set();
    quadro({
      linha: "devolve", fimDeTudo: true, texto: "Todos os vértices foram liberados. A matriz tem as distâncias entre todos os pares.",
      resultado: nomes.map((u, i) => {
        const alcance = nomes.filter((_, j) => j !== i && d[i][j] !== null);
        return `De ${u}: ${alcance.length ? alcance.map((v) => `${v} ${numero(d[i][nomes.indexOf(v)])}`).join(", ") : "não se chega a ninguém"}.`;
      }),
    });
    return quadros;
  }

  if (!naPagina) {
    module.exports = { CODIGO, criarMatriz, calcular, criarGrafo, gerarQuadros };
    return;
  }

  /* ===== 2. A interface ===== */

  S.definir("floyd-warshall", (pedido, reiniciar) => {
    const { el } = S;
    let semente = /^\d{1,6}$/.test(pedido.semente || "") ? Number(pedido.semente) : 1 + Math.floor(Math.random() * 9999);
    let grafo = null;

    const qual = S.escolha(NOMES, pedido.grafo, () => reiniciar());
    const outro = S.botao("Sortear outro", () => { semente += 1; reiniciar(); });
    const desenho = S.svg("svg", { class: "sim-arvore" });
    const tabela = el("table", { class: "sim-matriz", "aria-label": "Matriz de distâncias: a linha é a origem, e a coluna, o destino" });
    const codigo = el("pre", { class: "sim-codigo", tabindex: "0", "aria-label": "Código em Python, com a linha do passo destacada" });

    return {
      titulo: "Simulador do algoritmo de Floyd-Warshall",
      tipos: { chega: "Quem chega", par: "Passar por k", diagonal: "Diagonal" },
      ajustes: [el("label", {}, "Grafo", qual), outro],
      palco: [S.titulo("O grafo, com os vértices já liberados em destaque"), desenho],
      bastidores: [
        el("div", {}, S.titulo("A matriz: da linha até a coluna"), el("div", { class: "sim-rolagem" }, tabela)),
        el("div", {}, S.titulo("Linha deste passo"), codigo),
      ],
      gerar() {
        outro.hidden = qual.value !== "sorteado";
        grafo = criarGrafo(qual.value, semente);
        return gerarQuadros(grafo);
      },
      desenhar(q) {
        const nomes = grafo.vertices.map((v) => v[0]);
        const emCima = new Set(grafo.vertices.filter((v) => v[2] < 100).map((v) => v[0]));
        const papel = (x) => {
          const partes = [];
          if (q.par && q.par[0] === x) partes.push("i");
          if (q.par && q.par[1] === x) partes.push("j");
          if (q.k === x) partes.push("k");
          return partes.join(" = ") || null;
        };
        S.desenharGrafo(desenho, { ...grafo, arestas: grafo.arestas.map(([u, v, peso]) => [u, v, numero(peso)]) }, {
          vertice: (v) => {
            const x = nomes.indexOf(v);
            return {
              classe: x === q.k ? "sim-atual" : q.par && q.par.includes(x) ? "sim-feito" : q.k === null ? (q.fimDeTudo ? "sim-espera" : "") : x < q.k ? "sim-espera" : "",
              acima: emCima.has(v), nota: papel(x),
            };
          },
          aresta: () => ({}),
        });
        const celula = (i, j) => {
          const noPar = q.par && q.par[0] === i && q.par[1] === j;
          const usada = q.par && ((i === q.par[0] && j === q.k) || (i === q.k && j === q.par[1]));
          const classe = noPar ? "sim-atual" : usada ? "sim-espera sim-usada" : q.mudaram.has(`${i},${j}`) ? "sim-feito"
            : q.k !== null && (i === q.k || j === q.k) ? "sim-espera" : "";
          return el("td", { class: classe }, q.d[i][j] === null ? "" : numero(q.d[i][j]));
        };
        tabela.replaceChildren(
          el("thead", {}, el("tr", {}, el("th", {}, ""), ...nomes.map((v) => el("th", { scope: "col" }, v)))),
          el("tbody", {}, ...nomes.map((u, i) => el("tr", {}, el("th", { scope: "row" }, u), ...nomes.map((_, j) => celula(i, j))))));
        S.desenharCodigo(codigo, CODIGO, q.linha);
      },
      resumo: (q) => q.resultado,
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
