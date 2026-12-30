# Decisões da disciplina

Registro das decisões de Algoritmos e Estruturas de Dados II (60h, 2028/01). Quando uma decisão mudar, acrescente uma linha nova e indique qual ela substitui.

## Decisões tomadas

| Nº | Data | Decisão | Motivo |
|:--:|:--|:--|:--|
| 1 | 25/12/2026 | São 36 aulas de 1h40, às segundas (21h) e terças (19h), no Lab. Bloco B. A aula 1 apresenta o programa, as provas são nas aulas 20 e 33 e a aula 36 é a retrospectiva. | Carga de 60h em 18 semanas letivas |
| 2 | 25/12/2026 | A disciplina não adota livro-texto. O material principal é um livro próprio, em Python, publicado aos poucos no site. | Texto e exemplos feitos para a turma, no ritmo das aulas |
| 3 | 25/12/2026 | O conteúdo fica neste repositório, com site em Quarto no GitHub Pages e a mesma estrutura do site de AED I. Toda mudança é feita por PR. | Material centralizado e com histórico |
| 4 | 25/12/2026 | São seis unidades, uma por capítulo do livro: 17 aulas de árvores (2 a 18), cobradas na Prova 1, e 11 de grafos (21 a 31), cobradas na Prova 2. | Cada prova cobre uma metade da ementa |
| 5 | 25/12/2026 | AVL é implementada por completo, com inserção e remoção. | É o tema central de balanceamento |
| 6 | 25/12/2026 | Rubro-negras têm uma aula conceitual, com inserção no papel e sem implementação. | Implementar pediria pelo menos mais duas aulas |
| 7 | 25/12/2026 | Árvores B têm uma aula conceitual. Componentes fortemente conexos têm uma aula com código. | Inclui os dois temas sem sobrecarregar o semestre |
| 8 | 25/12/2026 | A aula 18 é uma oficina de árvores. | Exercícios e folga para atrasos antes da Prova 1 |
| 9 | 25/12/2026 | As aulas 34 e 35 são de apresentação do projeto final. | Mesmo formato de AED I |
| 10 | 25/12/2026 | Prim e Floyd-Warshall têm apresentação breve. Trie, caixeiro-viajante e ciclos hamiltonianos são leitura opcional. | Tempo de aula |
| 11 | 25/12/2026 | Complexidade, recursão, ordenação, listas, pilhas, filas e tabelas hash não ganham aula própria. Heap ganha três aulas. | Os primeiros já estão no cronograma de AED I; heap não está |
| 12 | 25/12/2026 | O livro tem 22 seções, de 1.1 a 6.4, com a numeração do cronograma. Cada seção entra no site como "Em breve" e muda de selo quando for escrita. | O aluno vê o plano do livro e o que já está pronto |
| 13 | 25/12/2026 | As datas das aulas ficam só na tabela do cronograma; as outras páginas apontam para ela. | Trocar as datas estimadas pelas oficiais em um lugar só |
| 14 | 25/12/2026 | Em árvores, a raiz está no nível 0 e a altura é contada em arestas: um só nó tem altura 0, e a árvore vazia, −1. | Uma só convenção no livro inteiro; as contas da AVL dependem dela |
| 15 | 25/12/2026 | Uma seção tem simulador próprio quando ele ajuda o aluno a entender o assunto. O simulador só avança depois que o aluno prevê o próximo passo, e a previsão pode ser desligada. No PDF, dá lugar a uma tabela e a um link para o site. | Critério do professor; o método vem de AED I |
| 16 | 25/12/2026 | A seção 1.1 fica sem simulador. A seção 1.2 tem o primeiro, de percursos. | A 1.1 trata de conceitos e vocabulário; na 1.2 há um algoritmo para acompanhar |
| 17 | 25/12/2026 | Os simuladores compartilham uma base, `simuladores/comum.js` e `comum.css`, com a navegação, as perguntas e o desenho de árvores. | Em AED I, os dois simuladores repetem código, e aqui a coleção deve crescer |
| 18 | 25/12/2026 | A seção 1.3 tem simulador, de algoritmos recursivos: altura, contagem de nós e de folhas e avaliação de expressões. A comparação de árvores fica só no texto. | O de percursos mostra a pilha, mas não os valores que as chamadas devolvem, que são a dificuldade nova. Comparar pediria duas árvores na tela, e uma tabela de quatro casos basta |
| 19 | 25/12/2026 | Os slides seguem o modelo das aulas 2 a 5, com cerca de 20 por aula: conceito, visualização, previsão no papel, respostas em um slide "Conferindo", implementação, laboratório, custo e resumo. As notas do apresentador trazem a divisão dos 100 minutos, com 20 a 40 de laboratório, e as respostas das perguntas em aberto. | Mesmo formato de AED I, com o roteiro do livro |
| 20 | 25/12/2026 | Os itens de laboratório vêm, em geral, da implementação e dos exercícios do livro. Nos slides, os simuladores abrem por link. | O aluno encontra as respostas no livro; os links seguem o uso de AED I |
| 21 | 26/12/2026 | A seção 2.1 tem simulador, só da busca: a cada nó, o aluno diz se ela vai para a esquerda, vai para a direita ou termina. Metade dos valores sorteados não está na árvore. | A inserção segue o mesmo caminho da busca, e uma figura basta. A busca sem sucesso mostra que não é preciso voltar |
| 22 | 26/12/2026 | A árvore de busca não guarda repetidos. `inserir` é recursiva e devolve a raiz da subárvore (`raiz = inserir(raiz, dado)`); `buscar`, `minimo` e `maximo` devolvem o nó ou `None`. | Remoção e AVL mudam a raiz de subárvores e podem usar a mesma forma |
| 23 | 26/12/2026 | A seção 2.2 tem simulador, de remoção: o aluno diz para onde ela vai, o que a chamada faz com o nó e quem fica no lugar. | São três casos, e a árvore muda de forma, o que o texto e as figuras só mostram em parte |
| 24 | 26/12/2026 | `remover` tem a forma de `inserir`. Com dois filhos, copia o dado do sucessor para o nó e remove o nó de baixo. O antecessor fica para um exercício. | O nó não muda de lugar, e a segunda remoção cai em um caso já resolvido. A AVL usa a mesma forma |
| 25 | 27/12/2026 | A seção 2.3 tem simulador, da ordem de chegada: o aluno diz se a altura aumenta a cada código e, no fim, quantos nós uma busca compara. Ele também pode escrever a própria ordem. | A forma da árvore depende da ordem, e o aluno precisa experimentar várias. A figura mostra só o resultado de três |
| 26 | 27/12/2026 | A seção 2.3 mede o custo em nós comparados, e não em tempo, e traz `montar`, que cria a árvore mais baixa a partir de um array ordenado. O tempo aparece só em um exercício. | A contagem se repete em qualquer computador. `montar` resolve a carga inicial e mostra por que a AVL é necessária: as inserções seguintes desequilibram a árvore |
| 27 | 28/12/2026 | O fator de balanceamento é a altura da direita menos a da esquerda. Os casos têm o nome dos dois primeiros passos do caminho que pesa: esquerda-esquerda, esquerda-direita, direita-direita e direita-esquerda. | O sinal segue a reta numérica: negativo pende para a esquerda. O texto avisa que outros materiais usam a conta contrária |
| 28 | 28/12/2026 | A seção 3.1 tem duas partes, uma por aula, como a 1.2. Ela traz as rotações, `fator` com a `altura` recursiva e `caso`, que dá nome ao caso. Guardar a altura no nó e corrigir durante a inserção ficam para a 3.2. | A 3.1 cuida da forma da árvore, com a classe `No` já conhecida. O custo de recalcular a altura motiva a 3.2 |
| 29 | 28/12/2026 | A seção 3.1 tem simulador, de uma inserção em árvore AVL: o aluno diz o fator de cada nó do caminho, o caso, a rotação e quem muda de lugar. | A árvore muda de forma, e o erro comum é perder a subárvore do meio ou escolher a rotação errada |
| 30 | 28/12/2026 | A árvore AVL usa uma classe própria, `NoAVL`, com o atributo `altura`. `atualizar` corrige a altura guardada, e `equilibrar` escolhe a rotação. `inserir_avl` e `remover_avl` são as funções do capítulo 2 com `return equilibrar(no)` no fim. | Com nomes próprios, as duas árvores convivem no mesmo programa e podem ser comparadas. O aluno vê que só a última linha muda |
| 31 | 28/12/2026 | A seção 3.2 tem duas partes, uma por aula: inserção e remoção. A comparação com a árvore comum conta nós comparados, como na 2.3, e o tempo fica em um exercício. | A contagem se repete em qualquer computador |
| 32 | 28/12/2026 | A seção 3.2 tem um só simulador, para inserir e remover. O aluno diz a altura que o nó guarda, o que `equilibrar` devolve e se a subárvore ficou mais baixa. | O simulador da 3.1 mostra a forma da árvore. A dificuldade nova é a volta das chamadas e a correção que sobe |
| 33 | 28/12/2026 | A seção 3.3 mantém a decisão 6: a inserção é feita no papel, com a regra do tio, e a remoção só é citada. O código se limita à classe `NoRN` e a `conferir_rn`, que confere as regras de cor em uma árvore já pronta. | O aluno pode testar os desenhos que fez sem que a aula vire uma implementação |
| 34 | 28/12/2026 | A seção 3.3 tem simulador, de inserção: o aluno diz que regra foi quebrada, qual é a correção, o que falta depois de recolorir e quem sobe. | Sem código da inserção, ele é o meio de conferir o papel passo a passo. O problema que sobe na árvore é difícil de acompanhar em figuras |
| 35 | 28/12/2026 | A comparação entre AVL e rubro-negra conta rotações e nós comparados, medidos por `scripts/medir_rubro_negra.py`, fora do livro. | A contagem se repete em qualquer computador, e o leitor pode conferir de onde vêm os números |
| 36 | 29/12/2026 | A seção 3.4 segue a decisão 7 com o formato da 3.3: a inserção, com divisão de nó, é feita no papel, e a remoção só é citada. O código se limita à classe `NoB`, à busca, ao percurso em ordem e a `conferir_b`. Um exemplo com `sqlite3` mostra um índice de banco de dados em uso. | Uma aula não comporta a inserção em código. O SQLite já vem com o Python, e o aluno vê a árvore B em um banco de verdade |
| 37 | 29/12/2026 | Os exemplos usam até 4 códigos por nó, e o nó se divide depois de passar do limite. O texto avisa que o livro de Cormen usa o grau mínimo e divide na descida. | Com 5 códigos, há um só do meio, e as metades ficam iguais, como na regra "o do meio sobe" das rotações |
| 38 | 29/12/2026 | A seção 3.4 tem simulador, de inserção: o aluno diz para que filho desce, se o nó se divide, quem sobe e o que acontece quando a raiz se divide. | Sem código da inserção, ele é o meio de conferir o papel. A divisão que sobe muda vários nós, e a figura mostra um só exemplo |
| 39 | 29/12/2026 | A comparação entre AVL e árvore B conta nós lidos, medidos por `scripts/medir_arvore_b.py`, fora do livro. | Em disco, o custo é a quantidade de leituras. A contagem se repete em qualquer computador |
| 40 | 30/12/2026 | Nas provas e nos exercícios de árvore B, vale a convenção da decisão 37: até 4 códigos por nó, e a divisão depois de passar do limite. Não vale a do livro de Cormen. | Confirmado pelo professor. As duas convenções podem dar árvores finais diferentes, e a correção precisa de uma só. O slide da aula 14 já avisa a turma |
| 41 | 30/12/2026 | O heap do livro é de mínimo e começa no índice 0. É uma lista comum, com as funções `subir`, `descer`, `inserir_heap` e `remover_topo`, sem classe. O heap de máximo fica para um exercício, e o texto avisa que o livro de Cormen usa o de máximo, a partir do índice 1. | Confirmado pelo professor. É a convenção do `heapq`, usado nas seções 4.3 e 6.1. O aluno pode trocar as nossas funções pelas do módulo sem mudar os dados |
| 42 | 30/12/2026 | A seção 4.1 tem simulador, de inserção e de remoção do topo: o aluno diz em que índice o dado entra, onde estão o pai e os filhos, quem ocupa o topo e se o dado troca ou para. | A dificuldade é ver a árvore e o array como a mesma coisa. O simulador muda os dois juntos |
| 43 | 30/12/2026 | A seção 4.1 mede o custo em trocas, com código do próprio texto. A construção em O(n) fica para a 4.2. | A contagem se repete em qualquer computador e mostra que inserir custa, em média, pouco mais de uma troca |
| 44 | 30/12/2026 | O heapsort da seção 4.2 usa o heap de mínimo: o array termina em ordem decrescente e é invertido no fim. A versão com heap de máximo, a do livro de Cormen, é um exercício. | Segue a decisão 41 e usa uma só descida no capítulo. A inversão custa O(n) e não pede outra lista |
| 45 | 30/12/2026 | A descida da seção 4.2 é `descer_ate(v, i, fim)`, usada por `construir_heap` e por `heapsort`. A `descer` da 4.1 não muda. | No heapsort, o heap ocupa só uma parte do array. Com nomes diferentes, as funções das duas seções convivem no mesmo programa |
| 46 | 30/12/2026 | A seção 4.2 tem simulador, com duas etapas, construir e ordenar: o aluno diz de que índice a construção começa, com quem o topo troca, se o dado troca ou para e se a descida continua. | O array se divide em dois trechos, e o erro comum é descer além do fim do heap. O simulador da 4.1 não tem esse limite |
| 47 | 30/12/2026 | A seção 4.2 mede o custo em comparações, com uma classe que as conta, e compara com a `sorted`. | A contagem se repete em qualquer computador e não exige outra versão das funções |

