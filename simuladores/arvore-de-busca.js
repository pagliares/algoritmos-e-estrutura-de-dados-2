/* Simulador de busca em árvore binária de busca. Carregue comum.js antes.
 *
 *   <div class="sim" data-sim="arvore-de-busca" data-arvore="figura" data-valor="45"></div>
 *
 *   data-arvore   figura | cheia | inclinada | sorteada
 *   data-semente  número do sorteio, para repetir a mesma árvore e o mesmo valor
 *   data-valor    valor procurado, de 1 a 99; sem ele, o valor é sorteado
 */
(function (global) {
  "use strict";
  const naPagina = typeof document !== "undefined";
  const S = naPagina ? global.Simulador : require("./comum.js");

  /* ===== 1. As árvores e os valores ===== */

  const ARVORES = {
    figura: { nome: "Da figura", modelo: [52, [31, [17, null, [25]], [40, [36]]], [74, [63], [88]]] },
    cheia: { nome: "Cheia", modelo: [48, [22, [13], [35]], [71, [59], [90]]] },
    inclinada: { nome: "Inclinada", modelo: [14, null, [29, null, [47, null, [66, null, [81]]]]] },
    sorteada: { nome: "Sorteada" },
  };
  const [MENOR, MAIOR] = [1, 99];

  // Sorteia o formato e distribui valores crescentes pelas colunas, que seguem
  // o percurso em ordem. O resultado é sempre uma árvore de busca.
  function criarNos(arvore, semente) {
    const nos = S.criarArvore(ARVORES[arvore].modelo || S.sortearArvore(semente));
    if (arvore === "sorteada") {
      const sortear = S.criarSorteio(semente + 1);
      const faixa = Math.floor(88 / nos.length); // um valor por faixa, a partir de 10
      for (const no of nos) no.rotulo = 10 + no.coluna * faixa + sortear(faixa - 1);
    }
    return nos;
  }

  // Os nós comparados na busca, da raiz até onde ela para.
  function caminho(nos, valor) {
    const passos = [];
    let k = 0;
    while (k !== null) {
      passos.push(k);
      if (nos[k].rotulo === valor) break;
      k = valor < nos[k].rotulo ? nos[k].esquerda : nos[k].direita;
    }
    return passos;
  }

  // Metade das vezes, o valor está na árvore. Buscas curtas demais ficam de fora.
  function sortearValor(nos, sorteio) {
    const sortear = S.criarSorteio(sorteio);
    const presente = sortear(2) === 0;
    const candidatos = [];
    for (let v = MENOR; v <= MAIOR; v++) {
      const passos = caminho(nos, v);
      const achou = nos[passos[passos.length - 1]].rotulo === v;
      if (achou === presente && passos.length >= 3) candidatos.push(v);
    }
    return candidatos[sortear(candidatos.length)];
  }

  /* ===== 2. A busca, quadro a quadro ===== */

  // O código é o da seção 2.1 do livro.
  const CODIGO = [
    ["def", "def buscar(raiz, valor):"],
    ["inicio", "    atual = raiz"],
    ["repete", "    while atual is not None:"],
    ["compara", "        if valor == atual.dado:"],
    ["achou", "            return atual"],
    ["menor", "        if valor < atual.dado:"],
    ["esquerda", "            atual = atual.esquerda"],
    ["senao", "        else:"],
    ["direita", "            atual = atual.direita"],
    ["fim", "    return None"],
  ];
  const ESQUERDA = "Vai para a esquerda";
  const DIREITA = "Vai para a direita";
  const TERMINA = "Termina e devolve este nó";

  function gerarQuadros(nos, valor) {
    const dado = (k) => nos[k].rotulo;
    const quadros = [];
    const comparados = [];
    const perguntar = S.criarPerguntas();
    // Se o valor está na árvore, está na subárvore de atual e entre estes limites.
    let [acimaDe, abaixoDe] = [null, null];

    function quadro(dados) {
      quadros.push({ comparados: comparados.slice(), acimaDe, abaixoDe, atual: null, vazio: null, ...dados });
    }

    function perguntaNo(k) {
      const d = dado(k);
      const igual = valor === d;
      const certa = igual ? TERMINA : valor < d ? ESQUERDA : DIREITA;
      const porque = {
        [ESQUERDA]: igual ? `O ${valor} está neste nó.` : `À esquerda de ${d} só há valores menores que ${d}.`,
        [DIREITA]: igual ? `O ${valor} está neste nó.` : `À direita de ${d} só há valores maiores que ${d}.`,
        [TERMINA]: `Este nó guarda ${d}, e não ${valor}.`,
      };
      const ordem = [ESQUERDA, DIREITA, TERMINA];
      return perguntar({
        situacao: certa,
        tipo: "lado",
        enunciado: `Procuramos o ${valor}, e atual é o nó ${d}. O que a busca faz?`,
        certa,
        erradas: ordem.filter((texto) => texto !== certa).map((texto) => ({ texto, porque: porque[texto] })),
        ordem,
        explicacao: igual ? `${valor} é igual a ${d}: a busca encontrou o valor.`
          : `${valor} é ${valor < d ? "menor" : "maior"} que ${d}, então só pode estar à ${valor < d ? "esquerda" : "direita"}.`,
      });
    }

    function perguntaVazio(pai, lado) {
      const naoVolta = "A busca nunca volta: o outro lado foi descartado na comparação.";
      return perguntar({
        situacao: "vazio",
        tipo: "vazio",
        enunciado: "atual é None. O que a busca faz?",
        certa: "Termina e devolve None",
        erradas: [
          { texto: `Volta ao ${dado(pai)} e tenta o outro lado`, porque: naoVolta },
          { texto: "Volta à raiz e recomeça", porque: "Recomeçar levaria ao mesmo lugar, pelas mesmas comparações." },
        ],
        explicacao: `O ${valor} só poderia estar à ${lado} de ${dado(pai)}, e não há nada ali. Logo, ele não está na árvore.`,
      });
    }

    const desceu = (k, lado) =>
      `${valor} é ${lado === "esquerda" ? "menor" : "maior"} que ${dado(k)}, e a busca desceu para a ${lado}.`;

    let texto = "A busca começa pela raiz.";
    let atual = 0;
    while (atual !== null) {
      quadro({ atual, linha: "compara", texto: `${texto} Agora, atual é o nó ${dado(atual)}.`, pergunta: perguntaNo(atual) });
      comparados.push(atual);
      if (valor === dado(atual)) {
        quadro({
          atual, fimDeTudo: true, linha: null, achou: true,
          texto: `${valor} é igual ao dado do nó atual. A busca devolveu esse nó.`,
        });
        return quadros;
      }
      const lado = valor < dado(atual) ? "esquerda" : "direita";
      if (lado === "esquerda") abaixoDe = dado(atual);
      else acimaDe = dado(atual);
      texto = desceu(atual, lado);
      const filho = nos[atual][lado];
      if (filho === null) {
        const vazio = { pai: atual, lado };
        quadro({ vazio, linha: "repete", texto: `${texto} Não há nó ali: atual é None.`, pergunta: perguntaVazio(atual, lado) });
        quadro({
          vazio, fimDeTudo: true, linha: null, achou: false,
          texto: `A repetição terminou, e a busca devolveu None: o ${valor} não está na árvore.`,
        });
      }
      atual = filho;
    }
    return quadros;
  }

  if (!naPagina) {
    module.exports = { ARVORES, criarNos, caminho, sortearValor, gerarQuadros };
    return;
  }

  /* ===== 3. A interface ===== */

  const inteiro = (texto) => (/^\d{1,6}$/.test(texto || "") ? Number(texto) : null);
  const valido = (v) => v !== null && v >= MENOR && v <= MAIOR;

  S.definir("arvore-de-busca", (pedido, reiniciar) => {
    const { el } = S;
    let semente = inteiro(pedido.semente) ?? 1 + Math.floor(Math.random() * 9999);
    let sorteio = semente; // muda a cada valor sorteado
    let nos = [];
    let valor = valido(inteiro(pedido.valor)) ? inteiro(pedido.valor) : null;

    const nomes = Object.fromEntries(Object.entries(ARVORES).map(([k, a]) => [k, a.nome]));
    // Em outra árvore, o valor antigo pode não ter graça: sorteia um novo.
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
    const comparados = el("ol", { class: "sim-fileira", "aria-label": "Nós já comparados, na ordem" });
    const codigo = el("pre", { class: "sim-codigo", tabindex: "0", "aria-label": "Código em Python, com a próxima linha destacada" });
    const contas = el("p", { class: "sim-contas" });

    // A subárvore de atual: é nela que o valor ainda pode estar.
    function naSubarvore(k, topo) {
      while (k !== null && k !== topo) k = nos[k].pai;
      return topo !== null && k === topo;
    }

    function limites(q) {
      const partes = [q.acimaDe !== null && `acima de ${q.acimaDe}`, q.abaixoDe !== null && `abaixo de ${q.abaixoDe}`].filter(Boolean);
      return partes.length ? partes.join(" e ") : "em qualquer lugar da árvore";
    }

    return {
      titulo: "Simulador de busca em árvore binária de busca",
      tipos: { lado: "Para onde a busca vai", vazio: "Quando não há mais nós" },
      ajustes: [
        el("label", {}, "Árvore", qual), outraArvore,
        el("label", {}, `Valor procurado (${MENOR} a ${MAIOR})`, campo), outroValor,
      ],
      palco: [desenho, S.titulo("Nós já comparados"), comparados],
      bastidores: [el("div", {}, S.titulo("Próxima linha"), codigo, contas)],
      gerar() {
        outraArvore.hidden = qual.value !== "sorteada";
        nos = criarNos(qual.value, semente);
        if (valor === null) {
          valor = sortearValor(nos, sorteio);
          sorteio += 1;
        }
        campo.value = valor;
        return gerarQuadros(nos, valor);
      },
      desenhar(q) {
        S.desenharArvore(desenho, nos, (k) => {
          if (k === q.atual) return { classe: "sim-atual", leitura: "nó atual" };
          if (q.comparados.includes(k)) return { classe: "sim-feito", leitura: "já comparado" };
          return naSubarvore(k, q.atual) ? {} : { classe: "sim-fora", leitura: "descartado" };
        }, q.vazio);
        comparados.replaceChildren(...(q.comparados.length
          ? q.comparados.map((k) => el("li", { class: "sim-feito" }, String(nos[k].rotulo)))
          : [el("li", { class: "sim-vazia" }, "nenhum ainda")]));
        S.desenharCodigo(codigo, CODIGO, q.linha);
        contas.textContent = `Nós comparados: ${q.comparados.length} de ${nos.length}`
          + (q.fimDeTudo ? "" : ` · Se o ${valor} está na árvore, está ${limites(q)}`);
      },
      resumo(q) {
        const visto = q.comparados.map((k) => nos[k].rotulo).join(", ");
        return [
          q.achou ? `O ${valor} está na árvore.` : `O ${valor} não está na árvore.`,
          `Nós comparados: ${visto}. A busca não olhou ${nos.length - q.comparados.length} dos ${nos.length} nós.`,
        ];
      },
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
