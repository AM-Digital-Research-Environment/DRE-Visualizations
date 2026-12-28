# Releasing

1. Write the release's notes under `## [Unreleased]` in `CHANGELOG.md` (Keep a
   Changelog), including what an administrator must do after upgrading.
2. On a clean `main`, run `npm run build`, `npm run check`, `npm run test:browser`, and with an
   Omeka S core checkout `OMEKA_CORE=… npm run test:php` (also with
   `-- --php 8.4`) and `OMEKA_CORE=… npm run phpstan`, plus
   `python -m unittest discover -s tools/embeddings/tests -v` and
   `python -m unittest discover -s tools/fulltext/tests -v` with the embedding
   dependencies installed. If generated artifacts changed shape, confirm
   `SnapshotPublisher::SCHEMA_VERSION` was bumped and say in the changelog that
   the upgrade needs a regeneration.
3. Commit the generated files (`asset/js/dashboard-core.js`,
   `asset/js/dashboard-charts.bundle.js`, their `.min.js` copies, the
   `.min.css` stylesheets Omeka serves and
   `asset/vendor/three.module.min.js`, each with its `.map`,
   `config/dashboard-layouts.json`, `config/client-strings.json`). Then bump
   with `npm version <patch|minor|major> -m "Release v%s"`, never by hand: npm
   writes `package.json` and `package-lock.json`, and its `version` hook
   (`scripts/sync-version.mjs`) writes `config/module.ini`, `CITATION.cff`
   (version and `date-released`) and turns the `[Unreleased]` notes into a
   dated `## [X.Y.Z] - YYYY-MM-DD` section, before npm commits all of it and
   tags `vX.Y.Z`; `npm run check:release` verifies the result. The hook refuses
   a release with no `[Unreleased]` notes. Push the commit and the tag
   (`git push origin main vX.Y.Z`).
4. The release workflow runs the whole CI workflow (both PHP versions, the
   integration and golden suites, PHPStan, browser and embedding tests), then
   verifies the tag/metadata match, builds a `git archive` with the required
   top-level `DreVisualizations/` directory, checks it with
   `scripts/check-release-archive.mjs` (every runtime asset present, nothing
   generated or development-only), and creates the GitHub release with
   `DreVisualizations.zip`; the release notes are that version's
   `CHANGELOG.md` section (`scripts/changelog-section.mjs`), so write the
   upgrade instructions there.
5. Install the archive in a clean Omeka S instance, configure a public site,
   run regeneration, and smoke-test dashboards, embeds, keyboard interaction,
   light/dark mode, and malicious stored labels before promoting the release.

Never build a runtime archive from an uncommitted working tree, and never add
Omeka-provided `laminas/*` or `psr/*` packages to a module-local Composer
manifest.
