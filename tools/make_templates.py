"""Build the downloadable templates in site/descargas/ from the texts in site/i18n/*.json.

Run from the project root (needs openpyxl):
    python3 tools/make_templates.py
For each language it writes:
  matriz-indicadores-<lang>.xlsx  sheet with the matrix (municipal example as first row) + sheet with instructions
  matriz-indicadores-<lang>.csv   same columns and example row (UTF-8 with BOM; ";" in es/pt so Excel opens it in columns, "," in en)
  lista-privacidad-<lang>.txt     the nine checklist points
Everything comes from this case study's own texts: nothing from the organization.
"""
import csv
import html
import io
import json
import re
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.table import Table, TableStyleInfo

SITE = Path("site")
OUT = SITE / "descargas"
OUT.mkdir(exist_ok=True)

def plain(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s)).strip()

TEXT = {
    "es": {
        "sheet": "Matriz", "help": "Cómo usarla", "title": "Matriz de indicadores",
        "steps": [
            "Una fila por indicador. Si un objetivo tiene varios indicadores, repetí el objetivo en cada fila.",
            "Empezá por los objetivos del plan de la institución y recién después definí las actividades y los indicadores.",
            "Definición: escribí qué se cuenta exactamente, para que dos personas midan lo mismo.",
            "Línea de base y meta: el valor al empezar y el valor esperado, con fecha.",
            "Fuente, frecuencia y responsable: de dónde sale el dato, cada cuánto se mide y quién lo carga.",
            "Reporte: a quién se informa y en qué formato (informe, panel público, reunión).",
            "La primera fila es un ejemplo ilustrativo: borrala o reemplazala.",
            "Si vas a juntar datos personales, revisá antes la lista de verificación de privacidad.",
        ],
        "source": "Plantilla genérica de Emanuel Otazu, a partir de su caso de estudio «Medir sin exponer a nadie: una experiencia en Tanzania»: https://tanzania.emanuelotazu.com",
        "check_intro": "Lista de verificación: antes de recolectar datos demográficos",
        "check_note": "Es una guía para empezar, no asesoría legal: conviene revisarla con un profesional.",
    },
    "pt": {
        "sheet": "Matriz", "help": "Como usar", "title": "Matriz de indicadores",
        "steps": [
            "Uma linha por indicador. Se um objetivo tem vários indicadores, repita o objetivo em cada linha.",
            "Comece pelos objetivos do plano da instituição e só depois defina as atividades e os indicadores.",
            "Definição: escreva o que se conta exatamente, para que duas pessoas meçam a mesma coisa.",
            "Linha de base e meta: o valor no início e o valor esperado, com data.",
            "Fonte, frequência e responsável: de onde vem o dado, a cada quanto tempo se mede e quem registra.",
            "Relatório: para quem se informa e em que formato (relatório, painel público, reunião).",
            "A primeira linha é um exemplo ilustrativo: apague-a ou substitua-a.",
            "Se for reunir dados pessoais, revise antes a lista de verificação de privacidade.",
        ],
        "source": "Modelo genérico de Emanuel Otazu, a partir do seu estudo de caso “Medir sem expor ninguém: uma experiência na Tanzânia”: https://tanzania.emanuelotazu.com/?desde=pt",
        "check_intro": "Lista de verificação: antes de coletar dados demográficos",
        "check_note": "É um guia para começar, não assessoria jurídica: vale revisá-lo com um profissional.",
    },
    "en": {
        "sheet": "Matrix", "help": "How to use it", "title": "Indicator matrix",
        "steps": [
            "One row per indicator. If a goal has several indicators, repeat the goal on each row.",
            "Start from the goals in the institution's plan, and only then define activities and indicators.",
            "Definition: write exactly what is counted, so that two people measure the same thing.",
            "Baseline and target: the value at the start and the expected value, with a date.",
            "Source, frequency and responsibility: where the data come from, how often they are measured and who records them.",
            "Reporting: to whom it is reported and in what format (report, public dashboard, meeting).",
            "The first row is an illustrative example: delete or replace it.",
            "If you will collect personal data, go through the privacy checklist first.",
        ],
        "source": "Generic template by Emanuel Otazu, from his case study “Measuring without exposing anyone: lessons from Tanzania”: https://tanzania.emanuelotazu.com/?desde=en",
        "check_intro": "Checklist: before collecting demographic data",
        "check_note": "This is a starting point, not legal advice: it is worth reviewing with a professional.",
    },
}

COLS = ["mt_goal", "mt_act", "mt_ind", "mt_def", "mt_base", "mt_target", "mt_src", "mt_freq", "mt_resp", "mt_rep"]

for lang, t in TEXT.items():
    d = json.loads((SITE / "i18n" / f"{lang}.json").read_text())["html"]
    head = [plain(d[k]) for k in COLS]
    example = [plain(d[k + "_v"]) for k in COLS]

    # XLSX
    wb = Workbook()
    ws = wb.active
    ws.title = t["sheet"]
    ws.append(head)
    ws.append(example)
    for c in ws[1]:
        c.font = Font(bold=True)
    for row in ws.iter_rows(min_row=2, max_row=40, max_col=len(COLS)):
        for c in row:
            c.alignment = Alignment(wrap_text=True, vertical="top")
    for i, w in enumerate([30, 26, 26, 34, 20, 20, 26, 14, 20, 30]):
        ws.column_dimensions[chr(65 + i)].width = w
    ws.freeze_panes = "A2"
    tab = Table(displayName="Indicadores" if lang != "en" else "Indicators", ref=f"A1:{chr(64 + len(COLS))}2")
    tab.tableStyleInfo = TableStyleInfo(name="TableStyleLight9", showRowStripes=True)
    ws.add_table(tab)

    hs = wb.create_sheet(t["help"])
    hs.column_dimensions["A"].width = 100
    hs.append([t["title"]])
    hs["A1"].font = Font(bold=True, size=14)
    hs.append([""])
    for i, s in enumerate(t["steps"], 1):
        hs.append([f"{i}. {s}"])
    hs.append([""])
    hs.append([t["source"]])
    for row in hs.iter_rows():
        for c in row:
            c.alignment = Alignment(wrap_text=True, vertical="top")
    wb.properties.creator = "Emanuel Otazu"
    wb.properties.title = t["title"]
    wb.save(OUT / f"matriz-indicadores-{lang}.xlsx")

    # CSV
    buf = io.StringIO()
    w = csv.writer(buf, delimiter="," if lang == "en" else ";", lineterminator="\r\n")
    w.writerow(head)
    w.writerow(example)
    (OUT / f"matriz-indicadores-{lang}.csv").write_text("\ufeff" + buf.getvalue(), encoding="utf-8")

    # TXT checklist
    lines = [t["check_intro"], "=" * len(t["check_intro"]), ""]
    for i in range(1, 10):
        lines.append(f"[ ] {i}. {plain(d[f'ck{i}_t'])} {plain(d[f'ck{i}_d'])}")
        lines.append("")
    lines += [t["check_note"], "", t["source"], ""]
    (OUT / f"lista-privacidad-{lang}.txt").write_text("\n".join(lines), encoding="utf-8")

for f in sorted(OUT.iterdir()):
    print(f"{f.name}: {f.stat().st_size} bytes")
