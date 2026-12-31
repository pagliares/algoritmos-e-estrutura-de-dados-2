/* Simulador das representações de um grafo: matriz e lista de adjacência. Carregue comum.js antes.
 *
 *   <div class="sim" data-sim="grafo" data-etapa="montar" data-grafo="lojas"></div>
 *
 *   data-etapa    montar (as arestas chegam uma a uma) | consultar (o grafo já está pronto)
 *   data-grafo    lojas | seguidores | simples | dirigido (os dois últimos, sorteados)
 *   data-semente  número do sorteio, para repetir o mesmo grafo
 */
(function (global) {
  "use strict";
  const naPagina = typeof document !== "undefined";
  const S = naPagina ? global.Simulador : require("./comum.js");

  const ETAPAS = { montar: "Montar", consultar: "Consultar" };

  // O código é o da seção 5.1 do livro.
  const CODIGO = {
    montar: [
      ["def", "def inserir_aresta(grafo, u, v, peso=1, dirigido=False):"],
      ["u", "    inserir_vertice(grafo, u)"],
      ["v", "    inserir_vertice(grafo, v)"],
      ["ida", "    grafo[u][v] = peso"],
      ["se", "    if not dirigido:"],
      ["volta", "        grafo[v][u] = peso"],
    ],
    consultar: [
      ["existe", "v in grafo[u]                      # há aresta?"],
      ["vizinhos", "for v in grafo[u]: ...             # vizinhos"],
      ["grau", "len(grafo[u])                      # grau"],
      ["entrada", "sum(v in grafo[u] for u in grafo)  # entrada"],
      ["arestas", "sum(len(grafo[u]) for u in grafo)  # m ou 2m"],
    ],
  };

  const posicao = (u, v) => `[${u}][${v}]`;

  /* ===== 1. As duas etapas, quadro a quadro ===== */

  // Em cada quadro: `chegaram`, quantas arestas o desenho mostra; `anotadas`,
  // quantas já estão na matriz e nas listas; `nova`, a aresta da vez; e o que
  // está em destaque: `celulas` ([[u, v]]), `linhaDe`, `colunaDe` e `listaDe`.
  function criarQuadros(grafo) {
    const quadros = [];
    return {
      quadros,
      quadro: (campos) => quadros.push({
        chegaram: grafo.arestas.length, anotadas: grafo.arestas.length, nova: null, linha: null,
        celulas: [], linhaDe: null, colunaDe: null, listaDe: null, ...campos,
      }),
    };
  }

  function montar(grafo) {
    const { quadros, quadro } = criarQuadros(grafo);
    const perguntar = S.criarPerguntas();
    const { dirigido, arestas } = grafo;
    const [n, m] = [grafo.vertices.length, arestas.length];

    function perguntaMatriz(u, v) {
      const [ida, volta] = [posicao(u, v), posicao(v, u)];
      const ambas = `${ida} e ${volta}`;
      return perguntar({
        situacao: "matriz", tipo: "matriz", enunciado: "Que posições da matriz mudam?",
        certa: dirigido ? `Só ${ida}` : ambas,
        erradas: dirigido ? [
          { texto: `Só ${volta}`, porque: `Essa posição diria que há uma seta de ${v} para ${u}.` },
          { texto: ambas, porque: "A seta vale em um só sentido." },
        ] : [
          { texto: `Só ${ida}`, porque: `Sem direção, ${u} também é vizinho de ${v}.` },
          { texto: `Só ${volta}`, porque: `Sem direção, ${v} também é vizinho de ${u}.` },
        ],
        explicacao: dirigido ? `A linha é a de quem a seta sai, ${u}, e a coluna, a de quem ela alcança, ${v}.`
          : "Sem direção, cada aresta é anotada nos dois sentidos, e a matriz fica simétrica.",
      });
    }

    function perguntaListas(u, v) {
      const [deU, deV, duas] = [`Só a de ${u}`, `Só a de ${v}`, `A de ${u} e a de ${v}`];
      return perguntar({
        situacao: "listas", tipo: "listas", enunciado: "Que listas mudam?",
        certa: dirigido ? deU : duas,
        erradas: dirigido ? [
          { texto: deV, porque: `${v} recebe a seta. A lista de ${v} guarda só quem ele alcança.` },
          { texto: duas, porque: `A seta não vale de ${v} para ${u}.` },
        ] : [
          { texto: deU, porque: `Sem direção, ${u} também é vizinho de ${v}.` },
          { texto: deV, porque: `Sem direção, ${v} também é vizinho de ${u}.` },
        ],
        explicacao: dirigido ? `${v} entra na lista de ${u}, de onde a seta sai.`
          : `${v} entra na lista de ${u}, e ${u}, na de ${v}.`,
      });
    }

    function perguntaDestino(u, v) {
      const ninguem = "Ninguém";
      return perguntar({
        situacao: "destino", tipo: "listas", enunciado: `Com esta aresta, quem entra na lista de ${v}?`,
        certa: dirigido ? ninguem : u,
        erradas: [
          { texto: v, porque: `${v} não é vizinho de si mesmo.` },
          dirigido ? { texto: u, porque: `Isso diria que há uma seta de ${v} para ${u}.` }
            : { texto: ninguem, porque: "Sem direção, a aresta vale para os dois lados." },
        ],
        explicacao: dirigido ? `A seta sai de ${u}, e só a lista de ${u} muda.` : `${u} e ${v} são vizinhos um do outro.`,
      });
    }

    const tiposDePergunta = [perguntaMatriz, perguntaListas, perguntaDestino];
    quadro({
      chegaram: 0, anotadas: 0,
      texto: `O grafo tem ${n} vértices e ${dirigido ? "é dirigido" : "não tem direção"}. Ainda não há arestas, mas cada vértice já tem a sua linha, a sua coluna e a sua lista.`,
    });
    arestas.forEach(([u, v, peso], k) => {
      const nome = `${dirigido ? `de ${u} para ${v}` : `entre ${u} e ${v}`}${peso === undefined ? "" : `, com peso ${peso}`}`;
      quadro({
        chegaram: k + 1, anotadas: k, nova: k, linha: "def",
        texto: `Chega a aresta ${nome}.`, pergunta: tiposDePergunta[k % 3](u, v),
      });
      quadro({
        chegaram: k + 1, anotadas: k + 1, nova: k, linha: dirigido ? "ida" : "volta",
        celulas: dirigido ? [[u, v]] : [[u, v], [v, u]],
        texto: dirigido ? `Mudou a posição ${posicao(u, v)}, e ${v} entrou na lista de ${u}.`
          : `Mudaram ${posicao(u, v)} e ${posicao(v, u)}. ${v} entrou na lista de ${u}, e ${u}, na de ${v}.`,
      });
    });
    const marcas = dirigido ? m : 2 * m;
    quadro({
      texto: "Todas as arestas foram anotadas.",
      pergunta: perguntar({
        situacao: "total", tipo: "contas", enunciado: `São ${m} arestas. Quantas posições da matriz estão preenchidas?`,
        certa: `${marcas}`,
        erradas: [
          { texto: `${dirigido ? 2 * m : m}`, porque: dirigido ? "Com direção, cada aresta é anotada uma só vez." : "Sem direção, cada aresta é anotada duas vezes." },
          { texto: `${n * n}`, porque: "Esse é o total de posições, com as vazias." },
        ],
        explicacao: dirigido ? "Cada seta preenche uma posição." : "São duas posições por aresta, o mesmo que a soma dos graus.",
      }),
    });
    quadro({
      fimDeTudo: true, texto: "As duas representações estão prontas e dizem a mesma coisa.",
      resultado: [`A matriz tem ${n * n} posições, e ${marcas} estão preenchidas.`,
        `As ${n} listas somam ${marcas} vizinhos.`],
    });
    return quadros;
  }

  function consultar(grafo) {
    const { quadros, quadro } = criarQuadros(grafo);
    const perguntar = S.criarPerguntas();
    const { dirigido, arestas } = grafo;
    const nomes = grafo.vertices.map((v) => v[0]);
    const [n, m] = [nomes.length, arestas.length];
    const ha = (u, v) => arestas.some(([a, b]) => (a === u && b === v) || (!dirigido && a === v && b === u));
    const saida = (u) => nomes.filter((v) => ha(u, v));
    const entrada = (v) => nomes.filter((u) => ha(u, v));
    const maior = (medida) => nomes.reduce((a, b) => (medida(b) > medida(a) ? b : a));
    const lista = (quais) => (quais.length > 1 ? `${quais.slice(0, -1).join(", ")} e ${quais.at(-1)}` : quais[0] || "ninguém");

    quadro({ texto: "O grafo está pronto. Agora, cada pergunta tem um lugar certo para olhar." });

    // 1. Há aresta? Com direção, a resposta depende do sentido.
    if (dirigido) {
      const [de, para] = arestas.find(([a, b]) => !ha(b, a));
      quadro({
        linha: "existe", texto: `Há aresta de ${para} para ${de}?`,
        pergunta: perguntar({
          situacao: "existe", tipo: "onde", enunciado: "Que posição da matriz responde?", certa: posicao(para, de),
          erradas: [
            { texto: posicao(de, para), porque: `Essa diz se há aresta de ${de} para ${para}.` },
            { texto: posicao(para, para), porque: `Essa ligaria ${para} a si mesmo.` },
          ],
          explicacao: `A linha é a de quem a seta sairia, ${para}. Basta olhar uma posição.`,
        }),
      });
      quadro({ linha: "existe", celulas: [[para, de]], listaDe: para, texto: `Não há aresta de ${para} para ${de}, embora haja de ${de} para ${para}. Na lista, é preciso procurar ${de} entre os vizinhos de ${para}.` });
    } else {
      const u = nomes[0];
      const v = nomes.find((x) => x !== u && !ha(u, x));
      quadro({
        linha: "existe", texto: `Há aresta entre ${u} e ${v}?`,
        pergunta: perguntar({
          situacao: "existe", tipo: "quanto", enunciado: "Quantas posições da matriz é preciso olhar?", certa: "1",
          erradas: [
            { texto: "2", porque: `${posicao(u, v)} e ${posicao(v, u)} dizem a mesma coisa.` },
            { texto: `${n}`, porque: "A linha inteira só é necessária para achar todos os vizinhos." },
          ],
          explicacao: `Basta ${posicao(u, v)}.`,
        }),
      });
      quadro({ linha: "existe", celulas: [[u, v]], listaDe: u, texto: `Não há aresta entre ${u} e ${v}. Na lista, é preciso procurar ${v} entre os vizinhos de ${u}.` });
    }

    // 2. Quem são os vizinhos?
    const w = maior((x) => saida(x).length);
    const grau = saida(w).length;
    quadro({
      linha: "vizinhos", texto: `Quem são os vizinhos de ${w}?`,
      pergunta: perguntar({
        situacao: "vizinhos", tipo: "quanto", enunciado: "Quantas posições da matriz é preciso ler?", certa: `${n}`,
        erradas: [
          { texto: `${grau}`, porque: `Esse é o número de vizinhos. A matriz só mostra quem são depois de lida a linha toda.` },
          { texto: `${n * n}`, porque: `Só interessa a linha de ${w}.` },
        ],
        explicacao: `É a linha inteira de ${w}. Na lista, são só ${grau}.`,
      }),
    });
    quadro({ linha: "vizinhos", linhaDe: w, listaDe: w, texto: `Os vizinhos de ${w} são ${lista(saida(w))}. A matriz leu ${n} posições, e a lista, ${grau}.` });

    // 3. Com direção, quem chega; sem direção, a posição espelhada.
    if (dirigido) {
      const x = maior((y) => entrada(y).length * 10 - saida(y).length);
      const [chegam, saem] = [entrada(x).length, saida(x).length];
      quadro({
        linha: "entrada", texto: `De quem saem as setas que chegam a ${x}?`,
        pergunta: perguntar({
          situacao: "entrada", tipo: "onde", enunciado: "Onde está a resposta na matriz?", certa: `Na coluna de ${x}`,
          erradas: [
            { texto: `Na linha de ${x}`, porque: `A linha mostra quem ${x} alcança.` },
            { texto: "Na diagonal", porque: "A diagonal ligaria cada vértice a ele mesmo." },
          ],
          explicacao: "A coluna é a de quem recebe a seta. Nas listas, é preciso procurar em todas.",
        }),
      });
      quadro({
        linha: "entrada", colunaDe: x, texto: `Na coluna de ${x}, as marcas estão nas linhas de ${lista(entrada(x))}.`,
        pergunta: perguntar({
          situacao: "grau", tipo: "contas", enunciado: `Qual é o grau de entrada de ${x}?`, certa: `${chegam}`,
          erradas: [
            { texto: `${saem}`, porque: "Esse é o grau de saída, a soma da linha." },
            { texto: `${chegam + saem}`, porque: "Essa é a soma da entrada com a saída." },
            { texto: `${chegam + 1}`, porque: "Conte de novo as marcas da coluna." },
          ],
          explicacao: "É a soma da coluna.",
        }),
      });
    } else {
      const [u, v, peso] = arestas.at(-1);
      quadro({
        linha: "existe", celulas: [[u, v]], texto: `A posição ${posicao(u, v)} guarda o peso ${peso}.`,
        pergunta: perguntar({
          situacao: "espelho", tipo: "onde", enunciado: "Que outra posição guarda o mesmo peso, da mesma aresta?", certa: posicao(v, u),
          erradas: [
            { texto: "Nenhuma", porque: "Sem direção, a aresta também vale na volta." },
            { texto: posicao(v, v), porque: "A diagonal ligaria o vértice a ele mesmo." },
          ],
          explicacao: "A matriz é simétrica: trocar a linha pela coluna não muda o valor.",
        }),
      });
      quadro({
        linha: "grau", linhaDe: v, listaDe: v, texto: `Agora, a linha e a lista de ${v}.`,
        pergunta: perguntar({
          situacao: "grau", tipo: "contas", enunciado: `Qual é o grau de ${v}?`, certa: `${saida(v).length}`,
          erradas: [
            { texto: `${saida(v).length + 1}`, porque: "Conte de novo os vizinhos." },
            { texto: `${n}`, porque: "Esse é o número de vértices." },
          ],
          explicacao: "É o tamanho da lista, ou o número de marcas na linha.",
        }),
      });
    }

    // 4. Quantas arestas, pela soma das listas.
    const soma = nomes.reduce((total, x) => total + saida(x).length, 0);
    quadro({
      linha: "arestas", texto: `As listas somam ${soma} vizinhos.`,
      pergunta: perguntar({
        situacao: "arestas", tipo: "contas", enunciado: "Quantas arestas o grafo tem?", certa: `${m}`,
        erradas: [
          { texto: `${dirigido ? 2 * m : soma}`, porque: dirigido ? "Com direção, cada aresta está em uma só lista." : "Sem direção, cada aresta está em duas listas." },
          { texto: `${n}`, porque: "Esse é o número de vértices." },
          { texto: `${m + 1}`, porque: "Conte de novo." },
        ],
        explicacao: dirigido ? "Com direção, a soma dos graus de saída é m." : "Sem direção, a soma dos graus é 2m.",
      }),
    });
    quadro({
      fimDeTudo: true, texto: "As consultas terminaram.",
      resultado: [`Para achar os vizinhos de todos, a matriz lê ${n * n} posições, e as listas, ${soma}.`],
    });
    return quadros;
  }

  const gerarQuadros = (etapa, grafo) => (etapa === "consultar" ? consultar : montar)(grafo);

  if (!naPagina) {
    module.exports = { CODIGO, gerarQuadros };
    return;
  }

  /* ===== 2. A interface ===== */

  S.definir("grafo", (pedido, reiniciar) => {
    const { el } = S;
    let semente = /^\d{1,6}$/.test(pedido.semente || "") ? Number(pedido.semente) : 1 + Math.floor(Math.random() * 9999);
    let grafo = null;

    const nomes = Object.fromEntries(Object.entries(S.GRAFOS).map(([chave, g]) => [chave, g.nome]));
    const etapa = S.escolha(ETAPAS, pedido.etapa, reiniciar);
    const qual = S.escolha(nomes, pedido.grafo, reiniciar);
    const outro = S.botao("Sortear outro", () => { semente += 1; reiniciar(); });

    const desenho = S.svg("svg", { class: "sim-arvore" });
    const matriz = el("table", { class: "sim-matriz", "aria-label": "Matriz de adjacência: a linha é a de onde a aresta sai, e a coluna, a de onde chega" });
    const listas = el("ul", { class: "sim-listas", "aria-label": "Listas de adjacência" });
    const codigo = el("pre", { class: "sim-codigo", tabindex: "0", "aria-label": "Código em Python, com a linha do passo destacada" });

    function desenharMatriz(q, valores) {
      const vazio = grafo.arestas[0].length === 3 ? "–" : "0";
      const vertices = grafo.vertices.map((v) => v[0]);
      matriz.replaceChildren(
        el("thead", {}, el("tr", {}, el("td", { style: "border: 0; background: none" }),
          ...vertices.map((v) => el("th", { scope: "col" }, v)))),
        el("tbody", {}, ...vertices.map((u) => el("tr", {}, el("th", { scope: "row" }, u),
          ...vertices.map((v) => {
            const valor = valores.get(u).get(v);
            const mudou = q.celulas.some(([a, b]) => a === u && b === v);
            const olhada = q.linhaDe === u || q.colunaDe === v;
            const classe = mudou ? "sim-atual" : olhada ? "sim-espera" : valor !== undefined ? "sim-feito" : "";
            return el("td", { class: classe }, valor === undefined ? vazio : String(valor));
          })))));
    }

    function desenharListas(q, valores) {
      listas.replaceChildren(...grafo.vertices.map(([u]) => {
        const vizinhos = [...valores.get(u)];
        return el("li", {}, el("span", { class: "sim-dono" }, u),
          el("ol", { class: "sim-fileira", "aria-label": `Vizinhos de ${u}` },
            ...(vizinhos.length ? vizinhos.map(([v, peso]) => {
              const novo = q.nova !== null && q.celulas.some(([a, b]) => a === u && b === v);
              return el("li", { class: novo ? "sim-atual" : q.listaDe === u ? "sim-espera" : "" },
                grafo.arestas[0].length === 3 ? `${v}: ${peso}` : v);
            }) : [el("li", { class: "sim-vazia" }, "vazia")])));
      }));
    }

    return {
      titulo: "Simulador de matriz e lista de adjacência",
      tipos: { matriz: "O que muda na matriz", listas: "O que muda nas listas", onde: "Onde olhar", quanto: "Quanto olhar", contas: "Contas" },
      ajustes: [el("label", {}, "Etapa", etapa), el("label", {}, "Grafo", qual), outro],
      palco: [S.titulo("O grafo"), desenho, S.titulo("A matriz. A linha é a de quem a aresta sai"), matriz],
      bastidores: [
        el("div", {}, S.titulo("As listas. Cada vértice, com os seus vizinhos"), listas),
        el("div", {}, S.titulo("Linha deste passo"), codigo),
      ],
      gerar() {
        outro.hidden = Boolean(S.GRAFOS[qual.value].arestas);
        grafo = S.criarGrafo(qual.value, semente);
        return gerarQuadros(etapa.value, grafo);
      },
      desenhar(q) {
        const valores = new Map(grafo.vertices.map(([v]) => [v, new Map()]));
        for (const [u, v, peso = 1] of grafo.arestas.slice(0, q.anotadas)) {
          valores.get(u).set(v, peso);
          if (!grafo.dirigido) valores.get(v).set(u, peso);
        }
        // Na consulta, as arestas em destaque são as da linha ou da coluna olhada.
        const destacada = ([u, v]) => q.linhaDe === u || q.colunaDe === v || (!grafo.dirigido && (q.linhaDe === v || q.colunaDe === u));
        S.desenharGrafo(desenho, grafo, {
          aresta: (k) => (k >= q.chegaram ? null
            : { classe: k === q.nova ? "sim-atual" : destacada(grafo.arestas[k]) ? "sim-espera" : "" }),
          vertice: (v) => ({ classe: v === q.linhaDe || v === q.colunaDe ? "sim-espera" : "" }),
        });
        desenharMatriz(q, valores);
        desenharListas(q, valores);
        S.desenharCodigo(codigo, CODIGO[etapa.value], q.linha);
      },
      resumo: (q) => q.resultado,
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
