/* Simulador de inserção em árvore B. Carregue comum.js antes.
 *
 *   <div class="sim" data-sim="arvore-b" data-arvore="figura" data-valor="65"></div>
 *
 *   data-arvore   cadastro | figura | crescente | sorteada | pequena (até 2 por nó, sorteada)
 *   data-semente  número do sorteio, para repetir a mesma árvore e o mesmo valor
 *   data-valor    valor a inserir, de 1 a 99; sem ele, o valor é sorteado
 */
(function (global) {
  "use strict";
  const naPagina = typeof document !== "undefined";
  const S = naPagina ? global.Simulador : require("./comum.js");

  /* ===== 1. A árvore B ===== */

  // Um nó é { dados, filhos }; em uma folha, `filhos` é vazia. `maximo` é o limite
  // de códigos por nó, sempre par, para a divisão deixar duas metades iguais.
  const N = (dados, filhos = []) => ({ dados, filhos });
  const copiar = (no) => N(no.dados.slice(), no.filhos.map(copiar));
  const posicao = (no, valor) => no.dados.filter((d) => d < valor).length;
  const altura = (no) => (no.filhos.length ? 1 + altura(no.filhos[0]) : 0);
  const emOrdem = (no) => no.dados.flatMap((d, i) => [...(no.filhos[i] ? emOrdem(no.filhos[i]) : []), d])
    .concat(no.filhos.length ? emOrdem(no.filhos.at(-1)) : []);

  // Os nós da raiz até a folha, ou até o nó que guarda o valor.
  function caminho(raiz, valor) {
    const nos = [raiz];
    for (let no = raiz; !no.dados.includes(valor) && no.filhos.length;) {
      no = no.filhos[posicao(no, valor)];
      nos.push(no);
    }
    return nos;
  }

  // Tira a metade maior do nó e o código do meio. Altera o nó.
  function partir(no) {
    const m = (no.dados.length - 1) / 2;
    const novo = N(no.dados.splice(m + 1), no.filhos.splice(m + 1));
    return { meio: no.dados.pop(), novo };
  }

  // Põe no pai o código que subiu, com o nó novo à direita dele. Altera o pai.
  function encaixar(pai, meio, novo) {
    const i = posicao(pai, meio);
    pai.dados.splice(i, 0, meio);
    pai.filhos.splice(i + 1, 0, novo);
  }

  // Devolve a árvore pronta e a quantidade de divisões, sem alterar a original.
  function inserirB(original, valor, maximo) {
    let raiz = copiar(original);
    const nos = caminho(raiz, valor);
    let no = nos.pop();
    if (no.dados.includes(valor)) return { raiz, divisoes: 0 };
    no.dados.splice(posicao(no, valor), 0, valor);
    let divisoes = 0;
    while (no.dados.length > maximo) {
      const { meio, novo } = partir(no);
      divisoes += 1;
      const pai = nos.pop();
      if (!pai) { raiz = N([meio], [no, novo]); break; }
      encaixar(pai, meio, novo);
      no = pai;
    }
    return { raiz, divisoes };
  }

  /* ===== 2. As árvores e os valores ===== */

  const criar = (valores, maximo) => valores.reduce((raiz, v) => inserirB(raiz, v, maximo).raiz, N([]));
  const ARVORES = {
    cadastro: { nome: "Do cadastro", maximo: 4, modelo: criar([52, 31, 74, 17, 40, 63, 88, 25, 36], 4) },
    figura: {
      nome: "Da figura", maximo: 4,
      modelo: N([17, 36, 52, 74], [N([5, 12]), N([20, 25, 31]), N([40, 45]), N([56, 60, 63, 68]), N([80, 88])]),
    },
    crescente: { nome: "Em ordem crescente", maximo: 4, modelo: criar(Array.from({ length: 16 }, (_, k) => 5 * k + 5), 4) },
    sorteada: { nome: "Sorteada", maximo: 4, quantos: 17 },
    pequena: { nome: "Até 2 por nó, sorteada", maximo: 2, quantos: 7 },
  };
  const [MENOR, MAIOR] = S.FAIXA_DE_BUSCA;

  // Os valores que podem entrar na árvore, separados pela quantidade de divisões.
  function valoresPorCaso(modelo, maximo) {
    const porCaso = new Map();
    const presentes = new Set(emOrdem(modelo));
    for (let v = MENOR; v <= MAIOR; v++) {
      if (presentes.has(v)) continue;
      const caso = inserirB(modelo, v, maximo).divisoes;
      porCaso.set(caso, [...(porCaso.get(caso) || []), v]);
    }
    return porCaso;
  }

  // Na sorteada, a mesma semente dá sempre a mesma árvore. Uma árvore em que toda
  // inserção termina do mesmo jeito é descartada, e o sorteio continua.
  function criarModelo(arvore, semente) {
    const { modelo, maximo, quantos } = ARVORES[arvore];
    if (modelo) return modelo;
    const valores = Array.from({ length: 87 }, (_, k) => k + 10); // de 10 a 96
    for (let s = semente; ; s += 10007) {
      const sorteada = criar(S.embaralhar(valores, s).slice(0, quantos), maximo);
      if (valoresPorCaso(sorteada, maximo).size > 1) return sorteada;
    }
  }

  // Sorteia primeiro o caso e depois o valor. Não dividir também é um caso, com
  // metade do peso dos outros.
  function sortearValor(modelo, maximo, sorteio) {
    const sortear = S.criarSorteio(sorteio);
    const porCaso = valoresPorCaso(modelo, maximo);
    const urna = [...porCaso.keys()].flatMap((c) => (c === 0 ? [c] : [c, c]));
    const candidatos = porCaso.get(urna[sortear(urna.length)]);
    return candidatos[sortear(candidatos.length)];
  }

  /* ===== 3. Inserir e dividir, quadro a quadro ===== */

  const NADA = "Nada: acabou";
  const DIVIDIR = "Dividir o nó, e o do meio sobe";
  const DESCER = "Criar uma folha abaixo dele";
  const NOVA_RAIZ = "Forma uma nova raiz, sozinho";
  const VOLTAR = "Volta para uma das metades";
  const NOVA_FOLHA = "Vai para uma folha nova";
  const listar = (dados) => dados.join(", ").replace(/, ([^,]*)$/, " e $1");
  const codigos = (n) => `${n} ${n === 1 ? "código" : "códigos"}`;

  function gerarQuadros(inicial, valor, maximo) {
    const quadros = [];
    const feito = [];
    const perguntar = S.criarPerguntas();
    let raiz = copiar(inicial);

    // `marcas` liga um nó à classe dele, e `codigo` é o código em destaque. Como a
    // árvore muda de um quadro para o outro, cada quadro guarda uma cópia marcada.
    function quadro(marcas, codigo, dados) {
      const marcar = (no) => ({ dados: no.dados.slice(), filhos: no.filhos.map(marcar), classe: marcas.get(no) });
      quadros.push({ arvore: marcar(raiz), codigo, feito: feito.slice(), maximo, ...dados });
    }

    function intervalo(no, i) {
      if (i === 0) return `Menores que ${no.dados[0]}`;
      if (i === no.dados.length) return `Maiores que ${no.dados.at(-1)}`;
      return `Entre ${no.dados[i - 1]} e ${no.dados[i]}`;
    }

    function perguntaFilho(no) {
      const i = posicao(no, valor);
      const outros = no.filhos.map((_, k) => k).filter((k) => k !== i)
        .sort((a, b) => Math.abs(a - i) - Math.abs(b - i));
      return perguntar({
        situacao: "filho", tipo: "filho", certa: intervalo(no, i),
        enunciado: `Para que filho o ${valor} desce?`,
        ordem: no.filhos.map((_, k) => intervalo(no, k)),
        erradas: outros.map((k) => ({ texto: intervalo(no, k), porque: `O ${valor} não está nesse intervalo.` })),
        explicacao: `Os códigos do nó são ${listar(no.dados)}. O ${valor} vai para o ${i + 1}º filho.`,
      });
    }

    function perguntaLimite(no) {
      const passou = no.dados.length > maximo;
      const n = no.dados.length;
      return perguntar({
        situacao: "limite-" + passou, tipo: "limite", certa: passou ? DIVIDIR : NADA,
        enunciado: `O nó tem ${codigos(n)}, e o máximo é ${maximo}. O que fazer?`,
        ordem: [NADA, DIVIDIR, DESCER],
        erradas: [
          passou
            ? { texto: NADA, porque: `${n} passa do máximo.` }
            : { texto: DIVIDIR, porque: "O nó só se divide quando passa do máximo." },
          { texto: DESCER, porque: "Isso deixaria folhas em níveis diferentes." },
        ],
        explicacao: passou
          ? `Cada metade fica com ${codigos(maximo / 2)}, o mínimo permitido.`
          : `O nó tem até ${maximo} códigos, e nenhum outro mudou.`,
      });
    }

    function perguntaMeio(no) {
      const m = maximo / 2;
      const meio = no.dados[m];
      const erradas = [m + 1, m - 1].map((k) => ({
        texto: `O ${no.dados[k]}`, porque: `O ${no.dados[k]} deixaria metades de tamanhos diferentes.`,
      }));
      return perguntar({
        situacao: "meio", tipo: "meio", certa: `O ${meio}`, erradas,
        enunciado: "Quem sobe?", ordem: no.dados.map((d) => `O ${d}`),
        explicacao: `Entre ${listar(no.dados)}, o ${meio} é o do meio. ${m === 1 ? "Fica 1 código" : `Ficam ${m} códigos`} de cada lado.`,
      });
    }

    function perguntaRaiz(meio) {
      return perguntar({
        situacao: "raiz", tipo: "raiz", certa: NOVA_RAIZ,
        enunciado: `O nó dividido é a raiz e não tem pai. Para onde vai o ${meio}?`,
        ordem: [NOVA_RAIZ, VOLTAR, NOVA_FOLHA],
        erradas: [
          { texto: VOLTAR, porque: "As duas metades precisam de um código que as separe." },
          { texto: NOVA_FOLHA, porque: "O código do meio sobe, e não desce." },
        ],
        explicacao: `O ${meio} fica acima das duas metades. A raiz é o único nó que pode ter menos de ${codigos(maximo / 2)}.`.replace("menos de 1 código", "só 1 código"),
      });
    }

    const nos = caminho(raiz, valor);
    if (nos.at(-1).dados.includes(valor)) {
      quadro(new Map([[nos.at(-1), "atual"]]), valor, {
        fimDeTudo: true, semEfeito: true,
        texto: `O ${valor} já está na árvore, que não guarda repetidos. Escolha outro valor.`,
      });
      return quadros;
    }

    // A descida: uma pergunta por nó interno.
    let no = nos.pop();
    nos.forEach((interno, k) => {
      quadro(new Map([[interno, "atual"]]), null, {
        texto: (k ? "" : `O ${valor} vai ser inserido. Todo código novo entra em uma folha. `)
          + `${k ? "O nó" : "A raiz"} guarda ${listar(interno.dados)}.`,
        pergunta: perguntaFilho(interno),
      });
    });

    no.dados.splice(posicao(no, valor), 0, valor);
    const estado = (n) => new Map([[n, n.dados.length > maximo ? "espera" : "atual"]]);
    quadro(estado(no), valor, {
      texto: `O ${valor} entrou na folha, na ordem: ${listar(no.dados)}.`,
      pergunta: perguntaLimite(no),
    });

    while (no.dados.length > maximo) {
      quadro(new Map([[no, "espera"]]), null, {
        texto: `O nó com ${listar(no.dados)} vai ser dividido.`,
        pergunta: perguntaMeio(no),
      });
      const pai = nos.pop();
      const ehRaiz = !pai;
      if (ehRaiz) {
        const meio = no.dados[maximo / 2];
        quadro(new Map([[no, "espera"]]), meio, {
          texto: `O ${meio} vai subir, mas não há nó acima deste.`,
          pergunta: perguntaRaiz(meio),
        });
      }
      const { meio, novo } = partir(no);
      feito.push(`subiu o ${meio}`);
      const metades = `Ficaram ${listar(no.dados)} no nó, e ${listar(novo.dados)} foram para o nó novo.`
        .replace(/^Ficaram (\d+) no nó, e (\d+) foram/, "Ficou $1 no nó, e $2 foi");
      const marcas = new Map([[no, "feito"], [novo, "feito"]]);
      if (ehRaiz) {
        raiz = N([meio], [no, novo]);
        marcas.set(raiz, "atual");
        quadro(marcas, meio, {
          fimDeTudo: true,
          texto: `${metades} O ${meio} é a nova raiz. A altura passou de ${altura(raiz) - 1} para ${altura(raiz)}, e as folhas continuam no mesmo nível.`,
        });
        return quadros;
      }
      encaixar(pai, meio, novo);
      for (const [n, classe] of estado(pai)) marcas.set(n, classe);
      quadro(marcas, meio, {
        texto: `${metades} O ${meio} subiu para o pai, que agora guarda ${listar(pai.dados)}.`,
        pergunta: perguntaLimite(pai),
      });
      no = pai;
    }
    quadro(new Map(), valor, {
      fimDeTudo: true,
      texto: feito.length
        ? "O pai não passou do máximo. A inserção termina, e a altura é a mesma."
        : "A folha não passou do máximo. A inserção termina sem divisão.",
    });
    return quadros;
  }

  if (!naPagina) {
    module.exports = { ARVORES, criarModelo, sortearValor, inserirB, emOrdem, altura, gerarQuadros, valoresPorCaso };
    return;
  }

  /* ===== 4. O desenho ===== */

  const [CELULA, ALTO, VAO, NIVEL, MARGEM] = [36, 34, 18, 82, 6];

  // Largura do desenho: as folhas ficam lado a lado, e o resto cabe em cima delas.
  function larguraDe(no) {
    if (!no.filhos.length) return no.dados.length * CELULA;
    return no.filhos.reduce((soma, f) => soma + larguraDe(f), VAO * (no.filhos.length - 1));
  }

  function descrever(no, nivel = 0) {
    const tipo = nivel === 0 ? "raiz" : no.filhos.length ? "nó interno" : "folha";
    return [`${tipo} no nível ${nivel}: ${listar(no.dados)}`, ...no.filhos.flatMap((f) => descrever(f, nivel + 1))];
  }

  // `espaco` traz a maior largura e a maior altura entre os quadros, para o desenho
  // não mudar de escala.
  function desenharArvoreB(quadro, arvore, codigo, espaco) {
    const { svg } = S;
    const galhos = [];
    const caixas = [];
    let livre = MARGEM + (espaco.largura - larguraDe(arvore)) / 2;
    (function desenhar(no, nivel) {
      const largura = no.dados.length * CELULA;
      const y = MARGEM + nivel * NIVEL;
      let x = livre;
      if (no.filhos.length) {
        const centros = no.filhos.map((f) => desenhar(f, nivel + 1));
        x = (centros[0] + centros.at(-1) - largura) / 2;
        centros.forEach((c, k) => galhos.push(svg("line", {
          class: "sim-galho", x1: x + k * CELULA, y1: y + ALTO, x2: c, y2: y + NIVEL,
        })));
      } else {
        livre += largura + VAO;
      }
      caixas.push(svg("g", { class: `sim-no ${no.classe ? "sim-" + no.classe : ""}` },
        ...no.dados.flatMap((d, k) => [
          svg("rect", { class: d === codigo ? "sim-codigo-novo" : null, x: x + k * CELULA, y, width: CELULA, height: ALTO }),
          svg("text", { class: d === codigo ? "sim-texto-novo" : null, x: x + (k + 0.5) * CELULA, y: y + 23 }, d),
        ])));
      return x + largura / 2;
    })(arvore, 0);
    const total = espaco.largura + 2 * MARGEM;
    quadro.setAttribute("viewBox", `0 0 ${total} ${espaco.altura * NIVEL + ALTO + 2 * MARGEM}`);
    quadro.style.maxWidth = `${total * 1.1}px`;
    quadro.style.minWidth = `${total * 0.75}px`; // em telas estreitas, o desenho rola
    quadro.setAttribute("role", "img");
    quadro.setAttribute("aria-label", "Árvore B: " + descrever(arvore).join("; "));
    quadro.replaceChildren(...galhos, ...caixas);
  }

  /* ===== 5. A interface ===== */

  const inteiro = (texto) => (/^\d{1,6}$/.test(texto || "") ? Number(texto) : null);
  const valido = (v) => v !== null && v >= MENOR && v <= MAIOR;

  S.definir("arvore-b", (pedido, reiniciar) => {
    const { el } = S;
    let semente = inteiro(pedido.semente) ?? 1 + Math.floor(Math.random() * 9999);
    let sorteio = semente; // muda a cada valor sorteado
    let valor = valido(inteiro(pedido.valor)) ? inteiro(pedido.valor) : null;
    let espaco = { largura: 0, altura: 0 };

    const sortearDeNovo = () => { valor = null; reiniciar(); };
    const nomes = Object.fromEntries(Object.entries(ARVORES).map(([k, a]) => [k, a.nome]));
    const qual = S.escolha(nomes, pedido.arvore, sortearDeNovo);
    const outraArvore = S.botao("Sortear outra", () => { semente += 1; sortearDeNovo(); });
    const campo = el("input", {
      type: "number", min: MENOR, max: MAIOR, step: 1, inputmode: "numeric",
      onchange: () => {
        const novo = inteiro(campo.value);
        if (valido(novo)) valor = novo;
        reiniciar();
      },
    });
    const outroValor = S.botao("Sortear valor", sortearDeNovo);

    const regra = S.titulo("");
    const desenho = S.svg("svg", { class: "sim-arvore" });
    const rolagem = el("div", { class: "sim-rolagem" }, desenho);
    const divisoes = el("ol", { class: "sim-fileira", "aria-label": "Divisões feitas, em ordem" });
    const medidas = el("p", { class: "sim-contas" });
    const percurso = el("p", { class: "sim-contas" });

    return {
      titulo: "Simulador de inserção em árvore B",
      tipos: { filho: "Para onde desce", limite: "Dividir ou não", meio: "Quem sobe", raiz: "Divisão da raiz" },
      ajustes: [
        el("label", {}, "Árvore", qual), outraArvore,
        el("label", {}, `Inserir (${MENOR} a ${MAIOR})`, campo), outroValor,
      ],
      palco: [regra, rolagem],
      bastidores: [el("div", {}, S.titulo("Divisões feitas"), divisoes, medidas, percurso)],
      gerar() {
        const { maximo, quantos } = ARVORES[qual.value];
        outraArvore.hidden = !quantos;
        const modelo = criarModelo(qual.value, semente);
        if (valor === null) {
          valor = sortearValor(modelo, maximo, sorteio);
          sorteio += 1;
        }
        campo.value = valor;
        regra.textContent = `Cada nó guarda de ${maximo / 2} a ${maximo} códigos. Só a raiz pode ter menos.`
          .replace("de 1 a 2 códigos. Só a raiz pode ter menos.", "1 ou 2 códigos.");
        return gerarQuadros(modelo, valor, maximo);
      },
      preparar(quadros) {
        espaco = {
          largura: Math.max(...quadros.map((q) => larguraDe(q.arvore))),
          altura: Math.max(...quadros.map((q) => altura(q.arvore))),
        };
      },
      desenhar(q) {
        desenharArvoreB(desenho, q.arvore, q.codigo, espaco);
        // Em telas estreitas, leva a rolagem até o nó do passo.
        const alvo = desenho.querySelector(".sim-espera, .sim-atual");
        if (alvo) {
          const [no, janela] = [alvo.getBoundingClientRect(), rolagem.getBoundingClientRect()];
          rolagem.scrollLeft += no.left + no.width / 2 - janela.left - janela.width / 2;
        }
        divisoes.replaceChildren(...(q.feito.length
          ? q.feito.map((texto) => el("li", {}, texto))
          : [el("li", { class: "sim-vazia" }, "nenhuma")]));
        medidas.textContent = `Altura: ${altura(q.arvore)}`;
        percurso.textContent = `Em ordem: ${emOrdem(q.arvore).join(", ")}`;
      },
      resumo(q) {
        if (q.semEfeito) return ["Nada mudou."];
        const n = q.feito.length;
        return [n ? `O ${valor} foi inserido com ${n} ${n === 1 ? "divisão" : "divisões"}: ${q.feito.join("; ")}.` : `O ${valor} foi inserido sem divisão.`];
      },
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
