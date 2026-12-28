/* Base comum dos simuladores: navegação, previsão, resumo e desenho de árvores.
 *
 * Cada simulador fica num arquivo próprio, carregado depois deste, e se apresenta com
 *   Simulador.definir("nome", criar)
 * Na página, ele aparece em
 *   <div class="sim" data-sim="nome" data-previsao="passo"></div>
 *
 *   data-previsao  passo (pergunta a cada passo) | chave (só em pontos-chave) | nao
 *   Os outros atributos data- são do simulador, que os recebe em `pedido`.
 *
 * criar(pedido, reiniciar) devolve um objeto com:
 *   titulo           nome do simulador, para leitores de tela
 *   tipos            { tipo: "nome do tipo de pergunta" }
 *   ajustes          campos que vão ao lado de "Previsão"; ao mudar, chamam reiniciar()
 *   palco            elementos da coluna da esquerda
 *   bastidores       elementos da parte de baixo
 *   gerar()          devolve os quadros, um por passo
 *   preparar(qs)     opcional: reserva espaço, para a página não pular
 *   desenhar(q)      mostra um quadro
 *   resumo(q)        opcional: frases do resultado, no último quadro
 *
 * Cada quadro tem `texto` e, se houver, `pergunta` (ver criarPerguntas). O
 * último tem `fimDeTudo: true`. Os demais campos são do simulador.
 */
