"""Prepara os dados da seção 6.4: aeroportos do Brasil e rotas de voos regulares entre eles.

Uso:  python3 scripts/preparar_voos.py
Saída: dados/aeroportos.csv e dados/rotas.csv

A fonte é o OpenFlights (https://openflights.org/data), sob a Open Database License.
As rotas são de junho de 2014, a última atualização da fonte. O script:
  - fica só com as rotas diretas entre dois aeroportos do Brasil, uma vez cada uma,
    mesmo que várias empresas a façam;
  - calcula a distância em linha reta, sobre a esfera, em quilômetros;
  - corrige a grafia das cidades e distingue os aeroportos de uma mesma cidade.
Só usa a biblioteca padrão.
"""
import csv
import io
import math
from pathlib import Path
from urllib.request import urlopen

FONTE = "https://raw.githubusercontent.com/jpatokal/openflights/master/data/"
SAIDA = Path(__file__).resolve().parent.parent / "dados"
RAIO_DA_TERRA = 6371  # km

# A fonte escreve quase todas as cidades sem acento, e algumas com erro.
CIDADES = {
    "AAX": "Araxá", "AQA": "Araraquara", "ARU": "Araçatuba", "AUX": "Araguaína", "BEL": "Belém",
    "BSB": "Brasília", "BYO": "Bonito", "CAW": "Campos dos Goytacazes", "CCM": "Criciúma",
    "CDJ": "Conceição do Araguaia", "CFC": "Caçador", "CGB": "Cuiabá", "CGH": "São Paulo (Congonhas)",
    "CMG": "Corumbá", "CNF": "Belo Horizonte (Confins)", "CXJ": "Caxias do Sul", "ERN": "Eirunepé",
    "FEN": "Fernando de Noronha", "FLN": "Florianópolis", "GEL": "Santo Ângelo",
    "GIG": "Rio de Janeiro (Galeão)", "GRU": "São Paulo (Guarulhos)", "GYN": "Goiânia",
    "IGU": "Foz do Iguaçu", "IOS": "Ilhéus", "JCB": "Joaçaba", "JDO": "Juazeiro do Norte",
    "JPA": "João Pessoa", "LAZ": "Bom Jesus da Lapa", "MAB": "Marabá", "MCP": "Macapá", "MCZ": "Maceió",
    "MGF": "Maringá", "MQH": "Minaçu", "OLC": "São Paulo de Olivença", "OIA": "Ourilândia do Norte", "ORX": "Oriximiná",
    "PAV": "Paulo Afonso", "PLU": "Belo Horizonte (Pampulha)", "PPB": "Presidente Prudente",
    "RAO": "Ribeirão Preto", "RDC": "Redenção", "ROO": "Rondonópolis", "SDU": "Rio de Janeiro (Santos Dumont)",
    "SJK": "São José dos Campos", "SJL": "São Gabriel da Cachoeira", "SJP": "São José do Rio Preto",
    "SLZ": "São Luís", "STM": "Santarém", "SXO": "São Félix do Araguaia", "SXX": "São Félix do Xingu",
    "TFF": "Tefé", "TMT": "Oriximiná (Trombetas)", "TUR": "Tucuruí", "UDI": "Uberlândia", "VIX": "Vitória",
    "VDC": "Vitória da Conquista", "XAP": "Chapecó",
}


def ler(nome):
    with urlopen(FONTE + nome) as resposta:
        return list(csv.reader(io.TextIOWrapper(resposta, encoding="utf-8")))


def distancia(a, b):
    """Distância entre dois pontos (latitude, longitude), pela fórmula de haversine."""
    (la, oa), (lb, ob) = [(math.radians(x), math.radians(y)) for x, y in (a, b)]
    h = math.sin((lb - la) / 2) ** 2 + math.cos(la) * math.cos(lb) * math.sin((ob - oa) / 2) ** 2
    return round(2 * RAIO_DA_TERRA * math.asin(math.sqrt(h)))


def gravar(nome, cabecalho, linhas):
    with open(SAIDA / nome, "w", encoding="utf-8", newline="") as arquivo:
        escritor = csv.writer(arquivo, lineterminator="\n")
        escritor.writerow(cabecalho)
        escritor.writerows(linhas)
    print(nome, len(linhas))


def main():
    # As colunas estão descritas em https://openflights.org/data
    brasil = {a[0]: a for a in ler("airports.dat") if a[3] == "Brazil"}
    pares = sorted({(brasil[r[3]][4], brasil[r[5]][4]) for r in ler("routes.dat")
                    if r[3] in brasil and r[5] in brasil and r[3] != r[5] and r[7] == "0"})
    lugar = {a[4]: (round(float(a[6]), 4), round(float(a[7]), 4)) for a in brasil.values()}
    cidade = {a[4]: CIDADES.get(a[4], a[2]) for a in brasil.values()}
    usados = sorted({sigla for par in pares for sigla in par})
    SAIDA.mkdir(exist_ok=True)
    gravar("aeroportos.csv", ("sigla", "cidade", "latitude", "longitude"),
           [(s, cidade[s], *lugar[s]) for s in usados])
    gravar("rotas.csv", ("origem", "destino", "km"),
           [(u, v, distancia(lugar[u], lugar[v])) for u, v in pares])


if __name__ == "__main__":
    main()