O detalhamento aula a aula está em [_cronograma_tabela.md](_cronograma_tabela.md).

## Em aberto

- **Datas:** o cronograma usa datas estimadas até a consulta ao calendário acadêmico de 2028.
- **Avaliação:** falta confirmar os pesos. AED I usa 45% para cada prova e 10% para o projeto final.
- **Projeto final:** faltam o enunciado, o tamanho dos grupos e os critérios.
- **Título do livro:** o site usa *Árvores e Grafos em Python*, provisório.
- **Cor da disciplina:** o site usa vinho, provisório. AED I é verde, Introdução à Ciência de Dados é azul e Visualização de Dados é roxo.
- **Estudo em casa:** o site traz a regra de AED I, de no mínimo 3h20 por semana. Falta confirmar a regra e montar o plano semanal, que depende das datas oficiais.
- **Roteiro das seções:** o rascunho da seção 1.1 segue as cinco etapas do livro de AED I (conceito, visualização, previsão, implementação, testes e análise de complexidade). Falta confirmar se vale para as demais.
- **Nomes no código de árvores:** o rascunho da seção 1.1 chama a classe de `No`, com `dado`, `esquerda` e `direita`. As próximas seções devem reaproveitar esses nomes.
- **Próximos simuladores:** os candidatos são buscas em grafos (5.2 e 5.3) e Dijkstra (6.1). A decisão sai com cada seção, pelo critério 15.
- **Programa de ensino em PDF:** ainda não existe para esta disciplina.
