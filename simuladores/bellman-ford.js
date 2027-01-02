/* Simulador do algoritmo de Bellman-Ford. Carregue comum.js antes.
 *
 *   <div class="sim" data-sim="bellman-ford" data-grafo="fretes" data-origem="A"></div>
 *
 *   data-grafo    fretes | ciclo (com ciclo negativo) | sorteado (com ou sem)
 *   data-origem   nome do vértice; sem ele, um dos que alcançam mais vértices
 *   data-semente  número do sorteio, para repetir o mesmo grafo
 */
(function (global) {
  "use strict";
  const naPagina = typeof document !== "undefined";
  const S = naPagina ? global.Simulador : require("./comum.js");

  // Os códigos são os da seção 6.2 do livro.
  const CODIGO = [
    ["def-rodada", "def fazer_rodada(grafo, distancia, anterior):"],
    ["ultimo", "    ultimo = None"],
    ["for-u", "    for u in grafo:"],
    ["sem", "        if u not in distancia:"],
    ["pula", "            continue"],
    ["for-v", "        for v, peso in grafo[u].items():"],
    ["novo", "            novo = distancia[u] + peso"],
    ["se", "            if v not in distancia or novo < distancia[v]:"],
    ["anota", "                distancia[v] = novo"],
    ["veio", "                anterior[v] = u"],
    ["marca", "                ultimo = v"],
    ["devolve-ultimo", "    return ultimo"],
    ["nada", " "],
    ["def", "def bellman_ford(grafo, origem):"],
    ["distancia", "    distancia = {origem: 0}"],
    ["anterior", "    anterior = {origem: None}"],
    ["for", "    for _ in range(len(grafo)):"],
    ["rodada", "        if fazer_rodada(grafo, distancia, anterior) is None:"],
    ["devolve", "            return distancia, anterior"],
    ["none", "    return None"],
  ];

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

  /* ===== 1. As rodadas, quadro a quadro ===== */

  const lista = (quais) => (quais.length > 1 ? `${quais.slice(0, -1).join(", ")} e ${quais.at(-1)}` : quais[0] || "");
  const numero = (x) => `${x}`.replace("-", "−");
  const conta = (d, peso) => (peso < 0 ? `${numero(d)} − ${-peso}` : `${numero(d)} + ${peso}`);

  // O algoritmo inteiro, sem quadros: para escolher o grafo e a origem e para os testes.
  // As arestas estão em ordem alfabética, e por isso seguem a ordem do dicionário do livro.
  function buscar(grafo, origem) {
    const n = grafo.vertices.length;
    const distancia = new Map([[origem, 0]]);
    const anterior = new Map([[origem, null]]);
    for (let rodada = 1; rodada <= n; rodada++) {
      let ultimo = null;
      for (const [u, v, peso] of grafo.arestas) {
        if (!distancia.has(u)) continue;
        const novo = distancia.get(u) + peso;
        if (distancia.has(v) && novo >= distancia.get(v)) continue;
        distancia.set(v, novo);
        anterior.set(v, u);
        ultimo = v;
      }
      if (ultimo === null) return { distancia, anterior, rodadas: rodada, ciclo: null };
      if (rodada === n) return { distancia, anterior, rodadas: n, ciclo: voltaDe(anterior, ultimo, n) };
    }
    return null;
  }

  // Volta n vezes pelos anteriores, para entrar no ciclo, e dá uma volta. Na ordem das setas.
  function voltaDe(anterior, ultimo, n) {
    let v = ultimo;
    for (let k = 0; k < n; k++) v = anterior.get(v);
    const ciclo = [v];
    for (let u = anterior.get(v); u !== v; u = anterior.get(u)) ciclo.push(u);
    ciclo.push(v);
    return ciclo.reverse();
  }

  function melhorOrigem(grafo) {
    const nota = (v) => { const b = buscar(grafo, v); return b.distancia.size * 10 + b.rodadas; };
    return grafo.vertices.map((v) => v[0]).reduce((a, b) => (nota(b) > nota(a) ? b : a));
  }

  // Sete setas, com dois ou três pesos negativos. A semente decide se há ciclo
  // negativo. Sem ele, a busca alcança cinco vértices ou mais e muda em duas rodadas.
  // Ficam de fora os grafos que fariam perguntas demais.
  function criarGrafo(qual, semente) {
    if (qual === "fretes") return FRETES;
    if (qual === "ciclo") return CICLO;
    const comCiclo = S.criarSorteio(semente + 77)(100) < 45;
    for (let k = 0; ; k++) {
      const base = S.criarGrafo("simples", semente + 10000 * k);
      const sortear = S.criarSorteio(semente + 10000 * k + 1);
      const arestas = base.arestas.map(([u, v]) => {
        const peso = sortear(3) ? 1 + sortear(8) : -1 - sortear(4);
        return sortear(2) ? [u, v, peso] : [v, u, peso];
      }).sort((a, b) => (a[0] + a[1] < b[0] + b[1] ? -1 : 1));
      const negativos = arestas.filter((a) => a[2] < 0).length;
      if (negativos < 2 || negativos > 3) continue;
      const grafo = { nome: "Sorteado", dirigido: true, vertices: base.vertices, arestas };
      const origem = melhorOrigem(grafo);
      const b = buscar(grafo, origem);
      if (comCiclo ? !b.ciclo : b.ciclo || b.distancia.size < 5 || b.rodadas < 3) continue;
      if (gerarQuadros(grafo, origem).filter((q) => q.pergunta).length <= 26) return grafo;
    }
  }

  // Em cada quadro: `distancia` e `anterior`, como estão no passo; `rodada`;
  // `colunas`, o fim de cada rodada já feita, cada uma um Map de vértice para
  // { d, a, mudou }; `mudaram`, quem mudou nesta rodada; `aresta`, a posição da
  // aresta do momento; `volta`, o caminho ou o ciclo, do fim para o começo.
  function gerarQuadros(grafo, origem) {
    const quadros = [];
    const perguntar = S.criarPerguntas();
    const n = grafo.vertices.length;
    const nomes = grafo.vertices.map((v) => v[0]);
    const distancia = new Map([[origem, 0]]);
    const anterior = new Map([[origem, null]]);
    const colunas = [];
    const usada = new Map(); // aresta -> distância de u na última conta
    let mudaram = new Set();
    let rodada = 0;
    const quadro = (campos) => quadros.push({
      distancia: new Map(distancia), anterior: new Map(anterior), rodada, colunas: [...colunas],
      mudaram: new Set(mudaram), aresta: null, volta: null, ehCiclo: false, linha: null, ...campos,
    });

    function perguntaRelaxa([u, v, peso]) {
      if (!distancia.has(u)) {
        return perguntar({
          situacao: "pula", tipo: "relaxa", enunciado: `O que a aresta de ${u} para ${v} faz agora?`,
          certa: "Nada: é pulada",
          erradas: [
            { texto: `${v} recebe ${numero(peso)}, com anterior ${u}`, porque: `O peso sozinho não é uma distância. Falta saber quanto custa chegar a ${u}.` },
            { texto: `${u} recebe 0`, porque: `Só a origem, ${origem}, começa com 0.` },
          ],
          explicacao: `${u} ainda não tem distância, e não há o que somar.`,
        });
      }
      const d = distancia.get(u);
      const novo = d + peso;
      const tem = distancia.has(v);
      const velha = distancia.get(v);
      const melhora = !tem || novo < velha;
      const recebe = (x) => `${tem ? "Troca por" : "Recebe"} ${numero(x)}, com anterior ${u}`;
      const fica = tem ? `Continua com ${numero(velha)}` : null;
      const antiga = colunas.at(-1)?.get(u);
      const erradas = [];
      // O erro próprio desta tabela: usar a distância do fim da rodada anterior.
      if (antiga && antiga.d !== d) erradas.push({ texto: recebe(antiga.d + peso), porque: `${u} já mudou nesta rodada. Vale a distância mais recente, ${numero(d)}.` });
      if (tem && melhora) erradas.push({ texto: fica, porque: `Por ${u}, a conta dá ${numero(novo)}, que é menor.` });
      if (tem && !melhora) erradas.push({ texto: recebe(novo), porque: novo === velha ? "A conta empata. Só trocamos quando melhora." : `${numero(novo)} é pior que ${numero(velha)}.` });
      if (peso < 0) erradas.push({ texto: recebe(d - peso), porque: `O peso é ${numero(peso)}, e somar um número negativo diminui.` });
      if (d !== 0) erradas.push({ texto: recebe(peso), porque: `Falta somar a distância de ${u}, ${numero(d)}.` });
      if (!tem) erradas.push({ texto: "Continua sem distância", porque: `${u} tem distância, e há uma seta de ${u} para ${v}.` });
      const certa = melhora ? recebe(novo) : fica;
      return perguntar({
        situacao: !tem ? "nova" : melhora ? "melhora" : "fica", tipo: "relaxa",
        enunciado: `O que acontece com a distância de ${v}?`, certa, erradas: erradas.filter((e) => e.texto !== certa),
        explicacao: `Por ${u}, são ${conta(d, peso)} = ${numero(novo)}. ${!tem ? `${v} ainda não tinha distância.` : melhora ? `É menor que ${numero(velha)}.` : novo === velha ? `É igual a ${numero(velha)}, e não melhora.` : `É maior que ${numero(velha)}.`}`,
      });
    }

    function perguntaFim() {
      const textos = {
        outra: "É preciso outra rodada",
        certas: "As distâncias estão certas",
        ciclo: "Há um ciclo negativo",
      };
      const qual = !mudaram.size ? "certas" : rodada === n ? "ciclo" : "outra";
      const porque = {
        outra: mudaram.size ? `São ${n} vértices, e a rodada ${n} só mudaria algo com um ciclo negativo.` : "Outra rodada faria as mesmas contas.",
        certas: "Alguma distância mudou, e quem depende dela ainda pode melhorar.",
        ciclo: mudaram.size ? `Ainda não dá para saber. Só a rodada ${n} denuncia um ciclo negativo.` : "Com um ciclo negativo alcançado, sempre há uma distância que muda.",
      };
      return perguntar({
        situacao: qual, tipo: "fim", enunciado: `A rodada ${rodada} terminou. O que concluímos?`, certa: textos[qual],
        erradas: Object.keys(textos).filter((t) => t !== qual).map((t) => ({ texto: textos[t], porque: porque[t] })),
        ordem: Object.values(textos),
        explicacao: qual === "outra" ? `Houve mudança, e ainda não chegamos à rodada ${n}.`
          : qual === "certas" ? "Nada mudou na rodada inteira." : `São ${n} vértices. Sem ciclo negativo, a rodada ${n} não mudaria nada.`,
      });
    }

    quadro({ linha: "distancia", texto: `Começamos em ${origem}, com distância 0 e sem anterior. São ${n} vértices, e por isso faremos no máximo ${n} rodadas.` });
    let ultimo;
    do {
      rodada += 1;
      mudaram = new Set();
      ultimo = null;
      const inicio = rodada === 1 ? "Percorremos a lista de arestas, da primeira à última."
        : "Mostramos só as arestas que saem de quem mudou. Nas outras, a conta é a mesma da última vez.";
      quadro({ linha: "rodada", texto: `Rodada ${rodada}. ${inicio}` });
      grafo.arestas.forEach((aresta, k) => {
        const [u, v, peso] = aresta;
        const d = distancia.get(u);
        if (rodada > 1 && usada.get(k) === d) return;
        usada.set(k, d);
        quadro({ linha: distancia.has(u) ? "novo" : "sem", aresta: k, texto: `A aresta de ${u} para ${v} tem peso ${numero(peso)}.`, pergunta: perguntaRelaxa(aresta) });
        if (d === undefined) {
          quadro({ linha: "pula", aresta: k, texto: `${u} ainda não tem distância. A aresta é pulada.` });
          return;
        }
        const novo = d + peso;
        const tem = distancia.has(v);
        const velha = distancia.get(v);
        const c = `${conta(d, peso)} = ${numero(novo)}`;
        if (tem && novo >= velha) {
          quadro({ linha: "se", aresta: k, texto: `${v} continua com ${numero(velha)}, porque ${c} não é menor.` });
          return;
        }
        distancia.set(v, novo);
        anterior.set(v, u);
        mudaram.add(v);
        ultimo = v;
        quadro({
          linha: "veio", aresta: k,
          texto: tem ? `${v} troca ${numero(velha)} por ${c}, e o anterior passa a ser ${u}.` : `${v} recebe a distância ${c} e o anterior ${u}.`,
        });
      });
      const resumo = mudaram.size ? `Nesta rodada, ${mudaram.size > 1 ? "mudaram" : "mudou"} ${lista([...mudaram].sort())}.` : "Nesta rodada, nada mudou.";
      quadro({ linha: "devolve-ultimo", texto: `Fim da rodada ${rodada}. ${resumo}`, pergunta: perguntaFim() });
      colunas.push(new Map([...distancia].map(([v, d]) => [v, { d, a: anterior.get(v), mudou: mudaram.has(v) }])));
    } while (ultimo !== null && rodada < n);

    // Quem vem antes de v, no caminho ou no ciclo.
    function perguntaVolta(v, onde) {
      const a = anterior.get(v);
      const ligados = grafo.arestas.filter((e) => e[1] === v && e[0] !== a).map((e) => e[0]);
      const seguintes = grafo.arestas.filter((e) => e[0] === v && e[1] !== a && !ligados.includes(e[1])).map((e) => e[1]);
      const outros = nomes.filter((x) => x !== a && x !== v && !ligados.includes(x) && !seguintes.includes(x));
      return perguntar({
        situacao: "volta", tipo: "volta", enunciado: `Quem vem antes de ${v} no ${onde}?`, certa: a,
        erradas: [
          ...ligados.map((x) => ({ texto: x, porque: `Há seta de ${x} para ${v}, mas não foi por ela que ${v} melhorou por último.` })),
          ...seguintes.map((x) => ({ texto: x, porque: `A seta é de ${v} para ${x}, no outro sentido.` })),
          ...outros.map((x) => ({ texto: x, porque: `Não há seta de ${x} para ${v}.` })),
        ],
        explicacao: `O anterior de ${v} é ${a}.`,
      });
    }
    const custo = (vertices) => vertices.slice(1)
      .reduce((soma, v, k) => soma + grafo.arestas.find((e) => e[0] === vertices[k] && e[1] === v)[2], 0);

    if (ultimo !== null) {
      const ciclo = voltaDe(anterior, ultimo, n);
      const volta = [ciclo.at(-1)];
      const comum = { linha: "none", ehCiclo: true };
      quadro({ ...comum, volta: [...volta], texto: `A função devolve None. Qual é o ciclo? ${ultimo} mudou por último. Voltando ${n} vezes pelos anteriores, chegamos a ${volta[0]}, que está no ciclo.` });
      do {
        quadros.at(-1).pergunta = perguntaVolta(volta.at(-1), "ciclo");
        volta.push(anterior.get(volta.at(-1)));
        quadro({ ...comum, volta: [...volta], texto: volta.at(-1) === volta[0] ? `Voltamos a ${volta[0]}. A volta está completa.` : `${volta.at(-1)} entra no ciclo.` });
      } while (volta.at(-1) !== volta[0]);
      quadro({
        ...comum, volta, fimDeTudo: true, texto: `Na ordem das setas, o ciclo é ${ciclo.join(", ")}.`,
        resultado: [`Há um ciclo negativo: ${ciclo.join(", ")}.`, `Cada volta custa ${numero(custo(ciclo))}. Por isso, não há caminho mais barato para quem vem depois dele.`],
      });
      return quadros;
    }

    const fora = nomes.filter((v) => !distancia.has(v));
    const resultado = [`Distâncias: ${nomes.filter((v) => distancia.has(v)).map((v) => `${v} ${numero(distancia.get(v))}`).join(", ")}.`];
    if (fora.length) resultado.push(`Não ${fora.length > 1 ? "alcançados" : "alcançado"}: ${lista(fora)}.`);
    resultado.push(rodada > 1 ? `Foram ${rodada} rodadas, com a última, que não mudou nada.` : "Foi uma rodada, e nada mudou.");
    // O caminho com mais arestas: é o que mais depende das rodadas.
    const trajeto = (v) => { const c = []; for (let x = v; x !== null; x = anterior.get(x)) c.push(x); return c; };
    const destino = [...distancia.keys()].reduce((a, b) => (trajeto(b).length > trajeto(a).length ? b : a));
    if (destino === origem) {
      quadro({ linha: "devolve", fimDeTudo: true, resultado, texto: `De ${origem} não se chega a nenhum outro vértice.` });
      return quadros;
    }
    const inteiro = trajeto(destino);
    const volta = [destino];
    quadro({ linha: "devolve", volta: [...volta], texto: `As distâncias estão certas. Qual é o caminho até ${destino}? Começamos pelo fim.` });
    for (const a of inteiro.slice(1)) {
      quadros.at(-1).pergunta = perguntaVolta(volta.at(-1), "caminho");
      volta.push(a);
      quadro({ linha: "devolve", volta: [...volta], texto: a === origem ? `Chegamos a ${a}, a origem.` : `${a} entra no caminho.` });
    }
    const caminho = [...inteiro].reverse();
    resultado.push(`Caminho até ${destino}: ${caminho.join(", ")}. Custo: ${numero(custo(caminho))}.`);
    quadro({ linha: "devolve", volta, fimDeTudo: true, resultado, texto: `Ao contrário, o caminho é ${caminho.join(", ")}.` });
    return quadros;
  }

  if (!naPagina) {
    module.exports = { CODIGO, buscar, melhorOrigem, criarGrafo, gerarQuadros };
    return;
  }

  /* ===== 2. A interface ===== */

  S.definir("bellman-ford", (pedido, reiniciar) => {
    const { el } = S;
    let semente = /^\d{1,6}$/.test(pedido.semente || "") ? Number(pedido.semente) : 1 + Math.floor(Math.random() * 9999);
    let grafo = null;
    let origemPedida = pedido.origem;
    let totalDeRodadas = 0;

    const qual = S.escolha(NOMES, pedido.grafo, () => { grafo = null; reiniciar(); });
    const origem = el("select", { onchange: () => reiniciar() });
    const outro = S.botao("Sortear outro", () => { semente += 1; grafo = null; reiniciar(); });

    const desenho = S.svg("svg", { class: "sim-arvore" });
    const arestas = el("ol", { class: "sim-fileira", "aria-label": "Arestas, na ordem em que são relaxadas" });
    const tabela = el("table", { class: "sim-matriz", "aria-label": "Distância e anterior de cada vértice, no fim de cada rodada" });
    const tituloDaVolta = S.titulo("");
    const volta = el("ol", { class: "sim-fileira" });
    const parteDaVolta = el("div", {}, tituloDaVolta, volta);
    const codigo = el("pre", { class: "sim-codigo", tabindex: "0", "aria-label": "Código em Python, com a linha do passo destacada" });

    // Um grafo novo traz outros vértices para o campo da origem.
    function trocarGrafo() {
      grafo = criarGrafo(qual.value, semente);
      const vertices = grafo.vertices.map((v) => v[0]);
      origem.replaceChildren(...vertices.map((v) => el("option", { value: v }, v)));
      origem.value = vertices.includes(origemPedida) ? origemPedida : melhorOrigem(grafo);
      origemPedida = null;
    }

    return {
      titulo: "Simulador do algoritmo de Bellman-Ford",
      tipos: { relaxa: "Relaxamento", fim: "Fim da rodada", volta: "Caminho ou ciclo" },
      ajustes: [el("label", {}, "Grafo", qual), el("label", {}, "Origem", origem), outro],
      palco: [
        S.titulo("O grafo, com as distâncias já anotadas"), desenho,
        S.titulo("Arestas, na ordem em que são relaxadas"), arestas,
      ],
      bastidores: [
        el("div", {}, S.titulo("A tabela, com uma coluna por rodada"), el("div", { class: "sim-rolagem" }, tabela), parteDaVolta),
        el("div", {}, S.titulo("Linha deste passo"), codigo),
      ],
      gerar() {
        outro.hidden = qual.value !== "sorteado";
        if (!grafo) trocarGrafo();
        const quadros = gerarQuadros(grafo, origem.value);
        totalDeRodadas = quadros.at(-1).rodada;
        return quadros;
      },
      desenhar(q) {
        const aresta = q.aresta === null ? null : grafo.arestas[q.aresta];
        // As setas do caminho ou do ciclo. Em `volta`, cada vértice vem depois do seguinte.
        const naVolta = new Set((q.volta || []).slice(1).map((u, k) => u + q.volta[k]));
        const emCima = new Set(grafo.vertices.filter((v) => v[2] < 100).map((v) => v[0]));
        S.desenharGrafo(desenho, { ...grafo, arestas: grafo.arestas.map(([u, v, peso]) => [u, v, numero(peso)]) }, {
          vertice: (v) => ({
            classe: q.volta ? (q.volta.includes(v) ? "sim-atual" : q.distancia.has(v) ? "" : "sim-fora")
              : aresta && aresta[1] === v ? "sim-atual" : q.distancia.has(v) ? "sim-espera" : "",
            acima: emCima.has(v), nota: q.distancia.has(v) ? numero(q.distancia.get(v)) : null,
          }),
          aresta: (k) => {
            const [u, v] = grafo.arestas[k];
            if (q.volta) return { classe: naVolta.has(u + v) ? "sim-atual" : "" };
            return { classe: k === q.aresta ? "sim-atual" : q.anterior.get(v) === u ? "sim-espera" : "" };
          },
        });
        arestas.replaceChildren(...grafo.arestas.map(([u, v, peso], k) =>
          el("li", { class: k === q.aresta ? "sim-atual" : "" }, `${u}→${v}`, el("small", {}, numero(peso)))));

        // As colunas das rodadas que faltam ficam vazias, para a tabela não mudar de tamanho.
        const celula = (v, r) => {
          const feita = q.colunas[r - 1];
          if (feita) {
            const c = feita.get(v);
            return el("td", { class: c && c.mudou ? "sim-espera" : "" }, c ? `${numero(c.d)} ${c.a || "–"}` : "");
          }
          if (r !== q.rodada || !q.distancia.has(v)) return el("td", {}, "");
          const classe = aresta && aresta[1] === v ? "sim-atual" : q.mudaram.has(v) ? "sim-espera" : "";
          return el("td", { class: classe }, `${numero(q.distancia.get(v))} ${q.anterior.get(v) || "–"}`);
        };
        const rodadas = Array.from({ length: totalDeRodadas }, (_, k) => k + 1);
        tabela.replaceChildren(
          el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Rodada"), ...rodadas.map((r) => el("th", { scope: "col" }, r)))),
          el("tbody", {}, ...grafo.vertices.map(([v]) => el("tr", {}, el("th", { scope: "row" }, v), ...rodadas.map((r) => celula(v, r))))));

        parteDaVolta.hidden = !q.volta;
        tituloDaVolta.textContent = `${q.ehCiclo ? "Ciclo" : "Caminho"}, do fim para o começo`;
        volta.replaceChildren(...(q.volta || []).map((v) => el("li", { class: "sim-atual" }, v)));
        S.desenharCodigo(codigo, CODIGO, q.linha);
      },
      resumo: (q) => q.resultado,
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
