/* Simulador do algoritmo de Kosaraju. Carregue comum.js antes.
 *
 *   <div class="sim" data-sim="componentes-fortes" data-grafo="ruas"></div>
 *
 *   data-grafo    ruas (a rede de lojas com mão única) | seguidores | sorteado
 *   data-semente  número do sorteio, para repetir o mesmo grafo
 *
 * A primeira busca, já conhecida da seção 5.3, aparece resumida, um quadro por
 * origem. A segunda, no grafo transposto, vai passo a passo.
 */
(function (global) {
  "use strict";
  const naPagina = typeof document !== "undefined";
  const S = naPagina ? global.Simulador : require("./comum.js");

  /* ===== 1. Os grafos ===== */

  const NOMES = { ruas: "Ruas de mão única", seguidores: "Quem segue quem", sorteado: "Sorteado" };
  // As lojas estão nos lugares da seção 5.1. As setas são as da figura da 5.5.
  const RUAS = ["AB", "BC", "CA", "DB", "DE", "DF", "EC", "ED", "GF"].map((par) => [...par]);

  const emOrdem = (arestas) => arestas.sort((a, b) => (a[0] + a[1] < b[0] + b[1] ? -1 : 1));
  const transposto = (grafo) => ({ ...grafo, arestas: emOrdem(grafo.arestas.map(([u, v]) => [v, u])) });
  const vizinhos = (grafo, u) => grafo.arestas.filter(([a]) => a === u).map(([, v]) => v);

  // Quem u alcança, com ele mesmo. Serve para conferir e para sortear.
  function alcancados(grafo, u) {
    const vistos = [u];
    for (const x of vistos) for (const v of vizinhos(grafo, x)) if (!vistos.includes(v)) vistos.push(v);
    return vistos;
  }
  const vaiEVolta = (grafo, u, v) => alcancados(grafo, u).includes(v) && alcancados(grafo, v).includes(u);

  // Sorteia o sentido de 7 setas entre 6 vértices, até haver de 2 a 4 componentes.
  function criarGrafo(qual, semente) {
    if (qual === "seguidores") return S.GRAFOS.seguidores;
    if (qual === "ruas") return { nome: NOMES.ruas, dirigido: true, vertices: S.GRAFOS.lojas.vertices, arestas: RUAS };
    const base = S.criarGrafo("simples", semente);
    const sortear = S.criarSorteio(semente + 5);
    for (;;) {
      const arestas = emOrdem(base.arestas.map(([u, v]) => (sortear(100) < 50 ? [u, v] : [v, u])));
      const grafo = { nome: NOMES.sorteado, dirigido: true, vertices: base.vertices, arestas };
      const nomes = grafo.vertices.map(([v]) => v);
      const quantos = nomes.filter((v, k) => !nomes.slice(0, k).some((u) => vaiEVolta(grafo, u, v))).length;
      if (quantos >= 2 && quantos <= 4) return grafo;
    }
  }

  /* ===== 2. O algoritmo, quadro a quadro ===== */

  // Em cada quadro: `etapa`, 1 ou 2; `termino`, a ordem da primeira busca;
  // `pilha`, `anterior` e `grupos`, da segunda; e `abertos`, os vértices do
  // componente que está sendo montado.
  function gerarQuadros(grafo) {
    const quadros = [];
    const perguntar = S.criarPerguntas();
    const nomes = grafo.vertices.map(([v]) => v);
    const invertido = transposto(grafo);
    const termino = [];
    const grupos = [];
    const anterior = new Map();
    const pilha = [];
    let abertos = [];
    let etapa = 1;
    const quadro = (campos) => quadros.push({
      etapa, termino: [...termino], pilha: [...pilha], anterior: new Map(anterior),
      grupos: grupos.map((g) => [...g]), abertos: [...abertos], ...campos,
    });

    // Etapa 1: a busca completa no grafo original.
    quadro({ texto: "Primeira busca, no grafo original. Só interessa a ordem de término." });
    const vistos = new Set();
    const visitar = (u) => {
      vistos.add(u);
      for (const v of vizinhos(grafo, u)) if (!vistos.has(v)) visitar(v);
      termino.push(u);
    };
    for (const origem of nomes) {
      if (vistos.has(origem)) continue;
      const antes = termino.length;
      visitar(origem);
      const novos = termino.slice(antes);
      quadro({
        texto: novos.length === 1 ? `A busca parte de ${origem}, que termina sem abrir ninguém.`
          : `A busca parte de ${origem}. Terminam, nesta ordem: ${novos.join(", ")}.`,
      });
    }

    // Etapa 2: a busca no transposto, do último a terminar para o primeiro.
    etapa = 2;
    const livres = () => [...termino].reverse().filter((v) => !anterior.has(v));

    function perguntaOrigem() {
      const [certa] = livres();
      const primeiro = termino.find((v) => !anterior.has(v));
      const alfabetico = nomes.find((v) => !anterior.has(v));
      return perguntar({
        situacao: anterior.size ? "recomeço" : "começo", tipo: "origem",
        enunciado: anterior.size ? "De onde a segunda busca recomeça?" : "De onde a segunda busca começa?",
        certa: `De ${certa}`,
        erradas: [
          { texto: `De ${alfabetico}`, porque: `${alfabetico} é o primeiro em ordem alfabética, que só valeu na primeira busca.` },
          { texto: `De ${primeiro}`, porque: `${primeiro} foi o primeiro a terminar, e precisamos do último.` },
          ...livres().slice(1).map((v) => ({ texto: `De ${v}`, porque: `${v} terminou antes de ${certa}.` })),
        ],
        explicacao: `Entre os que ainda não foram visitados, ${certa} foi o último a terminar.`,
      });
    }

    function perguntaPasso(u, novo) {
      const volta = pilha.at(-2);
      const completo = "O componente está completo";
      const opcoes = [];
      if (novo) {
        opcoes.push(volta ? { texto: `Volta para ${volta}`, porque: `${u} ainda tem um vizinho novo.` }
          : { texto: completo, porque: `${u} ainda tem um vizinho novo.` });
      }
      // O erro mais comum: seguir a seta do grafo original.
      for (const v of vizinhos(grafo, u)) {
        if (!anterior.has(v) && !vizinhos(invertido, u).includes(v)) {
          opcoes.unshift({ texto: `Avança para ${v}`, porque: `A seta de ${u} para ${v} é do grafo original. No transposto, ela está ao contrário.` });
        }
      }
      for (const v of vizinhos(invertido, u)) {
        if (anterior.has(v)) opcoes.push({ texto: `Avança para ${v}`, porque: `${v} já foi visitado.` });
      }
      if (!novo && volta) opcoes.push({ texto: completo, porque: `A pilha ainda tem ${volta}, que pode ter outro vizinho novo.` });
      for (const v of nomes) {
        if (v !== u && v !== novo && !anterior.has(v)) opcoes.push({ texto: `Avança para ${v}`, porque: `No transposto, não há seta de ${u} para ${v}.` });
      }
      return perguntar({
        situacao: novo ? "avança" : volta ? "volta" : "completo", tipo: "passo",
        enunciado: `${u} está no topo da pilha. O que a busca faz?`,
        certa: novo ? `Avança para ${novo}` : volta ? `Volta para ${volta}` : completo,
        erradas: opcoes,
        explicacao: novo ? `No transposto, a seta de ${u} leva a ${novo}, que é novo.`
          : volta ? `${u} não tem vizinho novo no transposto, e a pilha não acabou.`
            : `${u} não tem vizinho novo, e não há ninguém embaixo dele na pilha.`,
      });
    }

    function perguntaPar() {
      const pares = nomes.flatMap((u, k) => nomes.slice(k + 1).map((v) => [u, v]));
      const junto = ([u, v]) => grupos.some((g) => g.includes(u) && g.includes(v));
      const certo = pares.filter(junto).at(-1);
      if (!certo) return null;
      // Primeiro, os pares com caminho em um só sentido.
      const separados = pares.filter((p) => !junto(p)).map(([u, v]) => {
        const vai = alcancados(grafo, u).includes(v);
        const vem = alcancados(grafo, v).includes(u);
        return {
          texto: `${u} e ${v}`, meio: vai || vem,
          porque: vai ? `Há caminho de ${u} para ${v}, mas não há volta.`
            : vem ? `Há caminho de ${v} para ${u}, mas não há volta.` : "Não há caminho em nenhum dos sentidos.",
        };
      }).sort((a, b) => b.meio - a.meio);
      return perguntar({
        situacao: "par", tipo: "par", enunciado: "Entre quais destes dois há caminho de ida e de volta?",
        certa: `${certo[0]} e ${certo[1]}`, erradas: separados,
        explicacao: "Os dois ficaram no mesmo componente.",
      });
    }

    quadro({
      texto: "Invertemos todas as setas. A segunda busca, no transposto, segue a ordem de término de trás para a frente.",
      pergunta: perguntaOrigem(),
    });
    while (livres().length) {
      const [origem] = livres();
      anterior.set(origem, null);
      pilha.push(origem);
      abertos = [origem];
      let texto = `A busca parte de ${origem} e começa um componente.`;
      while (pilha.length) {
        const u = pilha.at(-1);
        const novo = vizinhos(invertido, u).find((v) => !anterior.has(v));
        quadro({ texto, pergunta: perguntaPasso(u, novo) });
        if (novo) {
          anterior.set(novo, u);
          pilha.push(novo);
          abertos.push(novo);
          texto = `${novo} abre e entra no componente.`;
        } else {
          pilha.pop();
          texto = `${u} termina, e a busca volta para ${pilha.at(-1)}.`;
        }
      }
      grupos.push(abertos);
      const pronto = abertos.join(", ");
      abertos = [];
      quadro({
        texto: `A pilha esvaziou. Componente ${grupos.length}: ${pronto}.${livres().length ? "" : " Todos foram visitados."}`,
        pergunta: livres().length ? perguntaOrigem() : perguntaPar(),
      });
    }
    quadro({
      fimDeTudo: true, texto: "Cada busca no transposto achou um componente.",
      resultado: [
        `São ${grupos.length} componentes fortemente conexos: ${grupos.map((g) => `{${[...g].sort().join(", ")}}`).join(", ")}.`,
        "Nas setas originais, um componente nunca aponta para outro que saiu antes dele.",
      ],
    });
    return quadros;
  }

  if (!naPagina) {
    module.exports = { NOMES, criarGrafo, transposto, vizinhos, alcancados, vaiEVolta, gerarQuadros };
    return;
  }

  /* ===== 3. A interface ===== */

  S.definir("componentes-fortes", (pedido, reiniciar) => {
    const { el } = S;
    let semente = /^\d{1,6}$/.test(pedido.semente || "") ? Number(pedido.semente) : 1 + Math.floor(Math.random() * 9999);
    let grafo = null;
    let invertido = null;

    const qual = S.escolha(NOMES, pedido.grafo, () => reiniciar());
    const outro = S.botao("Sortear outro", () => { semente += 1; reiniciar(); });

    const nomeDoDesenho = S.titulo("");
    const desenho = S.svg("svg", { class: "sim-arvore" });
    const original = S.svg("svg", { class: "sim-arvore" });
    const pilha = el("ol", { class: "sim-fileira", "aria-label": "Pilha, do fundo para o topo" });
    const termino = el("ol", { class: "sim-fileira", "aria-label": "Ordem de término da primeira busca" });
    const tabela = el("table", { class: "sim-matriz", "aria-label": "Componentes encontrados" });

    const fileira = (onde, itens, classe) => onde.replaceChildren(...(itens.length
      ? itens.map((v) => el("li", { class: classe(v) }, v)) : [el("li", { class: "sim-vazia" }, "vazia")]));

    return {
      titulo: "Simulador de componentes fortemente conexos",
      tipos: { origem: "De onde a busca parte", passo: "O que a busca faz", par: "Ida e volta" },
      ajustes: [el("label", {}, "Grafo", qual), outro],
      palco: [
        nomeDoDesenho, desenho,
        S.titulo("Ordem de término da primeira busca. A segunda lê da direita para a esquerda"), termino,
        S.titulo("Pilha da segunda busca. O topo fica à direita"), pilha,
      ],
      bastidores: [
        el("div", {}, S.titulo("O grafo original. Em destaque, as setas de dentro de cada componente"), original),
        el("div", {}, S.titulo("Componentes encontrados"), tabela),
      ],
      gerar() {
        outro.hidden = qual.value !== "sorteado";
        grafo = criarGrafo(qual.value, semente);
        invertido = transposto(grafo);
        return gerarQuadros(grafo);
      },
      desenhar(q) {
        const topo = q.pilha.at(-1);
        const grupoDe = (v) => q.grupos.findIndex((g) => g.includes(v));
        const classe = (v) => (v === topo ? "sim-atual" : q.abertos.includes(v) ? "sim-espera" : grupoDe(v) >= 0 ? "sim-feito" : "");
        const leitura = (v) => (grupoDe(v) >= 0 ? `componente ${grupoDe(v) + 1}` : q.abertos.includes(v) ? "no componente atual" : "não visitado");

        nomeDoDesenho.textContent = q.etapa === 1 ? "O grafo original" : "O grafo transposto, com as setas invertidas";
        S.desenharGrafo(desenho, q.etapa === 1 ? grafo : invertido, {
          vertice: (v) => (q.etapa === 1
            ? { classe: q.termino.includes(v) ? "sim-feito" : "", leitura: q.termino.includes(v) ? "terminado" : "não visitado" }
            : { classe: classe(v), leitura: leitura(v) }),
          aresta: (k) => {
            if (q.etapa === 1) return { classe: "" };
            const [u, v] = invertido.arestas[k];
            if (q.anterior.get(v) !== u) return { classe: "" };
            return { classe: q.abertos.includes(v) ? "sim-espera" : "sim-feito" };
          },
        });
        S.desenharGrafo(original, grafo, {
          vertice: (v) => ({ classe: grupoDe(v) >= 0 ? "sim-feito" : "", leitura: leitura(v) }),
          aresta: (k) => {
            const [u, v] = grafo.arestas[k];
            return { classe: grupoDe(u) >= 0 && grupoDe(u) === grupoDe(v) ? "sim-feito" : "" };
          },
        });
        fileira(termino, q.termino, (v) => (q.etapa === 1 ? "" : classe(v)));
        fileira(pilha, q.pilha, (v) => (v === topo ? "sim-atual" : "sim-espera"));
        const linhas = q.grupos.map((g, k) => [k + 1, g, "sim-feito"]);
        if (q.abertos.length) linhas.push([q.grupos.length + 1, q.abertos, "sim-espera"]);
        tabela.replaceChildren(
          el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Número"), el("th", { scope: "col" }, "Vértices"))),
          el("tbody", {}, ...(linhas.length ? linhas.map(([n, g, c]) => el("tr", {},
            el("th", { scope: "row" }, String(n)), el("td", { class: c }, g.join(", "))))
            : [el("tr", {}, el("th", { scope: "row" }, "–"), el("td", {}, "nenhum ainda"))])));
      },
      resumo: (q) => q.resultado,
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
