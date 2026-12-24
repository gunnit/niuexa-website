"""Regression checks for the guides and the next step each one offers."""
from html.parser import HTMLParser
from pathlib import Path
from unittest import TestCase
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://niuexa.ai/"


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.links, self.ids, self.meta = set(), set(), {}
        self.base = SITE + path
        self.media = set()
        self.in_main = self.in_paragraph = False
        self.prose_words = 0
        self.feed((ROOT / path).read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == "main":
            self.in_main = True
        if self.in_main and tag == "p":
            self.in_paragraph = True
        if self.in_main and tag in ("a", "video", "source"):
            ref = values.get("href" if tag == "a" else "src")
            if ref:
                url = urlsplit(urljoin(self.base, ref))
                if url.geturl().startswith(SITE) and url.path.endswith((".mp4", ".pdf")):
                    self.media.add(url.path.lstrip("/"))
        if "id" in values:
            self.ids.add(values["id"])
        if tag == "a" and values.get("href"):
            self.links.add(urljoin(self.base, values["href"]))
        if tag == "meta":
            key = values.get("name") or values.get("property")
            if key:
                self.meta[key.lower()] = values.get("content", "")

    def handle_endtag(self, tag):
        if tag == "main":
            self.in_main = False
        if tag in ("p", "main"):
            self.in_paragraph = False

    def handle_data(self, data):
        if self.in_paragraph:
            self.prose_words += len(data.split())


class SearchLandingPages(TestCase):
    def test_searchable_pages_cover_downloads_and_demos(self):
        products = {p.relative_to(ROOT).as_posix() for p in (ROOT / "assets/products").glob("*.mp4")}
        resources = {p.relative_to(ROOT).as_posix() for p in (ROOT / "downloads").rglob("*.pdf")}
        resources.add("assets/video/niuexa-aeo-geo-pas-v4.mp4")
        covered = set()
        for entry in ElementTree.parse(ROOT / "sitemap.xml").findall("{*}url"):
            url = entry.findtext("{*}loc")
            self.assertTrue(url.startswith(SITE), url)
            path = urlsplit(url).path
            self.assertTrue(path.endswith((".html", "/")), url)
            page = Page((path + "index.html" if path.endswith("/") else path).lstrip("/"))
            self.assertNotRegex(page.meta.get("robots", "").lower(), r"\b(noindex|none)\b", url)
            # Match each product on its video sitemap page to avoid counting the catalogue.
            films = {urlsplit(node.text).path.lstrip("/")
                     for node in entry.findall("{*}video/{*}content_loc")}
            references = page.media & (resources | films)
            if references:
                # Count paragraph text in main, excluding metadata and navigation labels.
                self.assertGreaterEqual(page.prose_words, 30, url)
                covered.update(references)
        missing = (products | resources) - covered
        self.assertFalse(missing, f"Missing searchable pages for {sorted(missing)}")

    def test_links_to_tools_and_services(self):
        for source, targets in {
            "contatti.html": ["#form-column", "mailto:ai@niuexa.ai", "tel:+393516436038"],
            "en/article-ai-consulting-milan.html": ["#discovery-workshop", "/en/consulting.html", "/en/roi-calculator.html"],
            "en/article-why-ai-doesnt-mention-your-company.html": ["#implementation-guide", "https://aeo.niuexa.ai/"],
            "books/ai-agents-field-guide/frameworks.html": ["#dspy-vs-langgraph", "/en/consulting.html"],
            "en/article-first-ai-projects-smb.html": ["/en/roi-calculator.html"],
            "en/tutorial-lead-generation-ai.html": ["/en/roi-calculator.html"],
            "articolo-costi-automazione-guida.html": ["/roi-calculator.html"],
            "consulting.html": ["/ufficio-milano.html", "/sede-torino.html"],
            "en/consulting.html": ["/en/roi-calculator.html"],
            "en/roi-calculator.html": ["/en/contact.html#form-column", "/en/consulting.html"],
            "roi-calculator.html": ["/contatti.html#form-column", "/consulting.html"],
        }.items():
            page = Page(source)
            for target in targets:
                with self.subTest(source=source, target=target):
                    self.assertIn(urljoin(page.base, target), page.links)
                    path, _, anchor = target.partition("#")
                    if anchor:
                        destination = Page(path.lstrip("/")) if path else page
                        self.assertIn(anchor, destination.ids)

    def test_preview_descriptions_match_page_descriptions(self):
        for path in ("products.html", "en/products.html", "consulenza-aeo-geo.html",
                     "contatti.html", "ufficio-milano.html",
                     "en/article-ai-consulting-milan.html",
                     "en/article-why-ai-doesnt-mention-your-company.html",
                     "books/ai-agents-field-guide/frameworks.html",
                     "en/ai-readiness-tool.html", "roi-calculator.html", "en/roi-calculator.html"):
            with self.subTest(path=path):
                meta = Page(path).meta
                self.assertTrue(meta["description"])
                self.assertEqual(meta["description"], meta["og:description"])
                self.assertEqual(meta["description"], meta["twitter:description"])
