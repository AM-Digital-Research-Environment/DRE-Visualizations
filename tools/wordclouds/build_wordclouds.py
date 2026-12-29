#!/usr/bin/env python3
"""
Build lemmatised, per-language word-frequency inputs for the DRE Visualizations
word clouds.

Runs in CI (see .github/workflows/wordclouds.yml), NOT in Omeka. It reads each
corpus's text straight from the **public** Omeka REST API (public reads, no auth
or VPN), groups items by language (the declared dcterms:language, else
auto-detected), lemmatises each with the matching spaCy model, and writes a
per-corpus frequency file to ``data/wordclouds/<corpus>.php``.

The corpora are multilingual (English, French, German, Portuguese), so a single
mixed cloud would be meaningless — each language is kept in its own bucket and
the front-end offers a language toggle.

Those files are committed and consumed by the in-Omeka precompute
(``Runner::wordCloudInput``) — a static INPUT, like ``asset/data/geo/
countries.geojson`` — with an in-PHP tokeniser as the fallback when a file is
absent. So the clouds work without this script (single-language, unlemmatised),
and upgrade to proper per-language lemmatisation once it has run.

Output shape (per corpus)::

    {
      "corpus": "publications",
      "generated_utc": "2026-06-30T12:00:00Z",
      "source": "https://data.africamultiple.uni-bayreuth.de",
      "models": {"en": "en_core_web_sm", ...},
      "languages": ["en", "de", "fr", "pt"],   # present, most items first
      "items": {"total": 247, "skipped": 5, "en": 150, "de": 70, ...},
      "byLang": {"en": [{"name": "africa", "value": 120}, ...], "de": [...], ...}
    }

Reusable: add an entry to ``wordcloudCorpora`` in ``config/amira-profile.json``
(item-set key + text property) and it is picked up automatically. An entry with
``"weighting": "document"`` (the publications' full texts) weighs every item the
same instead of summing counts, cuts bibliographies and drops PDF boilerplate;
its entries also carry ``docs``, the number of items using the word. On the PHP
side, read it via ``Runner::wordCloudInput``
(which returns {languages, byLang}); the front-end word-cloud builder renders the
language toggle from `languages`.
"""
from __future__ import annotations

import json
import os
import re
import sys
import time
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

API_BASE = os.environ.get(
    "OMEKA_API_BASE", "https://data.africamultiple.uni-bayreuth.de"
).rstrip("/")

TOP_N = 200       # words kept per language
MIN_COUNT = 2     # drop per-language hapax
MIN_LEN = 3       # drop very short lemmas

# repo-root paths — this file is tools/wordclouds/build_wordclouds.py
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from scoped_source import read_scope, verify_scope, read_json, encode_json

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "data" / "wordclouds"
PROFILE_PATH = REPO_ROOT / "config" / "amira-profile.json"


def load_corpora() -> list[dict]:
    """Resolve corpus item-set keys through the validated repository profile."""
    profile = json.loads(PROFILE_PATH.read_text(encoding="utf-8"))
    item_sets = profile.get("itemSets")
    corpora = profile.get("wordcloudCorpora")
    if not isinstance(item_sets, dict) or not isinstance(corpora, list) or not corpora:
        raise ValueError("AMIRA profile has no usable wordcloudCorpora configuration")

    resolved: list[dict] = []
    seen: set[str] = set()
    for corpus in corpora:
        if not isinstance(corpus, dict):
            raise ValueError("wordcloudCorpora entries must be objects")
        corpus_id = corpus.get("id")
        item_set_key = corpus.get("itemSetKey")
        field = corpus.get("field")
        item_set = item_sets.get(item_set_key) if isinstance(item_set_key, str) else None
        weighting = corpus.get("weighting", "frequency")
        if (
            not isinstance(corpus_id, str)
            or not re.fullmatch(r"[a-z][a-z0-9-]*", corpus_id)
            or corpus_id in seen
            or not isinstance(item_set, int)
            or item_set < 1
            or not isinstance(field, str)
            or not re.fullmatch(r"[a-z][a-z0-9]*:[A-Za-z][A-Za-z0-9]*", field)
            or weighting not in ("frequency", "document")
        ):
            raise ValueError(f"Invalid word-cloud corpus configuration: {corpus!r}")
        resolved.append({"id": corpus_id, "item_set": item_set, "field": field, "weighting": weighting})
        seen.add(corpus_id)
    return resolved


