# Algoritmos e Estruturas de Dados II

Repositório da disciplina Algoritmos e Estruturas de Dados II do Bacharelado em Ciência de Dados do Instituto de Ciências Sociais Aplicadas (ICSA) da UNIFAL-MG, campus Varginha (2028/01).

**Professor:** Rodrigo Martins Pagliares (ICSA/UNIFAL-MG)

**Site da disciplina:** <https://pagliares.github.io/algoritmos-e-estrutura-de-dados-2/>

Todo o material fica neste repositório e é publicado como site pelo GitHub Pages a cada push na branch `main`. A estrutura é a mesma do site de [Algoritmos e Estruturas de Dados I](https://github.com/pagliares/algoritmos-e-estrutura-de-dados-1).

## Estrutura

```
_quarto.yml               configuração do site (Quarto), com o menu lateral do livro
index.qmd                 página inicial
livro/
  index.qmd               apresentação, sumário com a situação das seções, registro de mudanças
  C-S-nome.qmd            um arquivo por seção (C é o capítulo, S é a seção)
  _modelo-secao.qmd       modelo para escrever uma seção (não é publicado)
  figuras/                figuras em SVG
cronograma.qmd            cronograma do semestre
_cronograma_tabela.md     tabela do cronograma (incluída em cronograma.qmd)
estudo.qmd                regra do estudo em casa
avaliacao.qmd             critérios de avaliação
ambiente.qmd              como usar o Colab ou o ambiente local
referencias.qmd           bibliografia da ementa
aulas/aula-NN/
  index.qmd               página da aula: conteúdo, materiais e entregas
  slides.qmd              slides em Quarto (reveal.js), quando houver
  notebook.ipynb          notebook da aula, quando houver
exercicios/               página dos exercícios
projeto/                  enunciado do projeto final
dados/                    dados reais usados no livro, com a fonte e a licença
simuladores/              simuladores interativos usados no livro (HTML, CSS e JavaScript, sem dependências)
recursos/                 estilos do site e dos slides, capa e fundos
scripts/                  geração da capa, dos fundos, das figuras do livro, dos slides em PDF e do livro em PDF; medições das seções 3.3 e 3.4; dados da 6.4
DECISOES.md               registro das decisões da disciplina
.github/workflows/        publicação automática do site
```

## Para o professor

### Publicar uma seção do livro

O site inteiro é público, e o texto fica visível assim que entra na `main`. Para liberar o livro aos poucos, incorpore o PR de cada seção só na hora de publicá-la. O PR também é público.

1. Abra o arquivo da seção em `livro/` e use `_modelo-secao.qmd` como ponto de partida. Mantenha o número no título (`"1.2 Percursos em árvores"`).
2. Troque o selo no alto da seção e no sumário (`livro/index.qmd`):

   ```markdown
   [Em breve]{.selo .selo-breve}
   [Em construção]{.selo .selo-construcao}
   [Publicada]{.selo .selo-publicado}
   ```

3. Anote a publicação no **Registro de mudanças** de `livro/index.qmd`.

Para criar uma seção nova, inclua o arquivo também no `sidebar` do `_quarto.yml`. O PDF do livro segue a ordem desse menu.

O site mostra o código das seções sem executá-lo. Escreva a saída num bloco à parte quando ela for importante.

### Mudar as datas

As datas das aulas ficam só em `_cronograma_tabela.md`. As outras páginas apontam para o cronograma. O aviso de datas estimadas está em `cronograma.qmd`.

### Figuras do livro

As figuras do livro são geradas por um script. Para mudar um valor ou uma cor, edite `scripts/gerar_figuras_livro.py` e rode:

```
python3 scripts/gerar_figuras_livro.py
```

### Livro em PDF

Na publicação, o GitHub Actions reúne as seções num PDF com capa e sumário, em `livro/livro.pdf`. Para gerar no seu computador:

```
quarto render
python3 scripts/livro_pdf.py
```

### Texto só para o site ou só para o PDF

O que é interativo não funciona no PDF. Nesses trechos, escreva uma versão para cada formato:

```markdown
::: {.content-visible when-format="html"}
Texto e simulador do site.
:::

::: {.content-visible when-format="typst"}
Texto do PDF, com uma tabela ou um link para o simulador.
:::
```

### Simulador de percursos

O simulador é usado na seção 1.2 e também tem uma página própria, para abrir em aula ou incorporar no Moodle. O endereço da página escolhe o exercício:

```
simuladores/percursos.html?percurso=em&arvore=sorteada&semente=12&previsao=passo
```

- `percurso`: `pre`, `em` ou `pos` (recursivos), `pre-pilha`, `em-pilha` ou `nivel`
- `arvore`: `figura`, `cheia`, `inclinada` ou `sorteada`
- `semente`: número da árvore sorteada, para a turma toda ver a mesma
- `previsao`: `passo` (pergunta a cada passo), `chave` (só em pontos-chave) ou `nao` (só assistir)

Para incorporar numa página do Moodle:

```html
<iframe src="https://pagliares.github.io/algoritmos-e-estrutura-de-dados-2/simuladores/percursos.html"
        title="Simulador de percursos em árvores" width="100%" height="1000"></iframe>
```

### Simulador de algoritmos recursivos

O simulador é usado na seção 1.3. Mostra o valor que cada chamada devolve e o que ela guarda enquanto espera. A página própria funciona como a de percursos, com `arvore`, `semente` e `previsao` iguais e a função no lugar do percurso:

```
simuladores/recursivos.html?funcao=altura&arvore=sorteada&semente=15&previsao=passo
```

- `funcao`: `altura`, `nos`, `folhas` ou `avaliar` (nesta última, as árvores são de expressão)

### Simulador de busca

O simulador é usado na seção 2.1. O aluno prevê para que lado a busca vai em cada nó. A página própria aceita `arvore`, `semente` e `previsao`, como as outras, e o valor procurado, de 1 a 99:

```
simuladores/arvore-de-busca.html?arvore=sorteada&semente=6&valor=68&previsao=passo
```

Sem `valor`, ele é sorteado a partir da semente. Com a mesma semente, a turma toda vê a mesma árvore e o mesmo valor.

### Simulador de remoção

O simulador é usado na seção 2.2. O aluno prevê para onde a remoção vai, o que a chamada faz com o nó e quem fica no lugar dele. A página própria funciona como a de busca, e `valor` é o que será removido:

```
simuladores/remocao.html?arvore=sorteada&semente=13&valor=55&previsao=passo
```

Além das outras árvores, há `arvore=com-filho`, em que o sucessor do 31 tem um filho.

### Simulador da ordem de chegada

O simulador é usado na seção 2.3. O aluno prevê se a altura aumenta a cada código inserido. A página própria aceita `semente` e `previsao`, como as outras, e a ordem no lugar da árvore:

```
simuladores/ordem-de-chegada.html?ordem=sorteada&semente=4&previsao=passo
```

- `ordem`: `meio`, `crescente`, `decrescente`, `extremos` ou `sorteada`
- `valores`: uma ordem própria, de 2 a 9 números de 1 a 99, como `valores=40,17,63`

### Simulador de rotações

O simulador é usado na seção 3.1. Um valor entra em uma árvore AVL, e o aluno prevê o fator de cada nó do caminho, o caso, a rotação e quem muda de lugar. A página própria funciona como a de busca, e `valor` é o que será inserido:

```
simuladores/rotacoes.html?arvore=sorteada&semente=3&valor=84&previsao=passo
```

- `arvore`: `esquerda`, `direita`, `fundo` (com mais níveis) ou `sorteada`

### Simulador de inserção e remoção em AVL

O simulador é usado na seção 3.2. As chamadas terminam uma a uma, e o aluno prevê a altura que cada nó passa a guardar, o que `equilibrar` devolve e se a subárvore corrigida ficou mais baixa. A página própria funciona como a de rotações, com a operação a mais:

```
simuladores/avl.html?operacao=remover&arvore=magra&valor=12&previsao=passo
```

- `operacao`: `inserir` ou `remover`
- `arvore`: `esquerda`, `direita`, `fundo`, `magra` (a remoção do 12 pede duas correções) ou `sorteada`

### Simulador de árvore rubro-negra

O simulador é usado na seção 3.3. O aluno prevê que regra o nó novo quebrou, qual é a correção, o que falta fazer depois de recolorir e quem sobe na rotação. A página própria funciona como a de rotações:

```
simuladores/rubro-negra.html?arvore=crescente&valor=95&previsao=passo
```

- `arvore`: `cadastro`, `crescente` (o 95 pede para recolorir e depois girar), `cheia` (o 5 recolore até a raiz) ou `sorteada`

### Medição da AVL e da rubro-negra

A tabela de comparação da seção 3.3 vem de `scripts/medir_rubro_negra.py`, que traz a rubro-negra completa, com remoção. O livro não implementa essa árvore. Para refazer a tabela, rode `python3 scripts/medir_rubro_negra.py`.

### Simulador de árvore B

O simulador é usado na seção 3.4. O aluno prevê para que filho a inserção desce, se o nó precisa ser dividido, quem sobe e o que acontece quando a raiz se divide. A página própria funciona como a de rotações:

```
simuladores/arvore-b.html?arvore=figura&valor=65&previsao=passo
```

- `arvore`: `cadastro`, `figura` (o 65 divide a folha e a raiz), `crescente`, `sorteada` ou `pequena` (até 2 códigos por nó)

### Medição da AVL e da árvore B

A tabela de comparação da seção 3.4 vem de `scripts/medir_arvore_b.py`, que traz a inserção completa em árvore B. O livro não implementa essa inserção. Para refazer a tabela, rode `python3 scripts/medir_arvore_b.py`.

### Simulador de heap

O simulador é usado na seção 4.1. Mostra a árvore e o array lado a lado. O aluno prevê em que índice o dado entra, em que índices estão o pai e os filhos, quem ocupa o topo depois da remoção e se o dado troca ou para:

```
simuladores/heap.html?operacao=inserir&heap=figura&valor=20&previsao=passo
```

- `operacao`: `inserir` ou `remover` (o topo; `valor` é ignorado)
- `heap`: `figura`, `cheio` (o dado novo abre um nível), `repetidos` ou `sorteado`, que usa `semente`

### Simulador da construção do heap e do heapsort

O simulador é usado na seção 4.2. Mostra a árvore encolher e o array se dividir em dois trechos. O aluno prevê de que índice a construção começa, com quem o topo troca, se cada dado troca ou para e se a descida continua:

```
simuladores/heapsort.html?etapa=construir&dados=figura&previsao=passo
```

- `etapa`: `construir` ou `ordenar` (parte do heap já pronto)
- `dados`: `figura`, `decrescente`, `repetidos` ou `sorteado`, que usa `semente`

### Simulador dos k maiores valores

O simulador é usado na seção 4.3. Os valores chegam um a um, e um heap de mínimo guarda os k maiores. O aluno prevê se cada valor entra ou é descartado, quem sai e qual passa a ser o corte:

```
simuladores/k-maiores.html?dados=figura&k=4&previsao=passo
```

- `dados`: `figura`, `crescente`, `decrescente`, `repetidos` ou `sorteado`, que usa `semente`
- `k`: `3`, `4`, `5` ou `6`

### Simulador de matriz e lista de adjacência

O simulador é usado na seção 5.1. Mostra o desenho do grafo, a matriz e as listas ao mesmo tempo. O aluno prevê o que cada aresta muda na matriz e nas listas e, na consulta, onde está cada resposta e quantas posições é preciso ler:

```
simuladores/grafo.html?etapa=montar&grafo=lojas&previsao=passo
```

- `etapa`: `montar` ou `consultar` (o grafo já está pronto)
- `grafo`: `lojas` (com pesos), `seguidores` (dirigido), `simples` ou `dirigido`; os dois últimos são sorteados e usam `semente`

### Simulador de busca em largura

O simulador é usado na seção 5.2. Mostra o grafo, a fila e a tabela de distâncias e anteriores. O aluno prevê quem sai da fila, quem entra, a que distância e, no fim, por onde passa o caminho:

```
simuladores/busca-em-largura.html?grafo=lojas&origem=A&previsao=passo
```

- `grafo`: `lojas`, `seguidores` (dirigido), `simples` ou `dirigido`; os dois últimos são sorteados e usam `semente`
- `origem`: o nome do vértice, como `A` ou `Ana`; sem ele, o simulador escolhe um dos que alcançam mais vértices

### Simulador de busca em profundidade

O simulador é usado na seção 5.3. Visita o grafo inteiro e mostra a pilha, a ordem da visita e a de término. O aluno prevê se a busca avança ou volta, e para onde, de onde ela recomeça e quantos componentes o grafo tem:

```
simuladores/busca-em-profundidade.html?grafo=lojas&origem=D&previsao=passo
```

- `grafo`: `lojas`, `seguidores` (dirigido), `esparso` (dois componentes ou mais), `simples` ou `dirigido`; os três últimos são sorteados e usam `semente`
- `origem`: o nome do vértice em que a busca começa; sem ele, o primeiro

### Simulador de ordenação topológica

O simulador é usado na seção 5.4. Faz a busca em profundidade seta por seta e mostra a pilha e a ordem, que cresce pela esquerda. O aluno prevê se o vértice de chegada é novo, está terminado ou está aberto, onde quem termina entra na ordem e, no fim, qual é a ordem ou qual é o ciclo:

```
simuladores/ordenacao-topologica.html?grafo=sorteado&semente=9&previsao=passo
```

- `grafo`: `rotina`, `ciclo` (a rotina com uma seta a mais) ou `sorteado`, que usa `semente` e tem ciclo em cerca de metade das vezes

### Simulador de componentes fortemente conexos

O simulador é usado na seção 5.5. Resume a primeira busca do algoritmo de Kosaraju e mostra a segunda, no grafo transposto, passo a passo. O aluno prevê de onde a segunda busca parte, o que ela faz em cada passo e, no fim, entre quais vértices há ida e volta:

```
simuladores/componentes-fortes.html?grafo=sorteado&semente=9&previsao=passo
```

- `grafo`: `ruas` (as lojas com mão única), `seguidores` ou `sorteado`, que usa `semente` e tem de dois a quatro componentes

### Simulador do algoritmo de Dijkstra

O simulador é usado na seção 6.1. Mostra o grafo com os pesos, a tabela da busca e, na segunda etapa, as entradas do heap. O aluno prevê quem fecha, o que acontece com a distância de cada vizinho, se a entrada que sai do heap vale, que entradas são inseridas e, no fim, por onde passa o caminho:

```
simuladores/dijkstra.html?etapa=heap&grafo=sorteado&semente=3&previsao=passo
```

- `etapa`: `tabela` (parte 1 da seção) ou `heap` (parte 2)
- `grafo`: `lojas`, `negativo` (em que o algoritmo erra) ou `sorteado`, que usa `semente` e tem pelo menos uma distância que melhora
- `origem`: o nome do vértice; sem ele, o simulador escolhe um dos que têm mais melhoras

### Simulador do algoritmo de Bellman-Ford

O simulador é usado na seção 6.2. Mostra o grafo, a lista de arestas e a tabela com uma coluna por rodada. O aluno prevê o que acontece com a distância em cada aresta, o que se conclui no fim de cada rodada e, no fim, por onde passa o caminho ou o ciclo negativo:

```
simuladores/bellman-ford.html?grafo=sorteado&semente=4&previsao=passo
```

- `grafo`: `fretes`, `ciclo` (com um ciclo negativo) ou `sorteado`, que usa `semente` e tem ciclo negativo em cerca de metade das vezes
- `origem`: o nome do vértice; sem ele, o simulador escolhe um dos que alcançam mais vértices

### Simulador de árvore geradora mínima

O simulador é usado na seção 6.3. No Kruskal, mostra as arestas em ordem de peso e os conjuntos disjuntos, e o aluno prevê se cada aresta é aceita e quem fica como representante. No Prim, mostra a tabela da busca, e o aluno prevê quem entra na árvore e que ligações são anotadas:

```
simuladores/arvore-geradora.html?etapa=kruskal&grafo=sorteado&semente=5&previsao=passo
```

- `etapa`: `kruskal` (parte 1 da seção) ou `prim` (parte 2)
- `grafo`: `fibra`, `lojas` (não conexo) ou `sorteado`, que usa `semente` e é sempre conexo
- `origem`: o nome do vértice, só para o Prim; sem ele, o primeiro

### Simulador do algoritmo de Floyd-Warshall

O simulador é usado na seção 6.4. Mostra o grafo e a matriz de distâncias, com a linha e a coluna do vértice liberado em destaque. O aluno prevê quem chega a esse vértice, o que acontece com cada par e o que a diagonal diz:

```
simuladores/floyd-warshall.html?grafo=sorteado&semente=3&previsao=passo
```

- `grafo`: `fretes`, `ciclo` (com um ciclo negativo) ou `sorteado`, que usa `semente` e tem ciclo negativo em cerca de um terço das vezes

### Dados da seção 6.4

`dados/aeroportos.csv` e `dados/rotas.csv` vêm do OpenFlights e são preparados por `scripts/preparar_voos.py`. A fonte e a licença estão em [dados/LEIA-ME.md](dados/LEIA-ME.md). Duas figuras da seção leem esses arquivos.

### Criar outro simulador

A navegação, as perguntas, o resumo e o desenho de árvores e de grafos ficam em `simuladores/comum.js`, e o estilo, em `simuladores/comum.css`. O comentário no início de `comum.js` descreve o que cada simulador precisa oferecer. Use `percursos.js` e `percursos.html` como modelo.

Na seção do livro, ponha `css: ../simuladores/comum.css` no cabeçalho e carregue `comum.js` e depois o arquivo do simulador, uma vez por página.

### Slides de uma aula

Crie `aulas/aula-NN/slides.qmd` com este cabeçalho e inclua o link na página da aula:

```yaml
---
title: "Algoritmos e Estruturas de Dados II"
subtitle: "Bacharelado em Ciência de Dados · 2028/01"
pagetitle: "Aula NN · Tema"
author:
  - name: "Prof. Rodrigo Martins Pagliares"
    affiliation: "Instituto de Ciências Sociais Aplicadas (ICSA) · UNIFAL-MG"
title-slide-attributes:
  data-background-image: ../../recursos/capa/capa-arvores.svg
  data-background-size: cover
  data-background-color: "#20090f"
format:
  revealjs:
    slide-number: true
    history: false
    footer: "[← Página da aula](index.html) · [Slides em PDF](slides.pdf) · [Site da disciplina](../../index.html)"
    css: ../../recursos/slides.css
---
```

```markdown
- [Slides](slides.qmd) · [baixar em PDF](slides.pdf){download="aed2-aula-NN-slides.pdf"}
```

Nas figuras, use `.nostretch` e uma largura (`width`), para a legenda não encostar no rodapé. Em código dentro de colunas, use `{.python code-line-numbers="false"}`.

Na publicação, o GitHub Actions gera o `slides.pdf` ao lado de cada `slides.html`.

### Notebook de uma aula

Salve como `aulas/aula-NN/notebook.ipynb`, com o botão do Colab na primeira célula:

```markdown
[![Abrir no Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/pagliares/algoritmos-e-estrutura-de-dados-2/blob/main/aulas/aula-NN/notebook.ipynb)
```

### Pré-visualizar o site

Instale o [Quarto](https://quarto.org/docs/get-started/) e rode `quarto preview`.

### Publicação (configuração única)

Em **Settings → Pages**, escolha **Source: GitHub Actions**. Depois disso, cada push na `main` publica o site.

## Licença

O código está sob a licença MIT (ver [LICENSE](LICENSE)). Os dados da pasta `dados/` seguem a Open Database License (ver [dados/LEIA-ME.md](dados/LEIA-ME.md)).
