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

    def test_ambiguous_prose_uses_a_safe_generic_diagnostic(self):
        for value in ("error 404 items", "status: 500 ms", "HTTP 429-count", "API error: 503.2 seconds",
                      "error 401 requests", "status 403 entries", "see HTTP 429 in the example",
                      "rateXlimit", "preauthentication check", "model access granted",
                      "model looked fine, file not found", "OAuth configuration saved",
                      "rate limit not reached", "no connection error", "forbidden files skipped",
                      "server is not overloaded", "extra usage enabled", "HTTP 404 Not Found in docs"):
            with self.subTest(value=value):
                run = self.verify(is_error=True, result=value)
                self.assertEqual(run.returncode, 1)
                self.assertEqual(run.stdout.strip(), "::error::Claude failed before a review was available.")
                self.assertEqual(run.stderr, "")
                self.assertFalse((self.root / "summary").exists())

    def test_error_fields_do_not_combine_into_invented_diagnostics(self):
        run = self.verify(is_error=True, result="model", errors=["access granted"])
        self.assertIn("failed before a review", run.stdout)
        run = self.verify(is_error=True, result="HTTP 429", subtype="error_max_turns")
        self.assertIn("turn limit", run.stdout)
        run = self.verify(is_error=True, result="HTTP 429", subtype="error_max_turns", api_error_status="403")
        self.assertIn("access denied", run.stdout)
        run = self.verify(is_error=True, result="", errors=[{"type": "authentication_error"}])
        self.assertIn("authentication", run.stdout)
        run = self.verify(is_error=True, result="HTTP 429", api_error_status=400)
        self.assertIn("failed before a review", run.stdout)
        run = self.verify(is_error=True, result="HTTP 429", api_error_status=400, subtype="error_max_turns")
        self.assertIn("turn limit", run.stdout)

    def test_real_failure_messages_still_get_specific_diagnostics(self):
        for value, label in [
            ('API Error: 401 {"message":"private detail"}', "authentication"),
            ("API Error: 401 · Please run /login", "authentication"),
            ("HTTP/2 503 Service Unavailable", "service or connection"),
            ("Status code: 504 Gateway Timeout", "service or connection"),
            ("Request failed with status code 504", "service or connection"),
            ("API Error: 404 - Not Found", "model unavailable"),
            ("529 Overloaded", "service or connection"),
            ("OAuth token has expired", "authentication"),
            ("Invalid API key · Please run /login", "authentication"),
            ("rate_limit_error", "usage limit"),
            ("You've hit your limit · resets later", "usage limit"),
            ("Rate limit exceeded", "usage limit"),
            ("Request timed out.", "service or connection"),
            ("Model not found", "model unavailable"),
            ("The model claude-x is unavailable", "model unavailable"),
            ("You do not have access to the model claude-x", "model unavailable"),
            ("Connection error", "service or connection"),
        ]:
            with self.subTest(value=value):
                run = self.verify(is_error=True, result="", errors=[value])
                self.assertIn(label, run.stdout)
                self.assertNotIn("private detail", run.stdout)

    def test_named_api_errors_without_http_status(self):
        for kind, label in [("permission_error", "access denied"), ("not_found_error", "resource not found"),
                            ("invalid_request_error", "invalid request")]:
            with self.subTest(kind=kind):
                run = self.verify(is_error=True, result="", errors=[{"type": kind, "message": "private detail"}])
                self.assertEqual(run.returncode, 1)
                self.assertIn(label, run.stdout)
                self.assertNotIn("private detail", run.stdout)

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
