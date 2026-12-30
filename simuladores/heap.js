/* Simulador de inserção e remoção do topo em um heap de mínimo. Carregue comum.js antes.
 *
 *   <div class="sim" data-sim="heap" data-operacao="inserir" data-heap="figura" data-valor="20"></div>
 *
 *   data-operacao inserir | remover
 *   data-heap     figura | cheio | repetidos | sorteado
 *   data-semente  número do sorteio, para repetir o mesmo heap e o mesmo valor
 *   data-valor    valor a inserir, de 1 a 99; sem ele, o valor é sorteado
 */
(function (global) {
  "use strict";
  const naPagina = typeof document !== "undefined";
  const S = naPagina ? global.Simulador : require("./comum.js");

  /* ===== 1. Os heaps e os valores ===== */

  const HEAPS = {
    figura: { nome: "Da figura", dados: [17, 25, 63, 31, 40, 74, 88, 52, 36] },
    cheio: { nome: "Níveis cheios", dados: [12, 20, 35, 48, 27, 59, 41] },
    repetidos: { nome: "Com repetidos", dados: [15, 15, 30, 28, 15, 30, 44, 28] },
    sorteado: { nome: "Sorteado" },
  };
  const OPERACOES = { inserir: "Inserir", remover: "Remover o topo" };
  const [MENOR, MAIOR] = S.FAIXA_DE_BUSCA;
  const paiDe = (i) => Math.floor((i - 1) / 2);

  // Sorteia de 6 a 10 valores e os insere um a um.
  function criarHeap(qual, semente) {
    if (HEAPS[qual].dados) return HEAPS[qual].dados.slice();
    const sortear = S.criarSorteio(semente);
    const heap = [];
    const quantos = 6 + sortear(5);
    while (heap.length < quantos) {
      const valor = 5 + sortear(90);
      if (heap.includes(valor)) continue;
      let i = heap.push(valor) - 1;
      while (i > 0 && heap[i] < heap[paiDe(i)]) {
        [heap[i], heap[paiDe(i)]] = [heap[paiDe(i)], heap[i]];
        i = paiDe(i);
      }
    }
    return heap;
  }

  // Sorteia primeiro quantos níveis o valor vai subir, para haver casos de todo tipo.
  function sortearValor(heap, sorteio) {
    const sortear = S.criarSorteio(sorteio);
    const porSubida = new Map();
    for (let valor = MENOR; valor <= MAIOR; valor++) {
      if (heap.includes(valor)) continue;
      let subida = 0;
      for (let i = heap.length; i > 0 && valor < heap[paiDe(i)]; i = paiDe(i)) subida += 1;
      porSubida.set(subida, [...(porSubida.get(subida) || []), valor]);
    }
    const grupos = [...porSubida.values()];
    const grupo = grupos[sortear(grupos.length)];
    return grupo[sortear(grupo.length)];
  }

  /* ===== 2. A operação, quadro a quadro ===== */

  // O código é o da seção 4.1 do livro.
  const CODIGO = {
    inserir: [
      ["def", "def inserir_heap(heap, dado):"],
      ["entra", "    heap.append(dado)"],
      ["chama", "    subir(heap, len(heap) - 1)"],
      ["", " "],
      ["def-subir", "def subir(heap, i):"],
      ["enquanto", "    while i > 0:"],
      ["pai", "        pai = (i - 1) // 2"],
      ["compara", "        if heap[i] >= heap[pai]:"],
      ["para", "            return"],
      ["troca", "        heap[i], heap[pai] = heap[pai], heap[i]"],
      ["anda", "        i = pai"],
    ],
    remover: [
      ["def", "def remover_topo(heap):"],
      ["topo", "    topo = heap[0]"],
      ["ultimo", "    ultimo = heap.pop()"],
      ["sobrou", "    if heap:"],
      ["muda", "        heap[0] = ultimo"],
      ["chama", "        descer(heap, 0)"],
      ["devolve", "    return topo"],
      ["", " "],
      ["def-descer", "def descer(heap, i):"],
      ["enquanto", "    while 2 * i + 1 < len(heap):"],
      ["filho", "        menor = 2 * i + 1"],
      ["irmao", "        if menor + 1 < len(heap) and heap[menor + 1] < heap[menor]:"],
      ["escolhe", "            menor += 1"],
      ["compara", "        if heap[i] <= heap[menor]:"],
      ["para", "            return"],
      ["troca", "        heap[i], heap[menor] = heap[menor], heap[i]"],
      ["anda", "        i = menor"],
    ],
  };

  // Cada quadro guarda o array do momento. `atual` é o índice do dado que se move,
  // `comparados` são os índices do pai ou dos filhos, e `feitos`, os que já mudaram.
  function gerarQuadros(inicial, operacao, valor) {
    const heap = inicial.slice();
    const quadros = [];
    const feitos = new Set();
    const perguntar = S.criarPerguntas();
    const quadro = (dados) => quadros.push({
      heap: heap.slice(), atual: null, comparados: [], feitos: [...feitos], linha: null, ...dados,
    });
    const trocar = (i, j) => { [heap[i], heap[j]] = [heap[j], heap[i]]; feitos.add(i).add(j); };
    const vezes = (n) => (n === 0 ? "sem nenhuma troca" : n === 1 ? "com 1 troca" : `com ${n} trocas`);

    // Opções numéricas em ordem crescente, para a posição não dar pistas.
    function perguntaIndice(dados) {
      const textos = [dados.certa, ...dados.erradas.map((e) => e.texto)];
      return perguntar({ ...dados, tipo: "indice", ordem: textos.sort((a, b) => parseInt(a, 10) - parseInt(b, 10)) });
    }

    function perguntaEntrada() {
      const n = heap.length;
      const maior = heap.findIndex((dado) => dado > valor);
      const erradas = [{ texto: "0", porque: `O índice 0 é o topo, e o ${heap[0]} já está lá.` }];
      if (maior > 0) erradas.push({ texto: `${maior}`, porque: `O índice ${maior} já está ocupado pelo ${heap[maior]}. O heap não abre espaço no meio do array.` });
      else erradas.push({ texto: `${n - 1}`, porque: `O índice ${n - 1} já está ocupado pelo ${heap[n - 1]}.` });
      return perguntaIndice({
        situacao: "entrada", certa: `${n}`, erradas,
        enunciado: `O heap ocupa os índices de 0 a ${n - 1}. Em que índice o ${valor} entra?`,
        explicacao: "O dado novo sempre entra no fim do array, que é o primeiro lugar vazio do último nível.",
      });
    }

    function perguntaPai(i) {
      const p = paiDe(i);
      const erradas = [{ texto: `${i - 1}`, porque: `O índice ${i - 1} é o vizinho no array, e não o pai.` }];
      if (i % 2 === 0) erradas.unshift({ texto: `${i / 2}`, porque: "Faltou subtrair 1 antes de dividir por 2." });
      if (p > 0) erradas.push({ texto: `${p - 1}`, porque: `Os filhos do índice ${p - 1} são ${2 * p - 1} e ${2 * p}.` });
      if (p + 1 < i) erradas.push({ texto: `${p + 1}`, porque: `Os filhos do índice ${p + 1} são ${2 * p + 3} e ${2 * p + 4}.` });
      if (i % 2 === 1) erradas.push({ texto: `${i + 1}`, porque: `O índice ${i + 1} é o do irmão.` });
      erradas.push({ texto: `${i}`, porque: `O índice ${i} é o do próprio ${heap[i]}.` });
      return perguntaIndice({
        situacao: "pai", certa: `${p}`, erradas: erradas.filter((e) => e.texto !== `${p}`),
        enunciado: `O ${heap[i]} está no índice ${i}. Em que índice está o pai dele?`,
        explicacao: `(${i} − 1) // 2 = ${p}.`,
      });
    }

    function perguntaFilhos(i) {
      const e = 2 * i + 1;
      const n = heap.length;
      const nome = (a) => `${a} e ${a + 1}`;
      const erradas = [];
      if (i > 0) erradas.push({ texto: nome(2 * i), porque: "Essa conta vale quando o array começa no índice 1. O nosso começa no 0." });
      if (i > 0) erradas.push({ texto: nome(i + 1), porque: "Esses são os vizinhos no array, e não os filhos." });
      if (i === 0) {
        erradas.push({ texto: nome(0), porque: "O índice 0 é o próprio topo." });
        erradas.push({ texto: nome(2), porque: `O índice 1 também é filho do topo.` });
      }
      return perguntaIndice({
        situacao: "filhos", certa: nome(e), erradas: erradas.filter((o) => o.texto !== nome(e)),
        enunciado: `O ${heap[i]} está no índice ${i}. Que índices são os dos filhos dele?`,
        explicacao: `2 · ${i} + 1 = ${e} e 2 · ${i} + 2 = ${e + 1}.`
          + (e >= n ? ` O array termina no índice ${n - 1}: não há filhos.`
            : e + 1 >= n ? ` O array termina no índice ${n - 1}: só existe o filho esquerdo.` : ""),
      });
    }

    function perguntaSobe(i, p) {
      const [d, dp] = [heap[i], heap[p]];
      const troca = `Troca com o ${dp}`;
      const para = "Fica onde está";
      const sobe = d < dp;
      return perguntar({
        situacao: sobe ? "sobe" : d === dp ? "sobe-igual" : "sobe-para", tipo: "troca", certa: sobe ? troca : para,
        ordem: [troca, para],
        enunciado: `O ${d} está abaixo do ${dp}. O que acontece com ele?`,
        erradas: [sobe ? { texto: para, porque: `O pai, ${dp}, ficaria maior que o filho, ${d}.` }
          : { texto: troca, porque: d === dp ? "Os dois são iguais, e a troca não mudaria nada." : `Depois da troca, o ${d} ficaria acima do ${dp}, que é menor.` }],
        explicacao: sobe ? `${d} é menor que ${dp}, e o menor fica em cima.`
          : `${d} não é menor que ${dp}: a regra vale aqui e também em todo o caminho até o topo.`,
      });
    }

    function perguntaDesce(i, e, d) {
      const x = heap[i];
      const temDois = d < heap.length;
      const m = temDois && heap[d] < heap[e] ? d : e;
      const outro = m === e ? d : e;
      const para = "Fica onde está";
      const troca = (k) => `Troca com o ${heap[k]}${temDois && heap[e] === heap[d] ? ` do índice ${k}` : ""}`;
      const desce = heap[m] < x;
      const filhos = temDois ? [e, d] : [e];
      const erradas = [];
      if (desce) {
        if (temDois) {
          erradas.push({
            texto: troca(outro),
            porque: heap[outro] === heap[m] ? "Também serviria, mas o código fica com o filho esquerdo quando os dois são iguais."
              : heap[outro] < x ? `O ${heap[outro]} ficaria acima do ${heap[m]}, que é menor.`
                : `O ${heap[outro]} não é menor que o ${x}.`,
          });
        }
        erradas.push({ texto: para, porque: `O ${heap[m]} é menor que o ${x} e está abaixo dele.` });
      } else {
        for (const k of filhos) {
          erradas.push({ texto: troca(k), porque: heap[k] === x ? "Os dois são iguais, e a troca não mudaria nada." : `O ${heap[k]} é maior que o ${x} e iria para cima dele.` });
        }
      }
      return perguntar({
        situacao: (desce ? "desce-" : "desce-para-") + filhos.length, tipo: "troca", certa: desce ? troca(m) : para,
        ordem: [...filhos.map(troca), para], erradas,
        enunciado: temDois ? `Os filhos do ${x} são ${heap[e]} e ${heap[d]}. O que acontece com ele?`
          : `O único filho do ${x} é o ${heap[e]}. O que acontece com ele?`,
        explicacao: !desce ? `O ${x} não é maior que nenhum filho: a regra está valendo.`
          : temDois ? `O menor dos três fica em cima, e é o ${heap[m]}.` : `${heap[m]} é menor que ${x}, e o menor fica em cima.`,
      });
    }

    function perguntaSubstituto() {
      const n = heap.length;
      const ultimo = heap[n - 1];
      const m = heap[2] < heap[1] ? 2 : 1;
      const opcao = (i) => `O ${heap[i]}, do índice ${i}`;
      const maior = heap.indexOf(Math.max(...heap));
      const erradas = [{ texto: opcao(m), porque: `Ele é o próximo a sair, mas tirá-lo daqui deixaria um buraco no índice ${m}.` }];
      if (maior !== n - 1) erradas.push({ texto: opcao(maior), porque: `Tirá-lo daqui deixaria um buraco no índice ${maior}.` });
      else erradas.push({ texto: opcao(3 - m), porque: `Tirá-lo daqui deixaria um buraco no índice ${3 - m}.` });
      return perguntar({
        situacao: "substituto", tipo: "substituto", certa: opcao(n - 1), erradas,
        enunciado: `O ${heap[0]} vai sair. Que dado ocupa o topo primeiro?`,
        explicacao: `O array vai perder o último lugar, e o ${ultimo} é quem está nele. A forma continua certa, e só falta corrigir a ordem.`,
      });
    }

    function inserir() {
      quadro({ linha: "def", texto: `Chega o ${valor}. O heap tem ${heap.length} dados.`, pergunta: perguntaEntrada() });
      heap.push(valor);
      let i = heap.length - 1;
      let trocas = 0;
      let texto = `O ${valor} entrou no fim, no índice ${i}.`;
      let linha = "entra";
      while (i > 0) {
        const p = paiDe(i);
        quadro({ atual: i, linha, texto: `${texto} Agora é preciso achar o pai.`, pergunta: perguntaPai(i) });
        quadro({ atual: i, comparados: [p], linha: "compara", texto: `O pai está no índice ${p} e guarda o ${heap[p]}.`, pergunta: perguntaSobe(i, p) });
        if (heap[i] >= heap[p]) {
          quadro({ atual: i, comparados: [p], linha: "para", trocas, fimDeTudo: true, texto: `${heap[i]} não é menor que ${heap[p]}. O ${valor} fica no índice ${i}, ${vezes(trocas)}.` });
          return;
        }
        trocar(i, p);
        trocas += 1;
        texto = `O ${valor} trocou com o ${heap[i]} e subiu para o índice ${p}.`;
        linha = "troca";
        i = p;
      }
      quadro({ atual: 0, linha: "enquanto", trocas, fimDeTudo: true, texto: `${texto} Ele chegou ao topo, ${vezes(trocas)}: é o menor de todos.` });
    }

    function remover() {
      const topo = heap[0];
      quadro({ comparados: [0], linha: "topo", texto: `O menor é o ${topo}, no topo. É ele que a função devolve.`, pergunta: perguntaSubstituto() });
      const x = heap.pop();
      heap[0] = x;
      feitos.add(0);
      let i = 0;
      let trocas = 0;
      let texto = `O ${topo} saiu, e o ${x} foi do último lugar para o topo.`;
      let linha = "muda";
      while (true) {
        const [e, d] = [2 * i + 1, 2 * i + 2];
        quadro({ atual: i, linha, texto: `${texto} Agora é preciso achar os filhos.`, pergunta: perguntaFilhos(i) });
        if (e >= heap.length) {
          quadro({ atual: i, linha: "enquanto", trocas, topo, fimDeTudo: true, texto: `O índice ${e} está fora do array: o ${x} não tem filhos. Ele fica no índice ${i}, ${vezes(trocas)}.` });
          return;
        }
        const temDois = d < heap.length;
        const m = temDois && heap[d] < heap[e] ? d : e;
        quadro({
          atual: i, comparados: temDois ? [e, d] : [e], linha: "compara", pergunta: perguntaDesce(i, e, d),
          texto: temDois ? `Os filhos estão nos índices ${e} e ${d}: ${heap[e]} e ${heap[d]}.` : `Só existe o filho do índice ${e}: ${heap[e]}.`,
        });
        if (heap[i] <= heap[m]) {
          quadro({ atual: i, linha: "para", trocas, topo, fimDeTudo: true, texto: `O ${x} não é maior que ${temDois ? "nenhum dos filhos" : "o filho"}. Ele fica no índice ${i}, ${vezes(trocas)}.` });
          return;
        }
        trocar(i, m);
        trocas += 1;
        texto = `O ${x} trocou com o ${heap[i]} e desceu para o índice ${m}.`;
        linha = "troca";
        i = m;
      }
    }

    if (operacao === "inserir") inserir();
    else remover();
    return quadros;
  }

  // A árvore completa de n lugares. O rótulo de cada um vem do array do quadro.
  function criarLugares(n) {
    const modelo = (i) => (i < n ? [i, modelo(2 * i + 1), modelo(2 * i + 2)] : null);
    return S.criarArvore(modelo(0));
  }

  if (!naPagina) {
    module.exports = { HEAPS, CODIGO, criarHeap, sortearValor, gerarQuadros, criarLugares };
    return;
  }

  /* ===== 3. A interface ===== */

  const inteiro = (texto) => (/^\d{1,6}$/.test(texto || "") ? Number(texto) : null);
  const valido = (v) => v !== null && v >= MENOR && v <= MAIOR;

  S.definir("heap", (pedido, reiniciar) => {
    const { el } = S;
    let semente = inteiro(pedido.semente) ?? 1 + Math.floor(Math.random() * 9999);
    let sorteio = semente; // muda a cada valor sorteado
    let valor = valido(inteiro(pedido.valor)) ? inteiro(pedido.valor) : null;
    let lugares = [];

    const sortearDeNovo = () => { valor = null; reiniciar(); };
    const operacao = S.escolha(OPERACOES, pedido.operacao, reiniciar);
    const nomes = Object.fromEntries(Object.entries(HEAPS).map(([k, h]) => [k, h.nome]));
    const qual = S.escolha(nomes, pedido.heap, sortearDeNovo);
    const outroHeap = S.botao("Sortear outro", () => { semente += 1; sortearDeNovo(); });
    const campo = el("input", {
      type: "number", min: MENOR, max: MAIOR, step: 1, inputmode: "numeric",
      onchange: () => {
        const novo = inteiro(campo.value);
        if (valido(novo)) valor = novo;
        reiniciar();
      },
    });
    const rotuloCampo = el("label", {}, `Valor (${MENOR} a ${MAIOR})`, campo);
    const outroValor = S.botao("Sortear valor", sortearDeNovo);

    const desenho = S.svg("svg", { class: "sim-arvore" });
    const array = el("ol", { class: "sim-fileira sim-com-nota", "aria-label": "O array, com o índice embaixo de cada dado" });
    const codigo = el("pre", { class: "sim-codigo", tabindex: "0", "aria-label": "Código em Python, com a linha do passo destacada" });

    const classe = (q, i) => (i === q.atual ? "sim-atual" : q.comparados.includes(i) ? "sim-espera"
      : q.feitos.includes(i) ? "sim-feito" : "");

    return {
      titulo: "Simulador de inserção e remoção em um heap",
      tipos: { indice: "Contas com os índices", substituto: "Quem ocupa o topo", troca: "Trocar ou parar" },
      ajustes: [
        el("label", {}, "Operação", operacao),
        el("label", {}, "Heap", qual), outroHeap, rotuloCampo, outroValor,
      ],
      palco: [
        S.titulo("A árvore, com o índice embaixo de cada nó"), desenho,
        S.titulo("O array, com os mesmos dados"), array,
      ],
      bastidores: [el("div", {}, S.titulo("Linha deste passo"), codigo)],
      gerar() {
        const inserindo = operacao.value === "inserir";
        outroHeap.hidden = qual.value !== "sorteado";
        rotuloCampo.hidden = outroValor.hidden = !inserindo;
        const heap = criarHeap(qual.value, semente);
        if (inserindo && valor === null) {
          valor = sortearValor(heap, sorteio);
          sorteio += 1;
        }
        campo.value = valor ?? "";
        lugares = criarLugares(heap.length + (inserindo ? 1 : 0));
        return gerarQuadros(heap, operacao.value, valor);
      },
      desenhar(q) {
        // O rótulo de um lugar é, na criação, o índice dele no array.
        const nos = lugares.map((n) => ({ ...n, indice: n.rotulo, rotulo: q.heap[n.rotulo] }));
        S.desenharArvore(desenho, nos, (k) => {
          const { indice } = nos[k];
          if (indice >= q.heap.length) return null;
          return { classe: classe(q, indice), nota: `${indice}`, leitura: `índice ${indice}` };
        });
        array.replaceChildren(...q.heap.map((dado, i) =>
          el("li", { class: classe(q, i) }, String(dado), el("small", {}, String(i)))));
        S.desenharCodigo(codigo, CODIGO[operacao.value], q.linha);
      },
      resumo(q) {
        const feito = operacao.value === "inserir" ? `O ${valor} foi inserido` : `O ${q.topo} foi removido`;
        return [`${feito}. Trocas: ${q.trocas}.`, `O array ficou assim: ${q.heap.join(", ")}.`];
      },
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
