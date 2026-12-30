/* Simulador da construção de um heap de mínimo e do heapsort. Carregue comum.js antes.
 *
 *   <div class="sim" data-sim="heapsort" data-etapa="construir" data-dados="figura"></div>
 *
 *   data-etapa    construir | ordenar (parte de um heap já pronto)
 *   data-dados    figura | decrescente | repetidos | sorteado
 *   data-semente  número do sorteio, para repetir o mesmo array
 */
(function (global) {
  "use strict";
  const naPagina = typeof document !== "undefined";
  const S = naPagina ? global.Simulador : require("./comum.js");

  /* ===== 1. Os dados ===== */

  const ARRAYS = {
    figura: { nome: "Da figura", dados: [52, 31, 74, 17, 40, 63, 88, 25, 36] },
    decrescente: { nome: "Em ordem decrescente", dados: [88, 74, 63, 52, 40, 31, 17] },
    repetidos: { nome: "Com repetidos", dados: [30, 28, 15, 44, 15, 30, 28] },
    sorteado: { nome: "Sorteado" },
  };
  const ETAPAS = { construir: "Construir o heap", ordenar: "Ordenar com o heap" };

  // Sorteia de 6 a 9 valores diferentes, em qualquer ordem.
  function criarDados(qual, semente) {
    if (ARRAYS[qual].dados) return ARRAYS[qual].dados.slice();
    const sortear = S.criarSorteio(semente);
    const quantos = 6 + sortear(4);
    const dados = [];
    while (dados.length < quantos) {
      const valor = 5 + sortear(90);
      if (!dados.includes(valor)) dados.push(valor);
    }
    return dados;
  }

  /* ===== 2. O algoritmo, quadro a quadro ===== */

  // O código é o da seção 4.2 do livro.
  const DESCER = [
    ["", " "],
    ["def-descer", "def descer_ate(v, i, fim):"],
    ["enquanto", "    while 2 * i + 1 < fim:"],
    ["filho", "        menor = 2 * i + 1"],
    ["irmao", "        if menor + 1 < fim and v[menor + 1] < v[menor]:"],
    ["escolhe", "            menor += 1"],
    ["compara", "        if v[i] <= v[menor]:"],
    ["para", "            return"],
    ["troca", "        v[i], v[menor] = v[menor], v[i]"],
    ["anda", "        i = menor"],
  ];
  const CODIGO = {
    construir: [
      ["def", "def construir_heap(v):"],
      ["laco", "    for i in range(len(v) // 2 - 1, -1, -1):"],
      ["chama", "        descer_ate(v, i, len(v))"],
      ...DESCER,
    ],
    ordenar: [
      ["def", "def heapsort(v):"],
      ["constroi", "    construir_heap(v)"],
      ["laco", "    for fim in range(len(v) - 1, 0, -1):"],
      ["sai", "        v[0], v[fim] = v[fim], v[0]"],
      ["chama", "        descer_ate(v, 0, fim)"],
      ["inverte", "    v.reverse()"],
      ...DESCER,
    ],
  };

  // Cada quadro guarda o array do momento. O heap ocupa os índices antes de `fim`.
  // Na construção, os índices a partir de `pronto` já são topos de heaps.
  function gerarQuadros(inicial, etapa) {
    const v = inicial.slice();
    const n = v.length;
    const quadros = [];
    const perguntar = S.criarPerguntas();
    let fim = n;
    let pronto = Math.floor(n / 2);
    let trocas = 0;
    const quadro = (dados) => quadros.push({
      v: v.slice(), fim, pronto, atual: null, comparados: [], linha: null, trocas, ...dados,
    });
    const trocar = (i, j) => { [v[i], v[j]] = [v[j], v[i]]; trocas += 1; };
    const noIndice = (k) => `O ${v[k]}, do índice ${k}`;

    function perguntaInicio() {
      const i = Math.floor(n / 2) - 1;
      return perguntar({
        situacao: "inicio", tipo: "limite", certa: `${i}`, ordem: ["0", `${i}`, `${n - 1}`],
        enunciado: `O array tem ${n} dados. De que índice a construção começa?`,
        erradas: [
          { texto: "0", porque: "Descer o topo só funciona quando os dois lados dele já são heaps, e ainda não são." },
          { texto: `${n - 1}`, porque: `O índice ${n - 1} é uma folha e não tem para onde descer.` },
        ],
        explicacao: `O último pai está no índice ${n} // 2 − 1 = ${i}. Depois dele só há folhas, e cada folha já é um heap.`,
      });
    }

    function perguntaDestino(ultimo) {
      const m = ultimo > 1 && v[2] < v[1] ? 2 : 1;
      const erradas = [];
      if (ultimo < n - 1) erradas.push({ texto: noIndice(n - 1), porque: `O índice ${n - 1} já saiu do heap e está no lugar definitivo.` });
      if (m !== ultimo) erradas.push({ texto: noIndice(m), porque: "Ele é o menor filho, mas quem sai do topo vai para o último lugar do heap." });
      return perguntar({
        situacao: ultimo < n - 1 ? "destino" : "destino-inicio", tipo: "limite", certa: noIndice(ultimo), erradas,
        enunciado: `O ${v[0]} está no topo e vai sair do heap. Com quem ele troca?`,
        explicacao: `O heap ocupa os índices de 0 a ${ultimo}. O menor vai para o ${ultimo}, que deixa de ser do heap.`,
      });
    }

    function perguntaDesce(i, e, d) {
      const x = v[i];
      const temDois = d < fim;
      const m = temDois && v[d] < v[e] ? d : e;
      const outro = m === e ? d : e;
      const para = "Fica onde está";
      const troca = (k) => `Troca com o ${v[k]}${temDois && v[e] === v[d] ? ` do índice ${k}` : ""}`;
      const desce = v[m] < x;
      const filhos = temDois ? [e, d] : [e];
      const erradas = [];
      if (desce) {
        if (temDois) {
          erradas.push({
            texto: troca(outro),
            porque: v[outro] === v[m] ? "Também serviria, mas o código fica com o filho esquerdo quando os dois são iguais."
              : v[outro] < x ? `O ${v[outro]} ficaria acima do ${v[m]}, que é menor.`
                : v[outro] === x ? `O ${v[outro]} é igual a ele, e o ${v[m]} continuaria abaixo de um dado maior.`
                  : `O ${v[outro]} é maior que o ${x}.`,
          });
        }
        erradas.push({ texto: para, porque: `O ${v[m]} é menor que o ${x} e está abaixo dele.` });
      } else {
        for (const k of filhos) {
          erradas.push({ texto: troca(k), porque: v[k] === x ? "Os dois são iguais, e a troca não mudaria nada." : `O ${v[k]} é maior que o ${x} e iria para cima dele.` });
        }
      }
      return perguntar({
        situacao: (desce ? "desce-" : "fica-") + filhos.length, tipo: "troca", certa: desce ? troca(m) : para,
        ordem: [...filhos.map(troca), para], erradas,
        enunciado: temDois ? `Os filhos do ${x} são ${v[e]} e ${v[d]}. O que acontece com ele?`
          : `No heap, o único filho do ${x} é o ${v[e]}. O que acontece com ele?`,
        explicacao: !desce ? `O ${x} não é maior que nenhum filho: a regra está valendo.`
          : temDois ? `O menor dos três fica em cima, e é o ${v[m]}.` : `${v[m]} é menor que ${x}, e o menor fica em cima.`,
      });
    }

    function perguntaSegue(i) {
      const e = 2 * i + 1;
      const continua = "Compara com os filhos";
      const acaba = "Para: não tem filhos no heap";
      const segue = e < fim;
      const conta = `2 · ${i} + 1 = ${e}, e o heap vai até o índice ${fim - 1}.`;
      return perguntar({
        situacao: segue ? "segue" : e < n ? "acaba-no-fim" : "acaba", tipo: "limite",
        certa: segue ? continua : acaba, ordem: [continua, acaba],
        enunciado: `O ${v[i]} está agora no índice ${i}. O que ele faz?`,
        erradas: [segue ? { texto: acaba, porque: "Uma troca só pode não bastar." }
          : { texto: continua, porque: e < n ? `O índice ${e} existe no array, mas já saiu do heap.` : `O índice ${e} está fora do array.` }],
        explicacao: conta,
      });
    }

    // Uma descida completa. `texto` explica como o dado chegou ao índice i.
    // Devolve a frase que encerra a descida, para abrir o próximo quadro.
    function descer(i, texto) {
      const x = v[i];
      while (true) {
        const [e, d] = [2 * i + 1, 2 * i + 2];
        const temDois = d < fim;
        const m = temDois && v[d] < v[e] ? d : e;
        quadro({
          atual: i, comparados: temDois ? [e, d] : [e], linha: "compara", pergunta: perguntaDesce(i, e, d),
          texto: `${texto} ${temDois ? `Os filhos estão nos índices ${e} e ${d}: ${v[e]} e ${v[d]}.` : `Só há um filho no heap, no índice ${e}: ${v[e]}.`}`,
        });
        if (v[i] <= v[m]) return `O ${x} ficou no índice ${i}.`;
        trocar(i, m);
        const outro = v[i];
        i = m;
        const acabou = 2 * i + 1 >= fim;
        quadro({ atual: i, linha: "troca", pergunta: perguntaSegue(i), texto: `O ${x} trocou com o ${outro} e desceu para o índice ${i}.` });
        if (acabou) return `O ${x} ficou no índice ${i}, sem filhos no heap.`;
        texto = `O ${x} continua a descida, no índice ${i}.`;
      }
    }

    function construir() {
      quadro({ linha: "def", texto: `O array tem ${n} dados fora de ordem. As folhas, em verde, já são heaps de um só dado.`, pergunta: perguntaInicio() });
      let antes = "";
      for (let i = pronto - 1; i >= 0; i--) {
        antes = descer(i, `${antes} É a vez do índice ${i}, com o ${v[i]}.`.trim());
        pronto = i;
      }
      quadro({ linha: "laco", fimDeTudo: true, texto: `${antes} Não há mais índices: o array inteiro é um heap.` });
    }

    function ordenar() {
      let antes = "O heap está pronto e ocupa o array inteiro.";
      for (let ultimo = n - 1; ultimo > 0; ultimo--) {
        quadro({ atual: 0, linha: "laco", texto: `${antes} O menor do heap é o ${v[0]}, no topo.`, pergunta: perguntaDestino(ultimo) });
        const topo = v[0];
        trocar(0, ultimo);
        fim = ultimo;
        const texto = `O ${topo} foi para o índice ${ultimo} e saiu do heap. O ${v[0]} está no topo.`;
        if (fim > 1) antes = descer(0, texto);
        else quadro({ atual: 0, linha: "sai", texto: `${texto} Ele é o único que sobrou.` });
      }
      fim = 0;
      quadro({ linha: "laco", texto: "O heap acabou, e o array está em ordem decrescente. Falta inverter." });
      v.reverse();
      quadro({ linha: "inverte", fimDeTudo: true, texto: "O array foi invertido e está em ordem crescente." });
    }

    if (etapa === "construir") construir();
    else ordenar();
    return quadros;
  }

  // O último quadro da construção tem o heap pronto, de onde parte a ordenação.
  const construido = (dados) => gerarQuadros(dados, "construir").at(-1).v;

  // A árvore completa de n lugares. O rótulo de cada um vem do array do quadro.
  function criarLugares(n) {
    const modelo = (i) => (i < n ? [i, modelo(2 * i + 1), modelo(2 * i + 2)] : null);
    return S.criarArvore(modelo(0));
  }

  if (!naPagina) {
    module.exports = { ARRAYS, CODIGO, criarDados, construido, gerarQuadros };
    return;
  }

  /* ===== 3. A interface ===== */

  S.definir("heapsort", (pedido, reiniciar) => {
    const { el } = S;
    let semente = /^\d{1,6}$/.test(pedido.semente || "") ? Number(pedido.semente) : 1 + Math.floor(Math.random() * 9999);
    let lugares = [];

    const etapa = S.escolha(ETAPAS, pedido.etapa, reiniciar);
    const nomes = Object.fromEntries(Object.entries(ARRAYS).map(([k, a]) => [k, a.nome]));
    const qual = S.escolha(nomes, pedido.dados, reiniciar);
    const outro = S.botao("Sortear outro", () => { semente += 1; reiniciar(); });

    const desenho = S.svg("svg", { class: "sim-arvore" });
    const legenda = S.titulo("");
    const array = el("ol", { class: "sim-fileira sim-com-nota", "aria-label": "O array, com o índice embaixo de cada dado" });
    const codigo = el("pre", { class: "sim-codigo", tabindex: "0", "aria-label": "Código em Python, com a linha do passo destacada" });

    const construindo = () => etapa.value === "construir";
    const classe = (q, i) => (i === q.atual ? "sim-atual" : q.comparados.includes(i) ? "sim-espera"
      : (construindo() ? i >= q.pronto : i >= q.fim) ? "sim-feito" : "");

    return {
      titulo: "Simulador da construção do heap e do heapsort",
      tipos: { limite: "Onde começa e onde termina", troca: "Trocar ou parar" },
      ajustes: [
        el("label", {}, "Etapa", etapa),
        el("label", {}, "Array", qual), outro,
      ],
      palco: [S.titulo("O heap, com o índice embaixo de cada nó"), desenho, legenda, array],
      bastidores: [el("div", {}, S.titulo("Linha deste passo"), codigo)],
      gerar() {
        outro.hidden = qual.value !== "sorteado";
        legenda.textContent = construindo() ? "O array. Em verde, os topos de heaps já prontos"
          : "O array. Em verde, os dados que já saíram do heap";
        const dados = criarDados(qual.value, semente);
        lugares = criarLugares(dados.length);
        return gerarQuadros(construindo() ? dados : construido(dados), etapa.value);
      },
      desenhar(q) {
        // O rótulo de um lugar é, na criação, o índice dele no array.
        const nos = lugares.map((n) => ({ ...n, indice: n.rotulo, rotulo: q.v[n.rotulo] }));
        S.desenharArvore(desenho, nos, (k) => {
          const { indice } = nos[k];
          if (indice >= q.fim) return null;
          return { classe: classe(q, indice), nota: `${indice}`, leitura: `índice ${indice}` };
        });
        array.replaceChildren(...q.v.map((dado, i) =>
          el("li", { class: classe(q, i) }, String(dado), el("small", {}, String(i)))));
        S.desenharCodigo(codigo, CODIGO[etapa.value], q.linha);
      },
      resumo(q) {
        return [`Trocas entre dois dados: ${q.trocas}${construindo() ? "" : ", sem contar a construção e a inversão"}.`,
          `O array ficou assim: ${q.v.join(", ")}.`];
      },
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