(function (global) {
  "use strict";

  /* ===== 1. Perguntas ===== */

  // Números "aleatórios" que se repetem para a mesma semente.
  function criarSorteio(semente) {
    let s = (semente * 7919 + 17) % 2147483648;
    return (limite) => {
      s = (s * 1103515245 + 12345) % 2147483648;
      return Math.floor((s / 2147483648) * limite);
    };
  }

  function embaralhar(itens, semente) {
    const saida = itens.slice();
    const sortear = criarSorteio(semente);
    for (let k = saida.length - 1; k > 0; k--) {
      const r = sortear(k + 1);
      [saida[k], saida[r]] = [saida[r], saida[k]];
    }
    return saida;
  }

  // Devolve a função que monta as perguntas de uma execução. Cada opção errada
  // é { texto, porque }. Ficam até duas, sem repetir texto. São pontos-chave
  // as primeiras perguntas de cada situação. As opções são embaralhadas, a não
  // ser que `ordem` traga os textos na ordem em que devem aparecer.
  function criarPerguntas() {
    const situacoes = new Set();
    let feitas = 0;
    return function perguntar({ situacao, tipo, enunciado, certa, erradas, explicacao, ordem }) {
      const opcoes = [{ texto: certa, certa: true }];
      for (const e of erradas) {
        if (opcoes.length < 3 && !opcoes.some((o) => o.texto === e.texto)) opcoes.push(e);
      }
      if (opcoes.length < 2) return null;
      const chave = !situacoes.has(situacao);
      situacoes.add(situacao);
      feitas += 1;
      const naTela = ordem
        ? opcoes.sort((a, b) => ordem.indexOf(a.texto) - ordem.indexOf(b.texto))
        : embaralhar(opcoes, feitas);
      return { tipo, enunciado, explicacao, chave, opcoes: naTela };
    };
  }

  /* ===== 2. Árvores binárias ===== */

  // Recebe ["A", ["B"], null] e devolve a lista de nós, com a raiz na posição 0:
  // { rotulo, esquerda, direita, pai, nivel, coluna }. As ligações são posições
  // na lista, ou null. A coluna segue o percurso em ordem, então nenhum nó fica
  // em cima de outro.
  function criarArvore(modelo) {
    const nos = [];
    let coluna = 0;
    (function incluir(m, pai, nivel) {
      if (!m) return null;
      const k = nos.length;
      const no = { rotulo: m[0], pai, nivel };
      nos.push(no);
      no.esquerda = incluir(m[1], k, nivel + 1);
      no.coluna = coluna++;
      no.direita = incluir(m[2], k, nivel + 1);
      return k;
    })(modelo, null, 0);
    return nos;
  }

  // Árvores de letras, para os algoritmos que não dependem dos dados.
  const ARVORES = {
    figura: { nome: "Da figura", modelo: ["A", ["B", ["D"], ["E", ["G"]]], ["C", null, ["F"]]] },
    cheia: { nome: "Cheia", modelo: ["K", ["R", ["B"], ["T"]], ["D", ["M"], ["F"]]] },
    inclinada: { nome: "Inclinada", modelo: ["P", ["H", ["S", ["C", ["M"]]]]] },
    sorteada: { nome: "Sorteada" },
  };

  // Sorteia uma árvore de 7 nós e altura até 4, com letras fora de ordem.
  function sortearArvore(semente) {
    const sortear = criarSorteio(semente);
    const letras = embaralhar([..."ABCDEFGHJKLMNPRSTUVXZ"], semente).slice(0, 7);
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

  // Árvores de busca, com valores de 1 a 99.
  const FAIXA_DE_BUSCA = [1, 99];
  const ARVORES_DE_BUSCA = {
    figura: { nome: "Da figura", modelo: [52, [31, [17, null, [25]], [40, [36]]], [74, [63], [88]]] },
    cheia: { nome: "Cheia", modelo: [48, [22, [13], [35]], [71, [59], [90]]] },
    inclinada: { nome: "Inclinada", modelo: [14, null, [29, null, [47, null, [66, null, [81]]]]] },
    sorteada: { nome: "Sorteada" },
  };

  // Sem modelo, sorteia o formato e distribui valores crescentes pelas colunas,
  // que seguem o percurso em ordem. O resultado é sempre uma árvore de busca.
  function criarArvoreDeBusca(modelo, semente) {
    const nos = criarArvore(modelo || sortearArvore(semente));
    if (!modelo) {
      const sortear = criarSorteio(semente + 1);
      const faixa = Math.floor(88 / nos.length); // um valor por faixa, a partir de 10
      for (const no of nos) no.rotulo = 10 + no.coluna * faixa + sortear(faixa - 1);
    }
    return nos;
  }

  // Os nós comparados na busca, da raiz até onde ela para.
  function caminhoDaBusca(nos, valor) {
    const passos = [];
    let k = 0;
    while (k !== null) {
      passos.push(k);
      if (nos[k].rotulo === valor) break;
      k = valor < nos[k].rotulo ? nos[k].esquerda : nos[k].direita;
    }
    return passos;
  }

  const logica = {
    criarSorteio, embaralhar, criarPerguntas, criarArvore, ARVORES, sortearArvore,
    FAIXA_DE_BUSCA, ARVORES_DE_BUSCA, criarArvoreDeBusca, caminhoDaBusca,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = logica;
    return;
  }

  /* ===== 3. Elementos da página ===== */

  const SVG = "http://www.w3.org/2000/svg";

  function preencher(no, atributos, filhos) {
    for (const [nome, valor] of Object.entries(atributos || {})) {
      if (nome.startsWith("on")) no.addEventListener(nome.slice(2), valor);
      else if (valor === true) no.setAttribute(nome, "");
      else if (valor !== false && valor != null) no.setAttribute(nome, valor);
    }
    no.append(...filhos.filter((f) => f != null));
    return no;
  }
  const el = (tag, atributos, ...filhos) => preencher(document.createElement(tag), atributos, filhos);
  const svg = (tag, atributos, ...filhos) => preencher(document.createElementNS(SVG, tag), atributos, filhos);
  const titulo = (texto) => el("p", { class: "sim-titulo" }, texto);
  const botao = (rotulo, acao, classe) =>
    el("button", { type: "button", class: `sim-botao ${classe || ""}`, onclick: acao }, rotulo);

  // Lista de escolha. `opcoes` é { valor: "texto" }; um pedido inválido é ignorado.
  function escolha(opcoes, pedido, aoMudar) {
    const campo = el("select", { onchange: aoMudar },
      ...Object.entries(opcoes).map(([valor, texto]) => el("option", { value: valor }, texto)));
    if (Object.hasOwn(opcoes, pedido || "")) campo.value = pedido;
    return campo;
  }

  // Código com uma linha destacada. `linhas` é [[id, "texto"], ...].
  function desenharCodigo(pre, linhas, ativa) {
    pre.replaceChildren(...linhas.map(([id, linha]) =>
      el("span", { class: "sim-linha" + (id === ativa ? " sim-ativa" : "") }, linha)));
  }

  // Desenha a árvore num <svg>. `aparencia(k)` devolve { classe, nota, leitura }:
  // a classe do nó, o texto pequeno abaixo dele e a descrição para leitores de tela.
  // Se devolver null, o nó não aparece, e o lugar dele fica livre: os outros não se movem.
  // `vazio`, se houver, é { pai, lado }: um lugar sem nó, marcado com None.
  // `fundo`, se houver, é o maior nível entre todos os quadros: reserva espaço
  // para o desenho não mudar de tamanho quando a árvore fica mais baixa.
  function desenharArvore(quadro, nos, aparencia, vazio, fundo = 0) {
    const [passoX, passoY, raio, margem] = [54, 72, 19, 6];
    const x = (k) => nos[k].coluna * passoX + raio + margem;
    const y = (k) => nos[k].nivel * passoY + raio + margem;
    const largura = (nos.length - 1) * passoX + 2 * (raio + margem);
    const altura = Math.max(fundo, ...nos.map((n) => n.nivel)) * passoY + 2 * (raio + margem) + 16;
    const vistas = nos.map((_, k) => aparencia(k));
    quadro.setAttribute("viewBox", `0 0 ${largura} ${altura}`);
    quadro.style.maxWidth = `${largura * 1.1}px`;
    quadro.setAttribute("role", "img");
    quadro.setAttribute("aria-label", "Árvore: " + nos.map((n, k) => {
      if (!vistas[k]) return null;
      const lado = n.pai === null ? "raiz"
        : `filho ${nos[n.pai].esquerda === k ? "esquerdo" : "direito"} de ${nos[n.pai].rotulo}`;
      return `${n.rotulo}, ${lado}${vistas[k].leitura ? ", " + vistas[k].leitura : ""}`;
    }).filter(Boolean).join("; "));
    const semNo = [];
    if (vazio) {
      const [xp, yp, d] = [x(vazio.pai), y(vazio.pai), vazio.lado === "esquerda" ? -1 : 1];
      semNo.push(
        svg("line", { class: "sim-galho sim-galho-vazio", x1: xp, y1: yp, x2: xp + 24 * d, y2: yp + 38 }),
        svg("text", { class: "sim-sem-no", x: xp + 27 * d, y: yp + 52 }, "None"));
    }
    quadro.replaceChildren(
      ...semNo,
      ...nos.flatMap((n, k) => (n.pai === null || !vistas[k] ? [] : [svg("line", {
        class: "sim-galho", x1: x(n.pai), y1: y(n.pai), x2: x(k), y2: y(k),
      })])),
      ...nos.map((n, k) => vistas[k] && svg("g", { class: `sim-no ${vistas[k].classe || ""}` },
        svg("circle", { cx: x(k), cy: y(k), r: raio }),
        svg("text", { x: x(k), y: y(k) + 6 }, n.rotulo),
        vistas[k].nota ? svg("text", { class: "sim-nota-no", x: x(k), y: y(k) + raio + 15 }, vistas[k].nota) : null)).filter(Boolean));
  }

  /* ===== 4. Navegação e previsão ===== */

  const PAUSA = 1800; // ms entre os passos em "Reproduzir"
  const definidos = new Map();

  function montar(raiz, criar, pedido) {
    let quadros = [];
    let atual = 0;
    let respostas = new Map(); // quadro -> índice da opção escolhida
    let relogio = null;

    const sim = criar(pedido, reiniciar);
    const previsao = escolha(
      { passo: "A cada passo", chave: "Pontos-chave", nao: "Desligada" },
      pedido.previsao, () => { parar(); desenhar(); });
    const texto = el("p", { class: "sim-texto", "aria-live": "polite" });
    const passo = el("span", { class: "sim-passo" });
    const voltar = botao("Voltar", () => ir(-1));
    const avancar = botao("Avançar", () => ir(1), "sim-principal");
    const reproduzir = botao("Reproduzir", () => (relogio ? parar() : tocar()));
    const recomecar = botao("Recomeçar", () => reiniciar());
    const painel = el("div", { class: "sim-painel" });

    raiz.replaceChildren(
      el("div", { class: "sim-ajustes" }, el("label", {}, "Previsão", previsao), ...sim.ajustes),
      el("div", { class: "sim-palco" },
        el("div", {}, ...sim.palco),
        el("div", {},
          texto,
          el("div", { class: "sim-navegacao" }, voltar, avancar, reproduzir, recomecar, passo),
          painel)),
      el("div", { class: "sim-bastidores" }, ...sim.bastidores));
    raiz.setAttribute("role", "group");
    raiz.setAttribute("aria-label", sim.titulo);

    raiz.addEventListener("keydown", (e) => {
      if (e.target.closest("select, input, pre") || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "ArrowRight") { e.preventDefault(); ir(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); ir(-1); }
    });

    function perguntaDe(k) {
      const p = quadros[k].pergunta;
      if (!p || previsao.value === "nao") return null;
      return previsao.value === "chave" && !p.chave ? null : p;
    }
    const travado = () => Boolean(perguntaDe(atual)) && !respostas.has(atual);
    const noFim = () => atual === quadros.length - 1;

    function reiniciar() {
      parar();
      quadros = sim.gerar();
      atual = 0;
      respostas = new Map();
      if (sim.preparar) sim.preparar(quadros);
      desenhar();
    }

    function ir(delta) {
      if (delta > 0 && travado()) return;
      parar();
      mover(atual + delta);
    }

    function mover(k) {
      if (k < 0 || k >= quadros.length) return;
      const tinhaFoco = raiz.contains(document.activeElement);
      atual = k;
      desenhar();
      if (tinhaFoco) {
        // Leva o foco para o que vem a seguir, para quem usa só o teclado.
        const alvo = travado() ? painel.querySelector("button") : noFim() ? voltar : avancar;
        alvo.focus({ preventScroll: true });
      }
    }

    function parar() {
      clearInterval(relogio);
      relogio = null;
      reproduzir.textContent = "Reproduzir";
    }

    function tocar() {
      if (noFim()) mover(0);
      if (travado()) return;
      reproduzir.textContent = "Pausar";
      relogio = setInterval(() => {
        atual += 1;
        desenhar();
        if (noFim() || travado()) parar();
      }, PAUSA);
    }

    function desenhar() {
      const q = quadros[atual];
      sim.desenhar(q);
      texto.textContent = q.texto;
      passo.textContent = `Passo ${atual + 1} de ${quadros.length}`;
      voltar.disabled = atual === 0;
      avancar.disabled = travado() || noFim();
      reproduzir.hidden = previsao.value === "passo";
      reproduzir.disabled = travado();
      const p = perguntaDe(atual);
      painel.hidden = !p && !q.fimDeTudo;
      painel.replaceChildren(...(q.fimDeTudo ? resumo(q) : p ? desenharPergunta(p) : []));
    }

    function desenharPergunta(p) {
      const escolhida = respostas.get(atual);
      const respondida = escolhida !== undefined;
      const retorno = el("p", { class: "sim-retorno", role: "status" });
      if (respondida) {
        const o = p.opcoes[escolhida];
        retorno.append(
          el("strong", {}, o.certa ? "Certo. " : "Ainda não. "),
          (o.certa ? "" : o.porque + " ") + p.explicacao);
      }
      return [
        titulo("Sua previsão · " + sim.tipos[p.tipo]),
        el("p", { class: "sim-enunciado" }, p.enunciado),
        el("div", { class: "sim-opcoes" }, ...p.opcoes.map((o, k) => {
          let classe = "sim-opcao";
          let sinal = "";
          if (respondida && o.certa) { classe += " sim-certa"; sinal = "✓ "; }
          else if (k === escolhida) { classe += " sim-errada"; sinal = "✗ "; }
          return el("button", {
            type: "button", class: classe, disabled: respondida, onclick: () => responder(k),
          }, sinal + o.texto);
        })),
        retorno,
      ];
    }

    function responder(k) {
      respostas.set(atual, k);
      desenhar();
      avancar.focus({ preventScroll: true });
    }

    function resumo(q) {
      const nos = [titulo("Resultado"),
        ...(sim.resumo ? sim.resumo(q) : []).map((frase) => el("p", {}, frase))];
      const feitas = [...respostas.keys()].filter((k) => perguntaDe(k)).sort((a, b) => a - b);
      if (!feitas.length) return nos;
      const acertou = (k) => Boolean(quadros[k].pergunta.opcoes[respostas.get(k)].certa);
      nos.push(
        el("p", { class: "sim-enunciado" },
          `Você acertou ${feitas.filter(acertou).length} de ${feitas.length} previsões.`),
        el("ul", {}, ...Object.entries(sim.tipos).map(([tipo, nome]) => {
          const deste = feitas.filter((k) => quadros[k].pergunta.tipo === tipo);
          return deste.length ? el("li", {}, `${nome}: ${deste.filter(acertou).length} de ${deste.length}`) : null;
        })));
      const erradas = feitas.filter((k) => !acertou(k));
      if (erradas.length) {
        nos.push(el("p", { class: "sim-rever" }, "Reveja os passos que errou: ",
          ...erradas.map((k) => botao(`Passo ${k + 1}`, () => mover(k)))));
      }
      return nos;
    }

    reiniciar();
  }

  function iniciar() {
    document.querySelectorAll(".sim[data-sim]").forEach((raiz) => {
      const criar = definidos.get(raiz.dataset.sim);
      if (!criar) return;
      const pedido = { ...raiz.dataset };
      // Na página própria do simulador, o endereço escolhe o exercício.
      if (raiz.hasAttribute("data-usa-endereco")) {
        Object.assign(pedido, Object.fromEntries(new URLSearchParams(global.location.search)));
      }
      montar(raiz, criar, pedido);
    });
  }
  // DOMContentLoaded espera os scripts da página, então todos já se definiram.
  document.addEventListener("DOMContentLoaded", iniciar);

  global.Simulador = {
    definir: (nome, criar) => definidos.set(nome, criar),
    ...logica,
    el, svg, titulo, botao, escolha, desenharCodigo, desenharArvore,
  };
})(typeof window !== "undefined" ? window : globalThis);
