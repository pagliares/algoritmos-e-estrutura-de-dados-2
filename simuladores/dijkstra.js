/* Simulador do algoritmo de Dijkstra. Carregue comum.js antes.
 *
 *   <div class="sim" data-sim="dijkstra" data-etapa="tabela" data-grafo="lojas" data-origem="A"></div>
 *
 *   data-etapa    tabela (escolhe o menor olhando a tabela) | heap (com entradas velhas)
 *   data-grafo    lojas | negativo | sorteado
 *   data-origem   nome do vértice; sem ele, um dos que têm mais melhoras de distância
 *   data-semente  número do sorteio, para repetir o mesmo grafo
 */
(function (global) {
  "use strict";
  const naPagina = typeof document !== "undefined";
  const S = naPagina ? global.Simulador : require("./comum.js");

  // Os códigos são os da seção 6.1 do livro.
  const RELAXAR = [
    ["for", "        for v, peso in grafo[u].items():"],
    ["novo", "            novo = distancia[u] + peso"],
    ["se", "            if v not in distancia or novo < distancia[v]:"],
    ["anota", "                distancia[v] = novo"],
    ["veio", "                anterior[v] = u"],
  ];
  const INICIO = [
    ["distancia", "    distancia = {origem: 0}"],
    ["anterior", "    anterior = {origem: None}"],
    ["fechados", "    fechados = set()"],
  ];
  const CODIGOS = {
    tabela: [
      ["def", "def dijkstra_simples(grafo, origem):"],
      ...INICIO,
      ["while", "    while len(fechados) < len(distancia):"],
      ["abertos", "        abertos = [v for v in distancia if v not in fechados]"],
      ["sai", "        u = min(abertos, key=lambda v: (distancia[v], v))"],
      ["fecha", "        fechados.add(u)"],
      ...RELAXAR,
      ["devolve", "    return distancia, anterior"],
    ],
    heap: [
      ["def", "def dijkstra(grafo, origem):"],
      ...INICIO,
      ["heap", "    heap = [(0, origem)]"],
      ["while", "    while heap:"],
      ["sai", "        _, u = heapq.heappop(heap)"],
      ["velha", "        if u in fechados:"],
      ["ignora", "            continue"],
      ["fecha", "        fechados.add(u)"],
      ...RELAXAR,
      ["entra", "                heapq.heappush(heap, (novo, v))"],
      ["devolve", "    return distancia, anterior"],
    ],
  };

  const NEGATIVO = {
    nome: "Com um peso negativo", dirigido: true,
    vertices: [["A", 35, 115], ["B", 205, 45], ["C", 205, 205], ["D", 375, 45]],
    arestas: [["A", "B", 2], ["A", "C", 5], ["B", "D", 3], ["C", "B", -4]],
  };
  const NOMES = { lojas: S.GRAFOS.lojas.nome, negativo: NEGATIVO.nome, sorteado: "Sorteado" };

  /* ===== 1. A busca, quadro a quadro ===== */

  const lista = (quais) => (quais.length > 1 ? `${quais.slice(0, -1).join(", ")} e ${quais.at(-1)}` : quais[0] || "Ninguém");
  const numero = (x) => `${x}`.replace("-", "−");
  const conta = (d, peso) => (peso < 0 ? `${numero(d)} − ${-peso}` : `${numero(d)} + ${peso}`);

  // Os vizinhos, com os pesos, na ordem em que as arestas foram inseridas, como no livro.
  function criarVizinhos(grafo) {
    const vizinhos = new Map(grafo.vertices.map(([v]) => [v, new Map()]));
    for (const [u, v, peso] of grafo.arestas) {
      vizinhos.get(u).set(v, peso);
      if (!grafo.dirigido) vizinhos.get(v).set(u, peso);
    }
    return vizinhos;
  }

  const antes = (a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0);

  // A busca inteira, sem quadros: para escolher a origem e para os testes.
  function buscar(vizinhos, origem) {
    const distancia = new Map([[origem, 0]]);
    const anterior = new Map([[origem, null]]);
    const fechados = [];
    let melhoras = 0;
    while (fechados.length < distancia.size) {
      const u = [...distancia.keys()].filter((v) => !fechados.includes(v))
        .reduce((a, b) => (antes([distancia.get(b), b], [distancia.get(a), a]) < 0 ? b : a));
      fechados.push(u);
      for (const [v, peso] of vizinhos.get(u)) {
        const novo = distancia.get(u) + peso;
        if (distancia.has(v) && novo >= distancia.get(v)) continue;
        if (distancia.has(v)) melhoras += 1;
        distancia.set(v, novo);
        anterior.set(v, u);
      }
    }
    return { distancia, anterior, fechados, melhoras };
  }

  function melhorOrigem(grafo) {
    const vizinhos = criarVizinhos(grafo);
    const nota = (v) => { const b = buscar(vizinhos, v); return b.distancia.size * 100 + b.melhoras; };
    return grafo.vertices.map((v) => v[0]).reduce((a, b) => (nota(b) > nota(a) ? b : a));
  }

  // O sorteado alcança todos os vértices e tem pelo menos uma melhora.
  function criarGrafo(qual, semente) {
    if (qual === "lojas") return S.GRAFOS.lojas;
    if (qual === "negativo") return NEGATIVO;
    for (let k = 0; ; k++) {
      const grafo = S.criarGrafo("simples", semente + 10000 * k);
      const b = buscar(criarVizinhos(grafo), melhorOrigem(grafo));
      if (b.distancia.size === grafo.vertices.length && b.melhoras) return grafo;
    }
  }

  // Em cada quadro: `distancia`, `anterior` e `fechados`, como estão no passo;
  // `heap`, as entradas em ordem, cada uma [distância, vértice]; `saiu`, a entrada
  // que acabou de sair; `atual`, quem fechou; `olhada`, o vizinho do momento;
  // `novas`, as entradas recém-inseridas; `caminho`, do destino para a origem.
  function gerarQuadros(grafo, origem, etapa) {
    const comHeap = etapa === "heap";
    const quadros = [];
    const perguntar = S.criarPerguntas();
    const vizinhos = criarVizinhos(grafo);
    const nomes = grafo.vertices.map((v) => v[0]);
    const distancia = new Map([[origem, 0]]);
    const anterior = new Map([[origem, null]]);
    const fechados = [];
    const heap = [[0, origem]];
    let entradas = 1;
    let ignoradas = 0;
    let avisado = false; // com peso negativo, um fechado melhorou
    const quadro = (campos) => quadros.push({
      distancia: new Map(distancia), anterior: new Map(anterior), fechados: [...fechados],
      heap: heap.map((e) => [...e]), saiu: null, atual: null, olhada: null, novas: [], caminho: null, linha: null, ...campos,
    });
    const escrita = ([d, v]) => `${numero(d)} ${v}`;
    const abertos = () => [...distancia.keys()].filter((v) => !fechados.includes(v));

    function perguntaFecha() {
      const quais = abertos();
      if (quais.length < 2) return null;
      const certa = quais.reduce((a, b) => (antes([distancia.get(b), b], [distancia.get(a), a]) < 0 ? b : a));
      const d = distancia.get(certa);
      const ultimo = fechados.at(-1);
      // O erro mais comum: seguir a aresta mais leve, sem somar o que já foi gasto.
      const leve = ultimo && [...vizinhos.get(ultimo)].filter(([v]) => quais.includes(v)).sort((a, b) => a[1] - b[1])[0];
      const primeiro = quais[0];
      const outros = quais.filter((v) => v !== certa).sort((a, b) => distancia.get(b) - distancia.get(a));
      const porque = (v) => (distancia.get(v) === d ? `${v} empata com ${certa}. No empate, vale a ordem alfabética.`
        : `${v} tem distância ${numero(distancia.get(v))}, e há uma aberta menor.`);
      return perguntar({
        situacao: "fecha", tipo: "fecha", enunciado: "Que vértice fecha agora?", certa,
        erradas: [
          ...(leve && leve[0] !== certa ? [{ texto: leve[0], porque: `A aresta de ${ultimo} até ${leve[0]} é leve, mas o que conta é a distância desde a origem.` }] : []),
          ...(primeiro !== certa ? [{ texto: primeiro, porque: `${porque(primeiro)} Não importa quem apareceu antes.` }] : []),
          ...outros.map((v) => ({ texto: v, porque: porque(v) })),
          ...fechados.slice(-1).map((v) => ({ texto: v, porque: `${v} já fechou.` })),
        ],
        explicacao: `${certa} tem a menor distância entre os abertos, ${numero(d)}.`,
      });
    }

    function perguntaSai() {
      if (heap.length < 2) return null;
      const certa = heap[0];
      const ultima = heap.at(-1);
      const erradas = heap.slice(1).filter((e) => e !== ultima)
        .map((e) => ({ texto: escrita(e), porque: `${numero(e[0])} não é a menor distância do heap.` }));
      if (ultima[0] === certa[0]) erradas.unshift({ texto: escrita(ultima), porque: "As distâncias empatam, e então decide o nome." });
      else erradas.unshift({ texto: escrita(ultima), porque: "Essa é a maior. O heap é de mínimo." });
      return perguntar({
        situacao: "sai", tipo: "fecha", enunciado: "Que entrada sai do heap agora?", certa: escrita(certa), erradas,
        explicacao: `Sai a menor, ${escrita(certa)}.`,
      });
    }

    function perguntaVale([d, u]) {
      if (u === origem && fechados.length === 0) return null;
      const velha = fechados.includes(u);
      return perguntar({
        situacao: velha ? "velha" : "vale", tipo: "vale", enunciado: `O que fazemos com a entrada ${escrita([d, u])}?`,
        certa: velha ? "Ignorar" : `Fechar ${u}`,
        erradas: velha
          ? [{ texto: `Fechar ${u}`, porque: `${u} já está fechado.` },
            { texto: `Trocar a distância de ${u} por ${numero(d)}`, porque: "A distância anotada não é pior que essa." }]
          : [{ texto: "Ignorar", porque: `${u} ainda não fechou. É a primeira entrada dele a sair.` },
            { texto: "Inserir de novo", porque: "Uma entrada só é inserida quando uma distância é anotada." }],
        explicacao: velha ? `Uma entrada de ${u} já saiu antes, e ele fechou.` : `${u} ainda está aberto, e a entrada traz a distância dele.`,
      });
    }

    function perguntaRelaxa(u, v, peso) {
      const d = distancia.get(u);
      const novo = d + peso;
      const tem = distancia.has(v);
      const velha = distancia.get(v);
      const melhora = !tem || novo < velha;
      const recebe = (x) => `${tem ? "Troca por" : "Recebe"} ${numero(x)}, com anterior ${u}`;
      const fica = tem ? `Continua com ${numero(velha)}` : null;
      const erradas = [];
      if (tem && melhora) erradas.push({ texto: fica, porque: `Por ${u}, a conta dá ${numero(novo)}, que é menor.` });
      if (tem && !melhora) erradas.push({ texto: recebe(novo), porque: novo === velha ? "A conta empata. Só trocamos quando melhora." : `${numero(novo)} é pior que ${numero(velha)}.` });
      if (d !== 0) erradas.push({ texto: recebe(peso), porque: `Falta somar a distância de ${u}, ${numero(d)}.` });
      if (tem && velha + peso !== novo) erradas.push({ texto: recebe(velha + peso), porque: `A conta parte da distância de ${u}, e não da de ${v}.` });
      if (!tem) erradas.push({ texto: "Continua sem distância", porque: `Há uma aresta de ${u} para ${v}, então ${v} foi alcançado.` });
      return perguntar({
        situacao: !tem ? "nova" : melhora ? "melhora" : "fica", tipo: "relaxa",
        enunciado: `O que acontece com a distância de ${v}?`, certa: melhora ? recebe(novo) : fica, erradas,
        explicacao: `Por ${u}, são ${conta(d, peso)} = ${numero(novo)}. ${!tem ? `${v} ainda não tinha distância.` : melhora ? `É menor que ${numero(velha)}.` : novo === velha ? `É igual a ${numero(velha)}, e não melhora.` : `É maior que ${numero(velha)}.`}`,
      });
    }

    function perguntaEntram(u) {
      const todas = [...vizinhos.get(u)];
      if (!todas.length) return null;
      const d = distancia.get(u);
      const texto = (quais) => (quais.length ? lista(quais.map(([v, x]) => escrita([x, v]))) : "Nenhuma");
      const comConta = todas.map(([v, peso]) => [v, d + peso]);
      const certas = comConta.filter(([v, x]) => !distancia.has(v) || x < distancia.get(v));
      const ineditas = certas.filter(([v]) => !distancia.has(v));
      const semFechados = comConta.filter(([v]) => !fechados.includes(v));
      const erradas = [
        { texto: texto(ineditas), porque: "Uma distância que melhora também gera uma entrada." },
        { texto: texto(semFechados), porque: "Só geram entrada as contas menores que a distância anotada." },
        ...(d !== 0 ? [{ texto: texto(certas.map(([v]) => [v, vizinhos.get(u).get(v)])), porque: `Falta somar a distância de ${u}, ${numero(d)}.` }] : []),
        { texto: texto(comConta), porque: "Só geram entrada as contas menores que a distância anotada." },
        { texto: "Nenhuma", porque: "Há pelo menos uma distância que melhora." },
      ].filter((e) => e.texto !== texto(certas));
      return perguntar({
        situacao: certas.length ? "entram" : "nenhuma", tipo: "entram", enunciado: "Que entradas vão para o heap?",
        certa: texto(certas), erradas,
        explicacao: `As contas são ${lista(todas.map(([v, peso]) => `${v}: ${conta(d, peso)} = ${numero(d + peso)}`))}. ${certas.length ? "Entram as que dão uma distância a quem não tinha ou melhoram a anotada." : "Nenhuma melhora a distância anotada."}`,
      });
    }

    quadro({
      linha: comHeap ? "heap" : "distancia",
      texto: `A busca começa em ${origem}, com distância 0 e sem anterior.${comHeap ? " A primeira entrada do heap é a dele." : " Ele está aberto."}`,
    });
    while (comHeap ? heap.length : abertos().length) {
      let u;
      let saiu = null;
      if (comHeap) {
        if (heap.length > 1) quadro({ linha: "while", texto: `Há ${heap.length} entradas no heap.`, pergunta: perguntaSai() });
        saiu = heap.shift();
        u = saiu[1];
        quadro({ linha: "velha", saiu, texto: `Saiu a entrada ${escrita(saiu)}. ${u} já fechou?`, pergunta: perguntaVale(saiu) });
        if (fechados.includes(u)) {
          ignoradas += 1;
          quadro({ linha: "ignora", saiu, texto: `${u} já tinha fechado, e a entrada é ignorada.` });
          continue;
        }
      } else {
        if (abertos().length > 1) quadro({ linha: "abertos", texto: `Estão abertos: ${lista(abertos().map((v) => `${v}, com ${numero(distancia.get(v))}`))}.`, pergunta: perguntaFecha() });
        u = abertos().reduce((a, b) => (antes([distancia.get(b), b], [distancia.get(a), a]) < 0 ? b : a));
      }
      const pergunta = comHeap ? perguntaEntram(u) : null;
      fechados.push(u);
      const todos = [...vizinhos.get(u)];
      quadro({
        linha: "fecha", atual: u, saiu,
        texto: `${u} fecha com distância ${numero(distancia.get(u))}. ${todos.length ? `${todos.length > 1 ? "Os vizinhos dele são" : "O vizinho dele é"} ${lista(todos.map((par) => par[0]))}.` : "Não há vizinhos para olhar."}`,
        pergunta,
      });
      for (const [v, peso] of todos) {
        const novo = distancia.get(u) + peso;
        const tem = distancia.has(v);
        const velha = distancia.get(v);
        const fechado = fechados.includes(v);
        const melhora = !tem || novo < velha;
        const c = `${conta(distancia.get(u), peso)} = ${numero(novo)}`;
        if (!comHeap && !fechado) quadro({ linha: "novo", atual: u, olhada: v, texto: `A aresta de ${u} até ${v} tem peso ${numero(peso)}.`, pergunta: perguntaRelaxa(u, v, peso) });
        const novas = [];
        if (melhora) {
          distancia.set(v, novo);
          anterior.set(v, u);
          if (comHeap) {
            const entrada = [novo, v];
            heap.push(entrada);
            heap.sort(antes);
            novas.push(escrita(entrada));
            entradas += 1;
          }
        }
        const fim = comHeap && melhora ? ` Entra ${novas[0]}.` : "";
        let texto;
        if (!tem) texto = `${v} recebe a distância ${c} e o anterior ${u}.${fim}`;
        else if (melhora && fechado) {
          avisado = true;
          texto = `${c}, menor que ${numero(velha)}. Mas ${v} já tinha fechado! A distância dele muda, e quem foi calculado a partir do ${numero(velha)} não é corrigido.${fim}`;
        } else if (melhora) texto = `${v} troca ${numero(velha)} por ${c}, e o anterior passa a ser ${u}.${fim}`;
        else if (fechado) texto = `${v} já fechou, com ${numero(velha)}. A conta, ${c}, não melhora.`;
        else texto = `${v} continua com ${numero(velha)}, porque ${c} não é menor.`;
        quadro({ linha: melhora ? (comHeap ? "entra" : "veio") : "se", atual: u, olhada: v, novas, texto });
      }
    }

    // O caminho até o vértice mais longe, o último a fechar.
    const destino = fechados.at(-1);
    const fora = nomes.filter((v) => !distancia.has(v));
    const resultado = [`Ordem em que fecharam: ${fechados.join(", ")}.`];
    if (fora.length) resultado.push(`Não ${fora.length > 1 ? "alcançados" : "alcançado"}: ${lista(fora)}.`);
    if (comHeap) resultado.push(`Entradas no heap: ${entradas}. Ignoradas: ${ignoradas}.`);
    quadro({ linha: "devolve", texto: `${comHeap ? "O heap está vazio" : "Não há mais vértices abertos"}, e a busca terminou.` });
    if (destino === origem) {
      quadro({ linha: "devolve", fimDeTudo: true, resultado, texto: `De ${origem} não se chega a nenhum outro vértice.` });
      return quadros;
    }
    const caminho = [destino];
    quadro({ caminho: [...caminho], linha: "devolve", texto: `Qual é o caminho até ${destino}? Começamos pelo fim.` });
    for (let v = destino; anterior.get(v) !== null; v = anterior.get(v)) {
      const a = anterior.get(v);
      const ligados = nomes.filter((x) => x !== a && vizinhos.get(x).has(v));
      const outros = nomes.filter((x) => x !== a && x !== v && !ligados.includes(x));
      quadros.at(-1).pergunta = perguntar({
        situacao: "volta", tipo: "caminho", enunciado: `Quem vem antes de ${v} no caminho?`, certa: a,
        erradas: [
          ...ligados.map((x) => ({ texto: x, porque: `Há aresta entre ${x} e ${v}, mas não foi por ${x} que ${v} ficou com a menor distância.` })),
          ...outros.map((x) => ({ texto: x, porque: `Não há aresta de ${x} para ${v}.` })),
        ],
        explicacao: `O anterior de ${v} é ${a}.`,
      });
      caminho.push(a);
      quadro({ caminho: [...caminho], linha: "devolve", texto: a === origem ? `Chegamos a ${a}, a origem.` : `${a} entra no caminho.` });
    }
    const inteiro = [...caminho].reverse();
    const custo = inteiro.slice(1).reduce((soma, v, k) => soma + vizinhos.get(inteiro[k]).get(v), 0);
    resultado.push(`Caminho até ${destino}: ${inteiro.join(", ")}. Custo: ${numero(custo)}.`);
    if (custo !== distancia.get(destino)) resultado.push(`A distância anotada de ${destino} é ${numero(distancia.get(destino))}, e o caminho custa ${numero(custo)}. A resposta está errada, por causa do peso negativo.`);
    else if (avisado) resultado.push("Um vértice fechado mudou de distância. Com peso negativo, a resposta não é confiável.");
    quadro({ caminho, linha: "devolve", fimDeTudo: true, resultado, texto: `Ao contrário, o caminho é ${inteiro.join(", ")}.` });
    return quadros;
  }

  if (!naPagina) {
    module.exports = { CODIGOS, criarVizinhos, buscar, melhorOrigem, criarGrafo, gerarQuadros };
    return;
  }

  /* ===== 2. A interface ===== */

  S.definir("dijkstra", (pedido, reiniciar) => {
    const { el } = S;
    let semente = /^\d{1,6}$/.test(pedido.semente || "") ? Number(pedido.semente) : 1 + Math.floor(Math.random() * 9999);
    let grafo = null;
    let origemPedida = pedido.origem;

    const etapa = S.escolha({ tabela: "Com a tabela", heap: "Com o heap" }, pedido.etapa, () => reiniciar());
    const qual = S.escolha(NOMES, pedido.grafo, () => { grafo = null; reiniciar(); });
    const origem = el("select", { onchange: () => reiniciar() });
    const outro = S.botao("Sortear outro", () => { semente += 1; grafo = null; reiniciar(); });

    const desenho = S.svg("svg", { class: "sim-arvore" });
    const heap = el("ol", { class: "sim-fileira", "aria-label": "Entradas do heap, da menor para a maior" });
    const parteDoHeap = el("div", {}, S.titulo("Entradas do heap, da menor para a maior"), heap);
    const tabela = el("table", { class: "sim-matriz", "aria-label": "Distância, anterior e situação de cada vértice" });
    const caminho = el("ol", { class: "sim-fileira", "aria-label": "Caminho recuperado, do destino para a origem" });
    const parteDoCaminho = el("div", {}, S.titulo("Caminho, do fim para o começo"), caminho);
    const codigo = el("pre", { class: "sim-codigo", tabindex: "0", "aria-label": "Código em Python, com a linha do passo destacada" });

    // Um grafo novo traz outros vértices para o campo da origem.
    function trocarGrafo() {
      grafo = criarGrafo(qual.value, semente);
      const vertices = grafo.vertices.map((v) => v[0]);
      origem.replaceChildren(...vertices.map((v) => el("option", { value: v }, v)));
      origem.value = vertices.includes(origemPedida) ? origemPedida : melhorOrigem(grafo);
      origemPedida = null;
    }

    const fileira = (onde, itens, classe) => onde.replaceChildren(...(itens.length
      ? itens.map((v) => el("li", { class: classe(v) }, v)) : [el("li", { class: "sim-vazia" }, "vazio")]));

    return {
      titulo: "Simulador do algoritmo de Dijkstra",
      tipos: { fecha: "Quem sai primeiro", vale: "A entrada vale?", relaxa: "Relaxamento", entram: "O que entra no heap", caminho: "Caminho" },
      ajustes: [el("label", {}, "Etapa", etapa), el("label", {}, "Grafo", qual), el("label", {}, "Origem", origem), outro],
      palco: [S.titulo("O grafo, com as distâncias já anotadas"), desenho, parteDoHeap],
      bastidores: [
        el("div", {}, S.titulo("A tabela da busca"), tabela, parteDoCaminho),
        el("div", {}, S.titulo("Linha deste passo"), codigo),
      ],
      gerar() {
        outro.hidden = qual.value !== "sorteado";
        if (!grafo) trocarGrafo();
        parteDoHeap.hidden = etapa.value !== "heap";
        return gerarQuadros(grafo, origem.value, etapa.value);
      },
      desenhar(q) {
        const noCaminho = (v) => q.caminho !== null && q.caminho.includes(v);
        const situacao = (v) => {
          if (q.caminho) return noCaminho(v) ? "sim-atual" : q.distancia.has(v) ? "" : "sim-fora";
          return v === q.atual ? "sim-atual" : q.fechados.includes(v) ? "sim-feito" : q.distancia.has(v) ? "sim-espera" : "";
        };
        // Os vértices do alto levam a distância em cima, para não cobrir as arestas que descem.
        const emCima = new Set(grafo.vertices.filter((v) => v[2] < 100).map((v) => v[0]));
        S.desenharGrafo(desenho, { ...grafo, arestas: grafo.arestas.map(([u, v, peso]) => [u, v, numero(peso)]) }, {
          vertice: (v) => ({ classe: situacao(v), acima: emCima.has(v), nota: q.distancia.has(v) ? numero(q.distancia.get(v)) : null }),
          aresta: (k) => {
            const [u, v] = grafo.arestas[k];
            const trouxe = q.anterior.get(v) === u || (!grafo.dirigido && q.anterior.get(u) === v);
            if (q.caminho) return { classe: trouxe && noCaminho(u) && noCaminho(v) ? "sim-atual" : "" };
            const entre = (a, b) => a === q.atual && b === q.olhada;
            const olhada = entre(u, v) || (!grafo.dirigido && entre(v, u));
            return { classe: olhada ? "sim-atual" : trouxe ? "sim-feito" : "" };
          },
        });
        const texto = ([d, v]) => `${numero(d)} ${v}`;
        heap.replaceChildren(...(q.heap.length
          ? q.heap.map((e) => el("li", { class: q.novas.includes(texto(e)) ? "sim-atual" : q.fechados.includes(e[1]) ? "" : "sim-espera" },
            texto(e), q.fechados.includes(e[1]) ? el("small", {}, "já fechou") : null))
          : [el("li", { class: "sim-vazia" }, "vazio")]));
        const cor = (v) => (v === q.olhada ? "sim-atual" : q.fechados.includes(v) ? "sim-feito" : q.distancia.has(v) ? "sim-espera" : "");
        tabela.replaceChildren(
          el("thead", {}, el("tr", {}, ...["Vértice", "Distância", "Anterior", "Situação"].map((nome) => el("th", { scope: "col" }, nome)))),
          el("tbody", {}, ...grafo.vertices.map(([v]) => el("tr", {}, el("th", { scope: "row" }, v),
            el("td", { class: cor(v) }, q.distancia.has(v) ? numero(q.distancia.get(v)) : ""),
            el("td", { class: cor(v) }, q.distancia.has(v) ? q.anterior.get(v) || "–" : ""),
            el("td", { class: cor(v) }, q.fechados.includes(v) ? "fechado" : q.distancia.has(v) ? "aberto" : "")))));
        parteDoCaminho.hidden = !q.caminho;
        fileira(caminho, q.caminho || [], () => "sim-atual");
        S.desenharCodigo(codigo, CODIGOS[etapa.value], q.linha);
      },
      resumo: (q) => q.resultado,
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
