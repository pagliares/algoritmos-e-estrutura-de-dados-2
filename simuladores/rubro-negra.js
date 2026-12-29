/* Simulador de inserção em árvore rubro-negra. Carregue comum.js antes.
 *
 *   <div class="sim" data-sim="rubro-negra" data-arvore="crescente" data-valor="95"></div>
 *
 *   data-arvore   cadastro | crescente | cheia | sorteada
 *   data-semente  número do sorteio, para repetir a mesma árvore e o mesmo valor
 *   data-valor    valor a inserir, de 1 a 99; sem ele, o valor é sorteado
 */
(function (global) {
  "use strict";
  const naPagina = typeof document !== "undefined";
  const S = naPagina ? global.Simulador : require("./comum.js");

  /* ===== 1. A árvore rubro-negra ===== */

  // Uma árvore é [dado, esquerda, direita, vermelho] ou null. As funções não
  // alteram a árvore que recebem: devolvem outra.
  const [E, D, COR] = [1, 2, 3];
  const oposto = (lado) => 3 - lado;
  const NOME = { [E]: "esquerda", [D]: "direita" };
  const P = (dado, e = null, d = null) => [dado, e, d, false];
  const V = (dado, e = null, d = null) => [dado, e, d, true];
  const vermelho = (no) => Boolean(no && no[COR]);

  function trocar(no, posicao, valor) {
    const novo = no.slice();
    novo[posicao] = valor;
    return novo;
  }

  function inserir(no, valor) {
    if (!no) return V(valor);
    const lado = valor < no[0] ? E : D;
    return trocar(no, lado, inserir(no[lado], valor));
  }

  // O nó desce para o lado pedido, e o filho do outro lado sobe. Cada um leva a sua cor.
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
  const pintar = (raiz, dado, cor) => mudarEm(raiz, dado, (no) => trocar(no, COR, cor));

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

  // A situação de um nó vermelho que acabou de aparecer: por ter entrado ou por ter
  // mudado de cor. `tipo` é raiz | certo | tio | rotacao.
  function examinar(raiz, dado) {
    const [no, pai, avo] = caminho(raiz, dado).reverse();
    if (!pai) return { tipo: "raiz", no };
    if (!vermelho(pai)) return { tipo: "certo", no, pai };
    const lado = pai[0] < avo[0] ? E : D;
    const ladoFilho = no[0] < pai[0] ? E : D;
    const tio = avo[oposto(lado)];
    return { tipo: vermelho(tio) ? "tio" : "rotacao", no, pai, avo, tio, lado, ladoFilho };
  }

  function recolorir(raiz, { pai, avo, tio }) {
    return pintar(pintar(pintar(raiz, pai[0], false), tio[0], false), avo[0], true);
  }

  // Do nó, do pai e do avô, o do meio sobe e fica preto. O avô desce e fica vermelho.
  function corrigir(raiz, { pai, avo, lado, ladoFilho }) {
    return mudarEm(raiz, avo[0], (topo) => {
      const pronto = lado === ladoFilho ? topo : trocar(topo, lado, rotacionar(topo[lado], lado));
      const novo = trocar(rotacionar(pronto, oposto(lado)), COR, false);
      return pintar(novo, topo[0], true);
    });
  }

  // Devolve a árvore pronta e o que foi feito, em ordem.
  function inserirRN(raiz, valor) {
    let arvore = inserir(raiz, valor);
    const feito = [];
    for (let dado = valor; ;) {
      const s = examinar(arvore, dado);
      if (s.tipo === "certo") break;
      if (s.tipo === "raiz") { arvore = pintar(arvore, dado, false); feito.push("raiz"); break; }
      if (s.tipo === "rotacao") {
        arvore = corrigir(arvore, s);
        feito.push(s.lado === s.ladoFilho ? "simples" : "dupla");
        break;
      }
      arvore = recolorir(arvore, s);
      feito.push("recolorir");
      dado = s.avo[0];
    }
    return { arvore, feito };
  }

  /* ===== 2. As árvores e os valores ===== */

  const criar = (valores) => valores.reduce((raiz, v) => inserirRN(raiz, v).arvore, null);
  const ARVORES = {
    cadastro: { nome: "Do cadastro", modelo: criar([52, 31, 74, 17, 40, 63, 88, 25, 36]) },
    crescente: { nome: "Em ordem crescente", modelo: criar([17, 31, 40, 52, 63, 74, 88]) },
    cheia: { nome: "Com mais níveis", modelo: P(52, V(31, P(17, V(8), V(25)), P(40)), V(74, P(63), P(88))) },
    sorteada: { nome: "Sorteada" },
  };
  const [MENOR, MAIOR] = S.FAIXA_DE_BUSCA;

  // Os valores que podem entrar na árvore, separados pelo que cada um provoca.
  function valoresPorCaso(modelo) {
    const porCaso = new Map();
    for (let v = MENOR; v <= MAIOR; v++) {
      if (caminho(modelo, v).pop()[0] === v) continue;
      const caso = inserirRN(modelo, v).feito.join("+") || "nada";
      porCaso.set(caso, [...(porCaso.get(caso) || []), v]);
    }
    return porCaso;
  }

  // Na sorteada, a mesma semente dá sempre a mesma árvore. Uma árvore com menos de
  // três casos diferentes é descartada, e o sorteio continua.
  function criarModelo(arvore, semente) {
    if (ARVORES[arvore].modelo) return ARVORES[arvore].modelo;
    const valores = Array.from({ length: 87 }, (_, k) => k + 10); // de 10 a 96
    for (let s = semente; ; s += 10007) {
      const modelo = criar(S.embaralhar(valores, s).slice(0, 8));
      if (valoresPorCaso(modelo).size > 2) return modelo;
    }
  }

  // Sorteia primeiro o caso, entre os possíveis nesta árvore, e depois o valor.
  // Não precisar de correção também é um caso, com um quarto do peso dos outros.
  function sortearValor(modelo, sorteio) {
    const sortear = S.criarSorteio(sorteio);
    const porCaso = valoresPorCaso(modelo);
    const urna = [...porCaso.keys()].flatMap((c) => (c === "nada" ? [c] : [c, c, c, c]));
    const candidatos = porCaso.get(urna[sortear(urna.length)]);
    return candidatos[sortear(candidatos.length)];
  }

  /* ===== 3. Inserir e corrigir, quadro a quadro ===== */

  function cores(raiz, saida = new Map()) {
    if (raiz) {
      saida.set(raiz[0], vermelho(raiz));
      cores(raiz[E], saida);
      cores(raiz[D], saida);
    }
    return saida;
  }

  // Os pretos de cada caminho, da raiz a cada lugar vazio, da esquerda para a direita.
  function pretosPorCaminho(raiz, ate = 0) {
    if (!raiz) return [ate];
    const aqui = ate + (vermelho(raiz) ? 0 : 1);
    return [...pretosPorCaminho(raiz[E], aqui), ...pretosPorCaminho(raiz[D], aqui)];
  }

  const RECOLORIR = "Recolorir o pai, o tio e o avô";
  const SIMPLES = "Uma rotação simples, no avô";
  const DUPLA = "Uma rotação dupla";
  const NADA = "Nada: acabou";
  const PINTAR = "Pintar a raiz de preto";
  const SUBIR = "Corrigir de novo, mais acima";

  function gerarQuadros(inicial, valor) {
    const quadros = [];
    const feito = [];
    const perguntar = S.criarPerguntas();

    // `papeis` liga um dado ao nome que aparece embaixo dele: nó, pai, tio, avô.
    function quadro(arvore, dados) {
      quadros.push({
        nos: S.criarArvore(arvore), cores: cores(arvore), pretos: pretosPorCaminho(arvore),
        fora: null, papeis: new Map(), feito: feito.slice(), ...dados,
      });
    }

    if (caminho(inicial, valor).pop()[0] === valor) {
      quadro(inicial, { fimDeTudo: true, semEfeito: true, texto: `O ${valor} já está na árvore, que não guarda repetidos. Escolha outro valor.` });
      return quadros;
    }

    let arvore = inserir(inicial, valor);
    const antes = pretosPorCaminho(inicial)[0];
    const paiDoNovo = caminho(arvore, valor).slice(-2)[0];
    quadro(arvore, {
      fora: valor, pretos: pretosPorCaminho(inicial),
      texto: `O ${valor} vai ser inserido. Antes, todo caminho da raiz até um lugar vazio tem ${antes} ${antes === 1 ? "preto" : "pretos"}.`,
    });

    function perguntaRegra(s) {
      const quebrou = s.tipo !== "certo";
      return perguntar({
        situacao: "regra-" + quebrou, tipo: "regra",
        certa: quebrou ? "Vermelho com filho vermelho" : "Nenhuma",
        enunciado: `O ${valor} entrou vermelho. Que regra ele quebrou?`,
        ordem: ["Nenhuma", "Vermelho com filho vermelho", "Pretos iguais em todo caminho"],
        erradas: [
          quebrou
            ? { texto: "Nenhuma", porque: `Olhe a cor do ${s.pai[0]}, que é o pai.` }
            : { texto: "Vermelho com filho vermelho", porque: `O pai, o ${s.pai[0]}, é preto.` },
          { texto: "Pretos iguais em todo caminho", porque: "Um nó vermelho não entra na conta dos pretos." },
        ],
        explicacao: quebrou
          ? `O ${s.pai[0]} também é vermelho. A quantidade de pretos continua certa.`
          : `O ${s.pai[0]} é preto, e a quantidade de pretos em cada caminho não mudou.`,
      });
    }

    function perguntaCorrecao(s) {
      const simples = s.lado === s.ladoFilho;
      const certa = s.tipo === "tio" ? RECOLORIR : simples ? SIMPLES : DUPLA;
      const tio = s.tio ? `O tio, o ${s.tio[0]}, é ${vermelho(s.tio) ? "vermelho" : "preto"}` : "O lugar do tio está vazio e conta como preto";
      const reta = simples
        ? `O ${s.avo[0]}, o ${s.pai[0]} e o ${s.no[0]} estão em linha reta`
        : `O caminho do ${s.avo[0]} ao ${s.no[0]}, pelo ${s.pai[0]}, faz uma curva`;
      const erradas = [];
      for (const texto of [RECOLORIR, SIMPLES, DUPLA]) {
        if (texto === certa) continue;
        erradas.push({ texto, porque: texto === RECOLORIR || s.tipo === "tio" ? "Olhe primeiro a cor do tio." : "Olhe se o caminho é reto ou faz uma curva." });
      }
      return perguntar({
        situacao: "correcao-" + certa, tipo: "correcao", certa, erradas,
        ordem: [RECOLORIR, SIMPLES, DUPLA],
        enunciado: `O ${s.no[0]} e o ${s.pai[0]} são vermelhos. Qual é a correção?`,
        explicacao: s.tipo === "tio" ? `${tio}, e basta trocar cores.` : `${tio}, e é preciso girar. ${reta}.`,
      });
    }

    // Quem sobe na rotação. O do meio entre o nó, o pai e o avô.
    function perguntaMeio(s) {
      const trio = [s.no[0], s.pai[0], s.avo[0]].sort((a, b) => a - b);
      return perguntar({
        situacao: "meio-" + (s.lado === s.ladoFilho), tipo: "meio", certa: `O ${trio[1]}`,
        enunciado: `Quem fica no lugar do ${s.avo[0]}, pintado de preto?`,
        ordem: trio.map((d) => `O ${d}`),
        erradas: [trio[0], trio[2]].map((d) => ({ texto: `O ${d}`, porque: `Dos três, ${trio.join(", ")}, o ${d} não é o do meio.` })),
        explicacao: `O ${trio[1]} é o do meio entre ${trio[0]} e ${trio[2]}. Ele fica preto, e os outros dois, vermelhos.`,
      });
    }

    function perguntaDepois(avo, s) {
      const certa = { certo: NADA, raiz: PINTAR }[s.tipo] ?? SUBIR;
      const porques = {
        [NADA]: s.tipo === "raiz" ? "A raiz ficou vermelha, e ela precisa ser preta." : `Olhe a cor do pai do ${avo}.`,
        [PINTAR]: `O ${avo} não é a raiz.`,
        [SUBIR]: s.tipo === "raiz" ? `O ${avo} é a raiz e não tem pai.` : `O pai do ${avo}, o ${s.pai?.[0]}, é preto.`,
      };
      return perguntar({
        situacao: "depois-" + certa, tipo: "depois", certa, ordem: [NADA, PINTAR, SUBIR],
        enunciado: `O ${avo} agora é vermelho. O que falta fazer?`,
        erradas: [NADA, PINTAR, SUBIR].filter((t) => t !== certa).map((texto) => ({ texto, porque: porques[texto] })),
        explicacao: s.tipo === "raiz" ? `O ${avo} é a raiz. Pintá-la de preto acrescenta um preto a todos os caminhos ao mesmo tempo.`
          : s.tipo === "certo" ? `O pai do ${avo} é preto, e nenhuma regra está quebrada.`
            : `O ${avo} e o pai dele, o ${s.pai[0]}, são vermelhos. O ${avo} passa a ser o nó a corrigir.`,
      });
    }

    const papeisDe = (s) => new Map([
      [s.no[0], "nó"], ...(s.pai ? [[s.pai[0], "pai"]] : []),
      ...(s.avo ? [[s.avo[0], "avô"]] : []), ...(s.tio ? [[s.tio[0], "tio"]] : []),
    ]);

    let s = examinar(arvore, valor);
    quadro(arvore, {
      papeis: new Map([[valor, "nó"], [s.pai[0], "pai"]]),
      texto: `O ${valor} entrou como folha, à ${NOME[valor < paiDoNovo[0] ? E : D]} do ${paiDoNovo[0]}. O nó novo é sempre vermelho.`,
      pergunta: perguntaRegra(s),
    });

    while (s.tipo === "tio") {
      const avo = s.avo[0];
      quadro(arvore, {
        papeis: papeisDe(s),
        texto: `O ${s.no[0]} é vermelho, e o pai dele também. O avô é o ${avo}.`,
        pergunta: perguntaCorrecao(s),
      });
      feito.push(`recolorir: ${s.pai[0]}, ${s.tio[0]} e ${avo}`);
      const trocados = s;
      arvore = recolorir(arvore, s);
      s = examinar(arvore, avo);
      quadro(arvore, {
        papeis: new Map([[avo, "nó"], ...(s.pai ? [[s.pai[0], "pai"]] : [])]),
        texto: `O ${trocados.pai[0]} e o ${trocados.tio[0]} ficaram pretos, e o ${avo}, vermelho. Nenhum nó mudou de lugar, e a quantidade de pretos é a mesma em todo caminho.`,
        pergunta: perguntaDepois(avo, s),
      });
    }

    if (s.tipo === "rotacao") {
      const simples = s.lado === s.ladoFilho;
      const caso = `${NOME[s.lado]}-${NOME[s.ladoFilho]}`;
      quadro(arvore, {
        papeis: papeisDe(s),
        texto: `O ${s.no[0]} é vermelho, e o pai dele também. O avô é o ${s.avo[0]}.` + (s.tio ? "" : " Não há tio."),
        pergunta: perguntaCorrecao(s),
      });
      quadro(arvore, {
        papeis: papeisDe(s),
        texto: `Caso ${caso}: rotação ${simples ? "simples" : "dupla"}. Dos três, o do meio sobe.`,
        pergunta: perguntaMeio(s),
      });
      arvore = corrigir(arvore, s);
      const subiu = simples ? s.pai[0] : s.no[0];
      feito.push(`rotação ${simples ? "simples" : "dupla"} no ${s.avo[0]}`);
      quadro(arvore, {
        papeis: new Map([[subiu, "subiu"], [s.avo[0], "desceu"]]), fimDeTudo: true,
        texto: `O ${subiu} ficou no lugar do ${s.avo[0]} e é preto, como o ${s.avo[0]} era. Acima dele, nada mudou, e a inserção termina.`,
      });
    } else if (s.tipo === "raiz") {
      arvore = pintar(arvore, s.no[0], false);
      feito.push("pintar a raiz");
      const agora = pretosPorCaminho(arvore)[0];
      quadro(arvore, {
        fimDeTudo: true,
        texto: `A raiz é preta de novo. Cada caminho ganhou um preto: eram ${antes}, e agora são ${agora}. A inserção termina.`,
      });
    } else {
      quadro(arvore, {
        fimDeTudo: true,
        texto: feito.length
          ? `O pai do ${s.no[0]}, o ${s.pai[0]}, é preto. A inserção termina sem rotação.`
          : `O pai do ${valor} é preto. Todas as regras valem, e a inserção termina sem correção.`,
      });
    }
    return quadros;
  }

  if (!naPagina) {
    module.exports = { ARVORES, criarModelo, sortearValor, inserirRN, pretosPorCaminho, gerarQuadros, valoresPorCaso };
    return;
  }

  /* ===== 4. A interface ===== */

  const inteiro = (texto) => (/^\d{1,6}$/.test(texto || "") ? Number(texto) : null);
  const valido = (v) => v !== null && v >= MENOR && v <= MAIOR;

  S.definir("rubro-negra", (pedido, reiniciar) => {
    const { el } = S;
    let semente = inteiro(pedido.semente) ?? 1 + Math.floor(Math.random() * 9999);
    let sorteio = semente; // muda a cada valor sorteado
    let valor = valido(inteiro(pedido.valor)) ? inteiro(pedido.valor) : null;
    let fundo = 0;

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

    const desenho = S.svg("svg", { class: "sim-arvore" });
    const correcoes = el("ol", { class: "sim-fileira", "aria-label": "Correções feitas, em ordem" });
    const pretos = el("p", { class: "sim-contas" });
    const emOrdem = el("p", { class: "sim-contas" });

    return {
      titulo: "Simulador de inserção em árvore rubro-negra",
      tipos: { regra: "Regra quebrada", correcao: "Qual é a correção", depois: "Depois de recolorir", meio: "Quem sobe" },
      ajustes: [
        el("label", {}, "Árvore", qual), outraArvore,
        el("label", {}, `Inserir (${MENOR} a ${MAIOR})`, campo), outroValor,
      ],
      palco: [S.titulo("Nós vermelhos têm fundo claro; pretos, fundo escuro"), desenho],
      bastidores: [el("div", {}, S.titulo("Correções feitas"), correcoes, pretos, emOrdem)],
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
          const cor = q.cores.get(dado) ? "vermelho" : "preto";
          const papel = q.papeis.get(dado);
          return { classe: `sim-${cor}`, nota: papel, leitura: papel ? `${cor}, ${papel}` : cor };
        }, null, fundo);
        correcoes.replaceChildren(...(q.feito.length
          ? q.feito.map((texto) => el("li", {}, texto))
          : [el("li", { class: "sim-vazia" }, "nenhuma")]));
        pretos.textContent = `Pretos em cada caminho até um lugar vazio: ${q.pretos.join(", ")}`;
        const dados = q.nos.filter((n) => n.rotulo !== q.fora).sort((a, b) => a.coluna - b.coluna);
        emOrdem.textContent = `Em ordem: ${dados.map((n) => n.rotulo).join(", ")}`;
      },
      resumo(q) {
        if (q.semEfeito) return ["Nada mudou."];
        return [q.feito.length ? `O ${valor} foi inserido. Correções, na ordem: ${q.feito.join("; ")}.` : `O ${valor} foi inserido sem correção.`];
      },
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
