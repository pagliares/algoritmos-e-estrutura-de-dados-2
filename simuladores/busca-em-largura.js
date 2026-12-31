/* Simulador da busca em largura. Carregue comum.js antes.
 *
 *   <div class="sim" data-sim="busca-em-largura" data-grafo="lojas" data-origem="A"></div>
 *
 *   data-grafo    lojas | seguidores | simples | dirigido (os dois últimos, sorteados)
 *   data-origem   nome do vértice; sem ele, o primeiro dos que alcançam mais vértices
 *   data-semente  número do sorteio, para repetir o mesmo grafo
 */
(function (global) {
  "use strict";
  const naPagina = typeof document !== "undefined";
  const S = naPagina ? global.Simulador : require("./comum.js");

  // O código é o da seção 5.2 do livro.
  const CODIGO = [
    ["def", "def busca_em_largura(grafo, origem):"],
    ["distancia", "    distancia = {origem: 0}"],
    ["anterior", "    anterior = {origem: None}"],
    ["fila", "    fila = deque([origem])"],
    ["while", "    while fila:"],
    ["sai", "        u = fila.popleft()"],
    ["for", "        for v in grafo[u]:"],
    ["se", "            if v not in distancia:"],
    ["anota", "                distancia[v] = distancia[u] + 1"],
    ["veio", "                anterior[v] = u"],
    ["entra", "                fila.append(v)"],
    ["devolve", "    return distancia, anterior"],
  ];
  const CAMINHO = [
    ["def", "def recuperar_caminho(anterior, destino):"],
    ["falta", "    if destino not in anterior:"],
    ["nada", "        return None"],
    ["vazio", "    caminho = []"],
    ["v", "    v = destino"],
    ["while", "    while v is not None:"],
    ["põe", "        caminho.append(v)"],
    ["volta", "        v = anterior[v]"],
    ["inverte", "    caminho.reverse()"],
    ["devolve", "    return caminho"],
  ];

  /* ===== 1. A busca, quadro a quadro ===== */

  const lista = (quais) => (quais.length > 1 ? `${quais.slice(0, -1).join(", ")} e ${quais.at(-1)}` : quais[0] || "Ninguém");
  const ligacoes = (d) => (d === 1 ? "1 aresta" : `${d} arestas`);

  // Os vizinhos ficam na ordem em que as arestas foram inseridas, como no livro.
  function criarVizinhos(grafo) {
    const vizinhos = new Map(grafo.vertices.map(([v]) => [v, []]));
    for (const [u, v] of grafo.arestas) {
      vizinhos.get(u).push(v);
      if (!grafo.dirigido) vizinhos.get(v).push(u);
    }
    return vizinhos;
  }

  function buscar(vizinhos, origem) {
    const distancia = new Map([[origem, 0]]);
    for (const u of distancia.keys()) { // o Map percorre também o que entra durante o laço
      for (const v of vizinhos.get(u)) if (!distancia.has(v)) distancia.set(v, distancia.get(u) + 1);
    }
    return distancia;
  }

  function melhorOrigem(grafo) {
    const vizinhos = criarVizinhos(grafo);
    const nota = (v) => { const d = buscar(vizinhos, v); return d.size * 100 + Math.max(...d.values()); };
    return grafo.vertices.map((v) => v[0]).reduce((a, b) => (nota(b) > nota(a) ? b : a));
  }

  // Em cada quadro: `fila`; `distancia` e `anterior`, como estão no passo;
  // `atual`, quem saiu da fila; `novos`, quem acabou de entrar; `caminho`, o
  // trecho já recuperado, do destino para a origem; e `linha`, a do código.
  function gerarQuadros(grafo, origem) {
    const quadros = [];
    const perguntar = S.criarPerguntas();
    const vizinhos = criarVizinhos(grafo);
    const nomes = grafo.vertices.map((v) => v[0]);
    const distancia = new Map([[origem, 0]]);
    const anterior = new Map([[origem, null]]);
    const fila = [origem];
    const quadro = (campos) => quadros.push({
      fila: [...fila], distancia: new Map(distancia), anterior: new Map(anterior),
      atual: null, novos: [], caminho: null, linha: null, ...campos,
    });

    function perguntaSai() {
      if (fila.length < 2) return null;
      const ultimo = fila.at(-1);
      const terminado = [...distancia.keys()].find((v) => !fila.includes(v));
      const fora = nomes.find((v) => !distancia.has(v));
      return perguntar({
        situacao: "sai", tipo: "fila", enunciado: "Que vértice sai da fila agora?", certa: fila[0],
        erradas: [
          { texto: ultimo, porque: `${ultimo} foi o último a entrar. Quem tira o último é a pilha.` },
          ...(terminado ? [{ texto: terminado, porque: `${terminado} já saiu da fila e não volta.` }] : []),
          ...(fora ? [{ texto: fora, porque: `${fora} ainda não foi visitado e nem está na fila.` }] : []),
        ],
        explicacao: `Sai quem entrou primeiro, ${fila[0]}.`,
      });
    }

    function perguntaEntram(u, novos) {
      const todos = vizinhos.get(u);
      if (!todos.length) return null;
      const visitados = todos.filter((v) => distancia.has(v));
      const esperando = todos.filter((v) => fila.includes(v));
      const semFila = todos.filter((v) => !fila.includes(v));
      const erradas = [];
      if (esperando.length) {
        erradas.push({
          texto: lista(todos.filter((v) => novos.includes(v) || esperando.includes(v))),
          porque: `${lista(esperando)} já ${esperando.length > 1 ? "estão" : "está"} na fila. Quem entra é marcado na hora e não entra de novo.`,
        });
      }
      if (visitados.length) erradas.push({ texto: lista(todos), porque: `${lista(visitados)} já ${visitados.length > 1 ? "foram visitados" : "foi visitado"}.` });
      if (visitados.length && esperando.length) erradas.push({ texto: lista(semFila), porque: "Quem já saiu da fila também está marcado e não volta." });
      if (novos.length > 1) erradas.push({ texto: `Só ${novos[0]}`, porque: "Entram todos os vizinhos não visitados, e não só o primeiro." });
      if (novos.length) erradas.push({ texto: "Ninguém", porque: `${lista(novos)} ainda não ${novos.length > 1 ? "foram visitados" : "foi visitado"}.` });
      const longe = nomes.filter((v) => !distancia.has(v) && !todos.includes(v));
      if (longe.length) erradas.push({ texto: lista(longe), porque: `Não há aresta de ${u} para ${longe.length > 1 ? "eles" : "ele"}.` });
      erradas.push({ texto: u, porque: `${u} acabou de sair da fila.` });
      return perguntar({
        situacao: novos.length ? "entram" : "ninguém", tipo: "visitados", enunciado: "Quem entra na fila?",
        certa: lista(novos), erradas,
        explicacao: `Os vizinhos de ${u} são ${lista(todos)}. ${novos.length ? `Entram os que ainda não têm distância: ${lista(novos)}.` : "Todos já têm distância."}`,
      });
    }

    function perguntaDistancia(u, novos) {
      const d = distancia.get(u);
      const erradas = [
        { texto: `${d}`, porque: `Essa é a distância de ${u}. Falta contar a aresta até o vizinho.` },
        { texto: `${d + 2}`, porque: `De ${u} até o vizinho há só uma aresta.` },
      ];
      const certa = `${d + 1}`;
      return perguntar({
        situacao: "distancia", tipo: "distancia", enunciado: `Que distância anotamos para ${lista(novos)}?`, certa, erradas,
        explicacao: `É a distância de ${u}, ${d}, mais 1.`,
        ordem: [`${d}`, `${d + 1}`, `${d + 2}`],
      });
    }

    quadro({ linha: "fila", texto: `A busca começa em ${origem}, que recebe a distância 0 e entra na fila. Ele não tem anterior.` });
    while (fila.length) {
      const u = fila[0];
      if (fila.length > 1) quadro({ linha: "while", texto: `Esperam na fila: ${lista(fila)}.`, pergunta: perguntaSai() });
      fila.shift();
      const todos = vizinhos.get(u);
      const novos = todos.filter((v) => !distancia.has(v));
      quadro({
        atual: u, linha: todos.length ? "for" : "sai",
        texto: `${u} sai da fila. ${todos.length ? "Agora, olhamos os vizinhos." : "Não há vizinhos para olhar."}`,
        pergunta: perguntaEntram(u, novos),
      });
      if (novos.length) {
        quadro({ atual: u, linha: "se", novos, texto: `${novos.length > 1 ? "Ainda não têm" : "Ainda não tem"} distância: ${lista(novos)}.`, pergunta: perguntaDistancia(u, novos) });
        for (const v of novos) {
          distancia.set(v, distancia.get(u) + 1);
          anterior.set(v, u);
          fila.push(v);
        }
        quadro({
          atual: u, linha: "entra", novos,
          texto: `${lista(novos)} ${novos.length > 1 ? "recebem" : "recebe"} a distância ${distancia.get(u) + 1} e o anterior ${u}, e ${novos.length > 1 ? "entram" : "entra"} na fila.`,
        });
      } else if (todos.length) {
        quadro({ atual: u, linha: "se", texto: `Todos os vizinhos de ${u} já foram visitados. Ninguém entra.` });
      }
    }

    // O caminho até o último vértice alcançado, que é um dos mais distantes.
    const destino = [...distancia.keys()].at(-1);
    const fora = nomes.filter((v) => !distancia.has(v));
    const resultado = [`Ordem da visita: ${[...distancia.keys()].join(", ")}.`];
    if (fora.length) resultado.push(`Não ${fora.length > 1 ? "alcançados" : "alcançado"}: ${lista(fora)}.`);
    quadro({ linha: "devolve", texto: "A fila está vazia, e a busca terminou." });
    if (destino !== origem) {
      const caminho = [destino];
      quadro({ caminho: [...caminho], linha: "v", texto: `Qual é o caminho até ${destino}? Começamos pelo fim.` });
      for (let v = destino; anterior.get(v) !== null; v = anterior.get(v)) {
        const a = anterior.get(v);
        const deQuemChega = nomes.filter((x) => x !== a && x !== v && vizinhos.get(x).includes(v));
        const outros = nomes.filter((x) => x !== a && x !== v && !deQuemChega.includes(x));
        quadros.at(-1).pergunta = perguntar({
          situacao: "volta", tipo: "caminho", enunciado: `Quem vem antes de ${v} no caminho?`, certa: a,
          erradas: [
            ...deQuemChega.map((x) => ({ texto: x, porque: `Há aresta entre ${x} e ${v}, mas não foi ${x} que pôs ${v} na fila.` })),
            ...outros.map((x) => ({ texto: x, porque: `Não há aresta de ${x} para ${v}.` })),
          ],
          explicacao: `O anterior de ${v} é ${a}.`,
        });
        caminho.push(a);
        quadro({ caminho: [...caminho], linha: "volta", texto: a === origem ? `Chegamos a ${a}, a origem, que não tem anterior.` : `${a} entra no caminho.` });
      }
      const inteiro = [...caminho].reverse();
      resultado.push(`Caminho até ${destino}: ${inteiro.join(", ")}, com ${ligacoes(inteiro.length - 1)}.`);
      quadro({ caminho, linha: "inverte", fimDeTudo: true, resultado, texto: `Ao contrário, o caminho é ${inteiro.join(", ")}.` });
    } else {
      quadro({ linha: "devolve", fimDeTudo: true, resultado, texto: `De ${origem} não se chega a nenhum outro vértice.` });
    }
    return quadros;
  }

  if (!naPagina) {
    module.exports = { CODIGO, CAMINHO, criarVizinhos, buscar, melhorOrigem, gerarQuadros };
    return;
  }

  /* ===== 2. A interface ===== */

  S.definir("busca-em-largura", (pedido, reiniciar) => {
    const { el } = S;
    let semente = /^\d{1,6}$/.test(pedido.semente || "") ? Number(pedido.semente) : 1 + Math.floor(Math.random() * 9999);
    let grafo = null;
    let origemPedida = pedido.origem;

    const nomes = Object.fromEntries(Object.entries(S.GRAFOS).map(([chave, g]) => [chave, g.nome]));
    const qual = S.escolha(nomes, pedido.grafo, () => { grafo = null; reiniciar(); });
    const origem = el("select", { onchange: () => reiniciar() });
    const outro = S.botao("Sortear outro", () => { semente += 1; grafo = null; reiniciar(); });

    const desenho = S.svg("svg", { class: "sim-arvore" });
    const fila = el("ol", { class: "sim-fileira", "aria-label": "Fila, do primeiro ao último" });
    const tabela = el("table", { class: "sim-matriz", "aria-label": "Distância e anterior de cada vértice" });
    const caminho = el("ol", { class: "sim-fileira", "aria-label": "Caminho recuperado, do destino para a origem" });
    const parteDoCaminho = el("div", {}, S.titulo("Caminho, do fim para o começo"), caminho);
    const codigo = el("pre", { class: "sim-codigo", tabindex: "0", "aria-label": "Código em Python, com a linha do passo destacada" });

    // Um grafo novo traz outros vértices para o campo da origem.
    function trocarGrafo() {
      grafo = S.criarGrafo(qual.value, semente);
      const vertices = grafo.vertices.map((v) => v[0]);
      origem.replaceChildren(...vertices.map((v) => el("option", { value: v }, v)));
      origem.value = vertices.includes(origemPedida) ? origemPedida : melhorOrigem(grafo);
      origemPedida = null;
    }

    const fileira = (onde, itens, classe) => onde.replaceChildren(...(itens.length
      ? itens.map((v) => el("li", { class: classe(v) }, v)) : [el("li", { class: "sim-vazia" }, "vazia")]));

    return {
      titulo: "Simulador de busca em largura",
      tipos: { fila: "Quem sai da fila", visitados: "Quem entra na fila", distancia: "Distância", caminho: "Caminho" },
      ajustes: [el("label", {}, "Grafo", qual), el("label", {}, "Origem", origem), outro],
      palco: [S.titulo("O grafo, com as distâncias já anotadas"), desenho, S.titulo("Fila. Sai pela esquerda, entra pela direita"), fila],
      bastidores: [
        el("div", {}, S.titulo("O que a busca anotou"), tabela, parteDoCaminho),
        el("div", {}, S.titulo("Linha deste passo"), codigo),
      ],
      gerar() {
        outro.hidden = Boolean(S.GRAFOS[qual.value].arestas);
        if (!grafo) trocarGrafo();
        return gerarQuadros(grafo, origem.value);
      },
      desenhar(q) {
        const noCaminho = (v) => q.caminho !== null && q.caminho.includes(v);
        const situacao = (v) => {
          if (q.caminho) return noCaminho(v) ? "sim-atual" : q.distancia.has(v) ? "" : "sim-fora";
          return v === q.atual ? "sim-atual" : q.fila.includes(v) ? "sim-espera" : q.distancia.has(v) ? "sim-feito" : "";
        };
        S.desenharGrafo(desenho, { ...grafo, arestas: grafo.arestas.map(([u, v]) => [u, v]) }, {
          vertice: (v) => ({ classe: situacao(v), nota: q.distancia.has(v) ? `${q.distancia.get(v)}` : null }),
          aresta: (k) => {
            const [u, v] = grafo.arestas[k];
            const trouxe = q.anterior.get(v) === u || (!grafo.dirigido && q.anterior.get(u) === v);
            if (q.caminho) return { classe: trouxe && noCaminho(u) && noCaminho(v) ? "sim-atual" : "" };
            const olhada = u === q.atual || (!grafo.dirigido && v === q.atual);
            return { classe: olhada ? "sim-atual" : trouxe ? "sim-feito" : "" };
          },
        });
        fileira(fila, q.fila, (v) => (q.novos.includes(v) ? "sim-atual" : "sim-espera"));
        const novo = (v) => (q.novos.includes(v) && q.distancia.has(v) ? "sim-atual" : q.distancia.has(v) ? "sim-feito" : "");
        tabela.replaceChildren(
          el("thead", {}, el("tr", {}, ...["Vértice", "Distância", "Anterior"].map((nome) => el("th", { scope: "col" }, nome)))),
          el("tbody", {}, ...grafo.vertices.map(([v]) => el("tr", {}, el("th", { scope: "row" }, v),
            el("td", { class: novo(v) }, q.distancia.has(v) ? `${q.distancia.get(v)}` : ""),
            el("td", { class: novo(v) }, q.distancia.has(v) ? q.anterior.get(v) || "–" : "")))));
        parteDoCaminho.hidden = !q.caminho;
        fileira(caminho, q.caminho || [], () => "sim-atual");
        S.desenharCodigo(codigo, q.caminho ? CAMINHO : CODIGO, q.linha);
      },
      resumo: (q) => q.resultado,
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
