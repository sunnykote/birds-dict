"""Збірае birds.js, старонкі птушак (birds/), sitemap.xml і _redirects з data.js, даведнікаў eBird і ID iNaturalist.

Запуск з любой папкі:  python3 tools/build_birds.py
Запускайце пасля кожнай змены data.js, ebird*.js, inat_taxa.json або bird_page.html.
"""
import json
import shutil
from html import escape
from pathlib import Path
from string import Template

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://european-birds.netlify.app"
NAME_ROWS = [("la", "Лацінская"), ("en", "Англійская"), ("pt", "Партугальская"), ("uk", "Украінская"),
             ("pl", "Польская"), ("ru", "Руская")]

# Віды, якія eBird цяпер лічыць падвідамі: назва ў data.js -> назва ў eBird.
EBIRD_NAMES = {
    "Falco peregrinoides": "Falco peregrinus pelegrinoides",
    "Acanthis hornemanni": "Acanthis flammea hornemanni/exilipes",
}

# Новая лацінская назва (eBird 2026) -> ранейшая. Па ранейшай птушку знаходзяць даведнікі ebird*.js,
# пошук на сайце і старыя адрасы старонак.
FORMER_NAMES = {
    "Nannus troglodytes": "Troglodytes troglodytes",
    "Grus virgo": "Anthropoides virgo",
    "Schoeniclus schoeniclus": "Emberiza schoeniclus",
    "Schoeniclus pusillus": "Emberiza pusilla",
    "Schoeniclus rusticus": "Emberiza rustica",
    "Schoeniclus aureolus": "Emberiza aureola",
    "Schoeniclus chrysophrys": "Emberiza chrysophrys",
    "Schoeniclus rutilus": "Emberiza rutila",
    "Schoeniclus spodocephalus": "Emberiza spodocephala",
    "Melophus melanocephalus": "Emberiza melanocephala",
    "Melophus bruniceps": "Emberiza bruniceps",
    "Fringillaria striolata": "Emberiza striolata",
}

# Коды, якія eBird змяніў у 2026 годзе; у ebird*.js яшчэ ранейшыя.
EBIRD_CODES = {
    "Butorides striata": "strher2",
    "Numenius phaeopus": "whimbr5",
    "Tringa semipalmata": "willet2",
    "Apus affinis": "y00960",
    "Muscicapa striata": "spofly2",
    "Oenanthe lugens": "mouwhe14",
}

# Брытанскія назвы, якія eBird запісвае нязручна для слоўніка (падвіды і падвойныя назвы).
BRITISH_NAMES = {
    "Cygnus columbianus bewickii": "Bewick's Swan",
    "Anas crecca": "Eurasian Teal",
    "Motacilla alba": "White Wagtail",
    "Acanthis hornemanni": "Arctic Redpoll",
}

# Украінскія назвы, якіх няма ў eBird або якія там запісаны як падвід (паводле ўкраінскай Вікіпедыі).
UKRAINIAN_NAMES = {
    "Cygnus columbianus bewickii": "Лебідь малий",
    "Falco peregrinoides": "Сапсан рудоголовий",
    "Tringa semipalmata": "Коловодник американський",
    "Oenanthe lugens": "Кам'янка чорноспинна",
    "Acanthis hornemanni": "Чечітка біла",
}


def load_array(name):
    text = (ROOT / name).read_text(encoding="utf-8")
    return json.loads(text[text.index("["):].rstrip().rstrip(";"))


def by_latin(name):
    result = {}
    for row in load_array(name):
        result.setdefault(row["sciName"], row)
    return result


def latin_path(latin):
    """Адрас старонкі; такі ж будуе birdPage у script.js."""
    return f"/birds/{latin.lower().replace(' ', '-')}/"


def page_path(bird):
    return latin_path(bird["la"])


def bird_page(template, bird, relatives):
    rows = []
    for key, label in NAME_ROWS:
        css = ' class="latin"' if key == "la" else ""
        rows.append(f'                <dt>{label}</dt><dd{css} lang="{key}">{escape(bird[key] or "Няма дадзеных")}</dd>')
    related = ""
    if relatives:
        items = "\n".join(
            f'                    <li><a href="{page_path(other)}">{escape(other["be"])}</a></li>' for other in relatives
        )
        related = (
            '            <nav class="relatives" aria-labelledby="relatives-title">\n'
            '                <h2 id="relatives-title">Птушкі таго ж роду</h2>\n'
            f"                <ul>\n{items}\n                </ul>\n            </nav>"
        )
    other_names = ", ".join(bird[key] for key in ("la", "en", "uk", "pl", "pt", "ru") if bird[key])
    return template.substitute(
        title=escape(f"{bird['be']} ({bird['la']}) — Птушыны слоўнік"),
        description=escape(f"{bird['be']}: {other_names}. Назвы птушкі на сямі мовах, фота і голас."),
        url=SITE + page_path(bird),
        name=escape(bird["be"]),
        names="\n".join(rows),
        related=related,
        data=json.dumps(bird, ensure_ascii=False).replace("<", "\\u003c"),
    )


