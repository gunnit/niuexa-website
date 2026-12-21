"""Run the actual inline review steps against local commits and synthetic Claude events."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from textwrap import dedent
from unittest import TestCase

WORKFLOW = Path(__file__).resolve().parents[1] / ".github/workflows/claude-code-review.yml"


def step(name):
    body = WORKFLOW.read_text(encoding="utf-8").split(f"- name: {name}\n", 1)[1]
    return dedent(body.split("run: |\n", 1)[1].split("\n      - ", 1)[0])


class ClaudeReview(TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)

    def test_root_and_first_parent_patches(self):
        def git(*args):
            subprocess.run(["git", *args], cwd=self.root, capture_output=True, check=True)

        def patch():
            bash = "bash" if os.name != "nt" else Path(shutil.which("git")).parents[1] / "bin/bash.exe"
            run = subprocess.run(
                [bash, "-ec", step("Prepare review")], cwd=self.root, capture_output=True, text=True,
                env=dict(os.environ, GITHUB_WORKSPACE=".", GITHUB_OUTPUT="outputs"),
            )
            self.assertEqual(run.returncode, 0, run.stderr)
            outputs = dict(line.split("=", 1) for line in (self.root / "outputs").read_text().splitlines())
            return (self.root / outputs["file"]).read_text()

        git("init", "-b", "base")
        git("config", "user.email", "review@example.invalid")
        git("config", "user.name", "Review test")
        git("config", "commit.gpgsign", "false")
        (self.root / "original").write_text("initial\n")
        git("add", "original")
        git("commit", "-m", "root")
        self.assertIn("+initial", patch())
        git("checkout", "-b", "feature")
        (self.root / "change").write_text("addition\n")
        git("add", "change")
        git("commit", "-m", "change")
        ordinary = patch()
        self.assertIn("+addition", ordinary)
        self.assertNotIn("+initial", ordinary)
        git("checkout", "base")
        git("merge", "--no-ff", "-m", "test merge", "feature")
        self.assertEqual(patch(), ordinary)

    def verify(self, blocks=(), extra_events=(), **result):
        events = [
            {"type": "assistant", "message": {"content": list(blocks)}},
            {"type": "user", "message": {"content": [{"type": "tool_result", "tool_use_id": "read"}]}},
            {"type": "result", "modelUsage": {"sonnet": {}}, "result": "Reviewed.", **result},
            *extra_events,
        ]
        (self.root / "events.json").write_text(json.dumps(events))
        return subprocess.run(
            [sys.executable, "-c", step("Verify and summarize the review")],
            cwd=self.root, capture_output=True, text=True,
            env=dict(os.environ, REPORT="events.json", REVIEW_STATUS="success", PATCH="review.patch",
                     REVIEW_SHA="abc", GITHUB_STEP_SUMMARY="summary"),
        )

    def test_identifiers_and_durations_are_not_http_errors(self):
        for value in ("request 142987", "x404y", "14031", "15290", "5000ms", "a502b", "5031", "1504",
                      "build-429-job", "401 ms", "request 503", "500.3 ms", "429-count"):
            with self.subTest(value=value):
                run = self.verify(is_error=True, result=value)
                self.assertEqual(run.returncode, 1)
                self.assertIn("failed before a review", run.stdout)

    def test_status_codes_still_work_and_structured_status_takes_priority(self):
        for code, label in [(401, "authentication"), (403, "access denied"), (404, "model unavailable"),
                            (429, "usage limit"), (503, "service or connection"), (529, "service or connection")]:
            with self.subTest(code=code):
                run = self.verify(is_error=True, result=f"HTTP {code}")
                self.assertIn(label, run.stdout)
                run = self.verify(is_error=True, result="HTTP 429", api_error_status=code)
                self.assertIn(label, run.stdout)
        for value in ("429", "API Error: 429", "status_code=429", "HTTP/1.1 429", "rate limit"):
            with self.subTest(value=value):
                self.assertIn("usage limit", self.verify(is_error=True, result=value).stdout)
        self.assertIn("turn limit", self.verify(is_error=True, result={"request": "x429"},
                                                subtype="error_max_turns").stdout)

    def test_http_reason_phrases_without_a_prefix(self):
        for value, label in [("401 Unauthorized", "authentication"), ("404 Not Found", "model unavailable"),
                             ("429 Too Many Requests", "usage limit"), ("502 Bad Gateway", "service or connection")]:
            with self.subTest(value=value):
                self.assertIn(label, self.verify(is_error=True, result=value).stdout)

    def test_malformed_reads_are_ignored_and_cannot_prove_a_patch_read(self):
        read = {"type": "tool_use", "name": "Read", "id": "read"}
        valid = {**read, "input": {"file_path": "review.patch"}}
        malformed = [read, {**read, "input": None}, {**read, "input": {}},
                     {**read, "input": {"file_path": 42}}, {**valid, "id": None}, {**valid, "id": []}]
        run = self.verify(malformed)
        self.assertEqual(run.returncode, 1)
        self.assertIn("did not read the patch", run.stdout)
        self.assertEqual(run.stderr, "")
        self.assertFalse((self.root / "summary").exists())
        run = self.verify([*malformed, valid], extra_events=[None])
        self.assertEqual(run.returncode, 0, run.stderr)
        self.assertIn("Reviewed.", (self.root / "summary").read_text())
