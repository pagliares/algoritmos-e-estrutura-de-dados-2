"""Mede árvores AVL e rubro-negras com os mesmos dados, para a seção 3.3 do livro.

Uso:  python3 scripts/medir_rubro_negra.py

O livro apresenta a rubro-negra sem implementá-la. Este programa traz a inserção e a
remoção completas, com referência ao pai, só para produzir a tabela de comparação.
Uma rotação dupla conta como duas rotações. Só usa a biblioteca padrão.
"""
import random


class NoRN:
    def __init__(self, dado, pai=None):
        self.dado, self.pai = dado, pai
        self.esquerda = self.direita = None
        self.vermelho = True


def eh_vermelho(no):
    return no is not None and no.vermelho


class RubroNegra:
    def __init__(self):
        self.raiz = None
        self.rotacoes = 0
        self.maior_por_operacao = 0

    def trocar_filho(self, pai, antigo, novo):
        if pai is None:
            self.raiz = novo
        elif pai.esquerda is antigo:
            pai.esquerda = novo
        else:
            pai.direita = novo
        if novo is not None:
            novo.pai = pai

    def rotacionar(self, no, lado):
        """O nó desce para o lado pedido, e o filho do outro lado sobe."""
        outro = "direita" if lado == "esquerda" else "esquerda"
        filho = getattr(no, outro)
        meio = getattr(filho, lado)
        self.trocar_filho(no.pai, no, filho)
        setattr(filho, lado, no)
        no.pai = filho
        setattr(no, outro, meio)
        if meio is not None:
            meio.pai = no
        self.rotacoes += 1

    def inserir(self, dado):
        antes = self.rotacoes
        pai, atual = None, self.raiz
        while atual is not None:
            if dado == atual.dado:
                return
            pai, atual = atual, atual.esquerda if dado < atual.dado else atual.direita
        no = NoRN(dado, pai)
        if pai is None:
            self.raiz = no
        elif dado < pai.dado:
            pai.esquerda = no
        else:
            pai.direita = no
        while eh_vermelho(no.pai):
            pai, avo = no.pai, no.pai.pai
            lado, outro = ("esquerda", "direita") if pai is avo.esquerda else ("direita", "esquerda")
            tio = getattr(avo, outro)
            if eh_vermelho(tio):
                pai.vermelho = tio.vermelho = False
                avo.vermelho = True
                no = avo
                continue
            if no is getattr(pai, outro):
                self.rotacionar(pai, lado)
                pai = no
            self.rotacionar(avo, outro)
            pai.vermelho, avo.vermelho = False, True
            break
        self.raiz.vermelho = False
        self.maior_por_operacao = max(self.maior_por_operacao, self.rotacoes - antes)

    def remover(self, dado):
        antes = self.rotacoes
        no = self.raiz
        while no is not None and no.dado != dado:
            no = no.esquerda if dado < no.dado else no.direita
        if no is None:
            return
        if no.esquerda is not None and no.direita is not None:
            sucessor = no.direita
            while sucessor.esquerda is not None:
                sucessor = sucessor.esquerda
            no.dado = sucessor.dado
            no = sucessor
        filho, pai = no.esquerda or no.direita, no.pai
        self.trocar_filho(pai, no, filho)
        if not no.vermelho:
            self.repor_preto(filho, pai)
        self.maior_por_operacao = max(self.maior_por_operacao, self.rotacoes - antes)

    def repor_preto(self, no, pai):
        """Os caminhos que passam por `no` têm um preto a menos."""
        while pai is not None and not eh_vermelho(no):
            lado, outro = ("esquerda", "direita") if no is pai.esquerda else ("direita", "esquerda")
            irmao = getattr(pai, outro)
            if irmao.vermelho:
                irmao.vermelho, pai.vermelho = False, True
                self.rotacionar(pai, lado)
                irmao = getattr(pai, outro)
            if not eh_vermelho(irmao.esquerda) and not eh_vermelho(irmao.direita):
                irmao.vermelho = True
                no, pai = pai, pai.pai
                continue
            if not eh_vermelho(getattr(irmao, outro)):
                getattr(irmao, lado).vermelho, irmao.vermelho = False, True
                self.rotacionar(irmao, outro)
                irmao = getattr(pai, outro)
            irmao.vermelho, pai.vermelho = pai.vermelho, False
            getattr(irmao, outro).vermelho = False
            self.rotacionar(pai, lado)
            return
        if no is not None:
            no.vermelho = False

    def conferir(self):
        """Confere as regras e devolve os dados em ordem."""
        assert not eh_vermelho(self.raiz)
        dados = []

        def percorrer(no, pai):
            if no is None:
                return 0
            assert no.pai is pai
            assert not (no.vermelho and eh_vermelho(pai))
            esquerda = percorrer(no.esquerda, no)
            dados.append(no.dado)
            assert esquerda == percorrer(no.direita, no)
            return esquerda + (not no.vermelho)

        percorrer(self.raiz, None)
        assert dados == sorted(set(dados))
        return dados


