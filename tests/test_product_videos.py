"""Product videos must be discoverable and playable from the shipped HTML alone."""
import json
import subprocess
import unittest
from html.parser import HTMLParser
from pathlib import Path
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://niuexa.ai"
NS = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9",
      "v": "http://www.google.com/schemas/sitemap-video/1.1"}


class Players(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.players = []
        self.links = []
        self.schema = []
        self.is_schema = False
        self.html = (ROOT / path).read_text(encoding="utf-8")
        self.feed(self.html)
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "video":
            self.players.append(attrs)
        elif tag == "a":
            self.links.append(attrs.get("href"))
        elif tag == "script":
            self.is_schema = attrs.get("type") == "application/ld+json"

    def handle_endtag(self, tag):
        if tag == "script":
            self.is_schema = False

    def handle_data(self, data):
        if self.is_schema:
            obj = json.loads(data)
            self.schema.extend(obj if isinstance(obj, list) else obj.get("@graph", [obj]))


class ProductVideoTests(unittest.TestCase):
    def test_generated_pages_are_current(self):
        subprocess.run(["node", "build/product-videos.mjs", "--check"], cwd=ROOT, check=True)

    def test_dvr_credits_partner_and_links_to_live_product(self):
        logo = "/img/clienti/n2o-light.webp"
        self.assertTrue((ROOT / logo[1:]).is_file())
        for source in ("products.html", "video-dvr.html"):
            with self.subTest(page=source):
                html = Players(source).html
                if source == "products.html":
                    html = html.split('id="dvr-automatico"', 1)[1].split('</article>', 1)[0]
                self.assertIn("In partnership con N2O", html)
                self.assertIn(f'src="{logo}"', html)
                self.assertIn('class="catalog-action" href="https://dvr-sicurezza.it/"', html)
                self.assertIn('href="/contatti.html#form-column"', html)

    def test_retail_guide_is_linked_and_indexable(self):
        path = "/retail-intelligence.html"
        watch = "/video-retail-intelligence.html"
        demo = "/landing-marketing-agent.html#demo"
        for source in ("products.html", watch[1:]):
            page = Players(source)
            self.assertIn(path, page.links)
            self.assertIn(demo, page.links)
            self.assertIn("/landing-marketing-agent.html", page.links)
        guide = Players(path[1:])
        for link in ("/products.html#retail-intelligence", watch, demo):
            self.assertIn(link, guide.links)
        self.assertIn(f'<link rel="canonical" href="{SITE}{path}">', guide.html)
        self.assertIn("Dati simulati", guide.html)
        self.assertEqual(guide.players[0]["src"], Players(watch[1:]).players[0]["src"])
        sitemap = ElementTree.parse(ROOT / "sitemap.xml")
        self.assertEqual(len(sitemap.findall(f"s:url[s:loc='{SITE}{path}']", NS)), 1)

    def test_compliance_demos_and_team_login(self):
        catalog = Players("products.html")
        path = "/video-compliance.html"
        watch = Players(path[1:])
        entry = catalog.html.split('id="compliance"', 1)[-1].split("</article>", 1)[0]
        for html in (entry, watch.html):
            self.assertIn('href="https://compliance.niuexa.ai/"', html)
            self.assertIn('href="https://compliance.niuexa.ai/login"', html)
            self.assertIn("Team Niuexa", html)
            self.assertIn('href="/contatti.html#form-column"', html)
            self.assertIn('src="/assets/products/compliance.it.vtt"', html)
            self.assertNotIn("assets/screening", html)
        self.assertIn(f'href="{path}"', entry)
        self.assertIn("Alba Studio", watch.html)
        self.assertEqual([v["src"] for v in watch.players], [
            "/assets/products/compliance.mp4", "/assets/products/compliance-chatbot.mp4"])
        self.assertTrue((ROOT / "assets/products/compliance.it.vtt").read_text(encoding="utf-8").startswith("WEBVTT"))

    def test_inthezon_has_its_own_captioned_amazon_demo(self):
        catalog = Players("products.html")
        watch = Players("video-inthezon.html")
        self.assertIn("#inthezon", catalog.links)
        self.assertIn("/products.html#inthezon", watch.links)
        entry = catalog.html.split('id="inthezon"', 1)[1].split("</article>", 1)[0]
        self.assertIn('href="/video-inthezon.html"', entry)
        for html in (entry, watch.html):
            self.assertIn('src="/assets/products/inthezon.mp4"', html)
            self.assertIn('kind="captions" src="/assets/products/inthezon.it.vtt" srclang="it"', html)
            self.assertIn("dati simulati", html.lower())
        captions = (ROOT / "assets/products/inthezon.it.vtt").read_text(encoding="utf-8")
        self.assertTrue(captions.startswith("WEBVTT"))
        self.assertIn("Nuvella", captions)

    def test_catalog_watch_pages_and_sitemap_agree(self):
        catalog = Players("products.html")
        home = Players("index.html")
        sitemap = ElementTree.parse(ROOT / "sitemap.xml")
        listing, = (item for item in catalog.schema if item.get("@type") == "ItemList")
        self.assertEqual(len(catalog.players), listing["numberOfItems"])
        self.assertEqual(len({p["src"] for p in catalog.players}), 11)
        self.assertIn("#retail-intelligence", catalog.links)
        self.assertEqual([p["src"] for p in home.players], ["/assets/products/aeo-analyzer.mp4"])
        for player, item in zip(catalog.players, listing["itemListElement"], strict=True):
            with self.subTest(product=item["item"]["name"]):
                url = item["item"]["subjectOf"]["@id"].split("#")[0]
                self.assertIn(url.removeprefix(SITE), catalog.links)
                watch = Players(url.removeprefix(SITE + "/"))
                videos = [node for node in watch.schema if node.get("@type") == "VideoObject"]
                entries = sitemap.findall(f"s:url[s:loc='{url}']/v:video", NS)
                self.assertEqual(len(watch.players), 2 if url.endswith("/video-compliance.html") else 1)
                self.assertEqual(player["src"], watch.players[0]["src"])
                self.assertEqual(player["poster"], watch.players[0]["poster"])
                for media, video, entry in zip(watch.players, videos, entries, strict=True):
                    for prop, field in [("contentUrl", "content_loc"), ("thumbnailUrl", "thumbnail_loc"),
                                        ("name", "title"), ("uploadDate", "publication_date")]:
                        self.assertEqual(video[prop], entry.findtext(f"v:{field}", namespaces=NS))
                    seconds = entry.findtext("v:duration", namespaces=NS)
                    self.assertEqual(video["duration"], f"PT{seconds}S")
                    minutes, remainder = divmod(int(seconds), 60)
                    self.assertIn(f"<span>{minutes}:{remainder:02d}</span>", watch.html)
                    if media == watch.players[0]:
                        self.assertIn(f"<span>{minutes}:{remainder:02d}</span>", catalog.html)
                    self.assertEqual(SITE + media["src"], video["contentUrl"])
                    self.assertEqual(SITE + media["poster"], video["thumbnailUrl"])
                for media in [player, *watch.players]:
                    self.assertEqual(media["preload"], "none")
                    self.assertNotIn("autoplay", media)
                    self.assertIn("controls", media)
                    self.assertIn("playsinline", media)
