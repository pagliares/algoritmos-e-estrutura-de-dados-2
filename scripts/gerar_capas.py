"""Gera a imagem de fundo da capa do site e dos slides (SVG, 1920x1080).

A imagem é feita só com código, sem material de terceiros.
Uso:  python3 scripts/gerar_capas.py
Saída: recursos/capa/capa-arvores.svg

À direita, uma rede de nós, no estilo das capas das outras disciplinas. À
esquerda, bem suaves, uma árvore binária de busca e um grafo. O texto da capa
fica por cima.
"""
import math
import random
from pathlib import Path

W, H = 1920, 1080
SAIDA = Path(__file__).resolve().parent.parent / "recursos" / "capa"
FUNDO, FUNDO_CLARO = "#20090f", "#441522"
TRACO, SOLTA = "#e38fa7", "#f0c4d0"


def rede(rnd):
    """Pontos em grupos, cada um ligado aos dois vizinhos mais próximos."""
    grupos = [((1380, 330), 170, "#2ec4b6"), ((1650, 640), 190, "#ffc857"),
              ((1180, 760), 160, "#ff8a5c"), ((1700, 220), 120, "#dc7f99")]
    pontos = []
    for (cx, cy), s, cor in grupos:
        for _ in range(70):
            x, y = rnd.gauss(cx, s), rnd.gauss(cy, s * 0.8)
            if -40 < x < W + 40 and -40 < y < H + 40:
                pontos.append((x, y, cor))
    for _ in range(120):  # pontos soltos, pequenos
        pontos.append((rnd.uniform(700, W), rnd.uniform(0, H), SOLTA))
    linhas = []
    for i, (x, y, _) in enumerate(pontos):
        vizinhos = sorted((math.hypot(x - a, y - b), j)
                          for j, (a, b, _) in enumerate(pontos) if j != i)[:2]
        for d, j in vizinhos:
            if d < 140:
                a, b, _ = pontos[j]
                linhas.append(f'<line x1="{x:.0f}" y1="{y:.0f}" x2="{a:.0f}" y2="{b:.0f}"/>')
    circulos = []
    for x, y, cor in pontos:
        solto = cor == SOLTA
        r = 1.8 if solto else rnd.choice([2.5, 3.5, 5, 7, 9])
        circulos.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r}" fill="{cor}" '
                        f'fill-opacity="{0.5 if solto else 0.85}"/>')
    return (f'<g stroke="{TRACO}" stroke-opacity="0.16" stroke-width="1.2">{"".join(linhas)}</g>'
            f'<g>{"".join(circulos)}</g>')


def aresta(p, q, raio):
    """Linha entre dois círculos, da borda de um à borda do outro."""
    (x1, y1), (x2, y2) = p, q
    d = math.hypot(x2 - x1, y2 - y1)
    dx, dy = (x2 - x1) / d * raio, (y2 - y1) / d * raio
    return f'<line x1="{x1 + dx:.0f}" y1="{y1 + dy:.0f}" x2="{x2 - dx:.0f}" y2="{y2 - dy:.0f}"/>'


def desenhar(nos, arestas, raio):
    formas = [aresta(nos[a], nos[b], raio) for a, b in arestas]
    formas += [f'<circle cx="{x}" cy="{y}" r="{raio}"/>' for x, y in nos.values()]
    textos = [f'<text x="{x}" y="{y + 9}" font-size="26">{v}</text>' for v, (x, y) in nos.items()]
    return formas, textos


def estruturas():
    """Uma árvore binária de busca no alto e um grafo na base, só no contorno."""
    arvore = {42: (480, 70), 17: (290, 180), 64: (670, 180), 8: (190, 290), 31: (390, 290),
              53: (570, 290), 88: (770, 290), 3: (130, 400), 12: (250, 400), 25: (340, 400),
              75: (710, 400)}
    ramos = [(42, 17), (42, 64), (17, 8), (17, 31), (64, 53), (64, 88), (8, 3), (8, 12),
             (31, 25), (88, 75)]
    grafo = {"A": (150, 880), "B": (320, 780), "C": (350, 980), "D": (540, 870),
             "E": (720, 760), "F": (760, 970), "G": (930, 860)}
    ligacoes = ["AB", "AC", "BC", "BD", "CD", "DE", "DF", "EF", "EG", "FG"]
    formas, textos = desenhar(arvore, ramos, 32)
    f, t = desenhar(grafo, ligacoes, 34)
    return (f'<g mask="url(#m-esq)" opacity="0.2">'
            f'<g fill="none" stroke="{TRACO}" stroke-width="2">{"".join(formas + f)}</g>'
            f'<g fill="{SOLTA}" text-anchor="middle" font-family="monospace">{"".join(textos + t)}</g></g>')


def capa():
    rnd = random.Random(7)
    defs = (
        '<radialGradient id="bg" cx="0.75" cy="0.45" r="0.9">'
        f'<stop offset="0" stop-color="{FUNDO_CLARO}"/><stop offset="1" stop-color="{FUNDO}"/></radialGradient>'
        # Cobre a rede do lado esquerdo, onde fica o texto.
        '<linearGradient id="fade" x1="0" y1="0" x2="1" y2="0">'
        f'<stop offset="0" stop-color="{FUNDO}"/><stop offset="0.36" stop-color="{FUNDO}" stop-opacity="0.92"/>'
        f'<stop offset="0.66" stop-color="{FUNDO}" stop-opacity="0"/></linearGradient>'
        # As estruturas somem em direção à rede.
        '<linearGradient id="some" x1="0" y1="0" x2="1" y2="0">'
        '<stop offset="0" stop-color="#fff"/><stop offset="0.42" stop-color="#fff" stop-opacity="0.75"/>'
        '<stop offset="0.66" stop-color="#fff" stop-opacity="0"/></linearGradient>'
        f'<mask id="m-esq"><rect width="{W}" height="{H}" fill="url(#some)"/></mask>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" '
            f'width="{W}" height="{H}" preserveAspectRatio="xMidYMid slice">\n<defs>{defs}</defs>\n'
            f'<rect width="{W}" height="{H}" fill="url(#bg)"/>{rede(rnd)}'
            f'<rect width="{W}" height="{H}" fill="url(#fade)"/>{estruturas()}\n</svg>\n')


if __name__ == "__main__":
    SAIDA.mkdir(parents=True, exist_ok=True)
    caminho = SAIDA / "capa-arvores.svg"
    caminho.write_text(capa(), encoding="utf-8")
    print(caminho, f"{caminho.stat().st_size / 1024:.0f} KB")
