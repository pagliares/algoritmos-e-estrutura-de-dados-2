/* Simulador dos k maiores valores, com um heap de mínimo de k lugares. Carregue comum.js antes.
 *
 *   <div class="sim" data-sim="k-maiores" data-dados="figura" data-k="4"></div>
 *
 *   data-dados    figura | crescente | decrescente | repetidos | sorteado
 *   data-k        3 | 4 | 5 | 6
 *   data-semente  número do sorteio, para repetir os mesmos valores
 */
(function (global) {
  "use strict";
  const naPagina = typeof document !== "undefined";
  const S = naPagina ? global.Simulador : require("./comum.js");

  /* ===== 1. Os valores ===== */

  const VALORES = {
    figura: { nome: "Da figura", dados: [52, 31, 74, 17, 40, 63, 88, 25, 36] },
    crescente: { nome: "Em ordem crescente", dados: [17, 25, 31, 36, 40, 52, 63, 74, 88] },
    decrescente: { nome: "Em ordem decrescente", dados: [88, 74, 63, 52, 40, 36, 31, 25, 17] },
    repetidos: { nome: "Com repetidos", dados: [30, 45, 28, 30, 45, 60, 28, 30, 45, 45] },
    sorteado: { nome: "Sorteados" },
  };
  const LUGARES = { 3: "3", 4: "4", 5: "5", 6: "6" };

  // Sorteia 10 valores diferentes, em qualquer ordem.
  function criarDados(qual, semente) {
    if (VALORES[qual].dados) return VALORES[qual].dados.slice();
    const sortear = S.criarSorteio(semente);
    const dados = [];
    while (dados.length < 10) {
      const valor = 5 + sortear(90);
      if (!dados.includes(valor)) dados.push(valor);
    }
    return dados;
  }

  /* ===== 2. O algoritmo, quadro a quadro ===== */

  // O código é o da seção 4.3 do livro.
  const CODIGO = [
    ["def", "def k_maiores(dados, k):"],
    ["vazio", "    podio = []"],
    ["laco", "    for dado in dados:"],
    ["vaga", "        if len(podio) < k:"],
    ["entra", "            heapq.heappush(podio, dado)"],
    ["disputa", "        elif podio and dado > podio[0]:"],
    ["troca", "            heapq.heapreplace(podio, dado)"],
    ["ordena", "    podio.sort(reverse=True)"],
    ["devolve", "    return podio"],
  ];

  // O heap guarda a posição de chegada de cada valor, para distinguir repetidos.
  // Em cada quadro, `atual` é a posição de quem chega, e `novo`, a de quem acabou de entrar.
  function gerarQuadros(dados, k) {
    const heap = [];
    const quadros = [];
    const perguntar = S.criarPerguntas();
    let entradas = 0;
    const valor = (i) => dados[heap[i]];
    const corte = () => valor(0);
    const quadro = (campos) => quadros.push({
      heap: heap.slice(), chegaram: 0, atual: null, novo: null, linha: null, entradas, ...campos,
    });
    const trocar = (i, j) => { [heap[i], heap[j]] = [heap[j], heap[i]]; };

    function subir(i) {
      while (i > 0) {
        const pai = Math.floor((i - 1) / 2);
        if (valor(i) >= valor(pai)) return;
        trocar(i, pai);
        i = pai;
      }
    }

    function descer(i) {
      let trocas = 0;
      while (2 * i + 1 < heap.length) {
        let menor = 2 * i + 1;
        if (menor + 1 < heap.length && valor(menor + 1) < valor(menor)) menor += 1;
        if (valor(i) <= valor(menor)) break;
        trocar(i, menor);
        i = menor;
        trocas += 1;
      }
      return trocas;
    }

    // Só pergunta quando a resposta não é óbvia: o valor é menor que todos do heap.
    function perguntaVaga(x) {
      if (!heap.length || x >= corte()) return null;
      return perguntar({
        situacao: "vaga", tipo: "destino", certa: "Entra", ordem: ["Entra", "É descartado"],
        enunciado: `O heap tem ${heap.length} de ${k} lugares ocupados. O que acontece com o ${x}?`,
        erradas: [{ texto: "É descartado", porque: `Ele é o menor até agora, mas ainda faltam valores para completar ${k}.` }],
        explicacao: "Enquanto há lugar, todo valor entra.",
      });
    }

    function perguntaDisputa(x) {
      const sai = (v) => `Entra, e o ${v} sai`;
      const descarta = "É descartado";
      const c = corte();
      const ultimo = valor(k - 1);
      const maior = Math.max(...heap.map((p) => dados[p]));
      const entra = x > c;
      // O outro candidato a sair: o último do array ou, se ele for igual ao corte, o maior.
      const outro = ultimo !== c ? ultimo : maior;
      const erradas = [];
      if (entra) erradas.push({ texto: descarta, porque: `O ${x} é maior que o ${c}, que está no heap.` });
      else erradas.push({ texto: sai(c), porque: x === c ? "Os dois são iguais, e a troca não mudaria nada." : `O ${c} é maior que o ${x} e merece mais o lugar.` });
      if (outro !== c) erradas.push({ texto: sai(outro), porque: `Quem corre o risco de sair é sempre o menor do heap, e o ${outro} é maior que o ${c}.` });
      return perguntar({
        situacao: entra ? "entra" : x === c ? "igual" : "descarta", tipo: "destino",
        certa: entra ? sai(c) : descarta, erradas, ordem: [sai(c), sai(outro), descarta],
        enunciado: `O heap está cheio, com o ${c} no topo. O que acontece com o ${x}?`,
        explicacao: entra ? `O corte é ${c}, e ${x} é maior que ele.`
          : `O corte é ${c}, e ${x} não é maior que ele: já há ${k} valores pelo menos tão grandes.`,
      });
    }

    // O heap ainda não mudou: o novo topo é o menor entre quem entra e os filhos do topo.
    function perguntaCorte(x) {
      const candidatos = [...new Set([x, valor(1), valor(2)])];
      const novo = Math.min(...candidatos);
      const erradas = candidatos.filter((v) => v !== novo).map((v) => ({
        texto: `${v}`, porque: v === x ? `O ${x} entra pelo topo, mas desce, porque o ${novo} é menor.` : `O ${novo} é menor que o ${v}.`,
      }));
      return perguntar({
        situacao: novo === x ? "corte-novo" : "corte-filho", tipo: "corte", certa: `${novo}`, erradas,
        enunciado: `O ${x} toma o lugar do ${corte()}. Qual passa a ser o corte?`,
        explicacao: `O corte é o menor do heap. Com o ${corte()} fora, é o ${novo}.`,
      });
    }

    quadro({ linha: "vazio", texto: `Queremos os ${k} maiores de ${dados.length} valores. O heap de mínimo começa vazio, com ${k} lugares.` });
    dados.forEach((x, p) => {
      const chegou = { chegaram: p + 1, atual: p };
      if (heap.length < k) {
        quadro({ ...chegou, linha: "vaga", texto: `Chega o ${x}. O heap tem ${heap.length} de ${k} lugares ocupados.`, pergunta: perguntaVaga(x) });
        heap.push(p);
        subir(heap.length - 1);
        entradas += 1;
        quadro({
          ...chegou, novo: p, linha: "entra",
          texto: `O ${x} entrou.` + (heap.length === k ? ` O heap está cheio, e o corte é ${corte()}.` : ""),
        });
        return;
      }
      quadro({ ...chegou, linha: "disputa", texto: `Chega o ${x}. O heap está cheio, e o corte é ${corte()}.`, pergunta: perguntaDisputa(x) });
      const antigo = corte();
      if (x <= antigo) {
        quadro({ ...chegou, linha: "disputa", texto: `${x} não é maior que ${antigo}: foi descartado, com uma só comparação.` });
        return;
      }
      quadro({ ...chegou, linha: "troca", texto: `${x} é maior que ${antigo}. O ${antigo} sai, e o ${x} entra pelo topo.`, pergunta: perguntaCorte(x) });
      heap[0] = p;
      const trocas = descer(0);
      entradas += 1;
      quadro({
        ...chegou, novo: p, linha: "troca",
        texto: trocas ? `O ${x} desceu ${trocas === 1 ? "um nível" : `${trocas} níveis`}. O corte agora é ${corte()}.`
          : `O ${x} é o menor do heap e ficou no topo. Ele é o novo corte.`,
      });
    });
    const maiores = heap.map((p) => dados[p]).sort((a, b) => b - a);
    quadro({
      chegaram: dados.length, linha: "devolve", maiores, fimDeTudo: true,
      texto: `Não há mais valores. Os ${k} do heap são os maiores, e falta só pô-los em ordem.`,
    });
    return quadros;
  }

  // A árvore completa de k lugares. O rótulo de cada um vem do heap do quadro.
  function criarLugares(k) {
    const modelo = (i) => (i < k ? [i, modelo(2 * i + 1), modelo(2 * i + 2)] : null);
    return S.criarArvore(modelo(0));
  }

  if (!naPagina) {
    module.exports = { VALORES, CODIGO, criarDados, gerarQuadros };
    return;
  }

  /* ===== 3. A interface ===== */

  S.definir("k-maiores", (pedido, reiniciar) => {
    const { el } = S;
    let semente = /^\d{1,6}$/.test(pedido.semente || "") ? Number(pedido.semente) : 1 + Math.floor(Math.random() * 9999);
    let dados = [];
    let lugares = [];

    const nomes = Object.fromEntries(Object.entries(VALORES).map(([chave, v]) => [chave, v.nome]));
    const qual = S.escolha(nomes, pedido.dados, reiniciar);
    const quantos = S.escolha(LUGARES, Object.hasOwn(LUGARES, pedido.k || "") ? pedido.k : "4", reiniciar);
    const outros = S.botao("Sortear outros", () => { semente += 1; reiniciar(); });

    const chegada = el("ol", { class: "sim-fileira", "aria-label": "Os valores, na ordem em que chegam" });
    const desenho = S.svg("svg", { class: "sim-arvore" });
    const codigo = el("pre", { class: "sim-codigo", tabindex: "0", "aria-label": "Código em Python, com a linha do passo destacada" });

    return {
      titulo: "Simulador dos k maiores valores",
      tipos: { destino: "Entra ou é descartado", corte: "O novo corte" },
      ajustes: [el("label", {}, "Valores", qual), outros, el("label", {}, "k", quantos)],
      palco: [
        S.titulo("Os valores que chegam. Em verde, os que estão no heap"), chegada,
        S.titulo("O heap de mínimo. No topo, o corte"), desenho,
      ],
      bastidores: [el("div", {}, S.titulo("Linha deste passo"), codigo)],
      gerar() {
        outros.hidden = qual.value !== "sorteado";
        dados = criarDados(qual.value, semente);
        lugares = criarLugares(Number(quantos.value));
        return gerarQuadros(dados, Number(quantos.value));
      },
      desenhar(q) {
        chegada.replaceChildren(...dados.map((dado, p) => {
          const dentro = q.heap.includes(p);
          const classe = p === q.atual && !dentro ? "sim-atual" : dentro ? "sim-feito" : p < q.chegaram ? "" : "sim-vazia";
          const leitura = dentro ? "no heap" : p === q.atual ? "chegou agora" : p < q.chegaram ? "fora do heap" : "ainda não chegou";
          return el("li", { class: classe, "aria-label": `${dado}, ${leitura}` }, String(dado));
        }));
        // O rótulo de um lugar é, na criação, o índice dele no heap.
        const nos = lugares.map((n) => ({ ...n, indice: n.rotulo, rotulo: dados[q.heap[n.rotulo]] }));
        S.desenharArvore(desenho, nos, (i) => {
          const { indice } = nos[i];
          if (indice >= q.heap.length) return null;
          const classe = q.novo !== null && q.heap[indice] === q.novo ? "sim-atual" : indice === 0 ? "sim-espera" : "";
          return { classe, nota: indice === 0 ? "corte" : "", leitura: indice === 0 ? "o corte" : "" };
        });
        if (!q.heap.length) desenho.setAttribute("aria-label", "Árvore vazia");
        S.desenharCodigo(codigo, CODIGO, q.linha);
      },
      resumo(q) {
        return [`Os ${q.maiores.length} maiores: ${q.maiores.join(", ")}.`,
          `Entraram no heap ${q.entradas} dos ${dados.length} valores. Os outros foram descartados com uma comparação.`];
      },
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