# Supported languages: code -> spaCy model (each downloaded in the CI workflow).
MODELS = {
    "en": "en_core_web_sm",
    "fr": "fr_core_news_sm",
    "de": "de_core_news_sm",
    "pt": "pt_core_news_sm",
}
SUPPORTED = list(MODELS)  # ['en', 'fr', 'de', 'pt']

# dcterms:language label fragments -> code (checked before falling back to detect).
# Spanish is mapped so Spanish-only or multilingual items are not misfiled into
# Portuguese or French, though only SUPPORTED languages get their own cloud.
LANG_LABELS = {
    "en": ("english", "anglais", "englisch"),
    "fr": ("french", "français", "francais", "französisch"),
    "de": ("german", "deutsch", "allemand"),
    "pt": ("portuguese", "português", "portugais", "portugiesisch"),
    "es": ("spanish", "español", "espagnol", "spanisch"),
}

# Content words only — nouns, proper nouns, adjectives. Verbs are deliberately
# excluded: in spoken transcripts they are dominated by conversational fillers
# (know, think, come, mean, want, look, try) that lemmatisation only amplifies.
KEEP_POS = {"NOUN", "PROPN", "ADJ"}

# Domain / meta noise on top of each model's built-in stop words (lower-case lemmas).
EXTRA_STOP = {
    "podcast", "podcasts", "episode", "speaker", "music", "applause", "laughter",
    "intro", "outro", "welcome", "cluster", "conversation", "lecture", "session",
    "today", "talk", "hello", "everybody", "everyone", "thing", "stuff", "sort",
    "kind", "guess", "lot", "bit", "okay", "yeah", "actually", "basically",
    "really", "thank", "thanks",
    # Common English words that leak into the other-language buckets via
    # mixed-language academic abstracts (already stopped by the EN model).
    "the", "and", "for", "with", "from", "this", "that", "also", "into", "such", "within",
    # ... and via code-switched video captions (English "you" topped the PT
    # bucket before this).
    "you", "your",
    # French fillers / meta the FR model keeps as content.
    "épisode", "merci", "bonjour", "voilà", "bon", "chose", "vrai", "ouais", "truc", "exemple",
    # Spoken fillers the caption corpora surfaced ("euh" and "ähm" ranked #2 in
    # the FR/DE YouTube buckets). Aggressive by design, like the in-PHP
    # tokeniser: these carry no topical signal in a word cloud.
    "uh", "um", "uhm", "hmm", "gonna", "wanna", "know", "like", "mean",   # EN
    "euh", "hein", "bah", "ben", "oui",                                   # FR
    "ähm", "äh", "hm", "mhm", "genau", "halt", "quasi", "sozusagen",      # DE
    "ja", "ne",
    "né", "tá", "aí", "pra", "gente", "coisa", "cara", "hum",             # PT
    # Function words that leak across buckets when langdetect assigns a
    # mixed-language recording to one language (English into the PT/FR/DE
    # buckets; German "was"; Spanish "una"/"pero" via PT↔ES confusion).
    # Function words in their own language, so they carry no signal in any
    # bucket. (This also stops FR "but" = goal — an acceptable generic loss.)
    "was", "were", "there", "but", "are", "have", "has", "had", "they", "what",
    "will", "would", "can", "could", "should", "been", "being", "does", "did",
    "una", "uno", "pero", "esta", "este", "esto",
}

# Full texts only (weighting "document"): the boilerplate of a PDF's text
# layer, mirroring MediaChartsTrait::documentStopWords() on the PHP side.
DOCUMENT_STOP = set(
    "doi https http www org com net html pdf vol pp ibid eds edn isbn issn retrieved accessed "
    "available online downloaded journal journals press copyright licence license licensed creative "
    "commons rights reserved published publisher publishing wiley crossref onlinelibrary springer "
    "elsevier taylor francis routledge tandfonline jstor figure fig table appendix page pages editor "
    "editors edited cit referências university universität université universidade universidad "
    "bayreuth cluster excellence".split()
)

