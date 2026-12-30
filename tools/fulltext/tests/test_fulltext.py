"""Tests of the full-text map's offline stages that need neither the model nor private text."""

from __future__ import annotations

import json
import sys
import tempfile
import unittest
import unittest.mock
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import fulltext_analyse  # noqa: E402
import fulltext_export  # noqa: E402
import fulltext_features  # noqa: E402
import fulltext_map  # noqa: E402
import harvest_fulltext  # noqa: E402


def mentions(name: str, times: int = 3) -> dict[str, int]:
    return fulltext_features.places_in(" ".join([f"{name} was visited."] * times))


class PlacesTests(unittest.TestCase):
    def test_a_name_inside_a_longer_one_counts_once(self) -> None:
        self.assertEqual(mentions("Democratic Republic of the Congo"), {"Democratic Republic of the Congo": 3})
        self.assertEqual(mentions("Republic of the Congo"), {"Republic of the Congo": 3})
        for name in ("Belgian Congo", "Congo Free State", "Congo belge"):
            self.assertEqual(mentions(name), {"Democratic Republic of the Congo": 3}, name)
        self.assertEqual(mentions("Southern Rhodesia"), {"Zimbabwe": 3})
        self.assertEqual(mentions("Northern Rhodesia"), {"Zambia": 3})

    def test_two_mentions_stay_under_the_threshold(self) -> None:
        self.assertEqual(mentions("Belgian Congo", times=2), {})

    def test_ruanda_urundi_names_both_countries(self) -> None:
        self.assertEqual(mentions("Ruanda-Urundi"), {"Rwanda": 3, "Burundi": 3})

    def test_the_niger_river_is_not_the_country(self) -> None:
        self.assertEqual(mentions("River Niger"), {})
        self.assertEqual(mentions("Niger Delta"), {})
        self.assertEqual(mentions("Niger"), {"Niger": 3})


def ilam_map(groups: dict[int, list[int]]) -> dict:
    return {
        "groups": [{"id": g, "size": len(ids)} for g, ids in groups.items()],
        "items": [[item_id, 0.0, 0.0, g] for g, ids in groups.items() for item_id in ids] + [[99, 0.0, 0.0, 0]],
    }


class LabelTests(unittest.TestCase):
    def setUp(self) -> None:
        self.dir = Path(tempfile.mkdtemp())
        self.map_path, self.labels_path = self.dir / "map.json", self.dir / "labels.json"

    def write(self, payload: dict) -> None:
        self.map_path.write_text(json.dumps(payload), encoding="utf-8")

    def labels_on_map(self) -> dict[int, str | None]:
        return {g["id"]: g.get("label") for g in json.loads(self.map_path.read_text(encoding="utf-8"))["groups"]}

    def test_a_label_follows_its_articles_not_its_group_number(self) -> None:
        self.write(ilam_map({1: [1, 2, 3], 2: [4, 5, 6]}))
        self.labels_path.write_text(json.dumps({
            "labelledBy": "test", "from": "titles", "date": "2026-12-02",
            "groups": {"1": {"size": 3, "label": "Dance"}, "2": {"size": 3, "label": "Church music"}},
        }), encoding="utf-8")
        fulltext_export.pin_labels(self.map_path, self.labels_path)
        fulltext_export.label(self.map_path, self.labels_path)
        self.assertEqual(self.labels_on_map(), {1: "Dance", 2: "Church music"})

        # A rebuild in which two groups of equal size trade numbers keeps the sizes,
        # so only the membership check can drop the names.
        self.write(ilam_map({1: [4, 5, 6], 2: [1, 2, 3]}))
        fulltext_export.label(self.map_path, self.labels_path)
        self.assertEqual(self.labels_on_map(), {1: None, 2: None})

    def test_an_unpinned_label_is_not_applied(self) -> None:
        self.write(ilam_map({1: [1, 2, 3]}))
        self.labels_path.write_text(json.dumps({
            "labelledBy": "test", "from": "titles", "date": "2026-12-02",
            "groups": {"1": {"size": 3, "label": "Dance"}},
        }), encoding="utf-8")
        fulltext_export.label(self.map_path, self.labels_path)
        self.assertEqual(self.labels_on_map(), {1: None})


