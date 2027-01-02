"""Static half of the usability checks; tests/site-usability-browser.mjs drives a real browser."""
import json
import re
import subprocess
import unittest
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


class FormFields(HTMLParser):
    """Label text and required state of each field a visitor sees by default."""

    def __init__(self, html):
        super().__init__()
        self.labels, self.fields, self.label, self.skip = {}, {}, None, False
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "data-training-fields" in attrs:
            self.skip = True
        elif tag == "label":
            self.label = attrs.get("for")
        elif tag in ("input", "select", "textarea") and attrs.get("type") not in ("hidden", "checkbox"):
            if attrs.get("name") == "message":
                self.skip = False
            if not self.skip and "id" in attrs:
                self.fields[attrs["id"]] = "required" in attrs

    def handle_endtag(self, tag):
        if tag == "label":
            self.label = None

    def handle_data(self, data):
        if self.label:
            self.labels[self.label] = self.labels.get(self.label, "") + data


class SiteUsabilityTests(unittest.TestCase):
    def test_homepage_invitation_describes_the_form_beside_it(self):
        contact = read("index.html").split('id="contact"', 1)[1].split("</section>", 1)[0]
        invitation, form = contact.split("<form", 1)
        first_step = re.sub(r"<[^>]+>", "", invitation.split("<li>", 1)[1].split("</li>", 1)[0])
        fields = FormFields("<form" + form)
        optional = [fields.labels[name].strip().lower() for name, required in fields.fields.items() if not required]
        self.assertEqual(optional, ["telefono", "ruolo", "budget"])
        self.assertIn("modulo", first_step)
        self.assertIn("contatti", first_step)
        self.assertRegex(first_step, r"facoltativi\.$")
        for label in optional:
            self.assertIn(label, first_step.lower())

    def test_every_product_answers_exactly_one_buyer_problem(self):
        source = ("import {products, needs} from './content/product-videos.mjs';"
                  "console.log(JSON.stringify({ids: products.map(p => p.id), needs}))")
        data = json.loads(subprocess.run(["node", "--input-type=module", "-e", source],
                                         cwd=ROOT, check=True, capture_output=True, text=True).stdout)
        listed = [product for group in data["needs"] for _, product in group["items"]]
        self.assertEqual(sorted(listed), sorted(data["ids"]))
        finder = read("products.html").split('<section class="catalog-needs"', 1)[1].split("</section>", 1)[0]
        self.assertEqual(re.findall(r'href="#([^"]+)"', finder), listed)


if __name__ == "__main__":
    unittest.main()