# A line that is only a bibliography heading; mirrors
# MediaChartsTrait::withoutReferences().
REFERENCES_RE = re.compile(
    r"^[ \t]*(?:\d+\.?[ \t]*)?(?:references(?: cited)?|bibliography|works cited|literature cited|"
    r"sources(?: and references)?|literatur(?:verzeichnis)?|quellen(?:verzeichnis)?|bibliographie|"
    r"références(?: bibliographiques)?|referências(?: bibliográficas)?|bibliografia)[ \t]*:?[ \t]*$",
    re.I | re.M,
)

TS_SPEAKER_RE = re.compile(r"\[\d{1,2}:\d{2}(?::\d{2})?\]\s*[^\r\n:]{1,80}:")
CUE_RE = re.compile(r"\[[^\]]*\]")                          # [music], [applause]
SPEAKER_RE = re.compile(r"\bspeakers?\s*\d+\s*:?", re.I)    # "Speaker 1:" / "Speaker 2"
TAG_RE = re.compile(r"<[^>]+>")                             # strip HTML in abstracts
TURN_SPLIT_RE = re.compile(r"(?=\[\d{1,2}:\d{2}(?::\d{2})?\])|\r?\n+")


def clean(text: str) -> str:
    """Strip HTML, timestamped speaker headers, bracketed cues and 'Speaker N' labels."""
    text = TAG_RE.sub(" ", text)
    text = TS_SPEAKER_RE.sub(" ", text)
    text = CUE_RE.sub(" ", text)
    return SPEAKER_RE.sub(" ", text)


def without_references(text: str) -> str:
    """Cut a full text at its last bibliography heading, when it is in the second half."""
    last = None
    for last in REFERENCES_RE.finditer(text):
        pass
    return text[: last.start()] if last and last.start() > len(text) / 2 else text


def fetch_json(url: str, attempts: int = 4):
    """GET + parse JSON, retrying a few times — the public API occasionally times out."""
    for attempt in range(1, attempts + 1):
        try:
            req = Request(url, headers={"User-Agent": "dre-wordclouds/1.0"})
            with urlopen(req, timeout=90) as resp:
                return json.load(resp)
        except Exception as exc:  # transient network error — back off and retry
            if attempt == attempts:
                raise
            print(f"   fetch failed ({exc}); retry {attempt}/{attempts - 1} …")
            time.sleep(3 * attempt)


def fetch_items(item_set: int, scope: dict) -> list[dict]:
    """All items of an item set from the public REST API (paginated)."""
    items: list[dict] = []
    page = 1
    while True:
        q = urlencode({"item_set_id": item_set, "site_id": scope["siteId"], "is_public": 1, "per_page": 100, "page": page})
        batch = fetch_json(f"{API_BASE}/api/items?{q}")
        if not batch:
            break
        items.extend(batch)
        if len(batch) < 100:
            break
        page += 1
        time.sleep(0.2)  # be gentle with the API
    return items


def text_values_of(item: dict, field: str) -> list[tuple[str, str]]:
    """Return [(value_text, value_lang_tag), ...] for non-empty literal values."""
    out: list[tuple[str, str]] = []
    for v in item.get(field) or []:
        if isinstance(v, dict) and v.get("@value"):
            out.append((str(v["@value"]), str(v.get("@language") or "")))
    return out


def text_of(item: dict, field: str) -> str:
    return "\n".join(text for text, _ in text_values_of(item, field))


def map_lang_label(label: str) -> str:
    """Map one dcterms:language label or code to a known code, or ''."""
    norm = label.strip().lower()
    if not norm:
        return ""
    for code, frags in LANG_LABELS.items():
        if norm == code or any(f in norm for f in frags):
            return code
    return ""


def declared_langs(item: dict) -> tuple[list[str], list[str]]:
    """Return (raw_labels, mapped_supported_codes) from an item's dcterms:language."""
    raw: list[str] = []
    supported: list[str] = []
    for v in item.get("dcterms:language") or []:
        label = (v.get("display_title") or v.get("@value") or "").strip()
        if not label:
            continue
        raw.append(label)
        code = map_lang_label(label)
        if code in SUPPORTED and code not in supported:
            supported.append(code)
    return raw, supported


