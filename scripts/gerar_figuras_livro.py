"""Gera as figuras do livro.

Uso:  python3 scripts/gerar_figuras_livro.py
Saída: livro/figuras/*.svg

As figuras têm fundo claro próprio, para funcionarem no modo claro, no modo
escuro e no PDF. O texto usa DejaVu Sans Mono, que já vem com o Typst do Quarto.
Só usa a biblioteca padrão.
"""
import csv
import math
import random
from html import escape
from pathlib import Path

SAIDA = Path(__file__).resolve().parent.parent / "livro" / "figuras"

TINTA = "#20090f"      # texto e contornos
SUAVE = "#62575a"      # rótulos secundários
VINHO = "#62182d"      # setas e referências
CELULA = "#f6dfe6"     # nó
VAZIA = "#ffffff"      # nome ou posição livre
DESTAQUE = "#ffc857"   # o que merece atenção
FUNDO = "#fcf6f8"
FONTE = "'DejaVu Sans Mono', Menlo, Consolas, monospace"


class Figura:
    def __init__(self, largura, altura, descricao):
        self.largura, self.altura, self.descricao = largura, altura, descricao
        self.partes = []

    def texto(self, x, y, conteudo, tamanho=16, cor=TINTA, ancora="middle", negrito=False):
        peso = ' font-weight="bold"' if negrito else ""
        self.partes.append(
            f'<text x="{x}" y="{y}" font-size="{tamanho}" fill="{cor}" '
            f'text-anchor="{ancora}"{peso}>{escape(str(conteudo))}</text>')

    def caixa(self, x, y, largura, altura, fundo=CELULA, raio=0, tracejado=False):
        traco = ' stroke-dasharray="5 4"' if tracejado else ""
        self.partes.append(
            f'<rect x="{x}" y="{y}" width="{largura}" height="{altura}" rx="{raio}" '
            f'fill="{fundo}" stroke="{TINTA}" stroke-width="1.5"{traco}/>')

    def celula(self, x, y, conteudo="", largura=64, altura=46, fundo=CELULA, tamanho=18):
        self.caixa(x, y, largura, altura, fundo)
        if conteudo != "":
            self.texto(x + largura / 2, y + altura / 2 + tamanho * 0.36, conteudo, tamanho)

    def circulo(self, x, y, conteudo, fundo=CELULA, raio=24):
        self.partes.append(
            f'<circle cx="{x}" cy="{y}" r="{raio}" fill="{fundo}" '
            f'stroke="{TINTA}" stroke-width="1.5"/>')
        self.texto(x, y + 6.5, conteudo, 18)

    def linha(self, x1, y1, x2, y2, cor=VINHO, espessura=2, seta=True, tracejado=False):
        ponta = ' marker-end="url(#ponta)"' if seta else ""
        traco = ' stroke-dasharray="4 5"' if tracejado else ""
        self.partes.append(
            f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{cor}" '
            f'stroke-width="{espessura}"{traco}{ponta}/>')

    def arco(self, x1, y1, x2, y2, altura, cor=VINHO, espessura=2):
        """Seta curva. `altura` negativa curva para cima; positiva, para baixo."""
        self.partes.append(
            f'<path d="M{x1} {y1} C{x1 + 40} {y1 + altura} {x2 - 40} {y2 + altura} {x2} {y2}" '
            f'fill="none" stroke="{cor}" stroke-width="{espessura}" marker-end="url(#ponta)"/>')

    def ponto(self, x, y):
        self.partes.append(f'<circle cx="{x}" cy="{y}" r="4.5" fill="{VINHO}"/>')

    def salvar(self, nome):
        svg = (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.largura} {self.altura}" '
            f'width="{self.largura}" height="{self.altura}" role="img" font-family="{FONTE}">\n'
            f"<title>{escape(self.descricao)}</title>\n"
            '<defs><marker id="ponta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" '
            f'markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="{VINHO}"/></marker></defs>\n'
            f'<rect width="{self.largura}" height="{self.altura}" rx="10" fill="{FUNDO}"/>\n'
            + "\n".join(self.partes) + "\n</svg>\n")
        SAIDA.mkdir(parents=True, exist_ok=True)
        (SAIDA / nome).write_text(svg, encoding="utf-8")


def ligar_circulos(f, x1, y1, x2, y2, raio=24):
    """Seta da borda de um nó redondo até a borda do outro."""
    dx, dy = x2 - x1, y2 - y1
    d = (dx * dx + dy * dy) ** 0.5
    f.linha(round(x1 + dx * raio / d, 1), round(y1 + dy * raio / d, 1),
            round(x2 - dx * (raio + 2) / d, 1), round(y2 - dy * (raio + 2) / d, 1))


def suporte():
    f = Figura(860, 440, "Árvore de atendimento com três perguntas e quatro soluções")
    larg, alt = 230, 56
    # centro x, topo y, linhas do texto, é solução?
    nos = {
        "ligado": (300, 24, ["O modem", "está ligado?"], False),
        "ligue": (140, 134, ["Ligue o modem", "na tomada"], True),
        "wifi": (460, 134, ["O Wi-Fi aparece", "no celular?"], False),
        "modem": (300, 244, ["Reinicie", "o modem"], True),
        "outro": (620, 244, ["Outro aparelho", "navega?"], False),
        "tecnico": (460, 354, ["Chame", "o técnico"], True),
        "celular": (725, 354, ["Reinicie", "o celular"], True),
    }
    for pai, nao, sim in (("ligado", "ligue", "wifi"), ("wifi", "modem", "outro"),
                          ("outro", "tecnico", "celular")):
        x, y = nos[pai][0], nos[pai][1] + alt
        for filho, rotulo, lado in ((nao, "não", -1), (sim, "sim", 1)):
            xf, yf = nos[filho][0], nos[filho][1]
            f.linha(x + 40 * lado, y, xf, yf - 2)
            meio = (x + 40 * lado + xf) / 2
            f.texto(meio + 20 * lado, (y + yf) / 2, rotulo, 14, SUAVE,
                    "end" if lado < 0 else "start")
    for x, y, linhas, solucao in nos.values():
        f.caixa(x - larg / 2, y, larg, alt, DESTAQUE if solucao else CELULA, raio=8)
        f.texto(x, y + 24, linhas[0], 15)
        f.texto(x, y + 43, linhas[1], 15)
    f.salvar("1-1-suporte.svg")


def vocabulario():
    f = Figura(860, 420, "Árvore com sete nós, de A a G, em quatro níveis, com altura 3")
    niveis = [56, 156, 256, 356]
    pos = {"A": (470, 0), "B": (330, 1), "C": (610, 1), "D": (250, 2),
           "E": (410, 2), "F": (690, 2), "G": (340, 3)}
    for k, y in enumerate(niveis):
        f.linha(120, y, 830, y, "#dccbd0", 1, seta=False, tracejado=True)
        f.texto(30, y + 5, f"nível {k}", 15, SUAVE, "start")
    centro = lambda n: (pos[n][0], niveis[pos[n][1]])
    for pai, filho in ("AB", "AC", "BD", "BE", "CF", "EG"):
        ligar_circulos(f, *centro(pai), *centro(filho))
    for n in pos:
        f.circulo(*centro(n), n, DESTAQUE if n in "DFG" else CELULA)
    f.texto(506, 44, "raiz", 14, SUAVE, "start")
    f.texto(206, 284, "folha", 14, SUAVE, "middle")
    f.texto(726, 284, "folha", 14, SUAVE, "start")
    f.texto(376, 384, "folha", 14, SUAVE, "start")
    f.salvar("1-1-vocabulario.svg")


def lista_e_arvore():
    f = Figura(860, 440, "O nó da lista tem uma referência; o nó da árvore tem duas")
    f.texto(30, 36, "Lista: cada nó tem um próximo", 15, ancora="start", negrito=True)
    for i, dado in enumerate("ABC"):
        x = 60 + 190 * i
        f.celula(x, 56, dado, largura=56)
        f.celula(x + 56, 56, largura=40)
        f.ponto(x + 76, 79)
        f.linha(x + 76, 79, x + 187, 79)
    f.texto(636, 84, "None", 15, SUAVE, "start")

    f.texto(30, 158, "Árvore binária: cada nó tem dois filhos possíveis", 15,
            ancora="start", negrito=True)

    def no(x, y, dado):
        """Nó com centro em x: esquerda, dado e direita."""
        f.celula(x - 68, y, largura=40)
        f.celula(x - 28, y, dado, largura=56)
        f.celula(x + 28, y, largura=40)
        f.ponto(x - 48, y + 23)
        f.ponto(x + 48, y + 23)

    def nada(x, y, lado):
        xp = x + 48 * lado
        f.linha(xp, y + 23, xp + 12 * lado, y + 76)
        f.texto(xp + 14 * lado, y + 94, "None", 15, SUAVE)

    a, b, c = (430, 186), (240, 306), (620, 306)
    no(*a, "A")
    no(*b, "B")
    no(*c, "C")
    f.linha(a[0] - 48, a[1] + 23, b[0], b[1] - 3)
    f.linha(a[0] + 48, a[1] + 23, c[0], c[1] - 3)
    for x, y in (b, c):
        nada(x, y, -1)
        nada(x, y, 1)
    f.texto(330, 205, "esquerda", 13, SUAVE, "end")
    f.texto(530, 205, "direita", 13, SUAVE, "start")
    f.salvar("1-1-lista-e-arvore.svg")


# A árvore de sete nós da seção 1.1, em posições relativas: coluna e nível.
ARVORE = {"A": (4, 0), "B": (1.6, 1), "C": (5.6, 1), "D": (0.4, 2),
          "E": (2.8, 2), "F": (6.8, 2), "G": (1.8, 3)}
LIGACOES = ("AB", "AC", "BD", "BE", "CF", "EG")


def passeio():
    f = Figura(860, 500, "O passeio em volta da árvore passa três vezes por nó")
    centro = {n: (100 + 94 * c, 74 + 112 * k) for n, (c, k) in ARVORE.items()}
    raio = 24
    # O contorno é a silhueta engrossada da árvore: um traço largo e, por
    # cima, outro um pouco mais estreito, da cor do fundo.
    for cor, sobra in ((SUAVE, 1.5), (FUNDO, 0)):
        for pai, filho in LIGACOES:
            f.linha(*centro[pai], *centro[filho], cor, 2 * (15 + sobra), seta=False)
        for x, y in centro.values():
            f.partes.append(f'<circle cx="{x}" cy="{y}" r="{raio + 13 + sobra}" fill="{cor}"/>')
    for pai, filho in LIGACOES:
        ligar_circulos(f, *centro[pai], *centro[filho])
    for n, (x, y) in centro.items():
        f.circulo(x, y, n)
        for numero, dx, dy in ((1, -38.5, 0), (2, 0, 38.5), (3, 38.5, 0)):
            marca(f, x + dx, y + dy, numero)
    x, y = centro["A"]
    f.linha(x - 130, y - 40, x - 54, y - 6)
    f.texto(x - 136, y - 40, "começo", 14, SUAVE, "end")
    f.linha(x + 54, y - 6, x + 130, y - 40)
    f.texto(x + 136, y - 36, "fim", 14, SUAVE, "start")
    for i, legenda in enumerate(("antes da esquerda", "entre a esquerda e a direita", "depois da direita")):
        marca(f, 440, 404 + 32 * i, i + 1)
        f.texto(460, 409 + 32 * i, legenda, 15, ancora="start")
    f.salvar("1-2-passeio.svg")


def marca(f, x, y, numero):
    """Número da passagem pelo nó, com uma cor para cada um."""
    fundo, tinta = {1: (VINHO, "#ffffff"), 2: (DESTAQUE, TINTA), 3: ("#1f6f5c", "#ffffff")}[numero]
    f.partes.append(f'<circle cx="{x}" cy="{y}" r="10.5" fill="{fundo}"/>')
    f.texto(x, y + 4.8, numero, 14, tinta, negrito=True)


