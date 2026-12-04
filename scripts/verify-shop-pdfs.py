"""Read-only acceptance checks for public study guides and report samples.

Run with a Python environment containing pypdf. No file generation, network,
production request, payment, dependency installation or artifact mutation occurs.
Visual page inspection remains a separate release requirement.
"""

import json
import re
import unicodedata
from pathlib import Path

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]


def normalized(value):
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", value))


def require(condition, message):
    if not condition:
        raise AssertionError(message)


def contains(text, phrase, label):
    require(normalized(phrase) in normalized(text), f"{label}: missing {phrase!r}")


def check_guides():
    source = json.loads((ROOT / "reading-core/content/birth-chart-foundations.json").read_text())
    for locale in ("en", "ru", "es", "de"):
        relative = f"reading-core/public/shop/birth-chart-foundations-{locale}.pdf"
        reader = PdfReader(ROOT / relative, strict=True)
        require(len(reader.pages) == 4, f"{relative}: expected four complete pages")
        require(reader.trailer["/Root"].get("/Lang") == locale, f"{relative}: catalog language mismatch")
        require(reader.metadata.title == source[locale]["title"], f"{relative}: title mismatch")
        require(reader.metadata.subject == source[locale]["subtitle"], f"{relative}: subject mismatch")
        for index, (page, expected) in enumerate(zip(reader.pages, source[locale]["pages"]), 1):
            text = page.extract_text() or ""
            label = f"{relative} page {index}"
            require(len(text) > 500, f"{label}: missing substantive text")
            contains(text, expected["title"], label)
            contains(text, expected["intro"], label)
            for heading, paragraph in expected.get("sections", []):
                contains(text, heading, label)
                contains(text, paragraph, label)
            for field in expected.get("fields", []):
                contains(text, field, label)
            contains(text, expected["prompt"], label)
            contains(text, source[locale]["disclaimer"], label)
            contains(text, source[locale]["rights"], label)
            contains(text, f"{index} / 4", label)
            if index == 4:
                contains(text, source[locale]["references"], label)
                contains(text, f"free-reading?lang={locale}", label)
        print(f"PASS {relative}: strict parse, language, metadata, complete localized content, limits and worksheet")


def check_samples():
    metadata = {
        "en": ("Fictional sample", "Three selected pages from a fictional report", {"western": "Western astrology", "vedic": "Vedic astrology", "tarot": "Tarot"}),
        "ru": ("Вымышленный образец", "Три выбранные страницы вымышленного отчёта", {"western": "Западная астрология", "vedic": "Ведическая астрология", "tarot": "Таро"}),
        "es": ("Ejemplo ficticio", "Tres páginas seleccionadas de un informe ficticio", {"western": "Astrología occidental", "vedic": "Astrología védica", "tarot": "Tarot"}),
        "de": ("Fiktives Muster", "Drei ausgewählte Seiten eines fiktiven Berichts", {"western": "Westliche Astrologie", "vedic": "Vedische Astrologie", "tarot": "Tarot"}),
    }
    # These words establish actual professional/scientific limits, not just a fictional badge.
    limits = {
        "en": ("scientific", "medical", "legal", "financial"),
        "ru": ("научн", "медицин", "юридическ", "финансов"),
        "es": ("científic", "médic", "jurídic", "financier"),
        "de": ("wissenschaftlich", "medizinisch", "rechtlich", "finanziell"),
    }
    tarot_identity = {
        "en": "Fictional three-card example · no birth details used",
        "ru": "Вымышленный пример трёх карт · без данных рождения",
        "es": "Ejemplo ficticio de tres cartas · sin datos de nacimiento",
        "de": "Fiktives Beispiel mit drei Karten · ohne Geburtsdaten",
    }
    sun_exercise = {
        "en": "Which part of a task could you explain openly to someone who was not involved?",
        "ru": "Какую часть задачи вы могли бы понятно объяснить человеку, который в ней не участвовал?",
        "es": "¿Qué parte de una tarea podrías explicar con claridad a alguien que no haya participado?",
        "de": "Welchen Teil einer Aufgabe könnten Sie einer unbeteiligten Person verständlich erklären?",
    }
    for locale, (fictional, subject, kinds) in metadata.items():
        for kind, kind_title in kinds.items():
            relative = f"reading-core/public/samples/{locale}/{kind}.pdf"
            reader = PdfReader(ROOT / relative, strict=True)
            require(len(reader.pages) == 3, f"{relative}: expected three selected pages")
            require(reader.metadata.title == f"Karma Life Design — {kind_title} — {fictional}", f"{relative}: unlocalized title")
            require(reader.metadata.subject == subject, f"{relative}: unlocalized subject")
            texts = [page.extract_text() or "" for page in reader.pages]
            for index, text in enumerate(texts, 1):
                require(len(text) > 80, f"{relative} page {index}: missing text")
                for term in limits[locale]:
                    contains(text.lower(), term, f"{relative} page {index}: disclaimer")
            if kind == "tarot":
                contains(texts[0], tarot_identity[locale], relative)
                require("Alex Morgan" not in texts[0] and "Алекс Морган" not in texts[0], f"{relative}: birth-data persona on Tarot cover")
                contains(texts[2], sun_exercise[locale], relative)
                for text in texts:
                    contains(text.lower(), "таро" if locale == "ru" else "tarot", relative)
            if kind == "western":
                for degree in ("22.34", "18.48", "11.72", "6.39", "23.72", "4.14", "24.93", "9.59", "14.57", "17.06"):
                    contains(texts[1], degree + "°", f"{relative}: supplied chart facts")
            if kind == "vedic":
                for degree in ("27.72", "18.97", "16.47"):
                    contains(texts[1], degree + "°", f"{relative}: supplied chart facts")
            print(f"PASS {relative}: strict parse, localized metadata, per-page limits and relevant sample facts")


if __name__ == "__main__":
    check_guides()
    check_samples()
    print("PASS 16 PDFs / 52 pages. Visual layout approval is recorded separately in docs/shop/release/PDF-QA.md.")
