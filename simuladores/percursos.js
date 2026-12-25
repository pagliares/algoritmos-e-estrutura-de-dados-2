/* Simulador de percursos em árvores binárias. Carregue comum.js antes.
 *
 *   <div class="sim" data-sim="percursos" data-percurso="em" data-arvore="figura"></div>
 *
 *   data-percurso  pre | em | pos (recursivos) | pre-pilha | em-pilha | nivel
 *   data-arvore    figura | cheia | inclinada | sorteada
 *   data-semente   número da árvore sorteada, para repetir a mesma
 */
(function (global) {
  "use strict";
  const naPagina = typeof document !== "undefined";
  const S = naPagina ? global.Simulador : require("./comum.js");

  /* ===== 1. Os percursos, quadro a quadro ===== */

  // O código é o da seção 1.2 do livro, sem o teste da árvore vazia, que não aparece aqui.
  const recursivo = (nome, ordem) => {
    const corpo = {
      visita: "    visitados.append(no.dado)",
      esquerda: `    ${nome}(no.esquerda, visitados)`,
      direita: `    ${nome}(no.direita, visitados)`,
    };
    return [["def", `def ${nome}(no, visitados):`], ["se", "    if no is None:"], ["base", "        return"],
      ...ordem.map((passo) => [passo, corpo[passo]])];
  };
  const PERCURSOS = {
    pre: { nome: "Pré-ordem, com recursão", funcao: "pre_ordem", regra: "pre", passos: ["visita", "esquerda", "direita"] },
    em: { nome: "Em ordem, com recursão", funcao: "em_ordem", regra: "em", passos: ["esquerda", "visita", "direita"] },
    pos: { nome: "Pós-ordem, com recursão", funcao: "pos_ordem", regra: "pos", passos: ["esquerda", "direita", "visita"] },
    "pre-pilha": {
      nome: "Pré-ordem, com pilha", regra: "pre", estrutura: "pilha",
      codigo: [
        ["def", "def pre_ordem_pilha(raiz):"],
        ["inicio", "    visitados = []"],
        ["inicio2", "    pilha = [raiz]"],
        ["repete", "    while pilha:"],
        ["retira", "        no = pilha.pop()"],
        ["visita", "        visitados.append(no.dado)"],
        ["direita", "        if no.direita is not None:"],
        ["guarda-direita", "            pilha.append(no.direita)"],
        ["esquerda", "        if no.esquerda is not None:"],
        ["guarda-esquerda", "            pilha.append(no.esquerda)"],
        ["fim", "    return visitados"],
      ],
    },
    "em-pilha": {
      nome: "Em ordem, com pilha", regra: "em", estrutura: "pilha",
      codigo: [
        ["def", "def em_ordem_pilha(raiz):"],
        ["inicio", "    visitados = []"],
        ["inicio2", "    pilha = []"],
        ["inicio3", "    atual = raiz"],
        ["repete", "    while atual is not None or pilha:"],
        ["desce", "        while atual is not None:"],
        ["guarda", "            pilha.append(atual)"],
        ["esquerda", "            atual = atual.esquerda"],
        ["retira", "        atual = pilha.pop()"],
        ["visita", "        visitados.append(atual.dado)"],
        ["direita", "        atual = atual.direita"],
        ["fim", "    return visitados"],
      ],
    },
    nivel: {
      nome: "Por nível, com fila", regra: "nivel", estrutura: "fila",
      codigo: [
        ["def", "def por_nivel(raiz):"],
        ["inicio", "    visitados = []"],
        ["inicio2", "    fila = deque([raiz])"],
        ["repete", "    while fila:"],
        ["retira", "        no = fila.popleft()"],
        ["visita", "        visitados.append(no.dado)"],
        ["esquerda", "        if no.esquerda is not None:"],
        ["guarda-esquerda", "            fila.append(no.esquerda)"],
        ["direita", "        if no.direita is not None:"],
        ["guarda-direita", "            fila.append(no.direita)"],
        ["fim", "    return visitados"],
      ],
    },
  };
  for (const p of Object.values(PERCURSOS)) {
    if (p.passos) p.codigo = recursivo(p.funcao, p.passos);
  }

  const ARVORES = {
    figura: { nome: "Da figura", modelo: ["A", ["B", ["D"], ["E", ["G"]]], ["C", null, ["F"]]] },
    cheia: { nome: "Cheia", modelo: ["K", ["R", ["B"], ["T"]], ["D", ["M"], ["F"]]] },
    inclinada: { nome: "Inclinada", modelo: ["P", ["H", ["S", ["C", ["M"]]]]] },
    sorteada: { nome: "Sorteada" },
  };

  // Sorteia uma árvore de 7 nós e altura até 4, com letras fora de ordem.
  function sortearArvore(semente) {
    const sortear = S.criarSorteio(semente);
    const letras = S.embaralhar([..."ABCDEFGHJKLMNPRSTUVXZ"], semente).slice(0, 7);
    const raiz = [letras[0], null, null];
    let vagas = [[raiz, 1, 1], [raiz, 2, 1]]; // [pai, lado, nível do lugar vazio]
    for (const letra of letras.slice(1)) {
      const [[pai, lado, nivel]] = vagas.splice(sortear(vagas.length), 1);
      const no = [letra, null, null];
      pai[lado] = no;
      if (nivel < 4) vagas.push([no, 1, nivel + 1], [no, 2, nivel + 1]);
    }
    return raiz;
  }

  function gerarQuadros(percurso, nos) {
    const def = PERCURSOS[percurso];
    const nome = (k) => nos[k].rotulo;
    const quadros = [];
    const visitados = [];
    const estrutura = []; // { k, onde }: nós guardados na pilha ou na fila
    const perguntar = S.criarPerguntas();
    const jaPerguntou = new Set();
    let maior = 0;
    let chamadas = 0;
    const ordemCerta = calcularOrdem(nos, def.regra);

    function guardar(k) {
      estrutura.push({ k, onde: "" });
      maior = Math.max(maior, estrutura.length);
    }
    function quadro(dados) {
      quadros.push({
        visitados: visitados.slice(), estrutura: estrutura.map((e) => ({ ...e })),
        maior, chamadas, atual: null, ...dados,
      });
    }

    /* Perguntas */

    // Está na subárvore de `a`, pelo lado indicado?
    function dentro(k, a, lado) {
      let filho = k;
      while (nos[filho].pai !== null) {
        const pai = nos[filho].pai;
        if (pai === a) return !lado || nos[a][lado] === filho;
        filho = pai;
      }
      return false;
    }
    const pendentes = () => ordemCerta.slice(visitados.length);

    // Por que o nó z não é o próximo, segundo a regra do percurso.
    function porqueNao(z, certo) {
      if (visitados.includes(z)) return `${nome(z)} já foi visitado, e cada nó é visitado uma vez só.`;
      if (def.estrutura) {
        const ponta = def.estrutura === "pilha" ? "no topo" : "na frente";
        return estrutura.some((e) => e.k === z)
          ? `${nome(z)} está na ${def.estrutura}, mas não ${ponta}.`
          : `${nome(z)} ainda não entrou na ${def.estrutura}.`;
      }
      const faltam = pendentes();
      const acima = nos.map((_, k) => k).filter((a) => dentro(z, a)).reverse();
      if (def.regra === "pre") {
        const pai = acima.find((a) => faltam.includes(a));
        if (pai !== undefined) return `${nome(z)} está abaixo de ${nome(pai)}, que ainda não foi visitado.`;
      }
      if (def.regra === "em") {
        if (faltam.some((k) => dentro(k, z, "esquerda"))) return `Antes de ${nome(z)}, vem toda a subárvore esquerda dele.`;
        const a = acima.find((k) => faltam.includes(k) && dentro(z, k, "direita"));
        return `${nome(z)} está à direita de ${nome(a)}, que ainda não foi visitado.`;
      }
      if (def.regra === "pos" && faltam.some((k) => dentro(k, z))) {
        return `${nome(z)} só é visitado depois de tudo o que está abaixo dele.`;
      }
      const a = acima.find((k) => dentro(z, k, "direita") && dentro(certo, k, "esquerda"));
      return `${nome(z)} está à direita de ${nome(a)}, e a subárvore esquerda de ${nome(a)} ainda não acabou.`;
    }

    // Por que o nó y é o próximo, depois de x (null no começo).
    function porqueSim(y, x) {
      const Y = nome(y);
      if (def.estrutura === "fila") return `${Y} está na frente da fila: entrou antes dos outros.`;
      if (def.estrutura === "pilha") return `${Y} está no topo da pilha: foi o último a entrar.`;
      const pai = nos[y].pai;
      if (def.regra === "pre") {
        if (x === null) return "Em pré-ordem, cada nó é visitado antes das suas subárvores. A raiz é a primeira.";
        if (nos[x].esquerda === y) return `Depois de ${nome(x)}, vem a subárvore esquerda dele, que começa em ${Y}.`;
        if (nos[x].direita === y) return `${nome(x)} não tem filho esquerdo, então vem a subárvore direita, que começa em ${Y}.`;
        return `A subárvore esquerda de ${nome(pai)} acabou. Agora vem a direita, que começa em ${Y}.`;
      }
      if (def.regra === "em") {
        if (x === null) {
          return y === 0 ? `${Y} não tem nada à esquerda, então é o primeiro.`
            : `Descemos sempre à esquerda até um nó sem filho esquerdo: ${Y}.`;
        }
        return nos[x].direita !== null
          ? `Depois de ${nome(x)}, vem a subárvore direita dele, e o primeiro nó dela é o mais à esquerda: ${Y}.`
          : `A subárvore esquerda de ${Y} acabou. É a vez de ${Y}.`;
      }
      if (x === null) return `Nada é visitado na descida. O primeiro nó sem ninguém abaixo é ${Y}.`;
      return nos[x].pai === y
        ? `Tudo o que está abaixo de ${Y} já foi visitado. É a vez de ${Y}.`
        : `A subárvore esquerda de ${nome(nos[x].pai)} acabou. Agora vem a direita, e o primeiro nó sem ninguém abaixo é ${Y}.`;
    }

    function perguntaVisita() {
      const y = pendentes()[0];
      if (y === undefined) return null;
      const x = visitados.length ? visitados[visitados.length - 1] : null;
      // Os enganos mais prováveis: vizinhos do último nó, quem está à espera e
      // quem viria a seguir em outro percurso.
      const vizinhos = x === null ? [0, nos[0].esquerda, nos[0].direita]
        : [nos[x].esquerda, nos[x].direita, nos[x].pai];
      const outros = ["pre", "em", "pos", "nivel"].map((regra) => {
        const ordem = calcularOrdem(nos, regra);
        return x === null ? ordem[0] : ordem[ordem.indexOf(x) + 1];
      });
      const espera = estrutura.map((e) => e.k).reverse();
      const candidatos = [...new Set([...vizinhos, nos[y].pai, ...espera, ...outros, ...pendentes()])]
        .filter((k) => k != null && k !== y && k !== x);
      candidatos.sort((a, b) => visitados.includes(a) - visitados.includes(b));
      return perguntar({
        situacao: x === null ? "primeiro" : nos[x].esquerda === y ? "desce-esquerda"
          : nos[x].direita === y ? "desce-direita" : nos[x].pai === y ? "sobe" : "salta",
        tipo: "visita",
        enunciado: x === null ? "Qual é o primeiro nó visitado?" : "Qual é o próximo nó visitado?",
        certa: nome(y),
        erradas: candidatos.map((k) => ({ texto: nome(k), porque: porqueNao(k, y) })),
        explicacao: porqueSim(y, x),
      });
    }

    /* Percursos recursivos */

    function percorrer(k, ordem) {
      const f = (n) => `${def.funcao}(${nome(n)})`;
      let nota = ""; // o que aconteceu desde o último quadro
      chamadas += 1;
      guardar(k);
      const aqui = estrutura[estrutura.length - 1];
      const comeca = ordem[0] === "visita"
        ? `A primeira tarefa é visitar ${nome(k)}.`
        : `Antes de visitar ${nome(k)}, ela percorre a esquerda.`;
      quadro({
        atual: k, linha: ordem[0],
        texto: `${f(k)} entrou no topo da pilha. ${comeca}`,
        pergunta: quadros.length ? null : perguntaVisita(),
      });
      ordem.forEach((passo, i) => {
        const proxima = ordem[i + 1] || null;
        if (passo === "visita") {
          visitados.push(k);
          quadro({
            atual: k, linha: proxima,
            texto: `${nota}Visitamos ${nome(k)}, que entrou na lista.`,
            pergunta: perguntaVisita(),
          });
          nota = "";
          return;
        }
        const filho = nos[k][passo];
        if (filho === null) {
          chamadas += 1;
          const outroLado = passo === "direita" && ordem[i - 1] === "esquerda" && nos[k].esquerda === null;
          nota = outroLado ? `${nome(k)} não tem filhos: as duas chamadas com None voltaram na hora. `
            : `${nota}À ${passo} de ${nome(k)} não há nada: a chamada com None voltou na hora. `;
          return;
        }
        aqui.onde = `na ${passo}`;
        const sobra = percorrer(filho, ordem);
        aqui.onde = "";
        quadro({
          atual: k, linha: proxima,
          texto: `${sobra}${f(filho)} terminou e saiu da pilha. ${f(k)} continua de onde parou.`,
          pergunta: perguntaVolta(k, i, ordem, f),
        });
      });
      estrutura.pop();
      return nota;
    }

    // Uma vez por situação: o que faz a chamada que volta a executar?
    function perguntaVolta(k, i, ordem, f) {
      const seguinte = ordem[i + 1];
      const filho = seguinte && seguinte !== "visita" ? nos[k][seguinte] : null;
      const tipo = seguinte === "visita" ? "visita" : filho !== null ? "chama" : "termina";
      if (jaPerguntou.has(tipo)) return null;
      jaPerguntou.add(tipo);
      const visita = `Ela visita ${nome(k)}`;
      const termina = "Ela também termina e sai da pilha";
      const recomeca = { texto: "Ela recomeça da primeira linha", porque: "A chamada continua na linha seguinte àquela em que parou." };
      const jaFoi = { texto: visita, porque: `${nome(k)} já foi visitado por esta mesma chamada.` };
      const faltaVisitar = { texto: termina, porque: `Falta visitar ${nome(k)}.` };
      return perguntar({
        situacao: "volta-" + tipo,
        tipo: "volta",
        enunciado: `${f(k)} volta a executar. O que ela faz agora?`,
        certa: { visita, chama: filho !== null && `Ela chama ${f(filho)}`, termina }[tipo],
        erradas: tipo === "visita" ? [faltaVisitar, recomeca]
          : tipo === "chama"
            ? [visitados.includes(k) ? jaFoi : { texto: visita, porque: `Em pós-ordem, falta percorrer a direita antes de visitar ${nome(k)}.` }, recomeca]
            : [jaFoi, recomeca],
        explicacao: tipo === "visita" ? `A próxima linha é a que visita ${nome(k)}.`
          : tipo === "chama" ? `Falta a subárvore direita, que começa em ${nome(filho)}.`
            : `Não falta mais nada: ${nome(k)} já foi visitado, e não há outra subárvore a percorrer.`,
      });
    }

    /* Percursos com pilha ou fila */

    const lista = (ks) => `[${ks.map(nome).join(", ")}]`;

    // Pré-ordem com pilha e percurso por nível: só mudam a ponta e a ordem dos filhos.
    function retirarEGuardar() {
      const pilha = def.estrutura === "pilha";
      const lados = pilha ? ["direita", "esquerda"] : ["esquerda", "direita"];
      guardar(0);
      quadro({ linha: "repete", texto: `A ${def.estrutura} começa só com a raiz, ${nome(0)}.`, pergunta: perguntaVisita() });
      while (estrutura.length) {
        const { k } = pilha ? estrutura.pop() : estrutura.shift();
        visitados.push(k);
        const antes = estrutura.map((e) => e.k);
        const filhos = lados.map((lado) => nos[k][lado]).filter((f) => f !== null);
        const depois = [...antes, ...filhos];
        const enganos = [
          filhos.length === 2 && {
            texto: lista([...antes, filhos[1], filhos[0]]),
            porque: pilha ? "O filho direito entra primeiro, para o esquerdo ficar no topo."
              : "O filho esquerdo entra primeiro, porque vai ser atendido antes.",
          },
          filhos.length && antes.length && {
            texto: lista([...filhos, ...antes]),
            porque: `O append acrescenta ${pilha ? "no topo" : "no fim da fila"}, à direita.`,
          },
          { texto: lista(pilha ? [...antes, k, ...filhos] : [k, ...antes, ...filhos]),
            porque: `${nome(k)} já saiu da ${def.estrutura} e não volta.` },
          { texto: lista(antes), porque: `${nome(k)} tem filho, e ele precisa ser guardado.` },
        ].filter(Boolean);
        quadro({
          atual: k, linha: lados[0],
          texto: `${nome(k)} saiu ${pilha ? "do topo da pilha" : "da frente da fila"} e foi visitado.`,
          // Folhas não mudam a estrutura: basta perguntar uma vez.
          pergunta: filhos.length || !jaPerguntou.has("folha") ? perguntar({
            situacao: `guarda-${filhos.length}`,
            tipo: "estrutura",
            enunciado: `Como fica a ${def.estrutura} depois de guardar os filhos de ${nome(k)}?`,
            certa: lista(depois),
            erradas: enganos,
            explicacao: filhos.length === 2
              ? `Entram ${nome(filhos[0])} e depois ${nome(filhos[1])}, à direita de quem já estava.`
              : filhos.length ? `${nome(k)} só tem um filho, ${nome(filhos[0])}, que entra à direita.`
                : `${nome(k)} é folha: nada entra.`,
          }) : null,
        });
        if (!filhos.length) jaPerguntou.add("folha");
        filhos.forEach(guardar);
        const entraram = filhos.length ? `${filhos.map(nome).join(" e ")} ${filhos.length > 1 ? "entraram" : "entrou"} na ${def.estrutura}`
          : `${nome(k)} não tem filhos, então nada entrou na ${def.estrutura}`;
        quadro({
          atual: k, linha: "repete",
          texto: `${entraram}. ${estrutura.length ? "A repetição continua." : `A ${def.estrutura} está vazia, e a repetição vai terminar.`}`,
          pergunta: perguntaVisita(),
        });
      }
    }

    function emOrdemComPilha() {
      let atual = 0;
      let nota = "";
      quadro({ atual, linha: "repete", texto: `A pilha começa vazia, e atual está na raiz, ${nome(0)}.` });
      while (atual !== null || estrutura.length) {
        const desceu = atual !== null;
        while (atual !== null) {
          const k = atual;
          guardar(k);
          atual = nos[k].esquerda;
          quadro({
            atual, linha: atual === null ? "retira" : "desce",
            texto: `${nome(k)} entrou na pilha, e atual ${atual === null ? "passou a None: não há mais nada à esquerda" : `desceu para ${nome(atual)}`}.`,
            pergunta: atual === null ? perguntaVisita() : null,
          });
        }
        const { k } = estrutura.pop();
        visitados.push(k);
        const d = nos[k].direita;
        const topo = estrutura.length ? estrutura[estrutura.length - 1].k : null;
        const saiEVisita = (n) => `${nome(n)} sai da pilha e é visitado`;
        const acaba = "A repetição termina";
        nota = desceu ? "" : `À direita de ${nome(visitados[visitados.length - 2])} não há nada. `;
        quadro({
          atual: k, linha: "direita",
          texto: `${nota}${nome(k)} saiu do topo da pilha e foi visitado. Agora atual vai para a direita dele.`,
          pergunta: perguntar({
            situacao: d !== null ? "tem-direita" : topo !== null ? "sem-direita" : "acaba",
            tipo: "estrutura",
            enunciado: `Depois que atual for para a direita de ${nome(k)}, o que acontece?`,
            certa: d !== null ? `${nome(d)} entra na pilha` : topo !== null ? saiEVisita(topo) : acaba,
            erradas: d !== null ? [
              { texto: `${nome(d)} é visitado sem passar pela pilha`, porque: "Todo nó entra na pilha antes de ser visitado, porque pode haver algo à esquerda dele." },
              topo !== null ? { texto: saiEVisita(topo), porque: `Antes de ${nome(topo)}, falta a subárvore direita de ${nome(k)}.` }
                : { texto: acaba, porque: "A pilha está vazia, mas atual não é None." },
            ] : [
              { texto: `${nome(k)} volta para a pilha`, porque: `${nome(k)} já foi visitado e não volta.` },
              topo !== null ? { texto: acaba, porque: "atual é None, mas a pilha ainda tem nós." }
                : { texto: "atual volta para a raiz", porque: "Não há mais nada a visitar, e nenhuma linha leva atual de volta à raiz." },
            ],
            explicacao: d !== null ? `${nome(k)} tem filho direito, e o caminho à esquerda a partir de ${nome(d)} vai para a pilha.`
              : topo !== null ? `${nome(k)} não tem filho direito: atual é None, nada entra na pilha, e sai o topo, ${nome(topo)}.`
                : "atual é None e a pilha está vazia: as duas condições do while são falsas.",
          }),
        });
        atual = d;
      }
    }

    if (def.passos) percorrer(0, def.passos);
    else if (percurso === "em-pilha") emOrdemComPilha();
    else retirarEGuardar();
    quadro({
      fimDeTudo: true, linha: def.passos ? null : "fim",
      texto: `${def.passos ? "A primeira chamada terminou, e a pilha ficou vazia" : `A ${def.estrutura} ficou vazia`}. Todos os nós foram visitados, uma vez cada um.`,
    });
    return quadros;
  }

  // As posições dos nós na ordem de cada percurso. Serve de gabarito.
  function calcularOrdem(nos, regra) {
    if (regra === "nivel") {
      return nos.map((_, k) => k).sort((a, b) => nos[a].nivel - nos[b].nivel || nos[a].coluna - nos[b].coluna);
    }
    const saida = [];
    (function visitar(k) {
      if (k === null) return;
      if (regra === "pre") saida.push(k);
      visitar(nos[k].esquerda);
      if (regra === "em") saida.push(k);
      visitar(nos[k].direita);
      if (regra === "pos") saida.push(k);
    })(0);
    return saida;
  }

  if (!naPagina) {
    module.exports = { gerarQuadros, calcularOrdem, sortearArvore, PERCURSOS, ARVORES };
    return;
  }

  /* ===== 2. A interface ===== */

  const nomes = (tabela) => Object.fromEntries(Object.entries(tabela).map(([k, v]) => [k, v.nome]));

  S.definir("percursos", (pedido, reiniciar) => {
    const { el } = S;
    let nos = [];
    let semente = /^\d{1,6}$/.test(pedido.semente || "") ? Number(pedido.semente) : 1 + Math.floor(Math.random() * 9999);

    const percurso = S.escolha(nomes(PERCURSOS), pedido.percurso, () => reiniciar());
    const qual = S.escolha(nomes(ARVORES), pedido.arvore, () => reiniciar());
    const outra = S.botao("Sortear outra", () => { semente += 1; reiniciar(); });

    const desenho = S.svg("svg", { class: "sim-arvore" });
    const tituloEstrutura = S.titulo("");
    const estrutura = el("ol", { class: "sim-fileira" });
    const visitados = el("ol", { class: "sim-fileira", "aria-label": "Nós visitados, na ordem" });
    const codigo = el("pre", { class: "sim-codigo", tabindex: "0", "aria-label": "Código em Python, com a próxima linha destacada" });
    const contas = el("p", { class: "sim-contas" });

    const item = (k, classe, nota) => el("li", { class: classe },
      nos[k].rotulo, nota ? el("small", {}, nota) : null);

    return {
      titulo: "Simulador de percursos em árvores",
      tipos: {
        visita: "Próximo nó visitado",
        volta: "De volta a uma chamada",
        estrutura: "O que muda na pilha ou na fila",
      },
      ajustes: [el("label", {}, "Percurso", percurso), el("label", {}, "Árvore", qual), outra],
      palco: [desenho, tituloEstrutura, estrutura, S.titulo("Visitados"), visitados],
      bastidores: [el("div", {}, S.titulo("Próxima linha"), codigo, contas)],
      gerar() {
        outra.hidden = qual.value !== "sorteada";
        nos = S.criarArvore(ARVORES[qual.value].modelo || sortearArvore(semente));
        return gerarQuadros(percurso.value, nos);
      },
      desenhar(q) {
        const def = PERCURSOS[percurso.value];
        const guardados = new Set(q.estrutura.map((e) => e.k));
        S.desenharArvore(desenho, nos, (k) => {
          const vez = q.visitados.indexOf(k) + 1;
          return {
            classe: k === q.atual ? "sim-atual" : guardados.has(k) ? "sim-espera" : vez ? "sim-feito" : "",
            nota: vez ? `${vez}º` : "",
            leitura: [k === q.atual && "nó atual", vez && `${vez}º visitado`].filter(Boolean).join(", "),
          };
        });
        tituloEstrutura.textContent = def.passos ? "Pilha de chamadas (topo à direita)"
          : def.estrutura === "pilha" ? "Pilha (topo à direita)" : "Fila (frente à esquerda)";
        estrutura.setAttribute("aria-label", tituloEstrutura.textContent);
        estrutura.classList.toggle("sim-com-nota", Boolean(def.passos));
        const ultimo = q.estrutura.length - 1;
        estrutura.replaceChildren(...(q.estrutura.length
          ? q.estrutura.map((e, i) => (def.passos
            ? item(e.k, i === ultimo ? "sim-atual" : "sim-espera", e.onde || "executa")
            : item(e.k, "sim-espera")))
          : [el("li", { class: "sim-vazia" }, "vazia")]));
        visitados.replaceChildren(...(q.visitados.length
          ? q.visitados.map((k) => item(k, "sim-feito"))
          : [el("li", { class: "sim-vazia" }, "nenhum ainda")]));
        S.desenharCodigo(codigo, def.codigo, q.linha);
        const guardou = `Máximo de nós na ${def.passos ? "pilha" : def.estrutura}: ${q.maior}`;
        contas.textContent = `Visitados: ${q.visitados.length} de ${nos.length} · ${guardou}`
          + (def.passos ? ` · Chamadas, contando as com None: ${q.chamadas}` : "");
      },
      resumo: (q) => [`Ordem: ${q.visitados.map((k) => nos[k].rotulo).join(", ")}.`],
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