def declared_lang(item: dict) -> str:
    """Map the item's dcterms:language to a supported code, or '' (first wins)."""
    _, supported = declared_langs(item)
    return supported[0] if supported else ""


def detect_lang(text: str) -> str:
    """Auto-detect language, restricted to the supported set ('' if unsure/other)."""
    from langdetect import DetectorFactory, LangDetectException, detect

    DetectorFactory.seed = 0  # make langdetect deterministic across runs
    try:
        code = detect(text[:2000])
    except LangDetectException:
        return ""
    return code if code in SUPPORTED else ""


def split_item_by_language(item: dict, raw_text: str, detector=detect_lang) -> dict[str, str]:
    """Route an item's text to supported language code(s) -> cleaned text.

    Single declared language: use it directly (skipping declared unsupported
    languages such as Swahili or Arabic rather than misclassifying them).
    Multiple declared languages: split on timestamped turns or line breaks and
    route each turn to its detected language among the declared supported ones.
    No declared language: detect from the cleaned text.
    """
    raw_labels, supported = declared_langs(item)
    if len(raw_labels) == 1:
        if not supported:
            return {}
        cleaned = clean(raw_text)
        return {supported[0]: cleaned} if cleaned.strip() else {}
    if len(raw_labels) > 1:
        if not supported:
            return {}
        allowed = set(supported)
        by_lang: dict[str, list[str]] = {}
        for chunk in TURN_SPLIT_RE.split(raw_text):
            cleaned_chunk = clean(chunk)
            if not cleaned_chunk.strip():
                continue
            code = detector(cleaned_chunk)
            if code in allowed:
                by_lang.setdefault(code, []).append(cleaned_chunk)
        return {code: "\n".join(parts) for code, parts in by_lang.items()}
    cleaned = clean(raw_text)
    if not cleaned.strip():
        return {}
    code = detector(cleaned)
    return {code: cleaned} if code in SUPPORTED else {}


def route_item_field(item: dict, field: str, detector=detect_lang) -> dict[str, str]:
    """Route an item's values in `field` to supported language code(s) -> cleaned text.

    Values carrying an explicit `@language` tag (such as bilingual publication
    abstracts) are bucketed by that tag; untagged values fall back to the item's
    declared `dcterms:language` and turn-level detection.
    """
    values = text_values_of(item, field)
    if not values:
        return {}
    by_lang: dict[str, list[str]] = {}
    untagged: list[str] = []
    for text, tag in values:
        if tag.strip():
            code = map_lang_label(tag)
            if code in SUPPORTED:
                cleaned = clean(text)
                if cleaned.strip():
                    by_lang.setdefault(code, []).append(cleaned)
        else:
            untagged.append(text)
    if untagged:
        for code, cleaned in split_item_by_language(item, "\n".join(untagged), detector=detector).items():
            by_lang.setdefault(code, []).append(cleaned)
    return {code: "\n".join(parts) for code, parts in by_lang.items()}


def lemmatise(text: str, nlp, extra_stop: set[str] = frozenset()) -> list[str]:
    out: list[str] = []
    for tok in nlp(text[: nlp.max_length]):
        if tok.pos_ not in KEEP_POS or not tok.is_alpha or tok.is_stop:
            continue
        lemma = tok.lemma_.lower().strip()
        if len(lemma) < MIN_LEN or lemma in EXTRA_STOP or lemma in extra_stop or nlp.vocab[lemma].is_stop:
            continue
        out.append(lemma)
    return out


def top(counter: Counter) -> list[dict]:
    return [{"name": w, "value": c} for w, c in counter.most_common(TOP_N) if c >= MIN_COUNT]


def top_by_document(weights: Counter, docs: Counter) -> list[dict]:
    """Weighting "document": each text spread a weight of one over its words.

    The value is the sum of a word's shares x1000, rounded; ``docs`` is the
    number of texts using it, shown in the tooltip. A word in one text only is
    dropped. Mirrors MediaChartsTrait::buildDocumentWordCloud().
    """
    rows = [
        {"name": w, "value": round(v * 1000), "docs": docs[w]}
        for w, v in weights.items()
        if docs[w] >= MIN_COUNT and round(v * 1000) > 0
    ]
    rows.sort(key=lambda r: (-r["value"], -r["docs"], r["name"]))
    return rows[:TOP_N]


