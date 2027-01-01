"""Run python3 tests/check_pages.py before publishing the static site."""

from collections import defaultdict
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
LANGUAGES = ("de", "en", "fr")


def filename(group, lang):
    if lang == "de":
        return f"{group}.html"
    return f"{lang}.html" if group == "index" else f"{group}-{lang}.html"


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.tags = defaultdict(list)
        self.ids = set()
        self.footer = []
        self.in_footer = False
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.tags[tag].append(attrs)
        if "id" in attrs:
            assert attrs["id"] not in self.ids, f"Duplicate ID {attrs['id']}"
            self.ids.add(attrs["id"])
        if tag == "footer":
            self.in_footer = True
        if tag == "a" and self.in_footer:
            self.footer.append(attrs["href"])

    def handle_endtag(self, tag):
        if tag == "footer":
            self.in_footer = False


def check(name, group, lang):
    page = pages[name]
    tags = page.tags
    assert tags["html"][0]["lang"] == lang
    for tag in ("title", "nav", "main", "h1", "footer"):
        assert len(tags[tag]) == 1, tag
    assert any(m.get("name") == "description" and m["content"] for m in tags["meta"])
    assert not tags["style"], "Add shared styles to the CSS files"
    css = [a["href"] for a in tags["link"] if a.get("rel") == "stylesheet"]
    assert "site.css" in css
    assert ("home.css" if group == "index" else "legal.css") in css
    scripts = [s["src"] for s in tags["script"]]
    assert "site.js" in scripts
    for asset in css + scripts:
        if not urlsplit(asset).scheme:
            assert (ROOT / asset).is_file(), asset

    expected = {loc: filename(group, loc) for loc in LANGUAGES}
    alternates = [a for a in tags["link"] if a.get("rel") == "alternate"]
    switches = [a for a in tags["a"] if "hreflang" in a]
    for links in (alternates, switches):
        assert len(links) == len(expected)
        assert {a["hreflang"]: a["href"] for a in links} == expected
    assert [a["lang"] for a in switches if a.get("aria-current") == "page"] == [lang]
    assert page.footer == [filename(g, lang) for g in groups if g != "index"]
    for a in tags["a"]:
        target = urlsplit(a["href"])
        if target.scheme or target.netloc:
            continue
        dest = target.path or name
        assert dest in pages, dest
        assert pages[dest].tags["html"][0]["lang"] == a.get("hreflang", lang), dest
        if target.fragment:
            assert target.fragment in pages[dest].ids, a["href"]


pages = {path.name: Page(path) for path in ROOT.glob("*.html")}
groups = ("index", "impressum", "datenschutz", "agb", "terms", "cookie-richtlinie", "data-deletion")
expected_files = {filename(group, lang) for group in groups for lang in LANGUAGES}
assert pages.keys() == expected_files, f"Missing or unexpected pages: {pages.keys() ^ expected_files}"
for group in groups:
    counts = set()
    for lang in LANGUAGES:
        name = filename(group, lang)
        try:
            check(name, group, lang)
        except (AssertionError, KeyError) as error:
            raise AssertionError(f"{name}: {error}") from error
        counts.add(tuple(len(pages[name].tags[tag]) for tag in ("h2", "h3", "li", "details", "tr")))
    assert len(counts) == 1, f"Different content structure across translations: {group}"
print(f"OK: {len(pages)} pages, {len(groups)} groups, language links, assets and internal anchors")
