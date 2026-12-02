#!/usr/bin/env python3
"""
JAMUMEDICINA – atualizador da base de dados.

Baixa dados de fontes oficiais e regenera data/manifest.json, que o botão
"Atualizar" do aplicativo consulta.

Fontes brasileiras (saúde pública):
  - ANVISA Dados Abertos: medicamentos registrados (DADOS_ABERTOS_MEDICAMENTOS.csv)
  - ANVISA / CMED: preços máximos de medicamentos (TA_PRECO_MEDICAMENTO.csv)
  - Ministério da Saúde: notícias oficiais (RSS mensal do gov.br)
Cardiologia (sociedades do Brasil e do mundo), via PubMed (NCBI E-utilities):
  - SBC (Arq Bras Cardiol), AHA/ACC (Circulation, JACC), ESC (Eur Heart J…),
    CCS (Can J Cardiol), JCS (Circ J), CSANZ (Heart Lung Circ), SEC (Rev Esp Cardiol),
    WHF (Glob Heart), CSI (Indian Heart J)
  - Últimos artigos da revista da SBC (RSS abccardiol.org)
Só títulos, datas e links são armazenados; o texto completo fica no site de cada sociedade.

Uso:
  python3 scripts/atualizar_dados.py                 # tudo
  python3 scripts/atualizar_dados.py --so cardiologia noticias
  python3 scripts/atualizar_dados.py --offline       # só regenera o manifest
Só biblioteca padrão do Python 3.8+.
"""
import argparse, csv, email.utils, html, datetime, hashlib, io, json, os, sys, time, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DADOS = os.path.join(RAIZ, "data")
UA = {"User-Agent": "Mozilla/5.0 (compatible; JAMUMEDICINA-atualizador/2.0)"}
ANVISA = "https://dados.anvisa.gov.br/dados/"
MESES = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]

SOCIEDADES = [
    # (sigla, nome, país/região, consulta de revistas no PubMed, site)
    ("SBC", "Sociedade Brasileira de Cardiologia", "Brasil", '"Arq Bras Cardiol"[ta]', "https://www.portal.cardiol.br/diretrizes"),
    ("AHA/ACC", "American Heart Association / American College of Cardiology", "Estados Unidos", 'Circulation[ta] OR "J Am Coll Cardiol"[ta]', "https://professional.heart.org/en/guidelines-and-statements"),
    ("ESC", "European Society of Cardiology", "Europa", '"Eur Heart J"[ta] OR "Eur J Heart Fail"[ta] OR Europace[ta] OR "Eur J Prev Cardiol"[ta]', "https://www.escardio.org/Guidelines"),
    ("CCS", "Canadian Cardiovascular Society", "Canadá", '"Can J Cardiol"[ta]', "https://ccs.ca/guidelines-and-clinical-practice-updates/"),
    ("JCS", "Japanese Circulation Society", "Japão", '"Circ J"[ta]', "https://www.j-circ.or.jp/english/"),
    ("CSANZ", "Cardiac Society of Australia and New Zealand", "Austrália / Nova Zelândia", '"Heart Lung Circ"[ta]', "https://www.csanz.edu.au/resources/guidelines/"),
    ("SEC", "Sociedad Española de Cardiología", "Espanha", '"Rev Esp Cardiol (Engl Ed)"[ta] OR "Rev Esp Cardiol"[ta]', "https://secardiologia.es/cientifico/guias-clinicas"),
    ("WHF", "World Heart Federation", "Mundial", '"Glob Heart"[ta]', "https://world-heart-federation.org/resource/"),
    ("CSI", "Cardiological Society of India", "Índia", '"Indian Heart J"[ta]', "https://www.csi.org.in/"),
]
FILTRO_DIRETRIZ = ('(guideline[pt] OR "practice guideline"[pt] OR guideline*[ti] OR consensus[ti] OR "scientific statement"[ti] '
                   'OR "position statement"[ti] OR "position paper"[ti] OR diretriz*[ti] OR posicionamento[ti] OR "expert consensus"[ti])')


def baixar(url, timeout=120, tentativas=3):
    for i in range(tentativas):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception:
            if i == tentativas - 1:
                raise
            time.sleep(3 * (i + 1))


