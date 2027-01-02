# Dados da seção 6.4

Rotas de voos regulares entre aeroportos do Brasil, em junho de 2014.

| Arquivo | Linhas | Colunas |
|---|--:|---|
| `aeroportos.csv` | 122 | `sigla` (código IATA), `cidade`, `latitude`, `longitude` |
| `rotas.csv` | 701 | `origem`, `destino` (siglas), `km` (em linha reta, calculado a partir das coordenadas) |

Cada rota aparece uma vez, mesmo que várias empresas a façam. Há 29 rotas sem a volta: é assim que estão na fonte.

## Fonte e licença

Os dados vêm do [OpenFlights](https://openflights.org/data) e são distribuídos aqui, com as mudanças acima, sob a mesma [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/). A licença MIT do repositório não vale para esta pasta. Ao reutilizar, cite o OpenFlights e mantenha a licença.

A fonte deixou de atualizar as rotas em junho de 2014. Use os dados só para estudo.

## Refazer

```
python3 scripts/preparar_voos.py
```
