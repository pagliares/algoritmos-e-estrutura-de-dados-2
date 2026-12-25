/* Simulador de algoritmos recursivos em árvores binárias. Carregue comum.js antes.
 *
 *   <div class="sim" data-sim="recursivos" data-funcao="altura" data-arvore="figura"></div>
 *
 *   data-funcao   altura | nos | folhas | avaliar
 *   data-arvore   figura | cheia | inclinada | sorteada (em avaliar, são árvores de expressão)
 *   data-semente  número da árvore sorteada, para repetir a mesma
 */
(function (global) {
  "use strict";
  const naPagina = typeof document !== "undefined";
  const S = naPagina ? global.Simulador : require("./comum.js");

  /* ===== 1. As funções, quadro a quadro ===== */

  const num = (n) => String(n).replace("-", "−");
  const CONTAS = { "+": (a, b) => a + b, "−": (a, b) => a - b, "*": (a, b) => a * b };

  // O código é o da seção 1.3 do livro. As quatro funções só diferem nos
  // casos base e na última linha.
  const codigo = (nome, bases, ultima) => [
    ["def", `def ${nome}(no):`], ...bases,
    ["esquerda", `    esquerda = ${nome}(no.esquerda)`],
    ["direita", `    direita = ${nome}(no.direita)`],
    ["devolve", `    return ${ultima}`],
  ];
  const vazia = (valor) => [["se", "    if no is None:"], ["base", `        return ${valor}`]];
  const folha = (valor) => [["se-folha", "    if eh_folha(no):"], ["base-folha", `        return ${valor}`]];

  /* Cada função tem:
   *   vazia     valor da árvore vazia (avaliar nunca chega a uma)
   *   folha     se houver, o caso base da folha: { valor, texto, enganos }
   *   combinar  o valor do nó, a partir dos valores da esquerda e da direita
   *   conta     essa conta por extenso
   *   enganos   respostas erradas prováveis: [valor, por que não é]
   */
  const FUNCOES = {
    altura: {
      nome: "Altura", funcao: "altura", vazia: -1,
      codigo: codigo("altura", vazia(-1), "1 + max(esquerda, direita)"),
      combinar: (a, b) => 1 + Math.max(a, b),
      conta: (a, b) => `1 + max(${num(a)}, ${num(b)})`,
      enganos: (a, b) => [
        [Math.max(a, b), "Falta somar 1, que é a aresta até o filho mais alto."],
        [2 + Math.max(a, b), "Isso conta os nós do caminho, e a altura conta as arestas."],
        [1 + Math.min(a, b), "A altura segue o lado mais alto, e não o mais baixo."],
        [1 + a + b, "Os dois lados não se somam: o caminho desce por um só."],
      ],
    },
    nos: {
      nome: "Número de nós", funcao: "contar_nos", vazia: 0,
      codigo: codigo("contar_nos", vazia(0), "esquerda + direita + 1"),
      combinar: (a, b) => a + b + 1,
      conta: (a, b) => `${a} + ${b} + 1`,
      enganos: (a, b) => [
        [a + b, "Falta contar o próprio nó."],
        [1 + Math.max(a, b), "Os nós dos dois lados contam, e não só os do lado maior."],
        [a + b + 2, "O próprio nó conta uma vez só, e a árvore vazia tem 0 nós."],
      ],
    },
    folhas: {
      nome: "Número de folhas", funcao: "contar_folhas", vazia: 0,
      codigo: codigo("contar_folhas", [...vazia(0), ...folha(1)], "esquerda + direita"),
      folha: {
        valor: () => 1,
        texto: "A função devolve um valor sem fazer outra chamada.",
        enganos: () => [
          [0, "0 é o valor da árvore vazia. Aqui há uma folha."],
          [2, "As duas referências None não são folhas. A folha é o próprio nó."],
        ],
      },
      combinar: (a, b) => a + b,
      conta: (a, b) => `${a} + ${b}`,
      enganos: (a, b) => [
        [a + b + 1, "Este nó tem filho, então não é folha e não entra na conta."],
        [Math.max(a, b), "As folhas dos dois lados contam."],
        [0, "Há folhas abaixo deste nó."],
      ],
    },
    avaliar: {
      nome: "Avaliar expressão", funcao: "avaliar",
      codigo: codigo("avaliar", folha("no.dado"), "calcular(no.dado, esquerda, direita)"),
      folha: {
        valor: (rotulo) => Number(rotulo),
        texto: "Não há conta a fazer.",
        enganos: () => [
          [0, "O valor de uma folha é o número guardado nela."],
          ["None", "A função devolve o número guardado na folha."],
        ],
      },
      combinar: (a, b, op) => CONTAS[op](a, b),
      conta: (a, b, op) => `${num(a)} ${op} ${b < 0 ? `(${num(b)})` : b}`,
      enganos: (a, b, op) => [
        [CONTAS[op](b, a), "A ordem importa: o valor da esquerda vem primeiro."],
        ...Object.keys(CONTAS).filter((o) => o !== op)
          .map((o) => [CONTAS[o](a, b), `O operador deste nó é ${op}, e não ${o}.`]),
      ],
    },
  };

  const EXPRESSOES = {
    figura: ["+", ["*", ["2"], ["−", ["30"], ["5"]]], ["12"]],
    cheia: ["*", ["−", ["9"], ["4"]], ["+", ["2"], ["6"]]],
    inclinada: ["−", ["+", ["*", ["5"], ["3"]], ["8"]], ["1"]],
  };

  // Três operadores e quatro números, todos diferentes, para cada nó ter um nome só.
  function sortearExpressao(semente) {
    const sortear = S.criarSorteio(semente);
    const operadores = S.embaralhar(Object.keys(CONTAS), semente);
    const numeros = S.embaralhar([..."123456789"], semente + 1);
    return (function criar(n) {
      if (n === 0) return [numeros.pop()];
      const op = operadores.pop();
      const aEsquerda = sortear(n);
      return [op, criar(aEsquerda), criar(n - 1 - aEsquerda)];
    })(3);
  }

  function escolherModelo(funcao, arvore, semente) {
    if (funcao === "avaliar") return EXPRESSOES[arvore] || sortearExpressao(semente);
    return S.ARVORES[arvore].modelo || S.sortearArvore(semente);
  }

  function gerarQuadros(funcao, nos) {
    const def = FUNCOES[funcao];
    const nome = (k) => nos[k].rotulo;
    const f = (k) => `${def.funcao}(${nome(k)})`;
    const quadros = [];
    const pilha = []; // { k, esquerda, direita, folha }: os valores que cada chamada já recebeu
    const devolvidos = nos.map(() => null);
    const perguntar = S.criarPerguntas();
    const jaPerguntou = new Set();
    let chamadas = 0;
    let maior = 0;

    function quadro(dados) {
      quadros.push({
        pilha: pilha.map((c) => ({ ...c })), devolvidos: devolvidos.slice(), chamadas, maior, ...dados,
      });
    }

    // Uma vez por situação: quem é chamado antes de k devolver o seu valor?
    function perguntaProximo(k, lado) {
      const { esquerda } = pilha[pilha.length - 1];
      const situacao = lado === "esquerda" ? "chama-esquerda"
        : nos[k].esquerda === null ? "so-direita" : "chama-direita";
      if (jaPerguntou.has(situacao)) return null;
      jaPerguntou.add(situacao);
      const filho = nos[k][lado];
      const entra = (n) => `${f(n)} entra na pilha`;
      return perguntar({
        situacao,
        tipo: "proximo",
        enunciado: `${f(k)} está no topo da pilha. O que acontece agora?`,
        certa: entra(filho),
        erradas: [
          lado === "esquerda" && nos[k].direita !== null
            && { texto: entra(nos[k].direita), porque: "A linha que chama a esquerda vem antes." },
          { texto: `${f(k)} devolve um valor`, porque: `Ainda falta o valor da ${lado}.` },
          { texto: `${f(k)} recomeça da primeira linha`, porque: "A chamada continua na linha seguinte àquela em que parou." },
        ].filter(Boolean),
        explicacao: lado === "esquerda"
          ? `${f(k)} precisa primeiro do valor da esquerda, que começa em ${nome(filho)}.`
          : `O valor da esquerda, ${num(esquerda)}, fica guardado enquanto ${f(filho)} calcula o da direita.`,
      });
    }

    // Toda folha dá a mesma resposta: basta perguntar uma vez.
    function perguntaValor(k, valor) {
      const { esquerda: a, direita: b, folha: naBase } = pilha[pilha.length - 1];
      const ehFolha = nos[k].esquerda === null && nos[k].direita === null;
      if (ehFolha && jaPerguntou.has("folha")) return null;
      if (ehFolha) jaPerguntou.add("folha");
      const enganos = naBase ? def.folha.enganos() : def.enganos(a, b, nome(k));
      return perguntar({
        situacao: ehFolha ? "folha" : [nos[k].esquerda, nos[k].direita].includes(null) ? "um-filho" : "dois-filhos",
        tipo: "valor",
        enunciado: naBase ? `Que valor ${f(k)} devolve?`
          : `Com esquerda = ${num(a)} e direita = ${num(b)}, que valor ${f(k)} devolve?`,
        certa: num(valor),
        erradas: enganos.map(([v, porque]) => ({ texto: num(v), porque })),
        explicacao: naBase ? `${nome(k)} é folha, e o caso base devolve ${num(valor)}.`
          : `${def.conta(a, b, nome(k))} = ${num(valor)}.`,
      });
    }

    function executar(k) {
      const chamada = { k, esquerda: null, direita: null, folha: false };
      const { esquerda, direita } = nos[k];
      const ehFolha = esquerda === null && direita === null;
      let texto = `${f(k)} entrou no topo da pilha.`;
      let valor;
      chamadas += 1;
      pilha.push(chamada);
      maior = Math.max(maior, pilha.length);
      if (ehFolha && def.folha) {
        chamada.folha = true;
        valor = def.folha.valor(nome(k));
        texto += ` ${nome(k)} é folha. ${def.folha.texto}`;
      } else {
        for (const lado of ["esquerda", "direita"]) {
          const filho = nos[k][lado];
          if (filho === null) {
            chamadas += 1;
            chamada[lado] = def.vazia;
            if (!ehFolha) texto += ` À ${lado} de ${nome(k)} não há nada, e a chamada com None devolveu ${num(def.vazia)}.`;
            continue;
          }
          quadro({ linha: lado, texto: `${texto} Falta o valor da ${lado}.`, pergunta: perguntaProximo(k, lado) });
          chamada[lado] = executar(filho);
          texto = `${f(filho)} devolveu ${num(chamada[lado])} e saiu da pilha. Em ${f(k)}, ${lado} = ${num(chamada[lado])}.`;
        }
        if (ehFolha) texto += ` ${nome(k)} é folha: as duas chamadas com None devolveram ${num(def.vazia)}.`;
        valor = def.combinar(chamada.esquerda, chamada.direita, nome(k));
        texto += " Os dois valores estão prontos.";
      }
      quadro({ linha: chamada.folha ? "base-folha" : "devolve", texto, pergunta: perguntaValor(k, valor) });
      pilha.pop();
      devolvidos[k] = valor;
      return valor;
    }

    const resultado = executar(0);
    quadro({
      fimDeTudo: true, linha: null, resultado,
      texto: `${f(0)} devolveu ${num(resultado)}. A pilha ficou vazia, e esse é o resultado da árvore inteira.`,
    });
    return quadros;
  }

  if (!naPagina) {
    module.exports = { gerarQuadros, escolherModelo, FUNCOES };
    return;
  }

  /* ===== 2. A interface ===== */

  const nomes = (tabela) => Object.fromEntries(Object.entries(tabela).map(([k, v]) => [k, v.nome]));

  S.definir("recursivos", (pedido, reiniciar) => {
    const { el } = S;
    let nos = [];
    let semente = /^\d{1,6}$/.test(pedido.semente || "") ? Number(pedido.semente) : 1 + Math.floor(Math.random() * 9999);

    const funcao = S.escolha(nomes(FUNCOES), pedido.funcao, () => reiniciar());
    const qual = S.escolha(nomes(S.ARVORES), pedido.arvore, () => reiniciar());
    const outra = S.botao("Sortear outra", () => { semente += 1; reiniciar(); });

    const desenho = S.svg("svg", { class: "sim-arvore" });
    const pilha = el("ol", { class: "sim-fileira sim-com-nota", "aria-label": "Pilha de chamadas, com o topo à direita" });
    const codigo = el("pre", { class: "sim-codigo", tabindex: "0", "aria-label": "Código em Python, com a próxima linha destacada" });
    const contas = el("p", { class: "sim-contas" });

    // O que a chamada já recebeu e o que ainda espera.
    function situacao(c) {
      if (c.folha) return "folha";
      const esquerda = `esq = ${c.esquerda === null ? "?" : num(c.esquerda)}`;
      return c.esquerda === null ? esquerda : `${esquerda}, dir = ${c.direita === null ? "?" : num(c.direita)}`;
    }

    return {
      titulo: "Simulador de algoritmos recursivos em árvores",
      tipos: { valor: "Valor devolvido", proximo: "Próxima chamada" },
      ajustes: [el("label", {}, "Função", funcao), el("label", {}, "Árvore", qual), outra],
      palco: [desenho, S.titulo("Pilha de chamadas (topo à direita)"), pilha],
      bastidores: [el("div", {}, S.titulo("Próxima linha"), codigo, contas)],
      gerar() {
        outra.hidden = qual.value !== "sorteada";
        nos = S.criarArvore(escolherModelo(funcao.value, qual.value, semente));
        return gerarQuadros(funcao.value, nos);
      },
      desenhar(q) {
        const ultimo = q.pilha.length - 1;
        const lugar = new Map(q.pilha.map((c, i) => [c.k, i]));
        S.desenharArvore(desenho, nos, (k) => {
          const valor = q.devolvidos[k];
          return {
            classe: lugar.get(k) === ultimo ? "sim-atual" : lugar.has(k) ? "sim-espera" : valor !== null ? "sim-feito" : "",
            nota: valor === null ? "" : `→ ${num(valor)}`,
            leitura: valor !== null ? `devolveu ${num(valor)}` : lugar.get(k) === ultimo ? "no topo da pilha" : lugar.has(k) ? "em espera" : "",
          };
        });
        pilha.replaceChildren(...(q.pilha.length
          ? q.pilha.map((c, i) => el("li", { class: i === ultimo ? "sim-atual" : "sim-espera" },
            nos[c.k].rotulo, el("small", {}, situacao(c))))
          : [el("li", { class: "sim-vazia" }, "vazia")]));
        S.desenharCodigo(codigo, FUNCOES[funcao.value].codigo, q.linha);
        contas.textContent = `Chamadas até aqui${funcao.value === "avaliar" ? "" : ", contando as com None"}: ${q.chamadas}`
          + ` · Máximo de nós na pilha: ${q.maior}`;
      },
      resumo: (q) => [`${FUNCOES[funcao.value].nome}: ${num(q.resultado)}.`],
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
