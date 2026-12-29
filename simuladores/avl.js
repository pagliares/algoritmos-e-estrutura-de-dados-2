/* Simulador de inserção e remoção em árvore AVL. Carregue comum.js antes.
 *
 *   <div class="sim" data-sim="avl" data-operacao="remover" data-arvore="magra" data-valor="12"></div>
 *
 *   data-operacao inserir | remover
 *   data-arvore   esquerda | direita | fundo | magra | sorteada
 *   data-semente  número do sorteio, para repetir a mesma árvore e o mesmo valor
 *   data-valor    valor a inserir ou remover, de 1 a 99; sem ele, o valor é sorteado
 */
(function (global) {
  "use strict";
  const naPagina = typeof document !== "undefined";
  const S = naPagina ? global.Simulador : require("./comum.js");

  /* ===== 1. A árvore AVL, com a altura guardada ===== */

  // Um nó é { dado, altura, 1: esquerda, 2: direita }. As funções seguem as da
  // seção 3.2 do livro e, como elas, alteram os nós.
  const [E, D] = [1, 2]; // posição de cada lado
  const oposto = (lado) => 3 - lado;
  const NOME = { [E]: "esquerda", [D]: "direita" };

  const altura = (no) => (no ? no.altura : -1);
  const fator = (no) => altura(no[D]) - altura(no[E]);
  const atualizar = (no) => { no.altura = 1 + Math.max(altura(no[E]), altura(no[D])); };

  function criarNo(dado, esquerda = null, direita = null) {
    const no = { dado, [E]: esquerda, [D]: direita };
    atualizar(no);
    return no;
  }
  const deModelo = (m) => (m ? criarNo(m[0], deModelo(m[1]), deModelo(m[2])) : null);

  // O nó desce para o lado pedido, e o filho do outro lado sobe.
  function rotacionar(no, lado) {
    const filho = no[oposto(lado)];
    no[oposto(lado)] = filho[lado];
    filho[lado] = no;
    atualizar(no);
    atualizar(filho);
    return filho;
  }

  function emOrdem(no, saida = []) {
    if (no) {
      emOrdem(no[E], saida);
      saida.push(no);
      emOrdem(no[D], saida);
    }
    return saida;
  }

  // Os nós da raiz até o valor, ou até onde a busca para.
  function caminho(no, valor) {
    const passos = [];
    while (no) {
      passos.push(no);
      if (no.dado === valor) break;
      no = no[valor < no.dado ? E : D];
    }
    return passos;
  }

  /* ===== 2. As árvores e os valores ===== */

  const f = (v) => [v];
  const ARVORES = {
    esquerda: { nome: "Pesada à esquerda", modelo: [52, [31, f(17), f(40)], f(74)] },
    direita: { nome: "Pesada à direita", modelo: [52, f(31), [74, f(63), f(88)]] },
    fundo: { nome: "Com mais níveis", modelo: [52, [31, [17, f(8)], f(40)], [74, f(63), f(88)]] },
    magra: { nome: "Magra", modelo: [8, [5, [3, [2, f(1)], f(4)], [7, f(6)]], [11, [10, f(9)], f(12)]] },
    sorteada: { nome: "Sorteada" },
  };
  const OPERACOES = { inserir: "Inserir", remover: "Remover" };
  const [MENOR, MAIOR] = S.FAIXA_DE_BUSCA;

  // As correções que a operação provoca: "nenhuma", "simples", "dupla" ou "varias".
  function classificar(modelo, operacao, valor) {
    const { correcoes } = gerarQuadros(deModelo(modelo), operacao, valor).at(-1);
    return correcoes.length > 1 ? "varias" : correcoes[0] || "nenhuma";
  }

  function valoresPorTipo(modelo, operacao) {
    const presentes = new Set(emOrdem(deModelo(modelo)).map((no) => no.dado));
    const porTipo = new Map();
    for (let v = MENOR; v <= MAIOR; v++) {
      if (presentes.has(v) !== (operacao === "remover")) continue;
      const tipo = classificar(modelo, operacao, v);
      porTipo.set(tipo, [...(porTipo.get(tipo) || []), v]);
    }
    return porTipo;
  }

  const paraModelo = (no) => no && [no.dado, paraModelo(no[E]), paraModelo(no[D])];

  // Na sorteada, a mesma semente dá sempre a mesma árvore. Uma árvore em que
  // poucos valores pedem correção é descartada, e o sorteio continua.
  function criarModelo(arvore, operacao, semente) {
    if (ARVORES[arvore].modelo) return ARVORES[arvore].modelo;
    const inserir = operacao === "inserir";
    const valores = Array.from({ length: 87 }, (_, k) => k + 10); // de 10 a 96
    for (let s = semente; ; s += 10007) {
      const raiz = S.embaralhar(valores, s).slice(0, inserir ? 7 : 9)
        .reduce((no, v) => gerarQuadros(no, "inserir", v).at(-1).raiz, null);
      const modelo = paraModelo(raiz);
      const porTipo = valoresPorTipo(modelo, operacao);
      const comCorrecao = [...porTipo].filter(([tipo]) => tipo !== "nenhuma").flatMap(([, v]) => v);
      if (inserir ? porTipo.size > 2 : comCorrecao.length > 2) return modelo;
    }
  }

  // Sorteia primeiro o tipo de correção, entre os possíveis, e depois o valor.
  // Não precisar de correção tem um quarto do peso dos outros.
  function sortearValor(modelo, operacao, sorteio) {
    const sortear = S.criarSorteio(sorteio);
    const porTipo = valoresPorTipo(modelo, operacao);
    const urna = [...porTipo.keys()].flatMap((t) => (t === "nenhuma" ? [t] : [t, t, t, t]));
    const candidatos = porTipo.get(urna[sortear(urna.length)]);
    return candidatos[sortear(candidatos.length)];
  }

  /* ===== 3. A operação, quadro a quadro ===== */

  // O código é o da seção 3.2 do livro.
  const CODIGO = {
    inserir: [
      ["def", "def inserir_avl(no, dado):"],
      ["vazia", "    if no is None:"],
      ["novo", "        return NoAVL(dado)"],
      ["menor", "    if dado < no.dado:"],
      ["esquerda", "        no.esquerda = inserir_avl(no.esquerda, dado)"],
      ["maior", "    elif dado > no.dado:"],
      ["direita", "        no.direita = inserir_avl(no.direita, dado)"],
      ["fim", "    return equilibrar(no)"],
    ],
    remover: [
      ["def", "def remover_avl(no, dado):"],
      ["vazia", "    if no is None:"],
      ["nada", "        return None"],
      ["menor", "    if dado < no.dado:"],
      ["esquerda", "        no.esquerda = remover_avl(no.esquerda, dado)"],
      ["maior", "    elif dado > no.dado:"],
      ["direita", "        no.direita = remover_avl(no.direita, dado)"],
      ["sem-esquerda", "    elif no.esquerda is None:"],
      ["sobe-direita", "        return no.direita"],
      ["sem-direita", "    elif no.direita is None:"],
      ["sobe-esquerda", "        return no.esquerda"],
      ["dois", "    else:"],
      ["sucessor", "        sucessor = minimo(no.direita)"],
      ["copia", "        no.dado = sucessor.dado"],
      ["remove-sucessor", "        no.direita = remover_avl(no.direita, sucessor.dado)"],
      ["fim", "    return equilibrar(no)"],
    ],
    equilibrar: [
      ["eq", "def equilibrar(no):"],
      ["atualizar", "    atualizar(no)"],
      ["fator-1", "    if fator(no) < -1:"],
      ["sinal-1", "        if fator(no.esquerda) > 0:"],
      ["filho-1", "            no.esquerda = rotacionar_esquerda(no.esquerda)"],
      ["gira-1", "        return rotacionar_direita(no)"],
      ["fator-2", "    if fator(no) > 1:"],
      ["sinal-2", "        if fator(no.direita) < 0:"],
      ["filho-2", "            no.direita = rotacionar_direita(no.direita)"],
      ["gira-2", "        return rotacionar_esquerda(no)"],
      ["proprio", "    return no"],
    ],
  };

  const comSinal = (n) => (n < 0 ? `−${-n}` : n > 0 ? `+${n}` : "0");
  const simples = (n) => (n < 0 ? `−${-n}` : `${n}`);
  const entreParenteses = (n) => (n < 0 ? `(−${-n})` : `${n}`);
  const contaAltura = (no) => `1 + max(${simples(altura(no[E]))}, ${simples(altura(no[D]))}) = ${1 + Math.max(altura(no[E]), altura(no[D]))}`;
  const contaFator = (no) => `${simples(altura(no[D]))} − ${entreParenteses(altura(no[E]))} = ${comSinal(fator(no))}`;
  const lista = (itens) => (itens.length < 2 ? itens.join("") : `${itens.slice(0, -1).join(", ")} e ${itens.at(-1)}`);

  // Altera a árvore `raiz`. O último quadro traz `raiz`, a árvore final, e
  // `correcoes`, com o tipo de cada uma.
  function gerarQuadros(raiz, operacao, valor) {
    const quadros = [];
    const correcoes = [];
    const contas = []; // [dado, conta da altura, conta do fator]
    const perguntar = S.criarPerguntas();
    const inserir = operacao === "inserir";
    let abertas = []; // nós das chamadas que ainda não terminaram

    // Cada nó tem uma coluna fixa, para os outros não se moverem quando um
    // entra ou sai. O nó novo já tem a dele antes de aparecer.
    const novo = inserir ? criarNo(valor) : null;
    const existentes = emOrdem(raiz);
    const colunas = [...existentes, ...(novo ? [novo] : [])].sort((a, b) => a.dado - b.dado);
    const coluna = new Map(colunas.map((no, k) => [no, k]));

    // Guarda a árvore deste momento, no formato de comum.js.
    function fotografar() {
      const nos = [];
      (function incluir(no, pai, nivel) {
        if (!no) return null;
        const k = nos.length;
        const foto = { no, rotulo: no.dado, altura: no.altura, coluna: coluna.get(no), pai, nivel };
        nos.push(foto);
        foto.esquerda = incluir(no[E], k, nivel + 1);
        foto.direita = incluir(no[D], k, nivel + 1);
        return k;
      })(raiz, null, 0);
      const visiveis = new Set(nos.map((n) => n.no));
      for (const no of colunas) {
        if (!visiveis.has(no)) nos.push({ no, fora: true, rotulo: no.dado, coluna: coluna.get(no), pai: null, nivel: 0, esquerda: null, direita: null });
      }
      return nos;
    }

    function quadro(dados) {
      quadros.push({
        nos: fotografar(), abertas: abertas.map((no) => no.dado), contas: contas.slice(),
        atual: null, marcados: [], feitos: [], linha: null, ...dados,
      });
    }
    function terminar(texto, dados) {
      abertas = [];
      quadro({ fimDeTudo: true, raiz, correcoes, texto, ...dados });
      return quadros;
    }

    function perguntaAltura(no) {
      const [e, d] = [altura(no[E]), altura(no[D])];
      const certa = 1 + Math.max(e, d);
      const erradas = [];
      if (no.altura !== certa) erradas.push({ texto: `${no.altura}`, porque: "Essa é a altura antiga, de antes da mudança." });
      if (e !== d) erradas.push({ texto: `${1 + Math.min(e, d)}`, porque: "A conta usa o lado mais alto, e não o mais baixo." });
      if (Math.max(e, d) >= 0) erradas.push({ texto: `${certa - 1}`, porque: "Falta somar 1: o nó fica um nível acima dos filhos." });
      erradas.push({ texto: `${certa + 1}`, porque: "Olhe a altura guardada em cada filho. Um lado vazio tem altura −1." });
      return perguntar({
        situacao: no.altura === certa ? "altura-igual" : "altura-mudou", tipo: "altura",
        certa: `${certa}`, erradas: erradas.filter((x) => x.texto !== `${certa}`),
        ordem: [0, 1, 2, 3, 4, 5, 6, 7].map(String),
        enunciado: `Que altura o ${no.dado} vai guardar?`,
        explicacao: `Os lados têm altura ${simples(e)} e ${simples(d)}: ${contaAltura(no)}.`
          + (no.altura === certa ? " Ela não mudou." : ""),
      });
    }

    // Os dados da correção, ou null se o fator estiver entre −1 e +1.
    function diagnosticar(no) {
      if (Math.abs(fator(no)) < 2) return null;
      const lado = fator(no) < 0 ? E : D;
      const filho = no[lado];
      const dupla = lado === E ? fator(filho) > 0 : fator(filho) < 0;
      return { lado, filho, dupla, sobe: dupla ? filho[oposto(lado)] : filho };
    }

    function perguntaDevolve(no, achado) {
      const oProprio = `O próprio ${no.dado}, sem rotação`;
      const comSimples = (x) => `O ${x.dado}, com uma rotação simples`;
      const comDupla = (x) => `O ${x.dado}, com uma rotação dupla`;
      const base = { tipo: "devolve", enunciado: `O fator do ${no.dado} é ${comSinal(fator(no))}. O que equilibrar devolve?` };
      if (!achado) {
        const erradas = [];
        const pesado = no[fator(no) < 0 ? E : D] || no[E];
        const porque = `O fator ${comSinal(fator(no))} está entre −1 e +1, e nenhuma rotação é necessária.`;
        if (pesado) {
          erradas.push({ texto: comSimples(pesado), porque });
          const neto = pesado[E] || pesado[D];
          if (neto) erradas.push({ texto: comDupla(neto), porque });
        }
        erradas.push({ texto: "None", porque: `O ${no.dado} continua na árvore, e quem chamou precisa recebê-lo de volta.` });
        return perguntar({
          ...base, situacao: "devolve-proprio", certa: oProprio, erradas,
          explicacao: "O fator está entre −1 e +1: a função devolve o próprio nó.",
        });
      }
      const { lado, filho, dupla } = achado;
      const meio = filho[oposto(lado)];
      const fFilho = comSinal(fator(filho));
      const semCorrecao = { texto: oProprio, porque: `Com fator ${comSinal(fator(no))}, o nó precisa de correção.` };
      if (dupla) {
        return perguntar({
          ...base, situacao: "devolve-dupla", certa: comDupla(meio),
          erradas: [{ texto: comSimples(filho), porque: `O fator do ${filho.dado} é ${fFilho}, com o sinal contrário ao do ${no.dado}.` }, semCorrecao],
          explicacao: `O ${no.dado} pende para a ${NOME[lado]}, e o ${filho.dado}, para a ${NOME[oposto(lado)]}. O ${meio.dado}, que está entre os dois, sobe.`,
        });
      }
      const erradas = [semCorrecao];
      if (meio) erradas.unshift({ texto: comDupla(meio), porque: `O fator do ${filho.dado} é ${fFilho}. A dupla só é usada quando o sinal é contrário.` });
      return perguntar({
        ...base, situacao: fator(filho) === 0 ? "devolve-zero" : "devolve-simples", certa: comSimples(filho), erradas,
        explicacao: fator(filho) === 0
          ? `O fator do ${filho.dado} é 0, e não tem sinal contrário: a rotação simples basta.`
          : `O fator do ${filho.dado} é ${fFilho}, com o mesmo sinal: a rotação simples basta.`,
      });
    }

    function perguntaDepois(no, achado, antes) {
      const [igual, baixa, alta] = ["A mesma altura", "Um nível a menos", "Um nível a mais"];
      const zero = fator(achado.filho) === 0 && !achado.dupla;
      const mantem = inserir || zero;
      return perguntar({
        situacao: mantem ? "depois-igual" : "depois-baixa", tipo: "depois", certa: mantem ? igual : baixa,
        ordem: [baixa, igual, alta],
        enunciado: `Antes da ${inserir ? "inserção" : "remoção"}, esta subárvore tinha altura ${antes}. E depois da correção?`,
        erradas: [
          mantem ? { texto: baixa, porque: inserir ? "A correção só desfaz o aumento que o nó novo causou." : `Os dois lados do ${achado.filho.dado} têm a mesma altura, e um deles desce com o ${no.dado}.` }
            : { texto: igual, porque: "Isso só acontece quando o filho do lado pesado tem fator 0." },
          { texto: alta, porque: "A rotação nunca deixa a subárvore mais alta do que era antes." },
        ],
        explicacao: inserir ? "Ela volta à altura que tinha, e os nós de cima não vão precisar de correção."
          : zero ? "Ela mantém a altura, e os nós de cima não vão perceber a remoção."
            : "Ela perdeu um nível, e o nó de cima, se houver, também pode ficar desequilibrado.",
      });
    }

    // Troca, na árvore, a subárvore de `antigo` pela de `atual`.
    function pendurar(pai, antigo, atual) {
      if (!pai) raiz = atual;
      else pai[pai[E] === antigo ? E : D] = atual;
    }

    // As chamadas terminam, da mais funda até a raiz.
    function voltar(texto) {
      while (abertas.length) {
        const no = abertas.at(-1);
        const pai = abertas.at(-2) || null;
        const antes = no.altura;
        quadro({
          atual: no, linha: "atualizar", pergunta: perguntaAltura(no),
          texto: `${texto} Agora, a chamada do ${no.dado} executa equilibrar(no), que começa por atualizar a altura.`,
        });
        atualizar(no);
        contas.push([no.dado, contaAltura(no), contaFator(no)]);
        const achado = diagnosticar(no);
        quadro({
          atual: no, linha: fator(no) > 1 ? "fator-2" : "fator-1", pergunta: perguntaDevolve(no, achado),
          texto: `O ${no.dado} ${antes === no.altura ? "continua com" : "passou a guardar"} altura ${no.altura}. O fator é ${contaFator(no)}.`,
        });
        if (!achado) {
          abertas.pop();
          texto = `A chamada do ${no.dado} devolveu o próprio nó.`;
          continue;
        }
        const { lado, filho, dupla, sobe } = achado;
        const volta = oposto(lado);
        const pergunta = perguntaDepois(no, achado, antes);
        correcoes.push(dupla ? "dupla" : "simples");
        if (dupla) no[lado] = rotacionar(filho, lado);
        quadro({
          atual: no, marcados: dupla ? [filho, sobe] : [filho], linha: `gira-${lado}`, pergunta,
          texto: dupla
            ? `A primeira rotação, à ${NOME[lado]}, no ${filho.dado}, pôs o ${sobe.dado} no lugar dele. Falta a rotação à ${NOME[volta]}, no ${no.dado}.`
            : `O fator do ${filho.dado} é ${comSinal(fator(filho))}, e basta uma rotação à ${NOME[volta]}, no ${no.dado}.`,
        });
        pendurar(pai, no, rotacionar(no, volta));
        abertas.pop();
        texto = `O ${sobe.dado} subiu e guarda altura ${sobe.altura}. O ${no.dado} desceu e guarda ${no.altura}. A chamada devolveu o ${sobe.dado}`
          + (pai ? `, que o ${pai.dado} guardou à ${NOME[pai[E] === sobe ? E : D]}.` : ", que é a nova raiz.");
        quadro({ feitos: [no, filho, sobe], texto });
        texto = `A chamada que devolveu o ${sobe.dado} terminou.`;
      }
      const total = correcoes.length;
      const quantas = total === 0 ? "Nenhuma chamada precisou de rotação." : total === 1 ? "Uma correção bastou." : `Foram ${total} correções, uma em cada nível.`;
      return terminar(`Todas as chamadas terminaram. ${quantas} A altura da árvore é ${altura(raiz)}.`, { feitos: novo ? [novo] : [] });
    }

    const passos = caminho(raiz, valor);
    const achou = passos.at(-1)?.dado === valor;
    if (achou === inserir) {
      return terminar(inserir ? `O ${valor} já está na árvore, que não guarda repetidos. Nada muda.`
        : `O ${valor} não está na árvore. Nada muda.`, { semEfeito: true });
    }
    quadro({ linha: "def", texto: `O ${valor} vai ser ${inserir ? "inserido" : "removido"}. Embaixo de cada nó está a altura que ele guarda.` });
    abertas = passos.slice();

    if (inserir) {
      const pai = passos.at(-1);
      if (!pai) {
        raiz = novo;
        return terminar(`A árvore estava vazia, e o ${valor} é a raiz.`);
      }
      const lado = valor < pai.dado ? E : D;
      pai[lado] = novo;
      quadro({
        linha: "novo", feitos: [novo],
        texto: `A descida passou por ${lista(passos.map((no) => no.dado))}. No lugar vazio à ${NOME[lado]} do ${pai.dado}, nasceu o ${valor}, com altura 0. As outras chamadas ainda estão abertas, e as alturas de cima são as antigas.`,
      });
      return voltar(`O ${valor} está pendurado no ${pai.dado}.`);
    }

    const alvo = passos.at(-1);
    let sai = alvo;
    if (alvo[E] && alvo[D]) {
      const descida = [alvo[D]];
      while (descida.at(-1)[E]) descida.push(descida.at(-1)[E]);
      sai = descida.at(-1);
      quadro({
        atual: alvo, marcados: [sai], linha: "sucessor",
        texto: `O ${valor} tem dois filhos. O sucessor é o ${sai.dado}, o menor da subárvore direita, e vai ocupar o lugar dele.`,
      });
      alvo.dado = sai.dado;
      abertas.push(...descida);
      quadro({
        atual: sai, marcados: [alvo], linha: "remove-sucessor",
        texto: `O ${sai.dado} foi copiado para o lugar do ${valor}. Uma segunda remoção desceu até o ${sai.dado} de baixo, que vai sair.`,
      });
    } else {
      quadro({
        atual: alvo, linha: alvo[E] ? "sem-direita" : "sem-esquerda",
        texto: `A descida chegou ao ${valor}. Ele ${alvo[E] || alvo[D] ? "tem um só filho, que vai subir" : "não tem filhos"}.`,
      });
    }
    const filho = sai[E] || sai[D];
    abertas.pop();
    const pai = abertas.at(-1) || null;
    const ladoDoPai = pai && pai[E] === sai ? E : D;
    pendurar(pai, sai, filho);
    const devolveu = `A chamada do ${sai.dado}${sai === alvo ? "" : " de baixo"} devolveu ${filho ? `o ${filho.dado}` : "None"}`;
    if (!pai) return terminar(`${devolveu}, que é ${filho ? "a nova raiz" : "a árvore vazia"}. Não há chamada acima para equilibrar.`);
    quadro({
      feitos: filho ? [filho] : [], linha: sai[E] ? "sobe-esquerda" : "sobe-direita",
      texto: `${devolveu}, que o ${pai.dado} guardou à ${NOME[ladoDoPai]}. As alturas de cima ainda são as antigas.`,
    });
    return voltar("O nó saiu da árvore.");
  }

  if (!naPagina) {
    module.exports = { ARVORES, CODIGO, deModelo, paraModelo, criarModelo, sortearValor, valoresPorTipo, gerarQuadros };
    return;
  }

  /* ===== 4. A interface ===== */

  const inteiro = (texto) => (/^\d{1,6}$/.test(texto || "") ? Number(texto) : null);
  const valido = (v) => v !== null && v >= MENOR && v <= MAIOR;

  S.definir("avl", (pedido, reiniciar) => {
    const { el } = S;
    let semente = inteiro(pedido.semente) ?? 1 + Math.floor(Math.random() * 9999);
    let sorteio = semente; // muda a cada valor sorteado
    let valor = valido(inteiro(pedido.valor)) ? inteiro(pedido.valor) : null;
    let fundo = 0;

    const sortearDeNovo = () => { valor = null; reiniciar(); };
    const operacao = S.escolha(OPERACOES, pedido.operacao, sortearDeNovo);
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
    const abertas = el("ol", { class: "sim-fileira", "aria-label": "Chamadas abertas, da primeira à mais funda" });
    const contas = el("ol", { class: "sim-fileira sim-com-nota", "aria-label": "Contas de cada chamada" });
    const codigo = el("pre", { class: "sim-codigo", tabindex: "0", "aria-label": "Código em Python, com a linha do passo destacada" });
    const emOrdemTexto = el("p", { class: "sim-contas" });

    return {
      titulo: "Simulador de inserção e remoção em árvore AVL",
      tipos: { altura: "Altura que o nó guarda", devolve: "O que equilibrar devolve", depois: "Altura depois da correção" },
      ajustes: [
        el("label", {}, "Operação", operacao),
        el("label", {}, "Árvore", qual), outraArvore,
        el("label", {}, `Valor (${MENOR} a ${MAIOR})`, campo), outroValor,
      ],
      palco: [
        S.titulo("Embaixo de cada nó, a altura guardada"), desenho,
        S.titulo("Chamadas abertas (a mais funda é a última)"), abertas,
      ],
      bastidores: [
        el("div", {}, S.titulo("Contas de cada chamada: altura e fator"), contas, emOrdemTexto),
        el("div", {}, S.titulo("Linha deste passo"), codigo),
      ],
      gerar() {
        outraArvore.hidden = qual.value !== "sorteada";
        const modelo = criarModelo(qual.value, operacao.value, semente);
        if (valor === null) {
          valor = sortearValor(modelo, operacao.value, sorteio);
          sorteio += 1;
        }
        campo.value = valor;
        return gerarQuadros(deModelo(modelo), operacao.value, valor);
      },
      preparar(quadros) {
        fundo = Math.max(0, ...quadros.flatMap((q) => q.nos.map((n) => n.nivel)));
      },
      desenhar(q) {
        S.desenharArvore(desenho, q.nos, (k) => {
          const { no, fora, altura: h } = q.nos[k];
          if (fora) return null;
          const classe = no === q.atual ? "sim-atual"
            : q.marcados.includes(no) ? "sim-espera"
              : q.feitos.includes(no) ? "sim-feito" : "";
          return { classe, nota: `${h}`, leitura: `altura ${h}` };
        }, null, fundo);
        const vazia = (texto) => el("li", { class: "sim-vazia" }, texto);
        abertas.replaceChildren(...(q.abertas.length
          ? q.abertas.map((dado, i) => el("li", { class: i === q.abertas.length - 1 ? "sim-atual" : "sim-espera" }, String(dado)))
          : [vazia("nenhuma")]));
        contas.replaceChildren(...(q.contas.length
          ? q.contas.map(([dado, a, b]) => el("li", {}, String(dado), el("small", {}, a), el("small", {}, b)))
          : [vazia("nenhuma")]));
        S.desenharCodigo(codigo, [...CODIGO[operacao.value], ["", " "], ...CODIGO.equilibrar], q.linha);
        const dados = q.nos.filter((n) => !n.fora).sort((a, b) => a.coluna - b.coluna);
        emOrdemTexto.textContent = `Em ordem: ${dados.map((n) => n.rotulo).join(", ") || "nenhum dado"}`;
      },
      resumo(q) {
        if (q.semEfeito) return ["Nada mudou."];
        const feito = `O ${valor} foi ${operacao.value === "inserir" ? "inserido" : "removido"}`;
        return [q.correcoes.length ? `${feito}. Rotações, na ordem: ${lista(q.correcoes)}.` : `${feito} sem rotação.`];
      },
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
