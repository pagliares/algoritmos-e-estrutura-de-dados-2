"""Mede árvores AVL e árvores B com os mesmos dados, para a seção 3.4 do livro.

Uso:  python3 scripts/medir_arvore_b.py

O livro apresenta a inserção em árvore B sem implementá-la. Este programa traz a
inserção completa, só para produzir a tabela de comparação. A árvore AVL é a de
medir_rubro_negra.py. Só usa a biblioteca padrão.
"""
import random
from bisect import bisect_left

from medir_rubro_negra import AVL, comparados


class NoB:
    def __init__(self, dados, filhos=None):
        self.dados = dados
        self.filhos = filhos or []


class ArvoreB:
    """Cada nó guarda até `maximo` códigos, um número par, e a ordem é maximo + 1."""

    def __init__(self, maximo):
        self.maximo = maximo
        self.raiz = None
        self.divisoes = 0
        self.maior_por_operacao = 0

    def inserir(self, dado):
        antes = self.divisoes
        if self.raiz is None:
            self.raiz = NoB([dado])
            return
        subiu = self.descer(self.raiz, dado)
        if subiu is not None:
            meio, novo = subiu
            self.raiz = NoB([meio], [self.raiz, novo])
        self.maior_por_operacao = max(self.maior_por_operacao, self.divisoes - antes)

    def descer(self, no, dado):
        """Devolve None ou, se o nó foi dividido, o código que sobe e o nó novo."""
        i = bisect_left(no.dados, dado)
        if i < len(no.dados) and no.dados[i] == dado:
            return None
        if no.filhos:
            subiu = self.descer(no.filhos[i], dado)
            if subiu is None:
                return None
            dado, novo = subiu
            no.filhos.insert(i + 1, novo)
        no.dados.insert(i, dado)
        if len(no.dados) <= self.maximo:
            return None
        self.divisoes += 1
        m = len(no.dados) // 2
        meio = no.dados[m]
        novo = NoB(no.dados[m + 1:], no.filhos[m + 1:])
        no.dados, no.filhos = no.dados[:m], no.filhos[:m + 1]
        return meio, novo

    def niveis(self):
        """Os nós de cada nível, da raiz às folhas."""
        nivel = [] if self.raiz is None else [self.raiz]
        while nivel:
            yield nivel
            nivel = [filho for no in nivel for filho in no.filhos]

    def conferir(self):
        """Confere as regras e devolve os códigos em ordem."""
        def visitar(no, minimo):
            assert minimo <= len(no.dados) <= self.maximo
            if not no.filhos:
                return 0, list(no.dados)
            assert len(no.filhos) == len(no.dados) + 1
            partes = [visitar(filho, self.maximo // 2) for filho in no.filhos]
            assert len({altura for altura, _ in partes}) == 1
            codigos = partes[0][1]
            for dado, (_, resto) in zip(no.dados, partes[1:]):
                codigos += [dado, *resto]
            return partes[0][0] + 1, codigos
        return [] if self.raiz is None else visitar(self.raiz, 1)[1]


def lidos(arvore):
    """Média e máximo de nós lidos, procurando uma vez cada código."""
    contagem = [sum(len(no.dados) for no in nivel) for nivel in arvore.niveis()]
    media = sum(k * n for k, n in enumerate(contagem, 1)) / sum(contagem)
    return round(media, 1), len(contagem)


def ocupacao(arvore):
    nos = [no for nivel in arvore.niveis() for no in nivel]
    return round(100 * sum(len(no.dados) for no in nos) / (arvore.maximo * len(nos)))


def testar():
    for maximo in (2, 4, 6, 10):
        for _ in range(100):
            arvore, gabarito = ArvoreB(maximo), set()
            for _ in range(random.randint(1, 150)):
                valor = random.randint(1, 200)
                arvore.inserir(valor)
                gabarito.add(valor)
                assert arvore.conferir() == sorted(gabarito)


def main():
    testar()
    print("Regras conferidas em 400 árvores")
    n = 50000
    em_ordem = list(range(n))
    random.seed(42)
    embaralhados = random.sample(em_ordem, n)
    for nome, valores in (("em ordem", em_ordem), ("embaralhados", embaralhados)):
        avl = AVL()
        for valor in valores:
            avl.inserir(valor)
        print(f"{nome:13} AVL            nós lidos: {comparados(avl.raiz)}; {n} nós")
        for maximo in (4, 200):
            arvore = ArvoreB(maximo)
            for valor in valores:
                arvore.inserir(valor)
            nos = sum(len(nivel) for nivel in arvore.niveis())
            print(f"{nome:13} B, até {maximo:3}     nós lidos: {lidos(arvore)}; {nos} nós;"
                  f" {arvore.divisoes} divisões, até {arvore.maior_por_operacao} por vez;"
                  f" ocupação: {ocupacao(arvore)}%")


if __name__ == "__main__":
    main()
