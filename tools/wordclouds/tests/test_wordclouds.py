"""Tests of the word-cloud builder's pure helpers (no spaCy models or network needed)."""

from __future__ import annotations

import sys
import unittest
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import build_wordclouds  # noqa: E402


class WordCloudHelpersTests(unittest.TestCase):
    def test_clean_strips_html_audio_cues_and_speaker_labels(self) -> None:
        raw = "<p>Speaker 1: Hello [music] world! Speakers 2: [applause] archive.</p>"
        cleaned = " ".join(build_wordclouds.clean(raw).split())
        self.assertEqual(cleaned, "Hello world! archive.")

    def test_without_references_cuts_only_in_second_half(self) -> None:
        early = "References\nAlpha beta.\n" + ("Main text about music and archives. " * 10)
        self.assertEqual(build_wordclouds.without_references(early), early)

        late = ("Main text about music and archives. " * 10) + "\nReferences\nSmith 2020."
        trimmed = build_wordclouds.without_references(late)
        self.assertIn("Main text", trimmed)
        self.assertNotIn("Smith 2020", trimmed)

    def test_declared_lang_maps_labels_and_codes(self) -> None:
        self.assertEqual(
            build_wordclouds.declared_lang({"dcterms:language": [{"display_title": "Français"}]}),
            "fr",
        )
        self.assertEqual(
            build_wordclouds.declared_lang({"dcterms:language": [{"@value": "de"}]}),
            "de",
        )
        self.assertEqual(
            build_wordclouds.declared_lang({"dcterms:language": [{"display_title": "Swahili"}]}),
            "",
        )

    def test_top_drops_hapax_terms(self) -> None:
        counts = Counter({"archive": 5, "memory": 2, "hapax": 1})
        self.assertEqual(
            build_wordclouds.top(counts),
            [{"name": "archive", "value": 5}, {"name": "memory", "value": 2}],
        )

    def test_top_by_document_drops_single_document_terms(self) -> None:
        weights = Counter({"archive": 0.9, "memory": 0.5, "solo": 1.0})
        docs = Counter({"archive": 3, "memory": 2, "solo": 1})
        self.assertEqual(
            build_wordclouds.top_by_document(weights, docs),
            [
                {"name": "archive", "value": 900, "docs": 3},
                {"name": "memory", "value": 500, "docs": 2},
            ],
        )

    def test_build_language_buckets_excludes_empty_languages_in_document_mode(self) -> None:
        counts = {
            "en": Counter({"archive": 0.6, "memory": 0.4}),
            "pt": Counter({"memoria": 1.0}),
            "fr": Counter(),
            "de": Counter(),
        }
        docs = {
            "en": Counter({"archive": 2, "memory": 2}),
            "pt": Counter({"memoria": 1}),
            "fr": Counter(),
            "de": Counter(),
        }
        lang_items = {"en": 2, "pt": 1, "fr": 0, "de": 0}
        present, by_lang = build_wordclouds.build_language_buckets(counts, docs, lang_items, per_document=True)
        self.assertEqual(present, ["en"])
        self.assertEqual(list(by_lang.keys()), ["en"])

    def test_build_language_buckets_excludes_hapax_only_languages_in_frequency_mode(self) -> None:
        counts = {
            "en": Counter({"archive": 3}),
            "pt": Counter({"memoria": 1, "cidade": 1}),
            "fr": Counter(),
            "de": Counter(),
        }
        docs = {c: Counter() for c in build_wordclouds.SUPPORTED}
        lang_items = {"en": 1, "pt": 2, "fr": 0, "de": 0}
        present, by_lang = build_wordclouds.build_language_buckets(counts, docs, lang_items, per_document=False)
        self.assertEqual(present, ["en"])
        self.assertNotIn("pt", by_lang)

    def test_load_corpora_validates_profile(self) -> None:
        corpora = build_wordclouds.load_corpora()
        self.assertTrue(corpora)
        self.assertIn("publications", [c["id"] for c in corpora])


if __name__ == "__main__":
    unittest.main()