def write_pages(birds):
    paths = [page_path(bird) for bird in birds]
    if len(set(paths)) != len(paths):
        raise SystemExit("Дзве птушкі атрымалі аднолькавы адрас старонкі")
    template = Template((ROOT / "tools/bird_page.html").read_text(encoding="utf-8"))
    genera = {}
    for bird in birds:
        genera.setdefault(bird["la"].split()[0], []).append(bird)
    shutil.rmtree(ROOT / "birds", ignore_errors=True)  # каб не заставаліся старонкі выдаленых птушак
    for bird, path in zip(birds, paths):
        relatives = [other for other in genera[bird["la"].split()[0]] if other is not bird]
        folder = ROOT / path.strip("/")
        folder.mkdir(parents=True)
        (folder / "index.html").write_text(bird_page(template, bird, relatives), encoding="utf-8")
    redirects = [f"{latin_path(former)} {latin_path(latin)} 301" for latin, former in FORMER_NAMES.items()]
    (ROOT / "_redirects").write_text("\n".join(redirects) + "\n", encoding="utf-8")
    urls = "\n".join(f"  <url><loc>{SITE}{path}</loc></url>" for path in ["/", *paths])
    (ROOT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}\n</urlset>\n',
        encoding="utf-8",
    )
    print(f"birds/: {len(paths)} старонак, sitemap.xml: {len(paths) + 1} адрасоў")


def main():
    english = by_latin("ebird.js")
    polish = by_latin("ebird_pl.js")
    portuguese = by_latin("ebird_pt_pt.js")
    # Код eBird -> брытанская назва, толькі дзе яна адрозніваецца ад амерыканскай у ebird.js.
    # Крыніца: api.ebird.org/v2/ref/taxonomy/ebird?fmt=json&locale=en_UK
    british = json.loads((ROOT / "tools/british_names.json").read_text(encoding="utf-8"))
    # Лацінская назва -> украінская. Крыніца: той жа адрас eBird з locale=uk
    ukrainian = json.loads((ROOT / "tools/ukrainian_names.json").read_text(encoding="utf-8"))
    taxa = json.loads((ROOT / "tools/inat_taxa.json").read_text(encoding="utf-8"))

    birds = []
    for row in load_array("data.js"):
        latin = row["Лацінская назва"]
        former = FORMER_NAMES.get(latin)
        key = EBIRD_NAMES.get(latin) or former or latin
        code = english.get(key, {}).get("speciesCode")
        american = english.get(key, {}).get("comName")
        bird = {
            "la": latin,
            "be": row["Беларуская назва"],
            "en": BRITISH_NAMES.get(latin) or british.get(code, american),
            "pt": portuguese.get(key, {}).get("comName"),
            "pl": polish.get(key, {}).get("comName"),
            "uk": UKRAINIAN_NAMES.get(latin) or ukrainian.get(latin),
            "ru": row["Руская назва"],
            "ebird": EBIRD_CODES.get(latin, code),
            "inat": str(taxa[latin]) if latin in taxa else None,
        }
        missing = [field for field, value in bird.items() if not value]
        if missing:
            print(f"Няма дадзеных: {latin}: {', '.join(missing)}")
        if american and american != bird["en"]:
            bird["us"] = american  # не паказваецца, толькі для пошуку
        if former:
            bird["old"] = former  # таксама толькі для пошуку
        birds.append(bird)

    lines = ",\n".join(
        json.dumps(b, ensure_ascii=False, separators=(",", ":")) for b in birds
    )
    (ROOT / "birds.js").write_text(
        "// Створана tools/build_birds.py, не рэдагуйце ўручную.\n"
        f"const birds = [\n{lines}\n];\n",
        encoding="utf-8",
    )
    (ROOT / "netlify/bot/birds.mjs").write_text(
        "// Створана tools/build_birds.py для тэлеграм-бота, не рэдагуйце ўручную.\n"
        f"export default [\n{lines}\n];\n",
        encoding="utf-8",
    )
    print(f"birds.js: {len(birds)} птушак")
    write_pages(birds)


if __name__ == "__main__":
    main()