class PrivacyTests(unittest.TestCase):
    """The harvest reads private records for the review; nothing public may show or count them."""

    items = [
        {"id": 1, "title": "Public", "isPublic": True},
        {"id": 2, "title": "Private", "isPublic": False},
        {"id": 3, "title": "Unknown"},
    ]

    def test_only_public_records_and_their_passages_reach_the_export(self) -> None:
        passages = [{"item": 1}, {"item": 2}, {"item": 1}, {"item": 3}]
        public, rows = fulltext_map.public_rows(self.items, passages)
        self.assertEqual(list(public), [1])
        self.assertEqual(rows, [0, 2])

    def test_the_public_map_drops_private_points_neighbours_and_counts(self) -> None:
        point = {"title": "t", "year": 1960, "decade": 1960, "authors": [], "x": 0.0, "y": 0.0, "url": "u", "bridges": []}
        points = [{**point, "id": 1, "cluster": 1}, {**point, "id": 2, "cluster": 1}, {**point, "id": 3, "cluster": 2}]
        neighbours = {1: [{"id": 2, "score": 0.9}, {"id": 3, "score": 0.8}], 2: [{"id": 1, "score": 0.9}], 3: []}
        clusters = [{"id": 1, "size": 2, "keywords": ["a"]}, {"id": 2, "size": 1, "keywords": ["b"]}]
        view = fulltext_analyse.public_view(points, neighbours, clusters, {i["id"]: i for i in self.items})
        self.assertEqual([p["id"] for p in view["points"]], [1])
        self.assertEqual(view["neighbours"], {"1": []})
        self.assertEqual(view["clusters"], [{"id": 1, "size": 1, "keywords": ["a"]}])


class HarvestTests(unittest.TestCase):
    def test_a_harvest_without_text_leaves_the_previous_one_in_place(self) -> None:
        work = Path(tempfile.mkdtemp())
        (work / "items.jsonl").write_text('{"id": 1, "text": "old"}\n', encoding="utf-8")
        (work / "harvest-report.json").write_text('{"withText": 1}', encoding="utf-8")
        metadata_only = [{"o:id": 1, "o:title": "A"}]
        original = (harvest_fulltext.fetch, sys.argv)
        pages = iter([metadata_only, []])
        harvest_fulltext.fetch = lambda url: next(pages)
        sys.argv = ["harvest_fulltext.py", "--work-dir", str(work)]
        try:
            with unittest.mock.patch.dict("os.environ", {"AMIRA_OMEKA_KEY_IDENTITY": "i", "AMIRA_OMEKA_KEY_CREDENTIAL": "c"}):
                self.assertEqual(harvest_fulltext.main(), 1)
        finally:
            harvest_fulltext.fetch, sys.argv = original
        self.assertEqual((work / "items.jsonl").read_text(encoding="utf-8"), '{"id": 1, "text": "old"}\n')
        self.assertEqual((work / "harvest-report.json").read_text(encoding="utf-8"), '{"withText": 1}')

    def test_a_good_harvest_replaces_both_files(self) -> None:
        work = Path(tempfile.mkdtemp())
        records = [{"id": 1, "title": "A", "text": "new text"}]
        harvest_fulltext.publish(work, records, harvest_fulltext.harvest_report(records, 5))
        self.assertEqual(json.loads((work / "items.jsonl").read_text(encoding="utf-8")), records[0])
        self.assertEqual(json.loads((work / "harvest-report.json").read_text(encoding="utf-8"))["withText"], 1)
        self.assertEqual(sorted(p.name for p in work.iterdir()), ["harvest-report.json", "items.jsonl"])


if __name__ == "__main__":
    unittest.main()
