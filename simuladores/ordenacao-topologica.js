/* Simulador da ordenação topológica pela ordem de término. Carregue comum.js antes.
 *
 *   <div class="sim" data-sim="ordenacao-topologica" data-grafo="rotina"></div>
 *
 *   data-grafo    rotina | ciclo (a rotina com uma seta a mais) | sorteado (com ciclo ou sem)
 *   data-semente  número do sorteio, para repetir o mesmo grafo
 *
 * A busca em profundidade olha todas as setas de cada vértice. Ao encontrar um
 * vértice aberto, para e mostra o ciclo. Se não encontrar, dá a ordem.
 */
(function (global) {
  "use strict";
  const naPagina = typeof document !== "undefined";
  const S = naPagina ? global.Simulador : require("./comum.js");

  // As três situações de uma seta, como na tabela da etapa 1 da seção 5.4.
  const SITUACOES = {
    novo: ["Novo", "avança", "Novo: a busca avança"],
    terminado: ["Terminado", "segue para a próxima seta", "Terminado: a busca segue"],
    aberto: ["Aberto", "para: há um ciclo", "Aberto: há um ciclo"],
  };

  /* ===== 1. Os grafos ===== */

  // A rotina é a figura da seção 5.4. As arestas estão em ordem alfabética.
  const VERTICES_DA_ROTINA = [
    ["Baixar", 40, 45], ["Copiar", 140, 195], ["Enviar", 440, 120], ["Juntar", 240, 120],
    ["Limpar", 140, 45], ["Prever", 340, 45], ["Somar", 340, 195],
  ];
  const SETAS_DA_ROTINA = [
    ["Baixar", "Limpar"], ["Copiar", "Juntar"], ["Juntar", "Prever"], ["Juntar", "Somar"],
    ["Limpar", "Juntar"], ["Prever", "Enviar"], ["Somar", "Enviar"],
  ];
  const NOMES = { rotina: "Rotina de dados", ciclo: "Rotina com ciclo", sorteado: "Sorteado" };

  const temSeta = (grafo, a, b) => grafo.arestas.some(([u, v]) => u === a && v === b);

  // A ordem respeita todas as setas?
  const respeita = (grafo, ordem) => grafo.arestas.every(([u, v]) => ordem.indexOf(u) < ordem.indexOf(v));

  // Tira, enquanto der, quem não recebe setas. Se sobrar alguém, há um ciclo.
  function temCiclo(grafo) {
    let restam = grafo.vertices.map(([v]) => v);
    for (;;) {
      const presos = restam.filter((v) => restam.some((u) => temSeta(grafo, u, v)));
      if (presos.length === restam.length) return presos.length > 0;
      restam = presos;
    }
  }

  // Sorteia 7 setas entre 6 vértices. A semente decide se haverá ciclo, meio a meio.
  function criarGrafo(qual, semente) {
    if (qual !== "sorteado") {
      const arestas = qual === "ciclo" ? [...SETAS_DA_ROTINA.slice(0, 6), ["Prever", "Limpar"], SETAS_DA_ROTINA[6]] : SETAS_DA_ROTINA;
      return { nome: NOMES[qual], dirigido: true, vertices: VERTICES_DA_ROTINA, arestas };
    }
    const base = S.criarGrafo("simples", semente);
    const sortear = S.criarSorteio(semente + 3);
    const comCiclo = sortear(100) < 50;
    for (;;) {
      const arestas = base.arestas.map(([u, v]) => (sortear(100) < 50 ? [u, v] : [v, u]))
        .sort((a, b) => (a[0] + a[1] < b[0] + b[1] ? -1 : 1));
      const grafo = { nome: NOMES.sorteado, dirigido: true, vertices: base.vertices, arestas };
      if (temCiclo(grafo) === comCiclo) return grafo;
    }
  }

  /* ===== 2. A busca, quadro a quadro ===== */

  // Em cada quadro: `pilha`, do fundo para o topo; `anterior`; `ordem`, já da
  // esquerda para a direita; `seta`, a posição da que está sendo olhada; `como`,
  // a situação do vértice de chegada; e `ciclo`, quando foi achado.
  function gerarQuadros(grafo) {
    const quadros = [];
    const perguntar = S.criarPerguntas();
    const nomes = grafo.vertices.map(([v]) => v);
    const anterior = new Map();
    const pilha = [];
    let ordem = [];
    let posicoesPerguntadas = 0;
    const quadro = (campos) => quadros.push({
      pilha: [...pilha], anterior: new Map(anterior), ordem: [...ordem], seta: null, como: null, ciclo: null, ...campos,
    });
    const situacao = (v) => (!anterior.has(v) ? "novo" : pilha.includes(v) ? "aberto" : "terminado");

    function perguntaSeta(u, v) {
      const certa = situacao(v);
      const porques = {
        novo: `${v} já foi visitado.`,
        terminado: certa === "novo" ? `${v} ainda não foi visitado.` : `${v} ainda está na pilha.`,
        aberto: `${v} não está na pilha.`,
      };
      const explicacoes = {
        novo: `${v} ainda não foi visitado, e a busca avança para ele.`,
        terminado: `${v} já saiu da pilha. É outro caminho para o mesmo lugar, e não uma volta.`,
        aberto: `${v} está na pilha. Há caminho de ${v} até ${u}, e a seta fecha a volta.`,
      };
      return perguntar({
        situacao: certa, tipo: "seta", enunciado: `A seta vai de ${u} para ${v}. Como está ${v}?`, certa: SITUACOES[certa][2],
        erradas: Object.keys(SITUACOES).filter((s) => s !== certa).map((s) => ({ texto: SITUACOES[s][2], porque: porques[s] })),
        explicacao: explicacoes[certa], ordem: Object.values(SITUACOES).map((s) => s[2]),
      });
    }

    // Sempre a mesma resposta: basta perguntar duas vezes.
    function perguntaPosicao(u) {
      if (!ordem.length || posicoesPerguntadas === 2) return null;
      posicoesPerguntadas += 1;
      return perguntar({
        situacao: "posição", tipo: "posicao", enunciado: `${u} vai terminar. Onde ele entra na ordem?`,
        certa: `No início, antes de ${ordem[0]}`,
        erradas: [{ texto: `No fim, depois de ${ordem.at(-1)}`, porque: "Assim teríamos a ordem de término, que é a inversa." }],
        explicacao: `Tudo o que vem depois de ${u} já terminou e já está na ordem.`,
      });
    }

    function perguntaCiclo(ciclo) {
      const u = pilha.at(-1);
      const candidatos = [
        [...pilha, pilha[0]],
        [ciclo[0], u, ciclo[0]],
        [...ciclo].reverse(),
        ...nomes.filter((x) => !ciclo.includes(x)).map((x) => [ciclo[0], x, u, ciclo[0]]),
      ];
      const erradas = candidatos.flatMap((c) => {
        const k = c.findIndex((a, i) => i < c.length - 1 && !temSeta(grafo, a, c[i + 1]));
        return k < 0 ? [] : [{ texto: c.join(", "), porque: `Não há seta de ${c[k]} para ${c[k + 1]}.` }];
      });
      return perguntar({
        situacao: "ciclo", tipo: "resultado", enunciado: "Qual é o ciclo?", certa: ciclo.join(", "), erradas,
        explicacao: `Ele vai de ${ciclo[0]} até o topo da pilha e volta pela seta que acabamos de olhar.`,
      });
    }

    function perguntaOrdem() {
      const troca = [...ordem];
      const k = troca.findIndex((v, i) => i < troca.length - 1 && temSeta(grafo, v, troca[i + 1]));
      if (k >= 0) [troca[k], troca[k + 1]] = [troca[k + 1], troca[k]];
      const erradas = [[...anterior.keys()], [...ordem].reverse(), troca].filter((o) => !respeita(grafo, o)).map((o) => {
        const [a, b] = grafo.arestas.find(([u, v]) => o.indexOf(u) > o.indexOf(v));
        return { texto: o.join(", "), porque: `A seta de ${a} para ${b} voltaria para a esquerda.` };
      });
      return perguntar({
        situacao: "ordem", tipo: "resultado", enunciado: "Qual destas é uma ordem topológica?", certa: ordem.join(", "), erradas,
        explicacao: "Nela, todas as setas vão da esquerda para a direita.",
      });
    }

    for (let origem = nomes[0]; origem; origem = nomes.find((v) => !anterior.has(v))) {
      const inicio = !anterior.size;
      anterior.set(origem, null);
      pilha.push(origem);
      quadro({
        texto: inicio ? `A busca começa em ${origem}, que abre e vai para a pilha.`
          : `A pilha está vazia. A busca recomeça em ${origem}, o primeiro ainda não visitado.`,
      });
      const olhadas = new Set();
      while (pilha.length) {
        const u = pilha.at(-1);
        const seta = grafo.arestas.findIndex(([a], k) => a === u && !olhadas.has(k));
        if (seta < 0) {
          quadro({ texto: `${u} está no topo e não tem mais setas para olhar.`, pergunta: perguntaPosicao(u) });
          pilha.pop();
          ordem = [u, ...ordem];
          quadro({ texto: `${u} termina, sai da pilha e entra no início da ordem.${pilha.length ? ` A busca volta para ${pilha.at(-1)}.` : ""}` });
          continue;
        }
        olhadas.add(seta);
        const v = grafo.arestas[seta][1];
        const como = situacao(v);
        quadro({ seta, texto: `${u} está no topo. Olhamos a seta de ${u} para ${v}.`, pergunta: perguntaSeta(u, v) });
        if (como === "aberto") {
          const ciclo = [...pilha.slice(pilha.indexOf(v)), v];
          quadro({ seta, como, texto: `${v} está aberto. A seta fecha um ciclo, e a busca para.`, pergunta: perguntaCiclo(ciclo) });
          quadro({
            seta, como, ciclo, fimDeTudo: true, texto: "Com um ciclo, não há ordem topológica.",
            resultado: [`Ciclo: ${ciclo.join(", ")}.`, "Nenhuma ordem respeita todas as setas."],
          });
          return quadros;
        }
        if (como === "novo") {
          anterior.set(v, u);
          pilha.push(v);
        }
        quadro({
          seta, como,
          texto: como === "novo" ? `${v} é novo. A busca avança, e ele abre com o anterior ${u}.`
            : `${v} já terminou. Não há nada a fazer, e a busca continua em ${u}.`,
        });
      }
    }
    quadro({ texto: "Todos os vértices terminaram, e nenhuma seta levou a um vértice aberto.", pergunta: perguntaOrdem() });
    quadro({
      fimDeTudo: true, texto: "Não há ciclo, e a ordem está pronta.",
      resultado: [`Ordem topológica: ${ordem.join(", ")}.`, `Ordem de término: ${[...ordem].reverse().join(", ")}.`],
    });
    return quadros;
  }

  if (!naPagina) {
    module.exports = { SITUACOES, criarGrafo, temCiclo, temSeta, respeita, gerarQuadros };
    return;
  }

  /* ===== 3. A interface ===== */

  S.definir("ordenacao-topologica", (pedido, reiniciar) => {
    const { el } = S;
    let semente = /^\d{1,6}$/.test(pedido.semente || "") ? Number(pedido.semente) : 1 + Math.floor(Math.random() * 9999);
    let grafo = null;

    const qual = S.escolha(NOMES, pedido.grafo, () => reiniciar());
    const outro = S.botao("Sortear outro", () => { semente += 1; reiniciar(); });

    const desenho = S.svg("svg", { class: "sim-arvore" });
    const pilha = el("ol", { class: "sim-fileira", "aria-label": "Pilha, do fundo para o topo" });
    const ordem = el("ol", { class: "sim-fileira", "aria-label": "Ordem, da esquerda para a direita" });
    const regras = el("table", { class: "sim-matriz", "aria-label": "O que a busca faz com cada seta" });
    const tabela = el("table", { class: "sim-matriz", "aria-label": "Situação e anterior de cada vértice" });

    const fileira = (onde, itens, classe) => onde.replaceChildren(...(itens.length
      ? itens.map((v) => el("li", { class: classe(v) }, v)) : [el("li", { class: "sim-vazia" }, "vazia")]));
    const cabecalho = (...nomes) => el("thead", {}, el("tr", {}, ...nomes.map((nome) => el("th", { scope: "col" }, nome))));

    return {
      titulo: "Simulador de ordenação topológica",
      tipos: { seta: "Como está o vértice", posicao: "Lugar na ordem", resultado: "Ordem ou ciclo" },
      ajustes: [el("label", {}, "Grafo", qual), outro],
      palco: [
        S.titulo("O grafo"), desenho,
        S.titulo("Pilha. O topo fica à direita"), pilha,
        S.titulo("Ordem. Quem termina entra pela esquerda"), ordem,
      ],
      bastidores: [
        el("div", {}, S.titulo("A seta leva a um vértice..."), regras),
        el("div", {}, S.titulo("O que a busca anotou"), tabela),
      ],
      gerar() {
        outro.hidden = qual.value !== "sorteado";
        grafo = criarGrafo(qual.value, semente);
        return gerarQuadros(grafo);
      },
      desenhar(q) {
        const topo = q.pilha.at(-1);
        const situacao = (v) => (!q.anterior.has(v) ? "novo" : q.pilha.includes(v) ? "aberto" : "terminado");
        const classe = (v) => {
          if (q.ciclo) return q.ciclo.includes(v) ? "sim-atual" : "";
          return v === topo ? "sim-atual" : { novo: "", aberto: "sim-espera", terminado: "sim-feito" }[situacao(v)];
        };
        const noCiclo = (u, v) => q.ciclo.some((x, k) => x === u && q.ciclo[k + 1] === v);
        S.desenharGrafo(desenho, grafo, {
          vertice: (v) => ({
            classe: classe(v), leitura: situacao(v),
            nota: q.fimDeTudo && !q.ciclo ? `${q.ordem.indexOf(v) + 1}º` : null,
          }),
          aresta: (k) => {
            const [u, v] = grafo.arestas[k];
            if (q.ciclo) return { classe: noCiclo(u, v) ? "sim-atual" : "" };
            if (k === q.seta) return { classe: "sim-atual" };
            if (q.anterior.get(v) !== u) return { classe: "" };
            return { classe: q.pilha.includes(v) ? "sim-espera" : "sim-feito" };
          },
        });
        fileira(pilha, q.pilha, (v) => (v === topo ? "sim-atual" : "sim-espera"));
        fileira(ordem, q.ordem, () => "sim-feito");
        regras.replaceChildren(cabecalho("Como está", "A busca"),
          el("tbody", {}, ...Object.entries(SITUACOES).map(([s, [nome, acao]]) => {
            const ativa = s === q.como ? "sim-atual" : "";
            return el("tr", {}, el("td", { class: ativa }, nome), el("td", { class: ativa }, acao));
          })));
        tabela.replaceChildren(cabecalho("Vértice", "Situação", "Anterior"),
          el("tbody", {}, ...grafo.vertices.map(([v]) => {
            const s = situacao(v);
            return el("tr", {}, el("th", { scope: "row" }, v),
              el("td", { class: { novo: "", aberto: "sim-espera", terminado: "sim-feito" }[s] }, s),
              el("td", {}, q.anterior.has(v) ? q.anterior.get(v) || "–" : ""));
          })));
      },
      resumo: (q) => q.resultado,
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