def hoje():
    return datetime.date.today().strftime("%Y.%m.%d")


def salvar(nome, obj):
    caminho = os.path.join(DADOS, nome)
    with open(caminho, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
    print(f"  ✔ {nome}: {len(obj.get('itens', []))} itens ({os.path.getsize(caminho)//1024} KB)")


def ler_csv(conteudo):
    for enc in ("utf-8-sig", "cp1252", "latin-1"):
        try:
            texto = conteudo.decode(enc)
            break
        except UnicodeDecodeError:
            continue
    leitor = csv.DictReader(io.StringIO(texto), delimiter=";")
    leitor.fieldnames = [c.strip().upper() for c in leitor.fieldnames]
    return leitor


# ---------------- ANVISA: registros ----------------
def anvisa_registros(conteudo=None):
    conteudo = conteudo or baixar(ANVISA + "DADOS_ABERTOS_MEDICAMENTOS.csv", 600)
    vistos, itens = set(), []
    for l in ler_csv(conteudo):
        g = lambda k: html.unescape((l.get(k) or "").strip())
        sit = g("SITUACAO_REGISTRO").upper()
        if sit and not (sit.startswith("ATIV") or sit.startswith("V")):  # somente "Ativo"/"Válido"
            continue
        reg, prod = g("NUMERO_REGISTRO_PRODUTO"), g("NOME_PRODUTO")
        if not prod or (reg, prod) in vistos:
            continue
        vistos.add((reg, prod))
        venc = g("DATA_VENCIMENTO_REGISTRO")
        if len(venc) == 6 and venc.isdigit():  # formato MMAAAA
            venc = venc[:2] + "/" + venc[2:]
        itens.append([prod.title(), g("PRINCIPIO_ATIVO").lower(), g("EMPRESA_DETENTORA_REGISTRO").split(" - ", 1)[-1].title(),
                      reg, g("CATEGORIA_REGULATORIA"), g("CLASSE_TERAPEUTICA").capitalize(), venc])
    itens.sort(key=lambda x: x[0])
    return {"versao": hoje(), "fonte": "ANVISA – Dados Abertos: medicamentos com registro ativo",
            "colunas": ["produto", "principio_ativo", "empresa", "registro", "categoria", "classe", "vencimento"], "itens": itens}


# ---------------- ANVISA/CMED: preços ----------------
def anvisa_precos():
    leitor = ler_csv(baixar(ANVISA + "TA_PRECO_MEDICAMENTO.csv", 600))
    cols = leitor.fieldnames

    def achar(*partes):
        for c in cols:
            if all(p in c for p in partes):
                return c
        return None
    c = {k: achar(*v) for k, v in {
        "sub": ("SUBST",), "lab": ("LABORAT",), "prod": ("PRODUTO",), "apr": ("APRESENTA",),
        "tipo": ("TIPO DE PRODUTO",), "pf": ("PF SEM",), "pmc0": ("PMC 0",), "pmc18": ("PMC 18 %",),
        "pmc20": ("PMC 20 %",), "hosp": ("RESTRI", "HOSPITALAR"), "tarja": ("TARJA",), "ean": ("EAN 1",)}.items()}
    c["prod"] = next((x for x in cols if x == "PRODUTO"), c["prod"])
    c["pmc18"] = next((x for x in cols if x.startswith("PMC 18") and "ALC" not in x), c["pmc18"])
    c["pmc20"] = next((x for x in cols if x.startswith("PMC 20 ") and "ALC" not in x), c["pmc20"])
    itens = []
    for l in leitor:
        g = lambda k: html.unescape((l.get(c[k]) or "").strip()) if c[k] else ""
        if not g("prod"):
            continue
        itens.append([g("prod").title(), g("sub").lower(), g("apr"), g("lab").title(), g("tipo"),
                      g("pf"), g("pmc0"), g("pmc18"), g("pmc20"), g("tarja"), g("hosp"), g("ean")])
    itens.sort(key=lambda x: (x[0], x[2]))
    return {"versao": hoje(), "fonte": "ANVISA / CMED – Lista de preços de medicamentos (TA_PRECO_MEDICAMENTO.csv). PF = preço fábrica; PMC = preço máximo ao consumidor (por alíquota de ICMS).",
            "colunas": ["produto", "substancia", "apresentacao", "laboratorio", "tipo", "pf_sem_impostos", "pmc_0", "pmc_18", "pmc_20", "tarja", "restricao_hospitalar", "ean"],
            "itens": itens}


# ---------------- Notícias (RSS) ----------------
def ler_rss(url, fonte, limite=30):
    raiz = ET.fromstring(baixar(url, 60))
    itens = []
    for it in raiz.iter():
        if not (it.tag.endswith("}item") or it.tag == "item"):
            continue
        d = {ch.tag.split("}")[-1]: (ch.text or "").strip() for ch in it}
        titulo, link = d.get("title", ""), d.get("link", "")
        data = d.get("date") or d.get("pubDate") or ""
        try:
            data = (email.utils.parsedate_to_datetime(data) if "," in data else datetime.datetime.fromisoformat(data[:19])).strftime("%Y-%m-%d")
        except Exception:
            data = data[:10]
        if titulo and link:
            itens.append({"titulo": html.unescape(titulo), "link": link, "data": data, "fonte": fonte})
    return itens[:limite]


def noticias():
    h = datetime.date.today()
    meses = [(h.year, h.month), ((h.year - 1, 12) if h.month == 1 else (h.year, h.month - 1))]
    itens = []
    for a, m in meses:
        url = f"https://www.gov.br/saude/pt-br/assuntos/noticias/{a}/{MESES[m-1]}/RSS"
        try:
            itens += ler_rss(url, "Ministério da Saúde")
        except Exception as e:
            print("  aviso: Ministério da Saúde", a, m, e)
    try:
        itens += [dict(x, fonte="SBC – Arquivos Brasileiros de Cardiologia") for x in ler_rss("https://abccardiol.org/feed/", "SBC")]
    except Exception as e:
        print("  aviso: ABC Cardiol", e)
    itens.sort(key=lambda x: x["data"], reverse=True)
    if not itens:
        return None
    return {"versao": hoje() + "." + datetime.datetime.now().strftime("%H%M"),
            "fonte": "Ministério da Saúde (gov.br) e Sociedade Brasileira de Cardiologia (abccardiol.org)", "itens": itens[:80]}


# ---------------- Cardiologia (PubMed) ----------------
def eutils(rota, **p):
    p.update(tool="jamumedicina", retmode="json")
    url = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/" + rota + "?" + urllib.parse.urlencode(p)
    time.sleep(0.4)  # limite de 3 req/s do NCBI
    return json.loads(baixar(url, 60))


def cardiologia(anos=6, por_soc=40):
    itens = []
    inicio = datetime.date.today().year - anos
    for sigla, nome, regiao, revistas, site in SOCIEDADES:
        termo = f"({revistas}) AND {FILTRO_DIRETRIZ} AND {inicio}:3000[dp] NOT (erratum[pt] OR \"published erratum\"[pt] OR correction[ti] OR erratum[ti] OR errata[ti])"
        try:
            ids = eutils("esearch.fcgi", db="pubmed", term=termo, retmax=por_soc, sort="pub_date")["esearchresult"]["idlist"]
            if not ids:
                continue
            res = eutils("esummary.fcgi", db="pubmed", id=",".join(ids))["result"]
        except Exception as e:
            print("  aviso: PubMed", sigla, e)
            continue
        for pmid in res.get("uids", []):
            r = res[pmid]
            if r.get("title", "").lower().startswith(("correction", "erratum", "errata", "corrigendum")):
                continue
            doi = next((a["value"] for a in r.get("articleids", []) if a.get("idtype") == "doi"), "")
            pmc = next((a["value"] for a in r.get("articleids", []) if a.get("idtype") == "pmc"), "")
            itens.append({"soc": sigla, "titulo": r.get("title", "").rstrip("."), "revista": r.get("source", ""),
                          "data": r.get("sortpubdate", "")[:10].replace("/", "-"), "pmid": pmid, "doi": doi,
                          "acesso_aberto": bool(pmc), "idioma": ",".join(r.get("lang", []))})
        print(f"  {sigla}: {len([i for i in itens if i['soc']==sigla])} documentos")
    if not itens:
        return None
    itens.sort(key=lambda x: x["data"], reverse=True)
    return {"versao": hoje(), "fonte": "PubMed (NCBI/NLM) – diretrizes, consensos e posicionamentos publicados nas revistas oficiais das sociedades de cardiologia. Leia o texto completo no site da sociedade.",
            "sociedades": [{"sigla": s, "nome": n, "regiao": r, "site": u} for s, n, r, _, u in SOCIEDADES],
            "itens": itens}


def diretrizes(anos=5, por_tema=4):
    """Para cada condição de Especialidades, busca no PubMed as diretrizes/revisões mais recentes."""
    with open(os.path.join(DADOS, "protocolos.json"), encoding="utf-8") as f:
        prot = json.load(f)
    inicio = datetime.date.today().year - anos
    out = {}
    for p in prot["itens"]:
        q = p.get("busca")
        if not q:
            continue
        termo = (f"({q}) AND (guideline[pt] OR practice guideline[pt] OR consensus[ti] OR guideline*[ti] OR recommendation*[ti] OR systematic review[pt]) "
                 f"AND {inicio}:3000[dp] AND hasabstract NOT (erratum[pt] OR correction[ti])")
        try:
            ids = eutils("esearch.fcgi", db="pubmed", term=termo, retmax=por_tema, sort="relevance")["esearchresult"]["idlist"]
            if not ids:
                continue
            res = eutils("esummary.fcgi", db="pubmed", id=",".join(ids))["result"]
        except Exception as e:
            print("  aviso:", p["titulo"], e)
            continue
        l = []
        for pmid in res.get("uids", []):
            r = res[pmid]
            doi = next((a["value"] for a in r.get("articleids", []) if a.get("idtype") == "doi"), "")
            l.append({"t": r.get("title", "").rstrip("."), "j": r.get("source", ""), "d": r.get("sortpubdate", "")[:10].replace("/", "-"), "pmid": pmid, "doi": doi})
        l.sort(key=lambda x: x["d"], reverse=True)
        out[p["titulo"]] = l
    print(f"  {len(out)} condições com referências")
    if not out:
        return None
    return {"versao": hoje(), "fonte": "PubMed (NCBI/NLM) – diretrizes, consensos e revisões sistemáticas recentes por condição.", "itens": out}


# ---------------- Manifest ----------------
def gerar_manifest():
    m = {"gerado_em": datetime.datetime.now().isoformat(timespec="seconds"), "arquivos": {}}
    for nome in sorted(os.listdir(DADOS)):
        if not nome.endswith(".json") or nome == "manifest.json":
            continue
        with open(os.path.join(DADOS, nome), "rb") as f:
            bruto = f.read()
        try:
            versao = json.loads(bruto).get("versao", "")
        except Exception:
            versao = ""
        m["arquivos"][nome[:-5]] = {"arquivo": nome, "versao": versao, "sha1": hashlib.sha1(bruto).hexdigest()[:12], "tamanho": len(bruto)}
    with open(os.path.join(DADOS, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(m, f, ensure_ascii=False, indent=1)
    print("  ✔ manifest.json:", ", ".join(m["arquivos"]))


TAREFAS = {
    "registros": ("anvisa_registros.json", anvisa_registros),
    "precos": ("anvisa_precos.json", anvisa_precos),
    "noticias": ("noticias.json", noticias),
    "cardiologia": ("cardiologia.json", cardiologia),
    "diretrizes": ("diretrizes.json", diretrizes),
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--offline", action="store_true")
    ap.add_argument("--so", nargs="*", choices=list(TAREFAS), help="executar só estas fontes")
    a = ap.parse_args()
    falhas = 0
    if not a.offline:
        for chave in (a.so or TAREFAS):
            arquivo, fn = TAREFAS[chave]
            print(f"→ {chave}…")
            try:
                r = fn()
                if r and r.get("itens"):
                    salvar(arquivo, r)
                else:
                    print("  (sem dados novos; mantida a versão anterior)")
            except Exception as e:
                falhas += 1
                print(f"  ERRO em {chave}: {e} (mantida a versão anterior)", file=sys.stderr)
    gerar_manifest()
    return 1 if falhas == len(a.so or TAREFAS) and not a.offline else 0


if __name__ == "__main__":
    sys.exit(main())