def build_language_buckets(
    counts: dict[str, Counter],
    docs: dict[str, Counter],
    lang_items: dict[str, int],
    per_document: bool,
) -> tuple[list[str], dict[str, list[dict]]]:
    """Build (languages, by_lang) dropping languages with no surviving words."""
    by_lang: dict[str, list[dict]] = {}
    for code in sorted((c for c in SUPPORTED if counts[c]), key=lambda c: (-lang_items[c], c)):
        rows = top_by_document(counts[code], docs[code]) if per_document else top(counts[code])
        if rows:
            by_lang[code] = rows
    return list(by_lang), by_lang


def main() -> int:
    import spacy

    corpora = load_corpora()
    print(f"Loading {len(MODELS)} spaCy models (API: {API_BASE}) …")
    models = {code: spacy.load(name, disable=["parser", "ner"]) for code, name in MODELS.items()}
    for nlp in models.values():
        for w in EXTRA_STOP:
            nlp.vocab[w].is_stop = True

    scope = read_scope(fetch_json, API_BASE, PROFILE_PATH)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for corpus in corpora:
        cid, field, item_set = corpus["id"], corpus["field"], corpus["item_set"]
        per_document = corpus["weighting"] == "document"
        print(f"== {cid}: fetching item set {item_set} …")
        items = fetch_items(item_set, scope)
        counts = {c: Counter() for c in SUPPORTED}
        docs = {c: Counter() for c in SUPPORTED}
        lang_items = {c: 0 for c in SUPPORTED}
        skipped = 0
        for it in items:
            if it.get("o:is_public") is not True:
                continue
            if not text_values_of(it, field):
                skipped += 1
                continue
            routed = route_item_field(it, field)
            if not routed:
                skipped += 1  # language we don't have a model for
                continue
            counted_any = False
            for code, text in routed.items():
                if per_document:
                    lemmas = Counter(lemmatise(without_references(text), models[code], DOCUMENT_STOP))
                    total = sum(lemmas.values())
                    if not total:
                        continue
                    for lemma, n in lemmas.items():
                        counts[code][lemma] += n / total
                    docs[code].update(lemmas.keys())
                else:
                    counts[code].update(lemmatise(text, models[code]))
                lang_items[code] += 1
                counted_any = True
            if not counted_any:
                skipped += 1

        present, by_lang = build_language_buckets(counts, docs, lang_items, per_document)
        output_path = OUT_DIR / f"{cid}.php"
        payload = {
            "corpus": cid,
            "generated_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "source": API_BASE,
            "scope": scope,
            "models": MODELS,
            "languages": present,
            "items": {"total": len(items), "skipped": skipped, **{c: lang_items[c] for c in present}},
            "weighting": corpus["weighting"],
            "byLang": by_lang,
        }
        # Preserve the previous timestamp when the semantic payload did not
        # change. This keeps scheduled/manual regeneration idempotent and stops
        # the workflow opening timestamp-only commits.
        if output_path.is_file():
            try:
                previous = read_json(output_path)
                previous_semantic = {k: v for k, v in previous.items() if k != "generated_utc"}
                current_semantic = {k: v for k, v in payload.items() if k != "generated_utc"}
                if previous_semantic == current_semantic and previous.get("generated_utc"):
                    payload["generated_utc"] = previous["generated_utc"]
            except (OSError, ValueError, TypeError):
                pass
        verify_scope(scope, fetch_json, API_BASE, PROFILE_PATH)
        tmp_path = output_path.with_suffix(".php.tmp")
        tmp_path.write_text(
            encode_json(output_path, payload, ensure_ascii=False, indent=2), encoding="utf-8"
        )
        tmp_path.replace(output_path)
        print(f"   wrote data/wordclouds/{cid}.php: languages={present} "
              f"items={{{', '.join(f'{c}={lang_items[c]}' for c in present)}}} skipped={skipped}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
