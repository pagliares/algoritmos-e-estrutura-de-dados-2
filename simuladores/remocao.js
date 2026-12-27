/* Simulador de remoção em árvore binária de busca. Carregue comum.js antes.
 *
 *   <div class="sim" data-sim="remocao" data-arvore="figura" data-valor="31"></div>
 *
 *   data-arvore   figura | com-filho | cheia | inclinada | sorteada
 *   data-semente  número do sorteio, para repetir a mesma árvore e o mesmo valor
 *   data-valor    valor a remover, de 1 a 99; sem ele, o valor é sorteado
 */
(function (global) {
  "use strict";
  const naPagina = typeof document !== "undefined";
  const S = naPagina ? global.Simulador : require("./comum.js");

  /* ===== 1. As árvores e os valores ===== */

  const { sorteada, ...FIXAS } = S.ARVORES_DE_BUSCA;
  const ARVORES = {
    ...FIXAS,
    "com-filho": { nome: "Sucessor com filho", modelo: [52, [31, [17, null, [25]], [40, [36, null, [38]]]], [74, [63], [88]]] },
    sorteada,
  };
  const [MENOR, MAIOR] = S.FAIXA_DE_BUSCA;
  const criarNos = (arvore, semente) => S.criarArvoreDeBusca(ARVORES[arvore].modelo, semente);

  // Sorteia primeiro o caso, com peso dobrado para dois filhos, e depois o nó.
  function sortearValor(nos, sorteio) {
    const sortear = S.criarSorteio(sorteio);
    const porCaso = [[], [], []];
    for (const no of nos) porCaso[filhos(no).length].push(no.rotulo);
    const casos = [0, 1, 2, 2].filter((c) => porCaso[c].length);
    const candidatos = porCaso[casos[sortear(casos.length)]];
    return candidatos[sortear(candidatos.length)];
  }

  /* ===== 2. A remoção, quadro a quadro ===== */

  // O código é o da seção 2.2 do livro.
  const CODIGO = [
    ["def", "def remover(no, dado):"],
    ["vazia", "    if no is None:"],
    ["nada", "        return None"],
    ["menor", "    if dado < no.dado:"],
    ["esquerda", "        no.esquerda = remover(no.esquerda, dado)"],
    ["maior", "    elif dado > no.dado:"],
    ["direita", "        no.direita = remover(no.direita, dado)"],
    ["sem-esquerda", "    elif no.esquerda is None:"],
    ["sobe-direita", "        return no.direita"],
    ["sem-direita", "    elif no.direita is None:"],
    ["sobe-esquerda", "        return no.esquerda"],
    ["dois", "    else:"],
    ["sucessor", "        sucessor = minimo(no.direita)"],
    ["copia", "        no.dado = sucessor.dado"],
    ["remove-sucessor", "        no.direita = remover(no.direita, sucessor.dado)"],
    ["fim", "    return no"],
  ];

  const filhos = (no) => [no.esquerda, no.direita].filter((f) => f !== null);

  function extremo(nos, k, lado) {
    while (nos[k][lado] !== null) k = nos[k][lado];
    return k;
  }

  // Tira da árvore um nó com no máximo um filho. O filho sobe para o lugar dele.
  function desligar(nos, k) {
    const { pai } = nos[k];
    const [filho = null] = filhos(nos[k]);
    if (pai !== null) nos[pai][nos[pai].esquerda === k ? "esquerda" : "direita"] = filho;
    if (filho !== null) {
      nos[filho].pai = pai;
      (function subir(j) {
        if (j === null) return;
        nos[j].nivel -= 1;
        subir(nos[j].esquerda);
        subir(nos[j].direita);
      })(filho);
    }
    nos[k].fora = true;
    return filho;
  }

  // Os quadros guardam a árvore de cada momento. Um nó removido continua na
  // lista, com `fora: true`, para as posições não mudarem.
  function gerarQuadros(inicial, valor) {
    const nos = inicial.map((no) => ({ ...no }));
    const dado = (k) => nos[k].rotulo;
    const quadros = [];
    const abertas = []; // chamadas à espera: { no, procura }
    const perguntar = S.criarPerguntas();

    function quadro(dados) {
      quadros.push({
        nos: nos.map((no) => ({ ...no })), abertas: abertas.slice(),
        atual: null, vazio: null, sucessor: null, mudou: null, ...dados,
      });
    }

    function perguntaLado(k) {
      const d = dado(k);
      const [esquerda, direita, aqui] = ["Chama remover na esquerda", "Chama remover na direita", "Remove este nó"];
      const certa = valor === d ? aqui : valor < d ? esquerda : direita;
      const porque = {
        [esquerda]: valor === d ? `O ${valor} está neste nó.` : `À esquerda de ${d} só há valores menores que ${d}.`,
        [direita]: valor === d ? `O ${valor} está neste nó.` : `À direita de ${d} só há valores maiores que ${d}.`,
        [aqui]: `Este nó guarda ${d}, e não ${valor}.`,
      };
      const ordem = [esquerda, direita, aqui];
      return perguntar({
        situacao: "lado-" + certa, tipo: "lado", certa, ordem,
        enunciado: `Vamos remover o ${valor}, e no é o ${d}. O que a chamada faz?`,
        erradas: ordem.filter((texto) => texto !== certa).map((texto) => ({ texto, porque: porque[texto] })),
        explicacao: valor === d ? `${valor} é igual a ${d}: a remoção é aqui.`
          : `${valor} é ${valor < d ? "menor" : "maior"} que ${d}, então só pode estar à ${valor < d ? "esquerda" : "direita"}.`,
      });
    }

    // O que faz a chamada que encontrou o nó. Vale também para o nó do sucessor.
    function perguntaCaso(k, ehSucessor) {
      const f = filhos(nos[k]).map(dado);
      const nada = "Devolve None";
      const doFilho = (d) => `Devolve o filho ${d}`;
      const procura = "Procura o sucessor";
      const oProprio = `Devolve o próprio ${dado(k)}`;
      const soComDois = { texto: procura, porque: "O sucessor só é necessário quando há dois filhos." };
      const casos = [
        {
          certa: nada,
          erradas: [{ texto: oProprio, porque: "Assim, o pai o penduraria de novo, e ele continuaria na árvore." }, soComDois],
          explicacao: "O nó não tem filhos. O pai recebe None, e o lugar fica vazio.",
        },
        {
          certa: doFilho(f[0]),
          erradas: [{ texto: nada, porque: `O pai perderia o ${f[0]} e tudo o que está abaixo dele.` }, soComDois],
          explicacao: `O nó só tem o filho ${f[0]}. Esse filho sobe um nível, com tudo o que está abaixo dele.`,
        },
        {
          certa: procura,
          erradas: [
            { texto: doFilho(f[1]), porque: `A subárvore do ${f[0]} ficaria de fora.` },
            { texto: nada, porque: "As duas subárvores se perderiam." },
          ],
          explicacao: "O nó tem dois filhos, e o pai só tem um lugar. O nó fica, e o dado dele é trocado pelo do sucessor.",
        },
      ][f.length];
      return perguntar({
        ...casos, tipo: "caso", situacao: (ehSucessor ? "sucessor-" : "caso-") + f.length,
        enunciado: `A chamada encontrou o ${dado(k)}${ehSucessor ? " de baixo" : ""}. O que ela faz agora?`,
      });
    }

    function perguntaSucessor(k, s) {
      const { esquerda: e, direita: d } = nos[k];
      const [maiorEsq, maiorDir] = [extremo(nos, e, "direita"), extremo(nos, d, "direita")];
      const erradas = [];
      if (d !== s) erradas.push({ texto: `${dado(d)}`, porque: `O ${dado(s)} é menor que ${dado(d)} e ficaria à direita dele.` });
      // O maior da esquerda também serviria. Por isso, nunca entra como opção errada.
      if (e !== maiorEsq) erradas.push({ texto: `${dado(e)}`, porque: `O ${dado(maiorEsq)} é maior que ${dado(e)} e ficaria à esquerda dele.` });
      if (maiorDir !== s) erradas.push({ texto: `${dado(maiorDir)}`, porque: `O ${dado(s)} é menor que ${dado(maiorDir)} e ficaria à direita dele.` });
      const menorEsq = extremo(nos, e, "esquerda");
      if (menorEsq !== maiorEsq) erradas.push({ texto: `${dado(menorEsq)}`, porque: `O ${dado(maiorEsq)} é maior que ${dado(menorEsq)} e ficaria à esquerda dele.` });
      const [acima] = abertas.slice(-2, -1);
      if (acima) erradas.push({ texto: `${dado(acima.no)}`, porque: `O ${dado(acima.no)} já está no lugar certo, acima deste nó.` });
      return perguntar({
        situacao: "sucessor", tipo: "sucessor", certa: `${dado(s)}`, erradas,
        enunciado: `Qual destes dados pode substituir o ${dado(k)}?`,
        explicacao: `O ${dado(s)} é o menor da subárvore direita: maior que tudo à esquerda e menor que o resto da direita.`,
      });
    }

    function encerrar(k, texto) {
      const { pai, esquerda, direita } = nos[k];
      const sobe = direita === null ? "None" : `o ${dado(direita)}`;
      quadro(esquerda === null
        ? { atual: k, linha: "sobe-direita", texto: `Não há filho esquerdo: a chamada devolve no.direita, que é ${sobe}.` }
        : { atual: k, linha: "sobe-esquerda", texto: `Não há filho direito: a chamada devolve no.esquerda, que é o ${dado(esquerda)}.` });
      const lado = pai !== null && nos[pai].esquerda === k ? "esquerda" : "direita";
      const filho = desligar(nos, k);
      const veio = filho === null ? "None" : `o ${dado(filho)}`;
      const onde = pai === null ? `A chamada devolveu ${veio}, que é a nova raiz.`
        : `A chamada devolveu ${veio}, que o ${dado(pai)} guardou à ${lado}. As outras chamadas devolvem o próprio nó.`;
      abertas.length = 0;
      quadro({ fimDeTudo: true, linha: null, mudou: filho, vazio: filho === null && pai !== null ? { pai, lado } : null, texto: onde + texto });
    }

    let texto = "A primeira chamada recebe a raiz.";
    let k = 0;
    while (true) {
      abertas.push({ no: k, procura: valor });
      quadro({ atual: k, linha: "menor", texto: `${texto} Agora, no é o ${dado(k)}.`, pergunta: perguntaLado(k) });
      if (valor === dado(k)) break;
      const lado = valor < dado(k) ? "esquerda" : "direita";
      texto = `${valor} é ${lado === "esquerda" ? "menor" : "maior"} que ${dado(k)}, e a remoção continua à ${lado}.`;
      if (nos[k][lado] === null) {
        const vazio = { pai: k, lado };
        quadro({ vazio, linha: "nada", texto: `${texto} Não há nó ali: a chamada devolve None.` });
        abertas.length = 0;
        quadro({ vazio, fimDeTudo: true, linha: null, ausente: true, texto: `O ${valor} não está na árvore, e ela ficou como estava.` });
        return quadros;
      }
      k = nos[k][lado];
    }

    const quantos = filhos(nos[k]).length;
    const contagem = ["não tem filhos", "tem um só filho", "tem dois filhos"][quantos];
    quadro({ atual: k, linha: "sem-esquerda", texto: `O ${valor} foi encontrado. Ele ${contagem}.`, pergunta: perguntaCaso(k, false) });
    if (quantos < 2) {
      encerrar(k, "");
      return quadros;
    }

    const s = extremo(nos, nos[k].direita, "esquerda");
    quadro({ atual: k, linha: "sucessor", texto: `Falta um dado para o lugar do ${valor}.`, pergunta: perguntaSucessor(k, s) });
    const novo = dado(s);
    quadro({ atual: k, sucessor: s, linha: "copia", texto: `O sucessor é o ${novo}: um passo para a direita e, depois, sempre para a esquerda. O dado dele será copiado.` });
    nos[k].rotulo = novo;
    quadro({ atual: k, sucessor: s, linha: "remove-sucessor", texto: `O ${valor} saiu, e agora o ${novo} aparece duas vezes. Falta remover o de baixo.` });
    for (let j = nos[k].direita; ; j = nos[j].esquerda) {
      abertas.push({ no: j, procura: novo });
      if (j === s) break;
    }
    quadro({
      atual: s, linha: "sem-esquerda", pergunta: perguntaCaso(s, true),
      texto: `A remoção do ${novo} desceu pela subárvore direita e encontrou o nó. Ele ${filhos(nos[s]).length ? "tem só o filho direito" : "não tem filhos"}.`,
    });
    encerrar(s, ` O ${valor} não está mais na árvore.`);
    return quadros;
  }

  if (!naPagina) {
    module.exports = { ARVORES, CODIGO, criarNos, sortearValor, gerarQuadros };
    return;
  }

  /* ===== 3. A interface ===== */

  const inteiro = (texto) => (/^\d{1,6}$/.test(texto || "") ? Number(texto) : null);
  const valido = (v) => v !== null && v >= MENOR && v <= MAIOR;

  S.definir("remocao", (pedido, reiniciar) => {
    const { el } = S;
    let semente = inteiro(pedido.semente) ?? 1 + Math.floor(Math.random() * 9999);
    let sorteio = semente; // muda a cada valor sorteado
    let valor = valido(inteiro(pedido.valor)) ? inteiro(pedido.valor) : null;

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
    const abertas = el("ol", { class: "sim-fileira sim-com-nota", "aria-label": "Chamadas abertas, da primeira à atual" });
    const codigo = el("pre", { class: "sim-codigo", tabindex: "0", "aria-label": "Código em Python, com a próxima linha destacada" });
    const emOrdem = el("p", { class: "sim-contas" });
    const listar = (nos) => nos.filter((no) => !no.fora).sort((a, b) => a.coluna - b.coluna).map((no) => no.rotulo);

    return {
      titulo: "Simulador de remoção em árvore binária de busca",
      tipos: { lado: "Para onde a remoção vai", caso: "O que a chamada faz com o nó", sucessor: "Quem fica no lugar" },
      ajustes: [
        el("label", {}, "Árvore", qual), outraArvore,
        el("label", {}, `Remover (${MENOR} a ${MAIOR})`, campo), outroValor,
      ],
      palco: [desenho, S.titulo("Chamadas abertas (a atual é a última)"), abertas],
      bastidores: [el("div", {}, S.titulo("Próxima linha"), codigo, emOrdem)],
      gerar() {
        outraArvore.hidden = qual.value !== "sorteada";
        const nos = criarNos(qual.value, semente);
        if (valor === null) {
          valor = sortearValor(nos, sorteio);
          sorteio += 1;
        }
        campo.value = valor;
        return gerarQuadros(nos, valor);
      },
      desenhar(q) {
        S.desenharArvore(desenho, q.nos, (k) => {
          if (q.nos[k].fora) return null;
          if (k === q.atual) return { classe: "sim-atual", leitura: "nó atual" };
          if (k === q.sucessor) return { classe: "sim-espera", nota: "sucessor", leitura: "sucessor" };
          if (k === q.mudou) return { classe: "sim-feito", leitura: "mudou de lugar" };
          return {};
        }, q.vazio);
        abertas.replaceChildren(...(q.abertas.length
          ? q.abertas.map((c, i) => el("li", { class: i === q.abertas.length - 1 && q.atual !== null ? "sim-atual" : "sim-espera" },
            String(q.nos[c.no].rotulo), el("small", {}, `remover ${c.procura}`)))
          : [el("li", { class: "sim-vazia" }, "nenhuma")]));
        S.desenharCodigo(codigo, CODIGO, q.linha);
        emOrdem.textContent = `Em ordem: ${listar(q.nos).join(", ")}`;
      },
      resumo(q) {
        return q.ausente ? [`O ${valor} não estava na árvore. Nada mudou.`]
          : [`O ${valor} foi removido. Em ordem, a árvore tem ${listar(q.nos).join(", ")}.`];
      },
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
