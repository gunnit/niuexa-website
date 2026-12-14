"""The press list must work as delivered HTML, before the site scripts run."""
import json
import re
from html import unescape
from pathlib import Path
from unittest import TestCase
from urllib.parse import urlsplit


ROOT = Path(__file__).resolve().parents[1]
PRESS = "rassegna-stampa.html"
URL = "https://niuexa.ai/" + PRESS


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


class PressArchive(TestCase):
    def test_published_sources_match_structured_data(self):
        page = read(PRESS)
        self.assertIn(f'rel="canonical" href="{URL}"', page)
        self.assertIn(f"<loc>{URL}</loc>", read("sitemap.xml"))
        data = json.loads(re.search(
            r'<script type="application/ld\+json">(.*?)</script>', page, re.S
        ).group(1))
        self.assertEqual(data["@type"], "CollectionPage")
        self.assertEqual(data["url"], URL)
        listing = data["mainEntity"]
        items = listing["itemListElement"]
        main = page.split("<main ", 1)[1].split("</main>", 1)[0]
        links = [unescape(href) for href in re.findall(r'<li>\s*<a href="([^"]+)"', main)]
        self.assertTrue(links)
        self.assertEqual(len(set(links)), len(links))
        self.assertEqual(listing["numberOfItems"], len(links))
        self.assertEqual([x["url"] for x in items], links)
        self.assertEqual([x["position"] for x in items], list(range(1, len(links) + 1)))
        for link in links:
            self.assertEqual(urlsplit(link).scheme, "https")
            self.assertNotEqual(urlsplit(link).hostname, "niuexa.ai")

    def test_links_to_press_topics_resolve(self):
        page = read(PRESS)
        for fragment in re.findall(r'href="#([^"]+)"', page):
            self.assertIn(f'id="{fragment}"', page)
        for path in ("index.html", "chi-siamo.html", "gregor-maric.html", "consulting.html",
                     "consulenza-aeo-geo.html", "riconoscimenti.html", "eventi-ai-aziende/index.html"):
            with self.subTest(path=path):
                main = read(path).split("<main", 1)[1].split("</main>", 1)[0]
                links = re.findall(r'href="/rassegna-stampa\.html(?:#([^"]+))?"', main)
                self.assertTrue(links)
                for fragment in filter(None, links):
                    self.assertIn(f'id="{fragment}"', page)
