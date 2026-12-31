"""Збірае лёгкі birds.js для сайта з data.js, даведнікаў eBird і ID iNaturalist.

Запуск з любой папкі:  python3 tools/build_birds.py
Запускайце пасля кожнай змены data.js, ebird*.js або inat_taxa.json.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Віды, якія eBird цяпер лічыць падвідамі: назва ў data.js -> назва ў eBird.
EBIRD_NAMES = {
    "Falco peregrinoides": "Falco peregrinus pelegrinoides",
    "Acanthis hornemanni": "Acanthis flammea hornemanni/exilipes",
}


def load_array(name):
    text = (ROOT / name).read_text(encoding="utf-8")
    return json.loads(text[text.index("["):].rstrip().rstrip(";"))


def by_latin(name):
    result = {}
    for row in load_array(name):
        result.setdefault(row["sciName"], row)
    return result


def main():
    english = by_latin("ebird.js")
    polish = by_latin("ebird_pl.js")
    portuguese = by_latin("ebird_pt_pt.js")
    taxa = json.loads((ROOT / "tools/inat_taxa.json").read_text(encoding="utf-8"))

    birds = []
    for row in load_array("data.js"):
        latin = row["Лацінская назва"]
        key = EBIRD_NAMES.get(latin, latin)
        bird = {
            "la": latin,
            "be": row["Беларуская назва"],
            "en": english.get(key, {}).get("comName"),
            "pt": portuguese.get(key, {}).get("comName"),
            "pl": polish.get(key, {}).get("comName"),
            "ru": row["Руская назва"],
            "ebird": english.get(key, {}).get("speciesCode"),
            "inat": str(taxa[latin]) if latin in taxa else None,
        }
        missing = [field for field, value in bird.items() if not value]
        if missing:
            print(f"Няма дадзеных: {latin}: {', '.join(missing)}")
        birds.append(bird)

    lines = ",\n".join(
        json.dumps(b, ensure_ascii=False, separators=(",", ":")) for b in birds
    )
    (ROOT / "birds.js").write_text(
        "// Створана tools/build_birds.py, не рэдагуйце ўручную.\n"
        f"const birds = [\n{lines}\n];\n",
        encoding="utf-8",
    )
    print(f"birds.js: {len(birds)} птушак")


if __name__ == "__main__":
    main()