def ordens():
    f = Figura(860, 640, "A mesma árvore com a ordem de visita em quatro percursos")
    casos = [("Pré-ordem", "ABDEGCF"), ("Em ordem", "DBGEACF"),
             ("Pós-ordem", "DGEBFCA"), ("Por nível", "ABCDEFG")]
    for i, (titulo, ordem) in enumerate(casos):
        x0, y0 = 30 + 430 * (i % 2), 320 * (i // 2)
        f.texto(x0, y0 + 34, titulo, 16, ancora="start", negrito=True)
        centro = {n: (x0 + 14 + 51 * c, y0 + 60 + 64 * k) for n, (c, k) in ARVORE.items()}
        for pai, filho in LIGACOES:
            ligar_circulos(f, *centro[pai], *centro[filho], 18)
        for n, (x, y) in centro.items():
            f.circulo(x, y, n, raio=18)
            f.partes.append(f'<circle cx="{x}" cy="{y + 28}" r="11" fill="{DESTAQUE}"/>')
            f.texto(x, y + 33, ordem.index(n) + 1, 14, negrito=True)
        f.texto(x0 + 190, y0 + 303, "  ".join(ordem), 16, SUAVE)
    f.linha(415, 20, 415, 620, "#dccbd0", 1, seta=False)
    f.linha(20, 316, 840, 316, "#dccbd0", 1, seta=False)
    f.salvar("1-2-ordens.svg")


def valor(f, x, y, numero):
    """Valor devolvido pela chamada de um nó."""
    f.partes.append(f'<rect x="{x - 15}" y="{y - 13}" width="30" height="26" rx="8" fill="{DESTAQUE}"/>')
    f.texto(x, y + 5.8, numero, 16, negrito=True)


def alturas():
    f = Figura(860, 480, "A altura de cada nó, calculada das folhas para a raiz")
    alturas = {"A": 3, "B": 2, "C": 1, "D": 0, "E": 1, "F": 0, "G": 0}
    centro = {n: (90 + 98 * c, 56 + 106 * k) for n, (c, k) in ARVORE.items()}
    filhos = {n: [] for n in ARVORE}
    for pai, filho in LIGACOES:
        filhos[pai].append(1 if ARVORE[filho][0] > ARVORE[pai][0] else -1)
        ligar_circulos(f, *centro[pai], *centro[filho])
    for n, (x, y) in centro.items():
        for lado in (-1, 1):
            if lado not in filhos[n]:
                f.linha(x + 10 * lado, y + 22, x + 22 * lado, y + 46, SUAVE, 1.5, seta=False, tracejado=True)
                f.texto(x + 26 * lado, y + 63, "−1", 14, SUAVE)
        f.circulo(x, y, n)
        # O valor fica do lado oposto ao da seta que chega do pai.
        lado = -1 if n in "BDG" else 1
        valor(f, x + 42 * lado, y - 8, alturas[n])
    valor(f, 480, 418, "k")
    f.texto(506, 423, "altura do nó", 15, ancora="start")
    f.texto(480, 453, "−1", 14, SUAVE)
    f.texto(506, 453, "altura da árvore vazia", 15, ancora="start")
    f.salvar("1-3-alturas.svg")


def expressao():
    f = Figura(860, 420, "A árvore da expressão 2 * (30 - 5) + 12, com o valor de cada operação")
    centro = {"+": (500, 56), "*": (330, 156), "12": (670, 156), "2": (220, 256),
              "-": (440, 256), "30": (340, 356), "5": (540, 356)}
    for pai, filho in (("+", "*"), ("+", "12"), ("*", "2"), ("*", "-"), ("-", "30"), ("-", "5")):
        ligar_circulos(f, *centro[pai], *centro[filho])
    for n, (x, y) in centro.items():
        f.circulo(x, y, n, CELULA if n in "+*-" else DESTAQUE)
    for n, conta, lado in (("+", "50 + 12 = 62", 1), ("*", "2 * 25 = 50", -1), ("-", "30 - 5 = 25", 1)):
        x, y = centro[n]
        f.texto(x + 38 * lado, y + 1, conta, 16, SUAVE, "start" if lado > 0 else "end")
    f.salvar("1-3-expressao.svg")


# A árvore de busca da seção 2.1. A coluna segue a ordem crescente dos códigos.
BUSCA = {52: (5, 0), 31: (2, 1), 74: (7, 1), 17: (0, 2), 40: (4, 2),
         63: (6, 2), 88: (8, 2), 25: (1, 3), 36: (3, 3)}
LIGACOES_BUSCA = ((52, 31), (52, 74), (31, 17), (31, 40), (74, 63), (74, 88), (17, 25), (40, 36))


def regra():
    f = Figura(860, 440, "Árvore de busca com nove códigos: menores à esquerda e maiores à direita")
    centro = {n: (80 + 87 * c, 62 + 98 * k) for n, (c, k) in BUSCA.items()}
    for x, largura, legenda in ((36, 436, "todos menores que 52"), (558, 266, "todos maiores que 52")):
        f.caixa(x, 118, largura, 278, VAZIA, raio=14, tracejado=True)
        f.texto(x + largura / 2, 422, legenda, 15, SUAVE)
    for pai, filho in LIGACOES_BUSCA:
        ligar_circulos(f, *centro[pai], *centro[filho])
    for n, (x, y) in centro.items():
        f.circulo(x, y, n, DESTAQUE if n == 52 else CELULA)
    f.salvar("2-1-regra.svg")


def fora_da_regra():
    f = Figura(860, 370, "Uma árvore que parece de busca, mas tem o 60 à esquerda do 52")
    centro = {52: (430, 56), 31: (280, 156), 74: (580, 156), 17: (180, 256), 40: (380, 256), 60: (470, 326)}
    for pai, filho in ((52, 31), (52, 74), (31, 17), (31, 40), (40, 60)):
        ligar_circulos(f, *centro[pai], *centro[filho])
    for n, (x, y) in centro.items():
        f.circulo(x, y, n, DESTAQUE if n in (52, 60) else CELULA)
    f.texto(508, 322, "60 > 40: certo para o pai", 15, SUAVE, "start")
    f.texto(508, 344, "60 > 52: do lado errado da raiz", 15, ancora="start", negrito=True)
    f.salvar("2-1-fora-da-regra.svg")


def insercao():
    f = Figura(860, 440, "A inserção do 45: a descida passa por 52, 31 e 40 e pendura o nó à direita do 40")
    centro = {n: (80 + 87 * c, 62 + 98 * k) for n, (c, k) in BUSCA.items()}
    novo = (centro[40][0] + 60, centro[36][1])
    for pai, filho in LIGACOES_BUSCA:
        ligar_circulos(f, *centro[pai], *centro[filho])
    x, y = centro[40]
    f.linha(x + 14, y + 21, novo[0] - 11, novo[1] - 24, tracejado=True)
    for n, (x, y) in centro.items():
        f.circulo(x, y, n, DESTAQUE if n in (52, 31, 40) else CELULA)
    f.partes.append(f'<circle cx="{novo[0]}" cy="{novo[1]}" r="24" fill="{VAZIA}" '
                    f'stroke="{VINHO}" stroke-width="2.5"/>')
    f.texto(novo[0], novo[1] + 6.5, 45, 18, negrito=True)
    for n, conta, lado in ((52, "45 < 52", 1), (31, "45 > 31", -1), (40, "45 > 40", 1)):
        x, y = centro[n]
        f.texto(x + 34 * lado, y - 12, conta, 15, SUAVE, "start" if lado > 0 else "end")
    f.texto(novo[0], 408, "nó novo", 15, SUAVE)
    f.salvar("2-1-insercao.svg")


def painel_busca(f, x0, titulo, posicoes, ligacoes, cores=None):
    """Uma das duas árvores de uma figura de antes e depois. Devolve os centros."""
    f.texto(x0, 34, titulo, 16, ancora="start", negrito=True)
    centro = {n: (x0 + 20 + 45 * c, 78 + 78 * k) for n, (c, k) in posicoes.items()}
    for pai, filho in ligacoes:
        ligar_circulos(f, *centro[pai], *centro[filho], 18)
    for n, (x, y) in centro.items():
        f.circulo(x, y, n, (cores or {}).get(n, CELULA), raio=18)
    return centro


def fantasma(f, x, y, conteudo):
    """Nó que sai da árvore."""
    f.partes.append(f'<circle cx="{x}" cy="{y}" r="18" fill="{VAZIA}" stroke="{SUAVE}" '
                    'stroke-width="1.5" stroke-dasharray="4 4"/>')
    f.texto(x, y + 6.5, conteudo, 18, SUAVE)


def remover_um_filho():
    f = Figura(860, 390, "Remoção do 17: o filho dele, 25, passa a ser o filho esquerdo do 31")
    f.linha(430, 20, 430, 370, "#dccbd0", 1, seta=False)
    resto = {n: p for n, p in BUSCA.items() if n != 17}
    ligacoes = [par for par in LIGACOES_BUSCA if 17 not in par]
    c = painel_busca(f, 24, "Antes", resto, ligacoes, {25: DESTAQUE})
    x, y = 44, 78 + 78 * 2
    f.linha(x + 7, y + 17, c[25][0] - 9, c[25][1] - 18, SUAVE, 1.5, seta=False, tracejado=True)
    f.linha(c[31][0] - 14, c[31][1] + 12, x + 13, y - 13, SUAVE, 1.5, seta=False, tracejado=True)
    fantasma(f, x, y, 17)
    f.linha(c[31][0] - 7, c[31][1] + 18, c[25][0] + 5, c[25][1] - 20, espessura=3)
    f.texto(24, 370, "o 31 passa a apontar para o 25", 14, SUAVE, "start")
    painel_busca(f, 454, "Depois", {**resto, 25: (1, 2)}, [*ligacoes, (31, 25)], {25: DESTAQUE})
    f.texto(454, 370, "o 25 subiu um nível", 14, SUAVE, "start")
    f.salvar("2-2-um-filho.svg")


def remover_dois_filhos():
    f = Figura(860, 390, "Remoção do 31: o sucessor, 36, ocupa o lugar dele")
    f.linha(430, 20, 430, 370, "#dccbd0", 1, seta=False)
    c = painel_busca(f, 24, "Antes", BUSCA, LIGACOES_BUSCA, {31: VAZIA, 36: DESTAQUE})
    (x1, y1), (x2, y2) = c[36], c[31]
    f.linha(x1 - 6, y1 - 18, x2 + 8, y2 + 19, espessura=2.5, tracejado=True)
    f.texto(24, 370, "36: o menor da subárvore direita", 14, SUAVE, "start")
    depois = {n: p for n, p in BUSCA.items() if n != 31}
    depois[36] = BUSCA[31]
    painel_busca(f, 454, "Depois", depois,
                 [(52, 36), (52, 74), (36, 17), (36, 40), (74, 63), (74, 88), (17, 25)], {36: DESTAQUE})
    f.texto(454, 370, "17 e 25 à esquerda, 40 à direita", 14, SUAVE, "start")
    f.salvar("2-2-dois-filhos.svg")


def tres_ordens():
    f = Figura(860, 520, "Os mesmos sete códigos em três ordens de chegada: alturas 2, 6 e 6")
    codigos = [17, 31, 40, 52, 63, 74, 88]
    ordens = (("Meio primeiro", [52, 31, 74, 17, 40, 63, 88]), ("Crescente", codigos),
              ("Pelos extremos", [17, 88, 31, 74, 40, 63, 52]))
    for painel, (titulo, chegada) in enumerate(ordens):
        x0 = 24 + 286 * painel
        if painel:
            f.linha(x0 - 22, 20, x0 - 22, 500, "#dccbd0", 1, seta=False)
        f.texto(x0, 34, titulo, 16, ancora="start", negrito=True)
        f.texto(x0, 58, ", ".join(map(str, chegada)), 13, SUAVE, "start")
        filhos, nivel = {}, {chegada[0]: 0}
        for novo in chegada[1:]:
            atual = chegada[0]
            while (atual, novo > atual) in filhos:
                atual = filhos[atual, novo > atual]
            filhos[atual, novo > atual] = novo
            nivel[novo] = nivel[atual] + 1
        centro = {n: (x0 + 17 + 35 * codigos.index(n), 96 + 60 * nivel[n]) for n in codigos}
        for (pai, _), filho in filhos.items():
            ligar_circulos(f, *centro[pai], *centro[filho], 16)
        for n, (x, y) in centro.items():
            f.circulo(x, y, n, DESTAQUE if n == chegada[0] else CELULA, raio=16)
        f.texto(x0, 498, f"altura {max(nivel.values())}", 15, ancora="start", negrito=True)
    f.salvar("2-3-tres-ordens.svg")


def do_meio():
    f = Figura(860, 400, "O array ordenado de sete códigos e a árvore com o meio de cada trecho na raiz")
    codigos = [17, 31, 40, 52, 63, 74, 88]
    nivel = {52: 0, 31: 1, 74: 1, 17: 2, 40: 2, 63: 2, 88: 2}
    centro = {n: (130 + 100 * k, 176 + 84 * nivel[n]) for k, n in enumerate(codigos)}
    for k, n in enumerate(codigos):
        x, y = centro[n]
        f.celula(x - 50, 40, n, 100, 46, DESTAQUE if n == 52 else CELULA)
        f.texto(x, 28, k, 13, SUAVE)
        f.linha(x, 86, x, y - 24, "#dccbd0", 1.5, seta=False, tracejado=True)
    for pai, filho in ((52, 31), (52, 74), (31, 17), (31, 40), (74, 63), (74, 88)):
        ligar_circulos(f, *centro[pai], *centro[filho])
    for n, (x, y) in centro.items():
        f.circulo(x, y, n, DESTAQUE if n == 52 else CELULA)
    f.salvar("2-3-do-meio.svg")


def sinal(numero):
    """Fator de balanceamento como texto: −1, 0, +1."""
    return f"−{-numero}" if numero < 0 else f"+{numero}" if numero else "0"


def arvore_avl(f, x0, y0, modelo, passo_x=44, passo_y=78, raio=18, cores=None, colunas=None,
               alturas=None):
    """Desenha (dado, esquerda, direita) com o fator ao lado de cada nó. Devolve os centros.

    A coluna de um nó é a posição dele no percurso em ordem. `colunas` traz a lista
    completa de dados, para o mesmo dado ficar na mesma coluna em desenhos vizinhos. Com `alturas`, o
    desenho traz a altura no lugar do fator: é o conjunto dos nós que mudaram, em negrito.
    """
    centro, fatores, ligacoes, altura = {}, {}, [], {}

    def em_ordem(no):
        return [] if no is None else [*em_ordem(no[1]), no[0], *em_ordem(no[2])]

    colunas = colunas or em_ordem(modelo)

    def percorrer(no, nivel):
        """Registra a subárvore e devolve a altura dela."""
        if no is None:
            return -1
        dado, esquerda, direita = no
        centro[dado] = (x0 + raio + passo_x * colunas.index(dado), y0 + passo_y * nivel)
        ligacoes.extend((dado, filho[0]) for filho in (esquerda, direita) if filho)
        lados = percorrer(esquerda, nivel + 1), percorrer(direita, nivel + 1)
        fatores[dado] = lados[1] - lados[0]
        altura[dado] = 1 + max(lados)
        return altura[dado]

    percorrer(modelo, 0)
    for pai, filho in ligacoes:
        ligar_circulos(f, *centro[pai], *centro[filho], raio)
    pai_de = {filho: pai for pai, filho in ligacoes}
    for dado, (x, y) in centro.items():
        fator = fatores[dado]
        f.circulo(x, y, dado, (cores or {}).get(dado, CELULA), raio)
        # O fator se afasta da seta que chega do pai.
        x += 0 if dado not in pai_de else 12 if dado > pai_de[dado] else -12
        if alturas is not None:
            mudou = dado in alturas
            f.texto(x, y - raio - 8, altura[dado], 16 if mudou else 14, VINHO if mudou else SUAVE,
                    negrito=mudou)
        elif abs(fator) > 1:
            f.texto(x, y - raio - 8, sinal(fator), 16, VINHO, negrito=True)
        else:
            f.texto(x, y - raio - 8, sinal(fator), 14, SUAVE)
    return centro


def folha(dado):
    return (dado, None, None)


def fatores():
    f = Figura(860, 400, "Duas árvores com o fator de cada nó: a primeira é AVL, e a segunda não é")
    f.linha(430, 20, 430, 380, "#dccbd0", 1, seta=False)
    f.texto(24, 34, "É AVL", 16, ancora="start", negrito=True)
    arvore_avl(f, 24, 90, (52, (31, (17, None, folha(25)), (40, folha(36), None)), (74, folha(63), folha(88))))
    f.texto(454, 34, "Não é AVL", 16, ancora="start", negrito=True)
    arvore_avl(f, 454, 90, (52, (31, (17, folha(8), None), None), (74, None, (88, None, folha(95)))),
               passo_x=56, cores={31: DESTAQUE, 74: DESTAQUE})
    f.texto(24, 384, "todos os fatores são −1, 0 ou +1", 14, SUAVE, "start")
    f.texto(454, 384, "a raiz tem 0, mas dois nós não servem", 14, SUAVE, "start")
    f.salvar("3-1-fatores.svg")


def rotacao_simples():
    f = Figura(860, 400, "Rotação à direita no 52: o 31 sobe, o 52 desce e o 40 troca de pai")
    f.linha(430, 20, 430, 380, "#dccbd0", 1, seta=False)
    cores = {52: DESTAQUE, 31: DESTAQUE, 40: VAZIA}
    f.texto(24, 34, "Antes", 16, ancora="start", negrito=True)
    arvore_avl(f, 24, 90, (52, (31, (17, None, folha(25)), folha(40)), folha(74)), 64, cores=cores)
    f.texto(454, 34, "Depois", 16, ancora="start", negrito=True)
    arvore_avl(f, 454, 90, (31, (17, None, folha(25)), (52, folha(40), folha(74))), 64, cores=cores)
    f.texto(24, 384, "o 40 está entre o 31 e o 52", 14, SUAVE, "start")
    f.texto(454, 384, "o 40 continua entre o 31 e o 52", 14, SUAVE, "start")
    f.salvar("3-1-simples.svg")


def rotacao_dupla():
    f = Figura(860, 400, "Rotação dupla: à esquerda no 31 e à direita no 52; o 40 vira a raiz")
    cores = {52: DESTAQUE, 31: DESTAQUE, 40: DESTAQUE}
    colunas = [17, 31, 36, 40, 52, 74]
    paineis = (
        ("Com o 36", "o caminho faz uma curva", (52, (31, folha(17), (40, folha(36), None)), folha(74))),
        ("À esquerda, no 31", "52, 40 e 31 alinhados", (52, (40, (31, folha(17), folha(36)), None), folha(74))),
        ("À direita, no 52", "o 40 é a nova raiz", (40, (31, folha(17), folha(36)), (52, None, folha(74)))),
    )
    for k, (titulo, legenda, modelo) in enumerate(paineis):
        x0 = 24 + 286 * k
        if k:
            f.linha(x0 - 18, 20, x0 - 18, 380, "#dccbd0", 1, seta=False)
        f.texto(x0, 34, titulo, 16, ancora="start", negrito=True)
        arvore_avl(f, x0, 90, modelo, 43, cores=cores, colunas=colunas)
        f.texto(x0, 384, legenda, 14, SUAVE, "start")
    f.salvar("3-1-dupla.svg")


def quatro_casos():
    f = Figura(860, 560, "Os quatro casos com três nós levam à mesma árvore, com o 31 na raiz")
    casos = (
        ("Esquerda-esquerda", "simples, à direita", (40, (31, folha(17), None), None)),
        ("Esquerda-direita", "dupla", (40, (17, None, folha(31)), None)),
        ("Direita-esquerda", "dupla", (17, None, (40, folha(31), None))),
        ("Direita-direita", "simples, à esquerda", (17, None, (31, None, folha(40)))),
    )
    for k, (titulo, rotacao, modelo) in enumerate(casos):
        x0 = 20 + 210 * k
        meio = x0 + 95
        f.texto(meio, 34, titulo, 15, negrito=True)
        arvore_avl(f, x0 + 29, 92, modelo, 48, 70, cores={31: DESTAQUE})
        f.texto(meio, 284, rotacao, 14, SUAVE)
        f.linha(meio, 300, 430 + (k - 1.5) * 62, 384)
    arvore_avl(f, 430 - 78, 426, (31, folha(17), folha(40)), 60, 80, cores={31: DESTAQUE})
    f.salvar("3-1-quatro-casos.svg")


def alturas_guardadas():
    f = Figura(860, 400, "A altura de cada nó antes da inserção do 25, na volta das chamadas e depois da rotação")
    colunas = [17, 25, 31, 40, 52, 74]
    inicial = (52, (31, folha(17), folha(40)), folha(74))
    com_25 = (52, (31, (17, None, folha(25)), folha(40)), folha(74))
    corrigida = (31, (17, None, folha(25)), (52, folha(40), folha(74)))
    paineis = (
        ("Antes", "alturas guardadas", inicial, ()),
        ("Na volta", "só o caminho muda", com_25, (25, 17, 31, 52)),
        ("Depois da rotação", "mudam o 52 e o 31", corrigida, (52, 31)),
    )
    for k, (titulo, legenda, modelo, mudaram) in enumerate(paineis):
        x0 = 24 + 286 * k
        if k:
            f.linha(x0 - 18, 20, x0 - 18, 380, "#dccbd0", 1, seta=False)
        f.texto(x0, 34, titulo, 16, ancora="start", negrito=True)
        arvore_avl(f, x0, 90, modelo, 43, cores=dict.fromkeys(mudaram, DESTAQUE), colunas=colunas,
                   alturas=mudaram)
        f.texto(x0, 384, legenda, 14, SUAVE, "start")
    f.salvar("3-2-alturas.svg")


def cascata():
    f = Figura(860, 860, "A remoção do 12 em uma árvore AVL magra, com duas correções")
    esquerda = (5, (3, (2, folha(1), None), folha(4)), (7, folha(6), None))
    corrigido = (10, folha(9), folha(11))
    paineis = (
        ("Antes", "o 12 vai sair", (8, esquerda, (11, (10, folha(9), None), folha(12))), {12: VAZIA}),
        ("Sem o 12", "o 11 chega a −2", (8, esquerda, (11, (10, folha(9), None), None)), {11: DESTAQUE}),
        ("À direita, no 11", "agora o 8 chega a −2", (8, esquerda, corrigido), {8: DESTAQUE}),
        ("À direita, no 8", "o 5 é a nova raiz", (5, esquerda[1], (8, esquerda[2], corrigido)), {}),
    )
    f.linha(430, 20, 430, 840, "#dccbd0", 1, seta=False)
    f.linha(20, 430, 840, 430, "#dccbd0", 1, seta=False)
    for k, (titulo, legenda, modelo, cores) in enumerate(paineis):
        x0, y0 = 20 + 430 * (k % 2), 430 * (k // 2)
        f.texto(x0, y0 + 34, titulo, 16, ancora="start", negrito=True)
        arvore_avl(f, x0, y0 + 86, modelo, 33, 72, 16, cores, list(range(1, 13)))
        f.texto(x0, y0 + 410, legenda, 14, SUAVE, "start")
    f.salvar("3-2-cascata.svg")


PRETO, VERMELHO = "#1d1a1b", "#f4a3a3"  # o contraste vale também em tons de cinza


def preto(dado, esquerda=None, direita=None):
    return (dado, esquerda, direita, False)


def vermelho(dado, esquerda=None, direita=None):
    return (dado, esquerda, direita, True)


def arvore_rn(f, x0, y0, modelo, passo_x=44, passo_y=74, raio=18, colunas=None, papeis=None):
    """Desenha uma rubro-negra. `papeis` liga um dado ao texto que vai em cima dele."""
    def em_ordem(no):
        return [] if no is None else [*em_ordem(no[1]), no[0], *em_ordem(no[2])]

    colunas = colunas or em_ordem(modelo)

    def desenhar(no, nivel, pai):
        dado, esquerda, direita, rubro = no
        x, y = x0 + raio + passo_x * colunas.index(dado), y0 + passo_y * nivel
        if pai:
            ligar_circulos(f, *pai[1:], x, y, raio)
        for filho in (esquerda, direita):
            if filho:
                desenhar(filho, nivel + 1, (dado, x, y))
        f.partes.append(f'<circle cx="{x}" cy="{y}" r="{raio}" fill="{VERMELHO if rubro else PRETO}" '
                        f'stroke="{"#b3262e" if rubro else PRETO}" stroke-width="2"/>')
        f.texto(x, y + 6, dado, 17, TINTA if rubro else "#ffffff", negrito=True)
        if papeis and dado in papeis:
            # O texto se afasta da seta que chega do pai.
            desvio = 0 if not pai else 12 if dado > pai[0] else -12
            f.texto(x + desvio, y - raio - 8, papeis[dado], 14, SUAVE)

    desenhar(modelo, 0, None)


def regras_de_cor():
    f = Figura(860, 400, "Duas árvores rubro-negras: a segunda não seria aceita como AVL")
    f.linha(430, 20, 430, 380, "#dccbd0", 1, seta=False)
    f.texto(24, 34, "Também é AVL", 16, ancora="start", negrito=True)
    arvore_rn(f, 24, 80, preto(52, vermelho(31, preto(17, None, vermelho(25)), preto(40, vermelho(36))),
                               preto(74, vermelho(63), vermelho(88))))
    f.texto(454, 34, "Não é AVL", 16, ancora="start", negrito=True)
    arvore_rn(f, 454, 80, preto(31, preto(17), vermelho(74, preto(52, None, vermelho(63)), preto(88))), 64)
    f.texto(24, 384, "2 pretos em todo caminho", 14, SUAVE, "start")
    f.texto(454, 384, "2 pretos em todo caminho", 14, SUAVE, "start")
    f.salvar("3-3-regras.svg")


def cor_do_tio():
    f = Figura(860, 780, "As duas correções: recolorir, se o tio é vermelho, e girar, se o tio é preto")
    f.linha(430, 20, 430, 760, "#dccbd0", 1, seta=False)
    f.linha(20, 390, 840, 390, "#dccbd0", 1, seta=False)
    lado = preto(74, vermelho(63), vermelho(88))
    paineis = (
        ("Tio vermelho", "chega o 25", preto(52, preto(31, vermelho(17, None, vermelho(25)), vermelho(40)), lado),
         {25: "nó", 17: "pai", 31: "avô", 40: "tio"}, 44),
        ("Recolorir", "só as cores mudaram", preto(52, vermelho(31, preto(17, None, vermelho(25)), preto(40)), lado),
         {}, 44),
        ("Tio preto (lugar vazio)", "chega o 88", preto(31, preto(17), preto(52, None, vermelho(74, None, vermelho(88)))),
         {88: "nó", 74: "pai", 52: "avô"}, 64),
        ("Girar", "o do meio subiu e ficou preto", preto(31, preto(17), preto(74, vermelho(52), vermelho(88))), {}, 64),
    )
    for k, (titulo, legenda, modelo, papeis, passo) in enumerate(paineis):
        x0, y0 = 24 + 430 * (k % 2), 390 * (k // 2)
        f.texto(x0, y0 + 34, titulo, 16, ancora="start", negrito=True)
        arvore_rn(f, x0, y0 + 90, modelo, passo, papeis=papeis)
        f.texto(x0, y0 + 372, legenda, 14, SUAVE, "start")
    f.salvar("3-3-tio.svg")


def cascata_de_cores():
    f = Figura(860, 860, "A inserção do 95: recolorir empurra o problema para cima, e uma rotação termina")
    f.linha(430, 20, 430, 840, "#dccbd0", 1, seta=False)
    f.linha(20, 430, 840, 430, "#dccbd0", 1, seta=False)
    paineis = (
        ("Antes", "sete códigos em ordem crescente",
         preto(31, preto(17), vermelho(52, preto(40), preto(74, vermelho(63), vermelho(88)))), {}),
        ("Chega o 95", "tio vermelho: recolorir",
         preto(31, preto(17), vermelho(52, preto(40), preto(74, vermelho(63), vermelho(88, None, vermelho(95))))),
         {95: "nó", 88: "pai", 74: "avô", 63: "tio"}),
        ("Recolorido", "o nó é o 74; tio preto: girar",
         preto(31, preto(17), vermelho(52, preto(40), vermelho(74, preto(63), preto(88, None, vermelho(95))))),
         {74: "nó", 52: "pai", 31: "avô", 17: "tio"}),
        ("À esquerda, no 31", "o 52 é a nova raiz",
         preto(52, vermelho(31, preto(17), preto(40)), vermelho(74, preto(63), preto(88, None, vermelho(95)))), {}),
    )
    for k, (titulo, legenda, modelo, papeis) in enumerate(paineis):
        x0, y0 = 24 + 430 * (k % 2), 430 * (k // 2)
        f.texto(x0, y0 + 34, titulo, 16, ancora="start", negrito=True)
        arvore_rn(f, x0, y0 + 84, modelo, 49, 68, colunas=[17, 31, 40, 52, 63, 74, 88, 95], papeis=papeis)
        f.texto(x0, y0 + 410, legenda, 14, SUAVE, "start")
    f.salvar("3-3-cascata.svg")


CELULA_B, NIVEL_B = 36, 84  # largura de um código e distância entre os níveis


def arvore_b(f, x0, y0, modelo, vao=26, cores=None, legendas=None):
    """Desenha uma árvore B, dada como (códigos, filhos). As folhas ficam lado a lado.

    `cores` liga um código ao fundo da sua célula, e `legendas`, o primeiro código
    de um nó ao texto que vai embaixo dele. Devolve a largura do desenho.
    """
    cores, legendas = cores or {}, legendas or {}
    livre = x0

    def desenhar(no, nivel):
        """Desenha o nó e devolve o centro dele."""
        nonlocal livre
        dados, filhos = no
        largura, y = CELULA_B * len(dados), y0 + NIVEL_B * nivel
        if filhos:
            centros = [desenhar(filho, nivel + 1) for filho in filhos]
            x = (centros[0] + centros[-1] - largura) / 2
            for k, centro in enumerate(centros):
                f.linha(x + CELULA_B * k, y + 34, centro, y + NIVEL_B - 3)
        else:
            x = livre
            livre += largura + vao
        for k, dado in enumerate(dados):
            f.celula(x + CELULA_B * k, y, dado, CELULA_B, 34, cores.get(dado, CELULA), 17)
        if dados[0] in legendas:
            f.texto(x + largura / 2, y + 56, legendas[dados[0]], 14, SUAVE)
        return x + largura / 2

    desenhar(modelo, 0)
    return livre - vao - x0


def folhas_b(*listas):
    return [(list(dados), ()) for dados in listas]


FOLHAS_INDICE = ((5, 12), (20, 25, 31), (40, 45), (56, 60, 63, 68), (80, 88))


def regras_da_b():
    f = Figura(860, 220, "Uma árvore B com quatro códigos na raiz e cinco folhas")
    arvore_b(f, 90, 40, ([17, 36, 52, 74], folhas_b(*FOLHAS_INDICE)), 46,
             legendas={5: "< 17", 20: "17 a 36", 40: "36 a 52", 56: "52 a 74", 80: "> 74"})
    f.salvar("3-4-regras.svg")


def paineis_b(nome, descricao, paineis, x0, vao):
    """Uma árvore por linha, com o título e a legenda à esquerda."""
    altura = sum(NIVEL_B * niveis + 50 for *_, niveis in paineis)
    f = Figura(860, altura, descricao)
    y = 0
    for titulo, legenda, modelo, cores, niveis in paineis:
        if y:
            f.linha(20, y, 840, y, "#dccbd0", 1, seta=False)
        f.texto(24, y + 34, titulo, 16, ancora="start", negrito=True)
        f.texto(24, y + 56, legenda, 14, SUAVE, "start")
        arvore_b(f, x0, y + 40, modelo, vao, cores)
        y += NIVEL_B * niveis + 50
    f.salvar(nome)


def divisao_de_no():
    esquerda = (17, 25, 31, 36)
    paineis_b("3-4-divisao.svg", "A inserção do 95 divide a folha cheia, e o 74 sobe para a raiz", (
        ("Antes", "as duas folhas estão cheias", ([40], folhas_b(esquerda, (52, 63, 74, 88))), {}, 2),
        ("Chega o 95", "a folha tem 5 códigos", ([40], folhas_b(esquerda, (52, 63, 74, 88, 95))),
         {74: DESTAQUE}, 2),
        ("O 74 sobe", "a folha virou duas", ([40, 74], folhas_b(esquerda, (52, 63), (88, 95))),
         {74: DESTAQUE}, 2),
    ), 330, 40)


def cascata_de_divisoes():
    f1, f2, f3, _, f5 = FOLHAS_INDICE
    paineis_b("3-4-cascata.svg", "A inserção do 65 divide a folha e depois a raiz", (
        ("Chega o 65", "folha com 5", ([17, 36, 52, 74], folhas_b(f1, f2, f3, (56, 60, 63, 65, 68), f5)),
         {63: DESTAQUE}, 2),
        ("O 63 sobe", "raiz com 5", ([17, 36, 52, 63, 74], folhas_b(f1, f2, f3, (56, 60), (65, 68), f5)),
         {52: DESTAQUE}, 2),
        ("O 52 sobe", "nova raiz", ([52], [([17, 36], folhas_b(f1, f2, f3)),
                                           ([63, 74], folhas_b((56, 60), (65, 68), f5))]),
         {52: DESTAQUE}, 3),
    ), 180, 26)


# O heap da seção 4.1: os nove dados do capítulo 2, inseridos na ordem de chegada.
HEAP = [17, 25, 63, 31, 40, 74, 88, 52, 36]


def arvore_heap(f, x0, y0, dados, passo_x, passo_y, raio, cores=None, lugares=None, indices=False):
    """Desenha a árvore de um array. `lugares` reserva colunas para mais nós, e desenhos
    vizinhos ficam com os nós nas mesmas posições. `indices` põe o índice ao lado de cada nó."""
    lugares = lugares or len(dados)
    ordem = []

    def em_ordem(i):
        if i < lugares:
            em_ordem(2 * i + 1)
            ordem.append(i)
            em_ordem(2 * i + 2)

    em_ordem(0)
    centro = {i: (x0 + raio + passo_x * ordem.index(i), y0 + passo_y * ((i + 1).bit_length() - 1))
              for i in range(len(dados))}
    for i in range(1, len(dados)):
        ligar_circulos(f, *centro[(i - 1) // 2], *centro[i], raio)
    for i, (x, y) in centro.items():
        f.partes.append(f'<circle cx="{x}" cy="{y}" r="{raio}" fill="{(cores or {}).get(i, CELULA)}" '
                        f'stroke="{TINTA}" stroke-width="1.5"/>')
        f.texto(x, y + raio * 0.3, dados[i], 18 if raio > 20 else 15)
        if not indices:
            continue
        # O índice se afasta da seta que chega do pai.
        lado = -1 if i % 2 else 1
        f.texto(x + (raio + 1) * lado, y - raio * 0.6, i, 13, SUAVE, "end" if lado < 0 else "start")


def array_heap(f, x0, y0, dados, largura, altura, tamanho, cores=None):
    """Desenha o array, com o índice acima de cada célula."""
    for i, dado in enumerate(dados):
        f.celula(x0 + largura * i, y0, dado, largura, altura, (cores or {}).get(i, CELULA), tamanho)
        f.texto(x0 + largura * (i + 0.5), y0 - 7, i, 13, SUAVE)


def heap_no_array():
    f = Figura(860, 470, "O mesmo heap como árvore e como array de nove posições")
    # O nó do índice 1, os filhos dele e o pai têm as mesmas cores nos dois desenhos.
    cores = {1: DESTAQUE, 3: "#cfe8df", 4: "#cfe8df", 0: "#dfbcc8"}
    arvore_heap(f, 66, 44, HEAP, 88, 92, 24, cores, indices=True)
    array_heap(f, 133, 396, HEAP, 66, 46, 18, cores)
    f.salvar("4-1-array.svg")


def paineis_heap(nome, descricao, paineis, lugares):
    """Três painéis lado a lado, cada um com título, legenda, árvore e array.
    Um painel pode trazer também o tamanho do heap, quando ele não ocupa o array inteiro."""
    f = Figura(860, 370, descricao)
    for k, (titulo, legenda, dados, cores, *tamanho) in enumerate(paineis):
        x0 = 22 + 286 * k
        if k:
            f.linha(x0 - 18, 20, x0 - 18, 350, "#dccbd0", 1, seta=False)
        f.texto(x0, 34, titulo, 16, ancora="start", negrito=True)
        f.texto(x0, 56, legenda, 13, SUAVE, "start")
        arvore_heap(f, x0, 92, dados[:tamanho[0]] if tamanho else dados, 24.5, 60, 14.5, cores, lugares)
        array_heap(f, x0, 322, dados, 25, 28, 13, cores)
    f.salvar(nome)


def subida_no_heap():
    paineis_heap("4-1-inserir.svg", "A inserção do 20: ele entra no fim e sobe dois níveis", (
        ("Chega o 20", "entra no fim, no índice 9", [*HEAP, 20], {9: DESTAQUE}),
        ("20 < 40", "troca com o pai", [17, 25, 63, 31, 20, 74, 88, 52, 36, 40], {4: DESTAQUE}),
        ("20 < 25", "troca com o pai e para", [17, 20, 63, 31, 25, 74, 88, 52, 36, 40], {1: DESTAQUE}),
    ), 10)


def descida_no_heap():
    paineis_heap("4-1-remover.svg", "A remoção do 17: o 36 vai para o topo e desce dois níveis", (
        ("Sai o 17", "o 36, último, vai para o topo", [36, 25, 63, 31, 40, 74, 88, 52], {0: DESTAQUE}),
        ("36 > 25", "troca com o menor filho", [25, 36, 63, 31, 40, 74, 88, 52], {1: DESTAQUE}),
        ("36 > 31", "troca com o filho e para", [25, 31, 63, 36, 40, 74, 88, 52], {3: DESTAQUE}),
    ), 9)


PRONTO = "#cfe8df"  # o que já é heap, na construção, ou o que já saiu dele, no heapsort


def construcao_do_heap():
    paineis_heap("4-2-construir.svg", "A construção do heap: das folhas até o topo", (
        ("O array chega", "cada folha já é um heap", [52, 31, 74, 17, 40, 63, 88, 25, 36],
         dict.fromkeys(range(4, 9), PRONTO)),
        ("Do índice 3 ao 1", "os dois lados do topo são heaps", [52, 17, 63, 25, 40, 74, 88, 31, 36],
         dict.fromkeys(range(1, 9), PRONTO)),
        ("Índice 0", "o 52 desce, e tudo é um heap", HEAP,
         {**dict.fromkeys(range(9), PRONTO), 7: DESTAQUE}),
    ), 9)


def rodadas_do_heapsort():
    paineis_heap("4-2-heapsort.svg", "As duas primeiras rodadas do heapsort", (
        ("O heap pronto", "ocupa o array inteiro", HEAP, {0: DESTAQUE}),
        ("Depois da rodada 1", "o 17 saiu, e o heap tem 8", [25, 31, 63, 36, 40, 74, 88, 52, 17],
         {0: DESTAQUE, 8: PRONTO}, 8),
        ("Depois da rodada 2", "o 25 saiu, e o heap tem 7", [31, 36, 63, 52, 40, 74, 88, 25, 17],
         {0: DESTAQUE, 7: PRONTO, 8: PRONTO}, 7),
    ), 9)


def descer_ou_subir():
    f = Figura(860, 330, "Trocas possíveis em cada nó de um heap de 15, ao descer e ao subir")
    nivel = [(i + 1).bit_length() - 1 for i in range(15)]
    tons = ["#ffffff", "#ffefc9", "#ffd98a", DESTAQUE]
    for x0, titulo, dados in ((22, "Construir: cada nó desce", [3 - k for k in nivel]),
                              (452, "Inserir um a um: cada nó sobe", nivel)):
        f.texto(x0, 34, titulo, 16, ancora="start", negrito=True)
        f.texto(x0, 56, f"no máximo {sum(dados)} trocas", 14, SUAVE, "start")
        arvore_heap(f, x0, 96, dados, 25.5, 66, 14.5, {i: tons[d] for i, d in enumerate(dados)})
    f.linha(430, 20, 430, 310, "#dccbd0", 1, seta=False)
    f.salvar("4-2-custo.svg")


def fila_de_prioridade():
    f = Figura(860, 330, "A fila de prioridade como heap, antes e depois de chamar a Eva")
    nomes = {"3.1": "Rui", "4.2": "Ana", "2.3": "Davi", "3.4": "Bia", "2.5": "Caio", "1.6": "Eva"}
    lugares = [(250, 0), (140, 1), (330, 1), (75, 2), (205, 2), (290, 2)]
    for x0, titulo, legenda, dados in (
            (22, "Seis pacientes esperam", "Eva chegou por último e está no topo",
             ["1.6", "2.5", "2.3", "4.2", "3.4", "3.1"]),
            (452, "Eva foi chamada", "Davi e Caio empatam, e Davi chegou antes",
             ["2.3", "2.5", "3.1", "4.2", "3.4"])):
        f.texto(x0, 34, titulo, 16, ancora="start", negrito=True)
        f.texto(x0, 56, legenda, 13, SUAVE, "start")
        centro = [(x0 + x - 45, 100 + 82 * nivel) for x, nivel in lugares]
        for i in range(1, len(dados)):
            ligar_circulos(f, *centro[(i - 1) // 2], *centro[i], 22)
        for i, dado in enumerate(dados):
            x, y = centro[i]
            f.circulo(x, y, dado, CELULA if i else DESTAQUE, 22)
            # O nome fica do lado de fora, longe das setas que descem.
            if i < 3:
                lado = -1 if i == 1 else 1
                f.texto(x + 30 * lado, y + 5, nomes[dado], 15, ancora="end" if lado < 0 else "start")
            else:
                f.texto(x, y + 42, nomes[dado], 15)
    f.linha(430, 20, 430, 310, "#dccbd0", 1, seta=False)
    f.salvar("4-3-fila.svg")


def k_maiores():
    """Em cima, os valores que chegam; embaixo, o heap de quatro lugares."""
    f = Figura(860, 330, "Os quatro maiores de nove valores, com um heap de mínimo de quatro lugares")
    chegam = [52, 31, 74, 17, 40, 63, 88, 25, 36]
    for k, (titulo, legenda, vistos, heap) in enumerate((
            ("Os quatro primeiros", "todos entram; o corte é 17", 4, [17, 31, 74, 52]),
            ("Chega o 40", "o 17 sai; o corte é 31", 5, [31, 40, 74, 52]),
            ("Depois do último", "o corte é 52", 9, [52, 63, 74, 88]))):
        x0 = 22 + 286 * k
        if k:
            f.linha(x0 - 18, 20, x0 - 18, 310, "#dccbd0", 1, seta=False)
        f.texto(x0, 34, titulo, 16, ancora="start", negrito=True)
        f.texto(x0, 56, legenda, 13, SUAVE, "start")
        for i, dado in enumerate(chegam[:vistos]):
            cor = DESTAQUE if dado == heap[0] else CELULA if dado in heap else VAZIA
            f.celula(x0 + 26 * i, 76, dado, 26, 28, cor, 13)
        for i in range(vistos, 9):  # os que ainda não chegaram
            f.caixa(x0 + 26 * i, 76, 26, 28, FUNDO, tracejado=True)
        arvore_heap(f, x0 + 28, 152, heap, 52, 66, 20, {0: DESTAQUE})
    f.salvar("4-3-k-maiores.svg")


# Os dois grafos da seção 5.1. Os mesmos estão em simuladores/comum.js, em outra escala.
LOJAS = {"A": (80, 165), "B": (250, 75), "C": (250, 255), "D": (470, 75), "E": (470, 255),
         "F": (640, 165), "G": (780, 165)}
LIGACOES_DAS_LOJAS = (("A", "B", 7), ("A", "C", 3), ("B", "C", 2), ("B", "D", 6), ("C", "E", 9),
                      ("D", "E", 4), ("D", "F", 5))
PESSOAS = {"Ana": (90, 60), "Bia": (90, 240), "Caio": (300, 150), "Davi": (510, 60),
           "Eva": (510, 240)}
SEGUE = (("Ana", "Bia"), ("Ana", "Caio"), ("Bia", "Ana"), ("Bia", "Caio"), ("Caio", "Eva"),
         ("Davi", "Caio"))


def peso_da_aresta(f, x1, y1, x2, y2, peso):
    """O peso, no meio da linha, sobre um fundo que a interrompe."""
    x, y = (x1 + x2) / 2, (y1 + y2) / 2
    f.partes.append(f'<circle cx="{x}" cy="{y}" r="14" fill="{FUNDO}"/>')
    f.texto(x, y + 6, peso, 17, VINHO, negrito=True)


def rede_de_lojas():
    f = Figura(860, 330, "Rede de sete lojas, com o tempo de cada ligação, em minutos")
    for u, v, peso in LIGACOES_DAS_LOJAS:
        f.linha(*LOJAS[u], *LOJAS[v], seta=False)
        peso_da_aresta(f, *LOJAS[u], *LOJAS[v], peso)
    for loja, (x, y) in LOJAS.items():
        f.circulo(x, y, loja)
    f.texto(780, 215, "sem ligação", 14, SUAVE)
    f.salvar("5-1-lojas.svg")


def seguidores():
    f = Figura(600, 300, "Grafo dirigido: quem segue quem, entre cinco pessoas")
    for u, v in SEGUE:
        # Quando há ida e volta, cada seta anda um pouco para a sua direita.
        desvio = 0 if (v, u) not in SEGUE else 11
        (x1, y1), (x2, y2) = PESSOAS[u], PESSOAS[v]
        d = ((x2 - x1) ** 2 + (y2 - y1) ** 2) ** 0.5
        dx, dy = -(y2 - y1) / d * desvio, (x2 - x1) / d * desvio
        ligar_circulos(f, x1 + dx, y1 + dy, x2 + dx, y2 + dy, 30)
    for pessoa, (x, y) in PESSOAS.items():
        f.circulo(x, y, "", raio=30)
        f.texto(x, y + 5.5, pessoa, 16)
    f.salvar("5-1-seguidores.svg")


def matriz_e_listas():
    f = Figura(860, 330, "A matriz e as listas de adjacência da rede de seguidores")
    nomes = list(PESSOAS)
    f.texto(22, 34, "Matriz: uma posição por par", 16, ancora="start", negrito=True)
    x0, y0, lado, alto = 84, 86, 58, 42
    for i, u in enumerate(nomes):
        f.texto(x0 + lado * (i + 0.5), y0 - 12, u, 15, SUAVE)
        f.texto(x0 - 12, y0 + alto * (i + 0.5) + 5, u, 15, SUAVE, "end")
        for j, v in enumerate(nomes):
            f.celula(x0 + lado * j, y0 + alto * i, int((u, v) in SEGUE), lado, alto,
                     DESTAQUE if u == "Bia" else CELULA if (u, v) in SEGUE else VAZIA, 17)
    f.linha(412, 20, 412, 310, "#dccbd0", 1, seta=False)
    f.texto(440, 34, "Listas: só os vizinhos", 16, ancora="start", negrito=True)
    for i, u in enumerate(nomes):
        y = y0 + alto * i
        f.texto(506, y + alto / 2 + 5, u, 15, SUAVE, "end")
        f.linha(518, y + alto / 2, 556, y + alto / 2)
        vizinhos = [v for a, v in SEGUE if a == u]
        for j, v in enumerate(vizinhos):
            f.celula(564 + 74 * j, y + 4, v, 66, alto - 8, DESTAQUE if u == "Bia" else CELULA, 15)
        if not vizinhos:
            f.texto(564, y + alto / 2 + 5, "vazia", 15, SUAVE, "start")
    f.salvar("5-1-representacoes.svg")


def ondas_da_busca():
    f = Figura(860, 350, "A rede de lojas dividida pela distância até a loja A")
    for x in (165, 360, 555, 710):
        f.linha(x, 20, x, 330, "#dccbd0", 1, seta=False, tracejado=True)
    for d, x in enumerate((80, 250, 470, 635)):
        f.texto(x, 40, f"distância {d}", 14, SUAVE)
    baixar = {loja: (x, y + 30) for loja, (x, y) in LOJAS.items()}
    for u, v, _ in LIGACOES_DAS_LOJAS:
        f.linha(*baixar[u], *baixar[v], seta=False)
    for loja, (x, y) in baixar.items():
        f.circulo(x, y, loja, DESTAQUE if loja == "A" else VAZIA if loja == "G" else CELULA)
    f.texto(784, 245, "não alcançada", 14, SUAVE)
    f.salvar("5-2-ondas.svg")


def anteriores_da_busca():
    f = Figura(860, 330, "O anterior de cada loja na busca a partir de A")
    anterior = {"B": "A", "C": "A", "D": "B", "E": "C", "F": "D"}
    for u, v, _ in LIGACOES_DAS_LOJAS:
        if anterior.get(v) == u:
            ligar_circulos(f, *LOJAS[v], *LOJAS[u])
        else:
            f.linha(*LOJAS[u], *LOJAS[v], SUAVE, 1.5, seta=False, tracejado=True)
    for loja, (x, y) in LOJAS.items():
        f.circulo(x, y, loja, DESTAQUE if loja in "ABDF" else VAZIA if loja == "G" else CELULA)
    f.texto(80, 215, "origem", 14, SUAVE)
    f.texto(784, 215, "não alcançada", 14, SUAVE)
    f.salvar("5-2-anteriores.svg")


def visita_em_profundidade():
    f = Figura(860, 330, "A ordem da visita na busca em profundidade a partir de D")
    anterior = {"B": "D", "A": "B", "C": "A", "E": "C", "F": "D"}
    for u, v, _ in LIGACOES_DAS_LOJAS:
        if anterior.get(v) == u:
            ligar_circulos(f, *LOJAS[u], *LOJAS[v])
        elif anterior.get(u) == v:
            ligar_circulos(f, *LOJAS[v], *LOJAS[u])
        else:
            f.linha(*LOJAS[u], *LOJAS[v], SUAVE, 1.5, seta=False, tracejado=True)
    for loja, (x, y) in LOJAS.items():
        f.circulo(x, y, loja, DESTAQUE if loja == "D" else VAZIA if loja == "G" else CELULA)
    for k, loja in enumerate("DBACEF", 1):
        x, y = LOJAS[loja]
        f.texto(x, y - 34 if y < 100 else y + 46, f"{k}ª", 16, TINTA, negrito=True)
    f.texto(784, 215, "não alcançada", 14, SUAVE)
    f.salvar("5-3-visita.svg")


def intervalos_da_busca():
    f = Figura(860, 370, "Quando cada loja abre e termina na busca a partir de D")
    momentos = {"D": (1, 12), "B": (2, 9), "A": (3, 8), "C": (4, 7), "E": (5, 6), "F": (10, 11)}
    x = lambda passo: 40 + 60 * passo
    for passo in range(1, 13):
        f.linha(x(passo), 24, x(passo), 316, "#dccbd0", 1, seta=False, tracejado=True)
        f.texto(x(passo), 344, passo, 14, SUAVE)
    f.texto(36, 344, "passo", 14, SUAVE)
    for k, (loja, (abre, termina)) in enumerate(momentos.items()):
        y = 24 + 48 * k
        f.caixa(x(abre), y, x(termina) - x(abre), 34, DESTAQUE if loja == "D" else CELULA, raio=6)
        f.texto((x(abre) + x(termina)) / 2, y + 23.5, loja, 18)
    f.salvar("5-3-intervalos.svg")


def cadastros_repetidos():
    f = Figura(860, 380, "Cadastros ligados aos seus e-mails e telefones, em três componentes")
    y_de = {101: 60, 102: 160, 104: 260}
    ligacoes = [(101, "ana@", 40), (101, "9111", 110), (102, "9111", 110), (102, "ana.lima@", 210),
                (104, "ana.lima@", 210), (104, "9333", 280)]
    contatos = [(103, 420, 550, "rui@", "9222"), (105, 640, 770, "bia@", "9444")]
    for codigo, _, y in ligacoes:
        f.linha(80, y_de[codigo], 270, y, seta=False)
    for _, x1, x2, _, _ in contatos:
        f.linha(x1, 160, x2, 110, seta=False)
        f.linha(x1, 160, x2, 210, seta=False)
    for codigo, y in y_de.items():
        f.caixa(48, y - 22, 64, 44, DESTAQUE, raio=22)
        f.texto(80, y + 6, codigo, 17)
    for contato, y in sorted({(contato, y) for _, contato, y in ligacoes}):
        f.caixa(210, y - 17, 120, 34)
        f.texto(270, y + 5.5, contato, 15)
    for codigo, x1, x2, email, telefone in contatos:
        f.caixa(x1 - 32, 138, 64, 44, DESTAQUE, raio=22)
        f.texto(x1, 166, codigo, 17)
        for contato, y in ((email, 110), (telefone, 210)):
            f.caixa(x2 - 40, y - 17, 80, 34)
            f.texto(x2, y + 5.5, contato, 15)
    f.linha(364, 20, 364, 310, "#dccbd0", 1.5, seta=False, tracejado=True)
    f.linha(599, 20, 599, 310, "#dccbd0", 1.5, seta=False, tracejado=True)
    for x, texto in ((175, "um cliente"), (482, "outro"), (722, "outro")):
        f.texto(x, 350, texto, 15, SUAVE)
    f.salvar("5-3-cadastros.svg")


TAREFAS = {"Baixar": (70, 85), "Limpar": (235, 85), "Copiar": (235, 245), "Juntar": (415, 165),
           "Prever": (595, 85), "Somar": (595, 245), "Enviar": (775, 165)}
ANTES_DE = (("Baixar", "Limpar"), ("Copiar", "Juntar"), ("Juntar", "Prever"), ("Juntar", "Somar"),
            ("Limpar", "Juntar"), ("Prever", "Enviar"), ("Somar", "Enviar"))
RAIO_TAREFA = 38


def tarefa(f, x, y, nome, fundo=CELULA):
    f.circulo(x, y, "", fundo, RAIO_TAREFA)
    f.texto(x, y + 5.5, nome, 16)


def rotina_de_dados():
    f = Figura(860, 330, "A rotina da madrugada, com sete tarefas e as suas dependências")
    for u, v in ANTES_DE:
        ligar_circulos(f, *TAREFAS[u], *TAREFAS[v], RAIO_TAREFA)
    for nome, (x, y) in TAREFAS.items():
        tarefa(f, x, y, nome, DESTAQUE if nome in ("Baixar", "Copiar") else CELULA)
    f.salvar("5-4-rotina.svg")


def rotina_em_linha():
    f = Figura(860, 250, "A rotina da madrugada em uma ordem topológica")
    ordem = ["Copiar", "Baixar", "Limpar", "Juntar", "Somar", "Prever", "Enviar"]
    x = {nome: 70 + 120 * k for k, nome in enumerate(ordem)}
    y = 125
    for u, v in ANTES_DE:
        if x[v] - x[u] == 120:
            ligar_circulos(f, x[u], y, x[v], y, RAIO_TAREFA)
        elif u == "Somar":
            f.arco(x[u] + 14, y + 36, x[v] - 14, y + 38, 70)
        else:
            f.arco(x[u] + 14, y - 36, x[v] - 14, y - 38, -70)
    for nome in ordem:
        tarefa(f, x[nome], y, nome)
    f.salvar("5-4-linha.svg")


def rotina_com_ciclo():
    f = Figura(860, 330, "A rotina com um ciclo entre Limpar, Juntar e Prever")
    ciclo = ("Limpar", "Juntar", "Prever")
    for u, v in ANTES_DE + (("Prever", "Limpar"),):
        (x1, y1), (x2, y2) = TAREFAS[u], TAREFAS[v]
        if u in ciclo and v in ciclo:
            ligar_circulos(f, x1, y1, x2, y2, RAIO_TAREFA)
        else:
            f.linha(x1, y1, x2, y2, SUAVE, 1.5, seta=False, tracejado=True)
    for nome, (x, y) in TAREFAS.items():
        tarefa(f, x, y, nome, DESTAQUE if nome in ciclo else CELULA)
    f.texto(415, 66, "seta nova", 15, SUAVE)
    f.salvar("5-4-ciclo.svg")


MAO_UNICA = ("AB", "BC", "CA", "DB", "DE", "DF", "EC", "ED", "GF")


def setas_das_ruas(f, setas, raio=24):
    for u, v in setas:
        # Quando há ida e volta, cada seta anda um pouco para a sua direita.
        desvio = 11 if v + u in setas else 0
        (x1, y1), (x2, y2) = LOJAS[u], LOJAS[v]
        d = ((x2 - x1) ** 2 + (y2 - y1) ** 2) ** 0.5
        dx, dy = -(y2 - y1) / d * desvio, (x2 - x1) / d * desvio
        ligar_circulos(f, x1 + dx, y1 + dy, x2 + dx, y2 + dy, raio)


def ruas_de_mao_unica():
    f = Figura(860, 330, "A rede de lojas com ruas de mão única")
    setas_das_ruas(f, MAO_UNICA)
    for loja, (x, y) in LOJAS.items():
        f.circulo(x, y, loja)
    f.salvar("5-5-ruas.svg")


def componentes_das_ruas():
    f = Figura(860, 330, "Os quatro componentes fortemente conexos da rede de lojas")
    for x, y, largura, altura in ((38, 32, 256, 266), (424, 32, 92, 266), (598, 123, 84, 84), (738, 123, 84, 84)):
        f.caixa(x, y, largura, altura, VAZIA, raio=16, tracejado=True)
    setas_das_ruas(f, MAO_UNICA)
    for loja, (x, y) in LOJAS.items():
        f.circulo(x, y, loja, DESTAQUE if loja in "ABC" else CELULA)
    f.salvar("5-5-componentes.svg")


def mapa_dos_componentes():
    f = Figura(860, 220, "O mapa dos componentes, em linha: G, depois D e E, depois F, depois A, B e C")
    y, altura = 82, 56
    caixas = {"G": (50, 90), "D, E": (230, 130), "F": (450, 90), "A, B, C": (630, 180)}
    meio = {nome: x + largura / 2 for nome, (x, largura) in caixas.items()}
    f.linha(360, y + altura / 2, 448, y + altura / 2)
    f.arco(meio["G"], y, meio["F"], y - 2, -66)
    f.arco(meio["D, E"], y + altura, meio["A, B, C"], y + altura + 2, 66)
    for nome, (x, largura) in caixas.items():
        f.caixa(x, y, largura, altura, DESTAQUE if nome == "A, B, C" else CELULA, raio=14)
        f.texto(x + largura / 2, y + altura / 2 + 6.5, nome, 18)
    f.salvar("5-5-mapa.svg")


def ruas_transpostas():
    f = Figura(860, 350, "O grafo transposto, com a posição de cada loja na ordem de término")
    setas_das_ruas(f, tuple(v + u for u, v in MAO_UNICA))
    for k, loja in enumerate("CBAEFDG", 1):
        x, y = LOJAS[loja]
        f.circulo(x, y, loja, DESTAQUE if loja == "G" else CELULA)
        f.texto(x, y - 32 if y < 100 else y + 44, f"{k}º", 15, SUAVE)
    f.salvar("5-5-transposto.svg")


def minutos(f, loja, valor, cor=TINTA):
    """A distância em minutos, acima ou abaixo do vértice, fora das ligações."""
    x, y = LOJAS[loja]
    f.texto(x, y - 34 if y < 100 else y + 46, valor, 16, cor, negrito=True)


def dois_caminhos():
    f = Figura(860, 350, "O caminho mais barato da loja A até a loja F")
    barato = ("AC", "CB", "BD", "DF")
    for u, v, peso in LIGACOES_DAS_LOJAS:
        usada = u + v in barato or v + u in barato
        f.linha(*LOJAS[u], *LOJAS[v], VINHO if usada else SUAVE, 4 if usada else 1.5, seta=False,
                tracejado=not usada)
        peso_da_aresta(f, *LOJAS[u], *LOJAS[v], peso)
    for loja, (x, y) in LOJAS.items():
        f.circulo(x, y, loja, DESTAQUE if loja in "ACBDF" else CELULA)
    f.texto(430, 330, "A, C, B, D, F: 3 + 2 + 6 + 5 = 16 minutos", 16, TINTA)
    f.salvar("6-1-caminhos.svg")


def relaxamento():
    f = Figura(860, 300, "O relaxamento da ligação entre C e B, antes e depois")
    for x0, titulo, valor, conta in ((0, "Antes", "7, por A", ""), (430, "Depois", "5, por C", "3 + 2 = 5, menor que 7")):
        a, b, c = (x0 + 80, 160), (x0 + 270, 90), (x0 + 270, 230)
        f.texto(x0 + 30, 36, titulo, 16, ancora="start", negrito=True)
        for p, q, peso, usada in ((a, b, 7, x0 == 0), (a, c, 3, True), (c, b, 2, x0 > 0)):
            f.linha(*p, *q, VINHO if usada else SUAVE, 4 if usada else 1.5, seta=False, tracejado=not usada)
            peso_da_aresta(f, *p, *q, peso)
        f.circulo(*a, "A")
        f.circulo(*c, "C")
        f.circulo(*b, "B", DESTAQUE)
        f.texto(a[0], a[1] + 46, "0", 16, negrito=True)
        f.texto(c[0] + 36, c[1] + 6, "3, por A", 16, ancora="start", negrito=True)
        f.texto(b[0] + 36, b[1] + 6, valor, 16, ancora="start", negrito=True)
        f.texto(c[0] + 10, 284, conta, 15, SUAVE)
    f.linha(430, 20, 430, 280, "#dccbd0", 1, seta=False)
    f.salvar("6-1-relaxamento.svg")


def fechados_e_abertos():
    f = Figura(860, 350, "A busca a partir de A, depois de fechar A, C e B")
    f.caixa(30, 24, 282, 306, FUNDO, raio=16, tracejado=True)
    for u, v, peso in LIGACOES_DAS_LOJAS:
        f.linha(*LOJAS[u], *LOJAS[v], seta=False)
        peso_da_aresta(f, *LOJAS[u], *LOJAS[v], peso)
    for loja, (x, y) in LOJAS.items():
        f.circulo(x, y, loja, CELULA if loja in "ABC" else DESTAQUE if loja in "DE" else VAZIA)
    for loja, valor in (("A", "0"), ("B", "5"), ("C", "3"), ("D", "11"), ("E", "12")):
        minutos(f, loja, valor)
    f.texto(48, 48, "fechadas", 14, SUAVE, "start")
    f.texto(470, 330, "abertas", 14, SUAVE)
    f.texto(710, 235, "ainda não alcançadas", 14, SUAVE)
    f.salvar("6-1-fechados.svg")


def arvore_de_caminhos():
    f = Figura(860, 350, "O anterior e a distância de cada loja, a partir de A")
    anterior = {"C": "A", "B": "C", "D": "B", "E": "C", "F": "D"}
    for u, v, peso in LIGACOES_DAS_LOJAS:
        if anterior.get(v) == u:
            ligar_circulos(f, *LOJAS[v], *LOJAS[u])
        elif anterior.get(u) == v:
            ligar_circulos(f, *LOJAS[u], *LOJAS[v])
        else:
            f.linha(*LOJAS[u], *LOJAS[v], SUAVE, 1.5, seta=False, tracejado=True)
        peso_da_aresta(f, *LOJAS[u], *LOJAS[v], peso)
    for loja, (x, y) in LOJAS.items():
        f.circulo(x, y, loja, DESTAQUE if loja in "ACBDF" else VAZIA if loja == "G" else CELULA)
    for loja, valor in (("A", 0), ("B", 5), ("C", 3), ("D", 11), ("E", 12), ("F", 16)):
        minutos(f, loja, valor)
    f.texto(784, 211, "não alcançada", 14, SUAVE)
    f.salvar("6-1-arvore.svg")


def peso_negativo():
    f = Figura(620, 310, "Um grafo dirigido com uma seta de peso negativo")
    lugar = {"A": (80, 150), "B": (300, 70), "C": (300, 240), "D": (520, 70)}
    for u, v, peso in (("A", "B", 2), ("A", "C", 5), ("B", "D", 3), ("C", "B", -4)):
        ligar_circulos(f, *lugar[u], *lugar[v])
        x, y = (lugar[u][0] + lugar[v][0]) / 2, (lugar[u][1] + lugar[v][1]) / 2
        f.partes.append(f'<circle cx="{x}" cy="{y}" r="17" fill="{FUNDO}"/>')
        f.texto(x, y + 6, f"−{-peso}" if peso < 0 else peso, 17, VINHO, negrito=True)
    for nome, (x, y) in lugar.items():
        f.circulo(x, y, nome, DESTAQUE if nome in "BC" else CELULA)
    f.salvar("6-1-negativo.svg")


def setas_com_peso(f, lugar, setas, destaque=()):
    """Setas com o peso no meio; as de `destaque` ficam mais grossas, e as outras, apagadas."""
    for u, v, peso in setas:
        (x1, y1), (x2, y2) = lugar[u], lugar[v]
        dx, dy = x2 - x1, y2 - y1
        d = (dx * dx + dy * dy) ** 0.5
        forte = u + v in destaque
        f.linha(round(x1 + dx * 24 / d, 1), round(y1 + dy * 24 / d, 1),
                round(x2 - dx * 27 / d, 1), round(y2 - dy * 27 / d, 1),
                VINHO if forte or not destaque else SUAVE, 3.5 if forte else 1.5)
        x, y = (x1 + x2) / 2, (y1 + y2) / 2
        f.partes.append(f'<circle cx="{x}" cy="{y}" r="17" fill="{FUNDO}"/>')
        f.texto(x, y + 6, f"−{-peso}" if peso < 0 else peso, 17, VINHO, negrito=True)


def grafo_dos_fretes():
    f = Figura(760, 350, "O trajeto mais barato da cidade A até a cidade E")
    lugar = {"A": (90, 160), "D": (290, 70), "C": (290, 250), "E": (620, 70), "B": (620, 250)}
    setas_com_peso(f, lugar, (("A", "C", 7), ("A", "D", 8), ("B", "E", 2), ("C", "B", -4),
                              ("C", "E", 5), ("D", "C", -2), ("D", "E", 5)), ("AD", "DC", "CB", "BE"))
    for nome, (x, y) in lugar.items():
        f.circulo(x, y, nome, DESTAQUE)
    f.texto(380, 328, "A, D, C, B, E: 8 − 2 − 4 + 2 = 4", 16)
    f.salvar("6-2-fretes.svg")


def rodadas_do_caminho():
    f = Figura(860, 330, "As distâncias no caminho A, D, C, B, E depois de cada rodada")
    for k, (distancias, certas) in enumerate((((0, 8, 6, 3, 12), 3), ((0, 8, 6, 2, 5), 4), ((0, 8, 6, 2, 4), 5))):
        y = 60 + k * 100
        f.texto(30, y + 6, f"Rodada {k + 1}", 16, ancora="start", negrito=True)
        for i, (nome, d) in enumerate(zip("ADCBE", distancias)):
            x = 210 + i * 145
            if i:
                ligar_circulos(f, x - 145, y, x, y)
            f.circulo(x, y, nome, DESTAQUE if i < certas else VAZIA)
            f.texto(x, y + 46, d, 16, TINTA if i < certas else SUAVE, negrito=i < certas)
    f.salvar("6-2-rodadas.svg")


def ciclo_negativo():
    f = Figura(620, 310, "Um grafo dirigido com um ciclo negativo")
    lugar = {"A": (80, 150), "B": (300, 70), "C": (300, 240), "D": (520, 70)}
    setas_com_peso(f, lugar, (("A", "B", 2), ("A", "C", 5), ("B", "D", 3), ("C", "B", -4), ("D", "C", 0)),
                   ("CB", "BD", "DC"))
    for nome, (x, y) in lugar.items():
        f.circulo(x, y, nome, CELULA if nome == "A" else DESTAQUE)
    f.salvar("6-2-ciclo.svg")


# O grafo da seção 6.3: as lojas, com G ligada às outras. O mesmo está em simuladores/arvore-geradora.js.
FIBRA = {**LOJAS, "G": (760, 255)}
ORCAMENTOS = (("A", "B", 5), ("A", "C", 4), ("B", "C", 2), ("B", "D", 9), ("C", "D", 8), ("C", "E", 7),
              ("D", "E", 3), ("D", "F", 5), ("E", "F", 7), ("E", "G", 8), ("F", "G", 10))
ARVORE_MINIMA = ("BC", "DE", "AC", "DF", "CE", "EG")


def trechos_de_fibra(f, lugar, fortes):
    """Todos os trechos, com o preço; os de `fortes` ficam grossos, e os outros, tracejados."""
    for u, v, peso in ORCAMENTOS:
        forte = u + v in fortes
        f.linha(*lugar[u], *lugar[v], VINHO if forte else SUAVE, 4 if forte else 1.5, seta=False,
                tracejado=not forte)
        peso_da_aresta(f, *lugar[u], *lugar[v], peso)


def arvore_da_fibra():
    f = Figura(860, 350, "Os trechos de fibra orçados e a árvore geradora mínima")
    trechos_de_fibra(f, FIBRA, ARVORE_MINIMA)
    for loja, (x, y) in FIBRA.items():
        f.circulo(x, y, loja, DESTAQUE)
    f.texto(430, 330, "2 + 3 + 4 + 5 + 7 + 8 = 29 mil reais", 16)
    f.salvar("6-3-fibra.svg")


def corte_da_fibra():
    f = Figura(860, 350, "Os trechos que saem do grupo de A, B e C")
    f.caixa(30, 24, 262, 284, FUNDO, raio=16, tracejado=True)
    for u, v, peso in ORCAMENTOS:
        aceita, atravessa = u + v in ("BC", "DE", "AC", "DF"), u in "ABC" and v not in "ABC"
        if u + v == "CE":  # o mais leve que atravessa, sobre uma faixa de destaque
            f.linha(*FIBRA[u], *FIBRA[v], DESTAQUE, 12, seta=False)
        f.linha(*FIBRA[u], *FIBRA[v], VINHO if aceita or atravessa else SUAVE, 4 if aceita else 2.5 if atravessa else 1,
                seta=False, tracejado=not aceita and not atravessa)
        if atravessa or aceita:
            peso_da_aresta(f, *FIBRA[u], *FIBRA[v], peso)
    for loja, (x, y) in FIBRA.items():
        f.circulo(x, y, loja, CELULA if loja in "ABC" else VAZIA)
    f.texto(46, 48, "um grupo", 14, SUAVE, "start")
    f.texto(410, 318, "o mais barato dos três", 14, TINTA)
    f.salvar("6-3-corte.svg")


def conjuntos_disjuntos():
    f = Figura(860, 330, "O pai de cada loja em três momentos do algoritmo de Kruskal")
    momentos = (
        ("Depois de B–C e D–E", {"C": "B", "E": "D"},
         {"A": (30, 110), "B": (80, 110), "C": (80, 190), "D": (145, 110), "E": (145, 190), "F": (200, 110), "G": (250, 110)}),
        ("Depois de A–C e D–F", {"A": "B", "C": "B", "E": "D", "F": "D"},
         {"B": (355, 110), "A": (325, 190), "C": (385, 190), "D": (465, 110), "E": (435, 190), "F": (495, 190), "G": (545, 110)}),
        ("Depois de C–E e E–G", {"A": "B", "C": "B", "D": "B", "G": "B", "E": "D", "F": "D"},
         {"B": (725, 110), "A": (620, 190), "C": (680, 190), "D": (755, 190), "G": (825, 190), "E": (725, 270), "F": (785, 270)}),
    )
    for k, (titulo, pai, lugar) in enumerate(momentos):
        f.texto((20, 305, 600)[k], 40, titulo, 15, ancora="start", negrito=True)
        if k:
            f.linha((288, 580)[k - 1], 20, (288, 580)[k - 1], 310, "#dccbd0", 1, seta=False)
        for v, a in pai.items():
            ligar_circulos(f, *lugar[v], *lugar[a], 20)
        for v, (x, y) in lugar.items():
            f.circulo(x, y, v, CELULA if v in pai else DESTAQUE, 20)
    f.salvar("6-3-conjuntos.svg")


def duas_arvores_da_fibra():
    f = Figura(860, 300, "A árvore geradora mínima e a árvore dos caminhos mais baratos a partir de A")
    for x0, titulo, fortes, soma in ((20, "Árvore geradora mínima", ARVORE_MINIMA, "soma 29"),
                                     (450, "Caminhos mais baratos desde A", ("AB", "AC", "CE", "CD", "DF", "EG"), "soma 37")):
        lugar = {v: (round(x0 - 15 + x * 0.5, 1), round(45 + y * 0.8, 1)) for v, (x, y) in FIBRA.items()}
        f.texto(x0, 36, titulo, 16, ancora="start", negrito=True)
        trechos_de_fibra(f, lugar, fortes)
        for loja, (x, y) in lugar.items():
            f.circulo(x, y, loja, DESTAQUE if loja == "A" and soma == "soma 37" else CELULA, 18)
        f.texto(x0 + 190, 288, soma, 16)
    f.linha(430, 20, 430, 280, "#dccbd0", 1, seta=False)
    f.salvar("6-3-duas-arvores.svg")


def grupos_de_clientes():
    """Os mesmos clientes sorteados no texto da seção 6.3, ligados por Prim."""
    random.seed(1)
    clientes = [(random.gauss(x, 7), random.gauss(y, 7))
                for x, y in ((20, 30), (45, 80), (80, 35)) for _ in range(15)]
    dentro, arvore = {0}, []
    while len(dentro) < len(clientes):
        d, u, v = min((math.dist(clientes[u], clientes[v]), u, v)
                      for u in dentro for v in range(len(clientes)) if v not in dentro)
        arvore.append((d, u, v))
        dentro.add(v)
    f = Figura(700, 470, "A árvore geradora mínima de 45 clientes, com três grupos")
    x0, y0, passo_x, passo_y = 70, 410, 6, 3.8
    f.linha(x0, y0, x0 + 100 * passo_x, y0, TINTA, 1.5, seta=False)
    f.linha(x0, y0, x0, y0 - 100 * passo_y, TINTA, 1.5, seta=False)
    for marca in (0, 50, 100):
        f.texto(x0 + marca * passo_x, y0 + 22, marca, 14, SUAVE)
        f.texto(x0 - 10, y0 - marca * passo_y + 5, marca, 14, SUAVE, "end")
    f.texto(x0 + 50 * passo_x, y0 + 48, "visitas por mês", 15)
    f.texto(x0 + 14, y0 - 100 * passo_y + 5, "gasto médio", 15, ancora="start")
    lugar = [(round(x0 + x * passo_x, 1), round(y0 - y * passo_y, 1)) for x, y in clientes]
    for k, (_, u, v) in enumerate(sorted(arvore, reverse=True)):
        f.linha(*lugar[u], *lugar[v], SUAVE if k < 2 else VINHO, 2, seta=False, tracejado=k < 2)
    for k, (x, y) in enumerate(lugar):
        f.partes.append(f'<circle cx="{x}" cy="{y}" r="6.5" fill="{(DESTAQUE, CELULA, VAZIA)[k // 15]}" '
                        f'stroke="{TINTA}" stroke-width="1.5"/>')
    f.salvar("6-3-grupos.svg")


DADOS = Path(__file__).resolve().parent.parent / "dados"


def malha_aerea(f, x0=40, y0=30, escala=18.5):
    """Desenha todas as ligações e devolve o lugar e o número de rotas de cada aeroporto."""
    with open(DADOS / "aeroportos.csv", encoding="utf-8") as arquivo:
        lugar = {a["sigla"]: (round(x0 + (float(a["longitude"]) + 73) * escala, 1),
                              round(y0 + (3.2 - float(a["latitude"])) * escala, 1))
                 for a in csv.DictReader(arquivo)}
    with open(DADOS / "rotas.csv", encoding="utf-8") as arquivo:
        ligacoes = sorted({tuple(sorted((r["origem"], r["destino"]))) for r in csv.DictReader(arquivo)})
    grau = dict.fromkeys(lugar, 0)
    for u, v in ligacoes:
        f.linha(*lugar[u], *lugar[v], "#d9c3ca", 0.7, seta=False)
        grau[u] += 1
        grau[v] += 1
    return lugar, grau


def aeroportos(f, lugar, grau, destaque=()):
    for v, (x, y) in lugar.items():
        raio = round(2 + grau[v] ** 0.5, 1)
        f.partes.append(f'<circle cx="{x}" cy="{y}" r="{raio}" fill="{DESTAQUE if v in destaque else CELULA}" '
                        f'stroke="{TINTA}" stroke-width="1"/>')


def rotulo(f, x, y, conteudo, ancora="start", tamanho=14):
    """Texto com contorno claro, legível por cima das linhas."""
    f.partes.append(f'<text x="{x}" y="{y}" font-size="{tamanho}" fill="{TINTA}" text-anchor="{ancora}" '
                    f'font-weight="bold" stroke="{FUNDO}" stroke-width="5" paint-order="stroke">{escape(conteudo)}</text>')


def trajeto(f, lugar, siglas, tracejado=False):
    for u, v in zip(siglas, siglas[1:]):
        f.linha(*lugar[u], *lugar[v], VINHO, 3, seta=False, tracejado=tracejado)


def mapa_dos_voos():
    f = Figura(830, 700, "As ligações aéreas do Brasil em junho de 2014 e a viagem de oito voos")
    lugar, grau = malha_aerea(f)
    viagem = ("CMP", "CDJ", "RDC", "MAB", "BSB", "MQH", "GRP", "SXO", "STZ")
    trajeto(f, lugar, viagem)
    aeroportos(f, lugar, grau, viagem)
    for sigla, nome, dx, dy, ancora in (
            ("CMP", "Santana do Araguaia", -10, 0, "end"), ("STZ", "Santa Terezinha", -10, 8, "end"),
            ("MAB", "Marabá", 8, -8, "start"), ("BSB", "Brasília", 13, 5, "start"),
            ("VCP", "Campinas", -13, 5, "end"), ("MAO", "Manaus", -10, -8, "end")):
        x, y = lugar[sigla]
        rotulo(f, x + dx, y + dy, nome, ancora)
    f.texto(40, 640, "122 aeroportos", 15, SUAVE, "start")
    f.texto(40, 662, "365 ligações", 15, SUAVE, "start")
    f.salvar("6-4-mapa.svg")


def duas_viagens():
    f = Figura(830, 520, "Duas viagens de Rio Branco a Fernando de Noronha")
    lugar, grau = malha_aerea(f)
    f.partes = []  # só os lugares interessam; a malha inteira atrapalharia a leitura
    tres, cinco = ("RBR", "BSB", "NAT", "FEN"), ("RBR", "PVH", "MAO", "FOR", "NAT", "FEN")
    for v, (x, y) in lugar.items():
        if y < 490:
            f.partes.append(f'<circle cx="{x}" cy="{y}" r="2.5" fill="#d9c3ca"/>')
    trajeto(f, lugar, tres)
    trajeto(f, lugar, cinco[:-1], tracejado=True)
    for v in set(tres + cinco):
        x, y = lugar[v]
        f.partes.append(f'<circle cx="{x}" cy="{y}" r="7" fill="{DESTAQUE if v in ("RBR", "FEN") else CELULA}" '
                        f'stroke="{TINTA}" stroke-width="1.5"/>')
    for sigla, nome, dx, dy, ancora in (
            ("RBR", "Rio Branco", 0, 28, "middle"), ("PVH", "Porto Velho", -12, -6, "end"), ("MAO", "Manaus", 0, -14, "middle"),
            ("FOR", "Fortaleza", 0, -14, "middle"), ("NAT", "Natal", 2, 26, "start"), ("FEN", "Noronha", 0, -14, "middle"),
            ("BSB", "Brasília", 0, 28, "middle")):
        x, y = lugar[sigla]
        rotulo(f, x + dx, y + dy, nome, ancora)
    f.linha(40, 450, 90, 450, VINHO, 3, seta=False)
    f.texto(102, 455, "3 voos, 4424 km", 15, ancora="start")
    f.linha(40, 480, 90, 480, VINHO, 3, seta=False, tracejado=True)
    f.texto(102, 485, "5 voos, 4412 km", 15, ancora="start")
    f.salvar("6-4-duas-viagens.svg")


def escolha_do_algoritmo():
    f = Figura(880, 560, "Da pergunta ao algoritmo")
    grupos = (
        ("Em que ordem fazer as tarefas?", (("", "ordem_topologica"),)),
        ("Quem está ligado a quem?", (("sem direção", "componentes"), ("com direção, ida e volta", "componentes_fortes"))),
        ("Como ligar todos gastando menos?", (("sem direção", "kruskal ou prim"),)),
        ("Qual é o melhor caminho a partir de uma origem?", (("conta só as arestas", "busca_em_largura"),
                                            ("soma pesos, nenhum negativo", "dijkstra"), ("há pesos negativos", "bellman_ford"))),
        ("Qual é a distância entre todos os pares?", (("poucos vértices, ou denso", "floyd_warshall"),
                                            ("grande e esparso", "um dijkstra por origem"))),
    )
    y = 24
    for pergunta, saidas in grupos:
        alto = 50 * len(saidas)
        meio = y + alto / 2
        f.caixa(20, meio - 30, 270, 60, DESTAQUE, raio=8)
        palavras, linhas = pergunta.split(), [""]
        for p in palavras:
            if len(linhas[-1]) + len(p) > 28:
                linhas.append("")
            linhas[-1] = (linhas[-1] + " " + p).strip()
        for k, linha in enumerate(linhas):
            f.texto(155, meio + 5 + 20 * (k - (len(linhas) - 1) / 2), linha, 14.5)
        for k, (condicao, nome) in enumerate(saidas):
            ys = y + 25 + 50 * k
            f.linha(290, meio, 340, ys, seta=False)
            f.linha(340, ys, 622, ys)
            f.texto(478, ys - 7, condicao, 14, SUAVE)
            f.caixa(626, ys - 19, 234, 38, CELULA, raio=8)
            f.texto(743, ys + 5, nome, 15, negrito=True)
        y += alto + 16
    f.altura = y + 6
    f.salvar("6-4-escolha.svg")


def intermediario():
    f = Figura(600, 250, "Ir direto de i até j ou passar por k")
    i, j, k = (80, 190), (520, 190), (300, 60)
    for (a, b), conteudo, x, y in (((i, j), "d[i][j]", 300, 216), ((i, k), "d[i][k]", 142, 112), ((k, j), "d[k][j]", 458, 112)):
        ligar_circulos(f, *a, *b)
        f.texto(x, y, conteudo, 17, VINHO, negrito=True)
    for (x, y), nome in ((i, "i"), (j, "j"), (k, "k")):
        f.circulo(x, y, nome, DESTAQUE if nome == "k" else CELULA)
    f.salvar("6-4-intermediario.svg")


def quatro_arvores():
    """Para classificar na oficina da aula 18, sem fatores nem índices."""
    f = Figura(860, 330, "Quatro árvores com os códigos 10, 20, 30, 40 e 60, para classificar")
    paineis = (
        ("A", {40: (110, 0), 20: (62, 1), 60: (158, 1), 10: (30, 2), 30: (94, 2)},
         ((40, 20), (40, 60), (20, 10), (20, 30))),
        ("B", {10: (110, 0), 20: (62, 1), 60: (158, 1), 40: (30, 2), 30: (94, 2)},
         ((10, 20), (10, 60), (20, 40), (20, 30))),
        ("C", {10: (100, 0), 20: (52, 1), 30: (148, 1), 60: (24, 2), 40: (176, 2)},
         ((10, 20), (10, 30), (20, 60), (30, 40))),
        ("D", {20: (62, 0), 10: (24, 1), 30: (100, 1), 40: (138, 2), 60: (176, 3)},
         ((20, 10), (20, 30), (30, 40), (40, 60))))
    for k, (titulo, posicoes, ligacoes) in enumerate(paineis):
        x0 = 8 + 213 * k
        if k:
            f.linha(x0, 20, x0, 310, "#dccbd0", 1, seta=False)
        f.texto(x0 + 14, 36, titulo, 18, ancora="start", negrito=True)
        centro = {dado: (x0 + x, 66 + 76 * nivel) for dado, (x, nivel) in posicoes.items()}
        for pai, filho in ligacoes:
            ligar_circulos(f, *centro[pai], *centro[filho], 20)
        for dado, (x, y) in centro.items():
            f.circulo(x, y, dado, raio=20)
    f.salvar("aula-18-quatro-arvores.svg")


def avl_da_revisao():
    """Para a questão 6 da aula 19, sem os fatores, que o aluno calcula."""
    f = Figura(560, 330, "Árvore AVL com dez códigos e altura 3")
    posicoes = {50: (300, 0), 30: (150, 1), 80: (450, 1), 20: (70, 2), 40: (230, 2),
                60: (380, 2), 90: (520, 2), 35: (180, 3), 45: (280, 3), 70: (430, 3)}
    centro = {dado: (x, 40 + 82 * nivel) for dado, (x, nivel) in posicoes.items()}
    for pai, filho in ((50, 30), (50, 80), (30, 20), (30, 40), (80, 60), (80, 90),
                       (40, 35), (40, 45), (60, 70)):
        ligar_circulos(f, *centro[pai], *centro[filho])
    for dado, (x, y) in centro.items():
        f.circulo(x, y, dado)
    f.salvar("aula-19-avl.svg")


# Grafos da revisão da aula 32. Não trazem respostas: as questões são feitas no papel.
CIDADES_DA_REVISAO = {"A": (50, 150), "B": (190, 50), "C": (190, 250), "D": (350, 50),
                      "E": (350, 250), "F": (510, 50), "G": (510, 250)}


def buscas_da_revisao():
    f = Figura(560, 250, "Grafo sem direção com oito vértices, para as duas buscas")
    lugar = {"A": (60, 60), "B": (200, 60), "C": (340, 60), "D": (60, 190), "E": (200, 190),
             "F": (340, 190), "G": (490, 60), "H": (490, 190)}
    for u, v in ("AB", "AD", "BC", "BE", "CF", "DE", "EF", "GH"):
        f.linha(*lugar[u], *lugar[v], seta=False)
    for nome, (x, y) in lugar.items():
        f.circulo(x, y, nome)
    f.salvar("aula-32-buscas.svg")


def setas_da_revisao(nome, largura, altura, descricao, lugar, setas):
    f = Figura(largura, altura, descricao)
    for u, v in setas:
        # Quando há ida e volta, cada seta anda um pouco para a sua direita.
        desvio = 11 if v + u in setas else 0
        (x1, y1), (x2, y2) = lugar[u], lugar[v]
        d = ((x2 - x1) ** 2 + (y2 - y1) ** 2) ** 0.5
        dx, dy = -(y2 - y1) / d * desvio, (x2 - x1) / d * desvio
        ligar_circulos(f, x1 + dx, y1 + dy, x2 + dx, y2 + dy)
    for vertice, (x, y) in lugar.items():
        f.circulo(x, y, vertice)
    f.salvar(nome)


def tarefas_da_revisao():
    setas_da_revisao("aula-32-tarefas.svg", 560, 290, "Grafo dirigido com sete tarefas",
                     {"A": (210, 50), "B": (60, 240), "C": (60, 50), "D": (360, 50),
                      "E": (210, 145), "F": (360, 240), "G": (500, 145)},
                     ("AD", "BE", "CA", "CE", "DG", "ED", "EF", "FG"))


def componentes_da_revisao():
    setas_da_revisao("aula-32-componentes.svg", 620, 270, "Grafo dirigido com oito vértices",
                     {"A": (50, 55), "B": (190, 55), "C": (320, 55), "D": (450, 55),
                      "E": (120, 210), "F": (320, 210), "G": (450, 210), "H": (570, 132)},
                     ("AB", "BC", "BE", "CD", "DC", "DG", "EA", "EF", "FG", "GF", "HD", "HG"))


def cidades_da_revisao():
    f = Figura(560, 300, "Sete cidades e dez trechos, com os pesos")
    for u, v, peso in (("A", "B", 9), ("A", "C", 5), ("B", "C", 7), ("B", "D", 8), ("C", "E", 8),
                       ("D", "E", 1), ("D", "F", 3), ("E", "F", 6), ("E", "G", 1), ("F", "G", 2)):
        f.linha(*CIDADES_DA_REVISAO[u], *CIDADES_DA_REVISAO[v], seta=False)
        peso_da_aresta(f, *CIDADES_DA_REVISAO[u], *CIDADES_DA_REVISAO[v], peso)
    for nome, (x, y) in CIDADES_DA_REVISAO.items():
        f.circulo(x, y, nome)
    f.salvar("aula-32-cidades.svg")


def negativos_da_revisao():
    f = Figura(560, 300, "Grafo dirigido com cinco vértices e dois pesos negativos")
    lugar = {"A": (60, 150), "B": (240, 50), "C": (490, 50), "D": (490, 250), "E": (240, 250)}
    setas_com_peso(f, lugar, (("A", "B", 5), ("A", "E", -4), ("B", "C", 2), ("B", "E", 6),
                              ("C", "D", -3), ("D", "B", 4), ("E", "D", 2)))
    for nome, (x, y) in lugar.items():
        f.circulo(x, y, nome)
    f.salvar("aula-32-negativos.svg")


if __name__ == "__main__":
    for desenhar in (suporte, vocabulario, lista_e_arvore, passeio, ordens, alturas, expressao,
                     regra, fora_da_regra, insercao, remover_um_filho, remover_dois_filhos,
                     tres_ordens, do_meio, fatores, rotacao_simples, rotacao_dupla, quatro_casos,
                     alturas_guardadas, cascata, regras_de_cor, cor_do_tio, cascata_de_cores,
                     regras_da_b, divisao_de_no, cascata_de_divisoes, heap_no_array,
                     subida_no_heap, descida_no_heap, construcao_do_heap,
                     rodadas_do_heapsort, descer_ou_subir, fila_de_prioridade,
                     k_maiores, rede_de_lojas, seguidores, matriz_e_listas,
                     ondas_da_busca, anteriores_da_busca,
                     visita_em_profundidade, intervalos_da_busca, cadastros_repetidos,
                     rotina_de_dados, rotina_em_linha, rotina_com_ciclo,
                     ruas_de_mao_unica, componentes_das_ruas, mapa_dos_componentes, ruas_transpostas,
                     dois_caminhos, relaxamento, fechados_e_abertos, arvore_de_caminhos, peso_negativo,
                     grafo_dos_fretes, rodadas_do_caminho, ciclo_negativo,
                     arvore_da_fibra, corte_da_fibra, conjuntos_disjuntos, duas_arvores_da_fibra, grupos_de_clientes,
                     mapa_dos_voos, duas_viagens, escolha_do_algoritmo, intermediario,
                     quatro_arvores, avl_da_revisao, buscas_da_revisao, tarefas_da_revisao,
                     componentes_da_revisao, cidades_da_revisao, negativos_da_revisao):
        desenhar()
    print("Figuras em", SAIDA)
