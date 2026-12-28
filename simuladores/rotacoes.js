/* Simulador de rotações em árvore AVL. Carregue comum.js antes.
 *
 *   <div class="sim" data-sim="rotacoes" data-arvore="esquerda" data-valor="25"></div>
 *
 *   data-arvore   esquerda | direita | fundo | sorteada
 *   data-semente  número do sorteio, para repetir a mesma árvore e o mesmo valor
 *   data-valor    valor a inserir, de 1 a 99; sem ele, o valor é sorteado
 */
(function (global) {
  "use strict";
  const naPagina = typeof document !== "undefined";
  const S = naPagina ? global.Simulador : require("./comum.js");

  /* ===== 1. A árvore AVL ===== */

  // Uma árvore é [dado, esquerda, direita] ou null. As funções não alteram a
  // árvore que recebem: devolvem outra.
  const [E, D] = [1, 2]; // posição de cada lado
  const oposto = (lado) => 3 - lado;
  const NOME = { [E]: "esquerda", [D]: "direita" };

  const altura = (no) => (no ? 1 + Math.max(altura(no[E]), altura(no[D])) : -1);
  const fator = (no) => altura(no[D]) - altura(no[E]);

  function trocar(no, lado, filho) {
    const novo = no.slice();
    novo[lado] = filho;
    return novo;
  }

  function inserir(no, valor) {
    if (!no) return [valor, null, null];
    const lado = valor < no[0] ? E : D;
    return trocar(no, lado, inserir(no[lado], valor));
  }

  // O nó desce para o lado pedido, e o filho do outro lado sobe.
  function rotacionar(no, lado) {
    const filho = no[oposto(lado)];
    return trocar(filho, lado, trocar(no, oposto(lado), filho[lado]));
  }

  // Aplica `mudar` à subárvore cuja raiz guarda `dado`.
  function mudarEm(no, dado, mudar) {
    if (no[0] === dado) return mudar(no);
    const lado = dado < no[0] ? E : D;
    return trocar(no, lado, mudarEm(no[lado], dado, mudar));
  }

  // Os nós da raiz até o valor, ou até onde a busca para.
  function caminho(no, valor) {
    const passos = [];
    while (no) {
      passos.push(no);
      if (no[0] === valor) break;
      no = no[valor < no[0] ? E : D];
    }
    return passos;
  }

  // O nó mais fundo com fator ±2 depois de uma inserção, e o caso.
  function diagnosticar(raiz, valor) {
    const no = caminho(raiz, valor).reverse().find((n) => Math.abs(fator(n)) > 1);
    if (!no) return null;
    const lado = fator(no) < 0 ? E : D;
    const ladoFilho = fator(no[lado]) < 0 ? E : D;
    return { no, lado, ladoFilho, caso: `${NOME[lado]}-${NOME[ladoFilho]}` };
  }

  function corrigir(no, { lado, ladoFilho }) {
    const pronto = lado === ladoFilho ? no : trocar(no, lado, rotacionar(no[lado], lado));
    return rotacionar(pronto, oposto(lado));
  }

  function inserirAVL(raiz, valor) {
    const nova = inserir(raiz, valor);
    const achado = diagnosticar(nova, valor);
    return achado ? mudarEm(nova, achado.no[0], (no) => corrigir(no, achado)) : nova;
  }

  /* ===== 2. As árvores e os valores ===== */

  const folha = (v) => [v, null, null];
  const ARVORES = {
    esquerda: { nome: "Pesada à esquerda", modelo: [52, [31, folha(17), folha(40)], folha(74)] },
    direita: { nome: "Pesada à direita", modelo: [52, folha(31), [74, folha(63), folha(88)]] },
    fundo: { nome: "Com mais níveis", modelo: [52, [31, [17, folha(8), null], folha(40)], [74, folha(63), folha(88)]] },
    sorteada: { nome: "Sorteada" },
  };
  const [MENOR, MAIOR] = S.FAIXA_DE_BUSCA;
  const CASOS = ["esquerda-esquerda", "esquerda-direita", "direita-direita", "direita-esquerda"];

  // Os valores que podem entrar na árvore, separados pelo caso que provocam.
  function valoresPorCaso(modelo) {
    const porCaso = new Map();
    for (let v = MENOR; v <= MAIOR; v++) {
      if (caminho(modelo, v).pop()[0] === v) continue;
      const caso = diagnosticar(inserir(modelo, v), v)?.caso ?? "nenhum";
      porCaso.set(caso, [...(porCaso.get(caso) || []), v]);
    }
    return porCaso;
  }

  // Na sorteada, a mesma semente dá sempre a mesma árvore. Uma árvore em que
  // poucos valores pedem correção é descartada, e o sorteio continua.
  function criarModelo(arvore, semente) {
    if (ARVORES[arvore].modelo) return ARVORES[arvore].modelo;
    const valores = Array.from({ length: 87 }, (_, k) => k + 10); // de 10 a 96
    for (let s = semente; ; s += 10007) {
      const modelo = S.embaralhar(valores, s).slice(0, 7).reduce(inserirAVL, null);
      if (valoresPorCaso(modelo).size > 2) return modelo; // "nenhum" e mais dois
    }
  }

  // Sorteia primeiro o caso, entre os possíveis nesta árvore, e depois o valor.
  // Não precisar de correção também é um caso, com um quarto do peso dos outros.
  function sortearValor(modelo, sorteio) {
    const sortear = S.criarSorteio(sorteio);
    const porCaso = valoresPorCaso(modelo);
    const urna = [...porCaso.keys()].flatMap((c) => (c === "nenhum" ? [c] : [c, c, c, c]));
    const candidatos = porCaso.get(urna[sortear(urna.length)]);
    return candidatos[sortear(candidatos.length)];
  }

  /* ===== 3. Inserir, conferir e corrigir, quadro a quadro ===== */

  const comSinal = (n) => (n < 0 ? `−${-n}` : n > 0 ? `+${n}` : "0");
  const alturaEmTexto = (n) => (n < 0 ? `(−${-n})` : `${n}`);
  const maiuscula = (t) => t[0].toUpperCase() + t.slice(1);
  const conta = (no) => `${altura(no[D])} − ${alturaEmTexto(altura(no[E]))} = ${comSinal(fator(no))}`.replace(/^-/, "−");

  function fatores(raiz, saida = new Map()) {
    if (raiz) {
      saida.set(raiz[0], fator(raiz));
      fatores(raiz[E], saida);
      fatores(raiz[D], saida);
    }
    return saida;
  }

  function gerarQuadros(inicial, valor) {
    const quadros = [];
    const perguntar = S.criarPerguntas();

    // `fora` é um dado que ainda não aparece. O lugar dele já fica reservado.
    function quadro(arvore, dados) {
      quadros.push({
        nos: S.criarArvore(arvore), fatores: fatores(arvore), contas: [],
        fora: null, novo: null, atual: null, marcados: [], ...dados,
      });
    }

    if (caminho(inicial, valor).pop()[0] === valor) {
      quadro(inicial, { fimDeTudo: true, situacao: "repetido", texto: `O ${valor} já está na árvore, que não guarda repetidos. Escolha outro valor.` });
      return quadros;
    }

    const arvore = inserir(inicial, valor);
    const antes = fatores(inicial);
    const acima = caminho(arvore, valor).slice(0, -1).reverse(); // do pai até a raiz
    const achado = diagnosticar(arvore, valor);
    const conferir = achado ? acima.slice(0, acima.indexOf(achado.no) + 1) : acima;

    function perguntaFator(no) {
      const [f, era] = [fator(no), antes.get(no[0])];
      const cresceu = era + (valor < no[0] ? -1 : 1);
      const lado = NOME[valor < no[0] ? E : D];
      const erradas = [];
      if (f !== era) erradas.push({ texto: comSinal(era), porque: `Esse era o fator antes da inserção. A subárvore ${lado} ficou mais alta.` });
      else erradas.push({ texto: comSinal(cresceu), porque: `A subárvore ${lado} ganhou um nó, mas a altura dela não mudou.` });
      if (f !== 0) erradas.push({ texto: comSinal(-f), porque: "O sinal está trocado: a conta é a altura da direita menos a da esquerda." });
      for (const n of [0, 1, -1]) {
        if (n !== f) erradas.push({ texto: comSinal(n), porque: "Confira a altura de cada lado. A de uma folha é 0, e a de um lado vazio é −1." });
      }
      return perguntar({
        situacao: "fator-" + f, tipo: "fator", certa: comSinal(f), erradas,
        ordem: [-2, -1, 0, 1, 2].map(comSinal),
        enunciado: `Qual é o fator do ${no[0]} agora?`,
        explicacao: `Altura da direita menos altura da esquerda: ${conta(no)}.`,
      });
    }

    function perguntaCaso() {
      const { no, lado, ladoFilho, caso } = achado;
      const filho = no[lado];
      return perguntar({
        situacao: "caso", tipo: "caso", certa: maiuscula(caso), ordem: CASOS.map(maiuscula),
        enunciado: "Qual é o caso?",
        erradas: [
          { texto: maiuscula(`${NOME[lado]}-${NOME[oposto(ladoFilho)]}`), porque: `O fator do ${filho[0]} é ${comSinal(fator(filho))}.` },
          { texto: maiuscula(`${NOME[oposto(lado)]}-${NOME[ladoFilho]}`), porque: `O fator do ${no[0]} é ${comSinal(fator(no))}.` },
        ],
        explicacao: `O ${no[0]} pende para a ${NOME[lado]}, e o filho desse lado, o ${filho[0]}, pende para a ${NOME[ladoFilho]}.`,
      });
    }

    function perguntaRotacao() {
      const { no, lado, ladoFilho } = achado;
      const [a, b, c] = [no[0], no[lado][0], no[lado][ladoFilho][0]];
      const rotacao = (para, dado) => `À ${NOME[para]}, no ${dado}`;
      const volta = oposto(lado);
      if (lado === ladoFilho) {
        return perguntar({
          situacao: "rotacao-simples", tipo: "rotacao", certa: rotacao(volta, a),
          enunciado: "Qual rotação corrige a árvore?",
          erradas: [
            { texto: rotacao(lado, a), porque: `O ${a} desceria para a ${NOME[lado]}, que já é o lado mais alto.` },
            { texto: rotacao(volta, b), porque: `O ${a} e o ${b} pendem para o mesmo lado, e basta uma rotação no ${a}.` },
          ],
          explicacao: `O ${b} sobe, e o ${a} desce para a ${NOME[volta]}.`,
        });
      }
      return perguntar({
        situacao: "rotacao-dupla", tipo: "rotacao", certa: rotacao(lado, b),
        enunciado: "Qual é a primeira rotação?",
        erradas: [
          { texto: rotacao(volta, a), porque: `Só com ela, o ${c} trocaria de lado, e o ${b} ficaria com fator ${comSinal(lado === E ? 2 : -2)}.` },
          { texto: rotacao(volta, b), porque: `O ${b} desceria para a ${NOME[volta]}, que já é o lado mais alto dele.` },
        ],
        explicacao: `Os sinais são diferentes. Primeiro, o ${c} sobe para o lugar do ${b}; depois, uma rotação no ${a} termina.`,
      });
    }

    // Sobre a última rotação, em que `no` desce para o lado `para`.
    function perguntaDestino(no, para) {
      const deLa = oposto(para);
      const filho = no[deLa];
      const meio = filho[para];
      if (!meio) {
        return perguntar({
          situacao: "raiz", tipo: "destino", certa: `O ${filho[0]}`,
          enunciado: `Quem fica no lugar do ${no[0]}?`,
          erradas: [
            { texto: `O ${filho[deLa][0]}`, porque: `O ${filho[deLa][0]} continua abaixo do ${filho[0]}.` },
            { texto: `O próprio ${no[0]}`, porque: `O ${no[0]} é quem desce.` },
          ],
          explicacao: `O ${filho[0]} sobe, e o ${no[0]} vira o filho da ${NOME[para]} dele.`,
        });
      }
      const comparacao = meio[0] < no[0] ? "menor" : "maior";
      const resto = meio[E] || meio[D] ? ", com o que está abaixo dele" : "";
      return perguntar({
        situacao: "meio", tipo: "destino", certa: `Para a ${NOME[deLa]} do ${no[0]}`,
        enunciado: `O ${filho[0]} vai subir. Para onde vai o ${meio[0]}${resto}?`,
        erradas: [
          { texto: `Continua à ${NOME[para]} do ${filho[0]}`, porque: `Esse lugar passa a ser do ${no[0]}.` },
          { texto: `Para a ${NOME[para]} do ${no[0]}`, porque: `O ${meio[0]} é ${comparacao} que ${no[0]}.` },
        ],
        explicacao: `O ${meio[0]} está entre ${[filho[0], no[0]].sort((x, y) => x - y).join(" e ")}, e o lado ${deLa === E ? "esquerdo" : "direito"} do ${no[0]} ficou livre.`,
      });
    }

    const pai = acima[0];
    quadro(arvore, {
      fatores: antes, fora: valor,
      texto: `O ${valor} vai ser inserido. Antes, todos os fatores estão entre −1 e +1.`,
    });

    // Os fatores acima do nó novo ficam com "?" até serem conferidos.
    const vistos = fatores(arvore);
    for (const no of acima) vistos.set(no[0], null);
    const contas = [];
    conferir.forEach((no, i) => {
      const anterior = conferir[i - 1];
      quadro(arvore, {
        fatores: new Map(vistos), contas: contas.slice(), novo: valor, atual: no[0],
        texto: i === 0
          ? `O ${valor} entrou como folha, à ${NOME[valor < pai[0] ? E : D]} do ${pai[0]}. Só os nós acima dele podem mudar de fator. Vamos conferir de baixo para cima.`
          : `O fator do ${anterior[0]} é ${comSinal(fator(anterior))}, e ele não precisa de correção. Agora, o ${no[0]}.`,
        pergunta: perguntaFator(no),
      });
      vistos.set(no[0], fator(no));
      contas.push([no[0], conta(no)]);
    });

    if (!achado) {
      quadro(arvore, {
        contas, novo: valor, fimDeTudo: true, situacao: "sem-correcao",
        texto: `O fator da raiz é ${comSinal(fator(arvore))}. Nenhum nó chegou a −2 ou +2: a árvore continua AVL, sem rotação.`,
      });
      return quadros;
    }

    const { no, lado, ladoFilho, caso } = achado;
    const filho = no[lado];
    const trio = [no[0], filho[0], filho[ladoFilho][0]];
    const volta = oposto(lado);
    quadro(arvore, {
      fatores: new Map(vistos), contas, novo: valor, atual: no[0],
      texto: `O fator do ${no[0]} é ${comSinal(fator(no))}: a correção é aqui.`,
      pergunta: perguntaCaso(),
    });
    quadro(arvore, {
      fatores: new Map(vistos), contas, atual: no[0], marcados: trio.slice(1),
      texto: `Caso ${caso}: do ${trio[0]} para o ${trio[1]}, à ${NOME[lado]}, e do ${trio[1]} para o ${trio[2]}, à ${NOME[ladoFilho]}.`,
      pergunta: perguntaRotacao(),
    });

    const contasDe = (raiz) => trio.map((d) => caminho(raiz, d).pop()).map((n) => [n[0], conta(n)]);
    let atual = arvore;
    if (lado === ladoFilho) {
      quadro(atual, {
        fatores: new Map(vistos), contas, atual: no[0], marcados: trio.slice(1),
        texto: `Uma rotação à ${NOME[volta]}, no ${no[0]}. O ${filho[0]} sobe, e o ${no[0]} desce.`,
        pergunta: perguntaDestino(no, volta),
      });
    } else {
      atual = mudarEm(atual, filho[0], (n) => rotacionar(n, lado));
      const depois = fatores(atual);
      for (const n of acima.slice(conferir.length)) depois.set(n[0], null);
      quadro(atual, {
        fatores: depois, contas: contasDe(atual), atual: no[0], marcados: trio.slice(1),
        texto: `A rotação à ${NOME[lado]}, no ${filho[0]}, pôs o ${trio[2]} no lugar dele. Agora os três estão no mesmo lado. Falta a rotação à ${NOME[volta]}, no ${no[0]}.`,
        pergunta: perguntaDestino(caminho(atual, no[0]).pop(), volta),
      });
    }
    atual = mudarEm(atual, no[0], (n) => rotacionar(n, volta));
    const subiu = lado === ladoFilho ? filho[0] : trio[2];
    const naRaiz = no === arvore;
    quadro(atual, {
      contas: contasDe(atual), marcados: trio, fimDeTudo: true, situacao: caso, subiu,
      texto: `O ${subiu} ficou no lugar do ${no[0]}. A altura ${naRaiz ? "da árvore" : "desta subárvore"} voltou a ser ${altura(caminho(atual, subiu).pop())}, como antes da inserção`
        + (naRaiz ? "." : ", e por isso nada muda acima dela."),
    });
    return quadros;
  }

  if (!naPagina) {
    module.exports = { ARVORES, altura, fator, criarModelo, sortearValor, inserirAVL, diagnosticar, inserir, gerarQuadros };
    return;
  }

  /* ===== 4. A interface ===== */

  const inteiro = (texto) => (/^\d{1,6}$/.test(texto || "") ? Number(texto) : null);
  const valido = (v) => v !== null && v >= MENOR && v <= MAIOR;

  S.definir("rotacoes", (pedido, reiniciar) => {
    const { el } = S;
    let semente = inteiro(pedido.semente) ?? 1 + Math.floor(Math.random() * 9999);
    let sorteio = semente; // muda a cada valor sorteado
    let valor = valido(inteiro(pedido.valor)) ? inteiro(pedido.valor) : null;
    let fundo = 0;

    const nomes = Object.fromEntries(Object.entries(ARVORES).map(([k, a]) => [k, a.nome]));
    const qual = S.escolha(nomes, pedido.arvore, () => { valor = null; reiniciar(); });
    const outraArvore = S.botao("Sortear outra", () => { semente += 1; valor = null; reiniciar(); });
    const campo = el("input", {
      type: "number", min: MENOR, max: MAIOR, step: 1, inputmode: "numeric",
      onchange: () => {
        const novo = inteiro(campo.value);
        if (valido(novo)) valor = novo;
        reiniciar();
      },
    });
    const outroValor = S.botao("Sortear valor", () => { valor = null; reiniciar(); });

    const desenho = S.svg("svg", { class: "sim-arvore" });
    const contas = el("ol", { class: "sim-fileira sim-com-nota", "aria-label": "Contas do fator" });
    const emOrdem = el("p", { class: "sim-contas" });

    return {
      titulo: "Simulador de rotações em árvore AVL",
      tipos: { fator: "Fator de balanceamento", caso: "Qual é o caso", rotacao: "Qual rotação fazer", destino: "Quem muda de lugar" },
      ajustes: [
        el("label", {}, "Árvore", qual), outraArvore,
        el("label", {}, `Inserir (${MENOR} a ${MAIOR})`, campo), outroValor,
      ],
      palco: [S.titulo("Embaixo de cada nó, o fator de balanceamento"), desenho],
      bastidores: [el("div", {}, S.titulo("Contas: altura da direita − altura da esquerda"), contas, emOrdem)],
      gerar() {
        outraArvore.hidden = qual.value !== "sorteada";
        const modelo = criarModelo(qual.value, semente);
        if (valor === null) {
          valor = sortearValor(modelo, sorteio);
          sorteio += 1;
        }
        campo.value = valor;
        return gerarQuadros(modelo, valor);
      },
      preparar(quadros) {
        fundo = Math.max(...quadros.flatMap((q) => q.nos.map((n) => n.nivel)));
      },
      desenhar(q) {
        S.desenharArvore(desenho, q.nos, (k) => {
          const dado = q.nos[k].rotulo;
          if (dado === q.fora) return null;
          const f = q.fatores.get(dado);
          const nota = f === null ? "?" : comSinal(f);
          const leitura = f === null ? "fator a conferir" : `fator ${nota}`;
          const classe = dado === q.atual ? "sim-atual"
            : q.fimDeTudo && q.marcados.includes(dado) ? "sim-feito"
              : q.marcados.includes(dado) ? "sim-espera"
                : dado === q.novo ? "sim-feito" : "";
          return { classe, nota, leitura };
        }, null, fundo);
        contas.replaceChildren(...(q.contas.length
          ? q.contas.map(([dado, texto]) => el("li", {}, String(dado), el("small", {}, texto)))
          : [el("li", { class: "sim-vazia" }, "nenhuma")]));
        const dados = q.nos.filter((n) => n.rotulo !== q.fora).sort((a, b) => a.coluna - b.coluna);
        emOrdem.textContent = `Em ordem: ${dados.map((n) => n.rotulo).join(", ")}`;
      },
      resumo(q) {
        if (q.situacao === "repetido") return ["Nada mudou."];
        if (q.situacao === "sem-correcao") return [`O ${valor} foi inserido sem rotação.`];
        const [a, b] = q.situacao.split("-");
        return [`Caso ${q.situacao}, com rotação ${a === b ? "simples" : "dupla"}. Em ordem, a árvore continua crescente.`];
      },
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
