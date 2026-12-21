"""Regression checks for the guides and the next step each one offers."""
from html.parser import HTMLParser
from pathlib import Path
from unittest import TestCase
from urllib.parse import urljoin

ROOT = Path(__file__).resolve().parents[1]


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.links, self.ids, self.meta = set(), set(), {}
        self.base = "https://niuexa.ai/" + path
        self.feed((ROOT / path).read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if "id" in values:
            self.ids.add(values["id"])
        if tag == "a" and values.get("href"):
            self.links.add(urljoin(self.base, values["href"]))
        if tag == "meta":
            key = values.get("name") or values.get("property")
            if key:
                self.meta[key] = values.get("content")


class SearchLandingPages(TestCase):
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