class NoAVL:
    def __init__(self, dado):
        self.dado, self.altura = dado, 0
        self.esquerda = self.direita = None


def altura_guardada(no):
    return -1 if no is None else no.altura


class AVL:
    """As funções da seção 3.2, com um contador de rotações."""

    def __init__(self):
        self.raiz = None
        self.rotacoes = 0
        self.maior_por_operacao = 0

    @staticmethod
    def atualizar(no):
        no.altura = 1 + max(altura_guardada(no.esquerda), altura_guardada(no.direita))

    @staticmethod
    def fator(no):
        return altura_guardada(no.direita) - altura_guardada(no.esquerda)

    def a_direita(self, no):
        filho = no.esquerda
        no.esquerda, filho.direita = filho.direita, no
        self.atualizar(no)
        self.atualizar(filho)
        self.rotacoes += 1
        return filho

    def a_esquerda(self, no):
        filho = no.direita
        no.direita, filho.esquerda = filho.esquerda, no
        self.atualizar(no)
        self.atualizar(filho)
        self.rotacoes += 1
        return filho

    def equilibrar(self, no):
        self.atualizar(no)
        if self.fator(no) < -1:
            if self.fator(no.esquerda) > 0:
                no.esquerda = self.a_esquerda(no.esquerda)
            return self.a_direita(no)
        if self.fator(no) > 1:
            if self.fator(no.direita) < 0:
                no.direita = self.a_direita(no.direita)
            return self.a_esquerda(no)
        return no

    def inserir(self, dado):
        def descer(no):
            if no is None:
                return NoAVL(dado)
            if dado < no.dado:
                no.esquerda = descer(no.esquerda)
            elif dado > no.dado:
                no.direita = descer(no.direita)
            return self.equilibrar(no)
        antes = self.rotacoes
        self.raiz = descer(self.raiz)
        self.maior_por_operacao = max(self.maior_por_operacao, self.rotacoes - antes)

    def remover(self, dado):
        def descer(no, dado):
            if no is None:
                return None
            if dado < no.dado:
                no.esquerda = descer(no.esquerda, dado)
            elif dado > no.dado:
                no.direita = descer(no.direita, dado)
            elif no.esquerda is None:
                return no.direita
            elif no.direita is None:
                return no.esquerda
            else:
                sucessor = no.direita
                while sucessor.esquerda is not None:
                    sucessor = sucessor.esquerda
                no.dado = sucessor.dado
                no.direita = descer(no.direita, sucessor.dado)
            return self.equilibrar(no)
        antes = self.rotacoes
        self.raiz = descer(self.raiz, dado)
        self.maior_por_operacao = max(self.maior_por_operacao, self.rotacoes - antes)


def comparados(raiz):
    """Média e máximo de nós comparados, procurando uma vez cada dado."""
    niveis, pilha = [], [(raiz, 1)]
    while pilha:
        no, nivel = pilha.pop()
        if no is not None:
            niveis.append(nivel)
            pilha += [(no.esquerda, nivel + 1), (no.direita, nivel + 1)]
    return round(sum(niveis) / len(niveis), 1), max(niveis)


def testar():
    for _ in range(300):
        arvore, gabarito = RubroNegra(), set()
        for _ in range(random.randint(1, 80)):
            valor = random.randint(1, 60)
            if random.random() < 0.6:
                arvore.inserir(valor)
                gabarito.add(valor)
            else:
                arvore.remover(valor)
                gabarito.discard(valor)
            assert arvore.conferir() == sorted(gabarito)


def main():
    testar()
    print("Regras conferidas em 300 árvores")
    n = 50000
    em_ordem = list(range(n))
    random.seed(42)
    embaralhados = random.sample(em_ordem, n)
    saida = random.sample(em_ordem, n)
    for nome, valores in (("em ordem", em_ordem), ("embaralhados", embaralhados)):
        for classe in (AVL, RubroNegra):
            arvore = classe()
            for valor in valores:
                arvore.inserir(valor)
            print(f"{nome:13} {classe.__name__:11} inserir: {arvore.rotacoes:6} rotações,"
                  f" até {arvore.maior_por_operacao} por vez; busca: {comparados(arvore.raiz)}", end="")
            arvore.rotacoes = arvore.maior_por_operacao = 0
            for valor in saida:
                arvore.remover(valor)
            print(f"; remover: {arvore.rotacoes:6} rotações, até {arvore.maior_por_operacao} por vez")


if __name__ == "__main__":
    main()
