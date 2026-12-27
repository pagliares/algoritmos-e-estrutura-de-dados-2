/* Simulador da ordem de chegada em árvore de busca. Carregue comum.js antes.
 *
 *   <div class="sim" data-sim="ordem-de-chegada" data-ordem="crescente"></div>
 *
 *   data-ordem    meio | crescente | decrescente | extremos | sorteada
 *   data-semente  número do sorteio, para repetir a mesma ordem
 *   data-valores  uma ordem própria, como 40,17,63: de 2 a 9 números de 1 a 99
 */
(function (global) {
  "use strict";
  const naPagina = typeof document !== "undefined";
  const S = naPagina ? global.Simulador : require("./comum.js");

  /* ===== 1. As ordens ===== */

  // Os sete códigos da seção 2.3 do livro.
  const CODIGOS = [17, 31, 40, 52, 63, 74, 88];
  const ORDENS = {
    meio: { nome: "Meio primeiro", valores: [52, 31, 74, 17, 40, 63, 88] },
    crescente: { nome: "Crescente", valores: CODIGOS },
    decrescente: { nome: "Decrescente", valores: CODIGOS.slice().reverse() },
    extremos: { nome: "Pelos extremos", valores: [17, 88, 31, 74, 40, 63, 52] },
    sorteada: { nome: "Sorteada" },
    propria: { nome: "Escrita por você" },
  };
  const [MENOR, MAIOR] = S.FAIXA_DE_BUSCA;
  const [MINIMO, MAXIMO] = [2, 9]; // quantos valores cabem na tela

  // Lê "40, 17 63". Devolve { valores } ou { erro }.
  function lerOrdem(texto) {
    const partes = (texto || "").split(/[\s,;]+/).filter(Boolean);
    if (partes.some((p) => !/^\d{1,2}$/.test(p) || Number(p) < MENOR || Number(p) > MAIOR)) {
      return { erro: `Use números inteiros de ${MENOR} a ${MAIOR}, separados por vírgula.` };
    }
    const valores = partes.map(Number);
    if (new Set(valores).size < valores.length) return { erro: "A árvore não guarda repetidos: escreva cada número uma vez só." };
    if (valores.length < MINIMO || valores.length > MAXIMO) return { erro: `Escreva de ${MINIMO} a ${MAXIMO} números.` };
    return { valores };
  }

  // A árvore final, em que a posição de cada nó é a da chegada.
  function criarNos(valores) {
    let modelo = null;
    const inserir = (no, v) => {
      if (!no) return [v, null, null];
      const lado = v < no[0] ? 1 : 2;
      no[lado] = inserir(no[lado], v);
      return no;
    };
    for (const v of valores) modelo = inserir(modelo, v);
    return S.criarArvore(modelo);
  }

  const alturaMinima = (n) => Math.floor(Math.log2(n));

  /* ===== 2. As inserções, quadro a quadro ===== */

  const nosEmTexto = (n) => (n === 1 ? "1 nó" : `${n} nós`);

  function gerarQuadros(nos, valores) {
    const posicao = new Map(nos.map((n, k) => [n.rotulo, k]));
    const perguntar = S.criarPerguntas();
    const quadros = [];
    let altura = -1;
    let total = 0;

    // Os nós que a inserção compara: os que estão acima do lugar do nó novo.
    function acima(k) {
      const caminho = [];
      for (let p = nos[k].pai; p !== null; p = nos[p].pai) caminho.unshift(p);
      return caminho;
    }

    valores.forEach((valor, chegou) => {
      const k = posicao.get(valor);
      const caminho = acima(k);
      const nova = Math.max(altura, nos[k].nivel);
      const antes = altura;
      if (chegou > 0) {
        const aumenta = nova > antes;
        const continua = `Continua ${antes}`;
        const passa = `Passa para ${antes + 1}`;
        const pai = nos[k].pai;
        const lado = nos[pai].esquerda === k ? "esquerda" : "direita";
        quadros.push({
          chegaram: chegou, novo: null, altura, total, proximo: chegou,
          texto: `Chega o ${valor}. A árvore tem ${nosEmTexto(chegou)} e altura ${antes}.`,
          pergunta: perguntar({
            situacao: aumenta ? "aumenta" : "continua",
            tipo: "altura",
            enunciado: `O ${valor} vai ser inserido. O que acontece com a altura?`,
            certa: aumenta ? passa : continua,
            erradas: [aumenta
              ? { texto: continua, porque: "O lugar do nó novo fica abaixo do último nível." }
              : { texto: passa, porque: `O lugar do nó novo fica em um nível que já existe.` }],
            ordem: [continua, passa],
            explicacao: `O ${valor} vai para a ${lado} do ${nos[pai].rotulo}, no nível ${nos[k].nivel}.`,
          }),
        });
      }
      altura = nova;
      total += caminho.length;
      const vistos = caminho.map((p) => nos[p].rotulo).join(", ");
      quadros.push({
        chegaram: chegou + 1, novo: k, caminho, altura, total, proximo: null,
        texto: chegou === 0
          ? `O ${valor} chega primeiro e vira a raiz. A altura é 0.`
          : `O ${valor} foi comparado com ${vistos}. `
            + (nova > antes ? `A altura passou de ${antes} para ${nova}.` : `A altura continua ${nova}.`),
      });
    });

    const n = nos.length;
    const maximo = altura + 1;
    const opcoes = [
      { texto: nosEmTexto(altura), porque: `A altura conta arestas. Um caminho com ${altura === 1 ? "1 aresta" : altura + " arestas"} tem um nó a mais.` },
      { texto: nosEmTexto(n), porque: "A busca só passa por todos os nós quando a árvore é um único caminho." },
      { texto: nosEmTexto(altura + 2), porque: "Depois do último nível não há mais nó para comparar." },
    ].filter((o) => o.texto !== nosEmTexto(maximo));
    const erradas = opcoes.slice(0, 2);
    quadros.push({
      chegaram: n, novo: null, altura, total, proximo: null,
      texto: `Todos os códigos chegaram. A árvore tem ${nosEmTexto(n)} e altura ${altura}.`,
      pergunta: perguntar({
        situacao: "busca",
        tipo: "busca",
        enunciado: "Quantos nós uma busca nesta árvore compara, no pior caso?",
        certa: nosEmTexto(maximo),
        erradas,
        ordem: [nosEmTexto(maximo), ...erradas.map((o) => o.texto)].sort((a, b) => parseInt(a, 10) - parseInt(b, 10)),
        explicacao: `A busca compara um nó por nível, e a árvore tem ${maximo} níveis, de 0 a ${altura}.`,
      }),
    });
    quadros.push({
      chegaram: n, novo: null, altura, total, proximo: null, fimDeTudo: true,
      texto: altura === n - 1
        ? "Nenhum nó tem dois filhos: a árvore virou lista."
        : altura === alturaMinima(n)
          ? `Esta é a menor altura possível com ${nosEmTexto(n)}.`
          : "A árvore não virou lista, mas também não é a mais baixa possível.",
    });
    return quadros;
  }

  if (!naPagina) {
    module.exports = { ORDENS, CODIGOS, lerOrdem, criarNos, alturaMinima, gerarQuadros };
    return;
  }

  /* ===== 3. A interface ===== */

  S.definir("ordem-de-chegada", (pedido, reiniciar) => {
    const { el } = S;
    let semente = /^\d{1,6}$/.test(pedido.semente || "") ? Number(pedido.semente) : 1 + Math.floor(Math.random() * 9999);
    let valores = CODIGOS;
    let nos = [];

    const nomes = Object.fromEntries(Object.entries(ORDENS).map(([k, o]) => [k, o.nome]));
    const propria = lerOrdem(pedido.valores).valores;
    const qual = S.escolha(nomes, propria ? "propria" : pedido.ordem, () => { aviso.textContent = ""; reiniciar(); });
    const outra = S.botao("Sortear outra", () => { semente += 1; reiniciar(); });
    const campo = el("input", {
      type: "text", autocomplete: "off", style: "width: 15.5rem",
      onchange: () => {
        const lida = lerOrdem(campo.value);
        aviso.textContent = lida.erro || "";
        if (lida.erro) return; // o campo guarda o texto, para o aluno corrigir
        valores = lida.valores;
        qual.value = "propria";
        reiniciar();
      },
    });
    const aviso = el("p", { class: "sim-contas", role: "status" });
    if (propria) valores = propria;

    const desenho = S.svg("svg", { class: "sim-arvore" });
    const fila = el("ol", { class: "sim-fileira", "aria-label": "Códigos, na ordem de chegada" });
    const contas = el("p", { class: "sim-contas" });

    return {
      titulo: "Simulador da ordem de chegada em árvore de busca",
      tipos: { altura: "O que acontece com a altura", busca: "Custo da busca" },
      ajustes: [
        el("label", {}, "Ordem", qual), outra,
        el("label", {}, `Ordem de chegada (${MINIMO} a ${MAXIMO} números)`, campo), aviso,
      ],
      palco: [desenho],
      bastidores: [el("div", {}, S.titulo("Ordem de chegada"), fila, contas)],
      gerar() {
        outra.hidden = qual.value !== "sorteada";
        if (qual.value === "sorteada") valores = S.embaralhar(CODIGOS, semente);
        else if (qual.value !== "propria") valores = ORDENS[qual.value].valores;
        campo.value = valores.join(", ");
        nos = criarNos(valores);
        return gerarQuadros(nos, valores);
      },
      desenhar(q) {
        S.desenharArvore(desenho, nos, (k) => {
          if (valores.indexOf(nos[k].rotulo) >= q.chegaram) return null;
          if (k === q.novo) return { classe: "sim-atual", leitura: "acabou de chegar" };
          return (q.caminho || []).includes(k) ? { classe: "sim-feito", leitura: "comparado" } : {};
        });
        fila.replaceChildren(...valores.map((v, i) => {
          const classe = i === q.proximo || (q.novo !== null && i === q.chegaram - 1) ? "sim-atual"
            : i < q.chegaram ? "sim-feito" : "";
          return el("li", { class: classe }, String(v));
        }));
        contas.textContent = `Altura: ${q.altura} · Menor possível com ${nosEmTexto(q.chegaram)}: ${alturaMinima(q.chegaram)}`
          + ` · Nós comparados em todas as inserções: ${q.total}`;
      },
      resumo(q) {
        const n = nos.length;
        return [
          `Altura ${q.altura}. Com ${nosEmTexto(n)}, ela pode ir de ${alturaMinima(n)} a ${n - 1}.`,
          `As inserções compararam ${nosEmTexto(q.total)} ao todo.`,
        ];
      },
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
