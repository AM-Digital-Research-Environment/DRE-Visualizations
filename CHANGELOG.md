# Changelog

All notable changes to DRE Visualizations are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the module uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html), as DRE-theme and
DRE Search do.

Add entries under **[Unreleased]** as you work. A release moves them into a
dated `## [x.y.z] - YYYY-MM-DD` section; `scripts/check-release-metadata.mjs`
requires that section for the version in `config/module.ini`, and the release
workflow publishes it as the notes of the GitHub release
(`scripts/changelog-section.mjs`).

## [Unreleased]

**Regenerate after installing** to correct the figures below; the existing snapshot continues serving until then.

### Changed

- **The offline full-text harvest reads its key from `AMIRA_OMEKA_KEY_IDENTITY` and `AMIRA_OMEKA_KEY_CREDENTIAL`**, not the bare `OMEKA_KEY_*` names, which can hold the key of another Omeka site on the same machine.

### Fixed

- **“Zoom to country” counts each item once.** An item that comes from a country and is kept there, or names two of its places, counted twice: South Africa read 2,075 where the country map reads 1,043.
- **A project without items says 0** in the chart of projects by start year and its data table, not 1.
- **Interface strings go out only where they differ from the English** the scripts already hold: an English record page is about a third smaller, compressed, and a French one a little.
- **The semantic map opens on its records,** not on a few far ones around a small crowd. Two fingers, or the buttons, still show everything.
- **A gallery of several hundred photographs no longer freezes the page** while its cards are arranged: 1.6 seconds on a phone for a project of 403, now 0.14.
- **One finger scrolls the page past a network** on a phone or tablet, as on the maps; two zoom it, and in fullscreen one finger moves it again.
- **Compare fits on a phone.** Its fields use the full width, its figures no longer push the page wider than the screen, and each chart has a row of its own.
- **The Collections cards show all their pictures.** The lower two of four lay below the card's edge.
- **The labels of a treemap and the words of a cloud can be read.** A group's boxes are a tint of its colour with dark labels, where white stood on orange and light blue; a cloud uses the six colours that hold as text in both modes, and a word keeps its colour when the cloud is redrawn.
- **Tab stays inside a fullscreen chart or graph.** It walked on into the page hidden behind it.

## [2.71.0] - 2026-12-29

**Regenerate after installing** to apply the updated per-language YouTube and Podcasts transcript word clouds to the published snapshot; the existing snapshot continues serving until then.

### Changed

- **The YouTube and Podcasts transcript word clouds split words by language in the in-PHP precompute too**, matching the Publications word clouds whenever the committed spaCy word-cloud inputs are absent or stale. Monolingual videos and episodes are grouped by their declared `dcterms:language` (leaving unsupported languages such as Swahili, Arabic and Spanish out of the English, French, German and Portuguese buckets), while multilingual transcripts are routed turn by turn to their declared languages.
- **Transcript word clouds strip timestamped speaker headers** (`[00:00:04] Speaker Name:`) as well as `Speaker N:` labels and bracketed cues, and apply per-language spoken stop words in French, German and Portuguese, in both the PHP precompute and the offline word-cloud builder (`tools/wordclouds/build_wordclouds.py`). The offline builder also honours per-value `@language` tags on multilingual publication abstracts.

### Fixed

- **Language detection in the in-PHP word-cloud builder requires at least two distinct marker words**, preventing transcripts in other languages that share a single frequent token (such as Swahili “na”) from being misfiled into the Portuguese cloud.

## [2.70.2] - 2026-12-28

### Fixed

- **The Flight view of the Africa Re:Membered atlas prints.** In Firefox the sheet showed only the chosen article and its neighbours: the other records, drawn with WebGL, were gone from their canvas by the time the browser copied the page for printing. In Chrome and Edge they were there, but on white paper, where most were too pale to read. The view keeps its dark ground now, whether or not the browser prints backgrounds, and stays on one sheet with its key.
- **The names of the nearest records print beside their numbers**, and the trail prints too. They are buttons, which the theme leaves out on paper, so the list came out as “01. 02. 03.”.
- **An expanded Flight view prints in its place on the page.** It was repeated on every sheet, over the rest of the page.
- **“Vibrating string” and “Calabash position”, under the bow, can be read in the light theme.** The theme's ink for labels made them dark on dark green.
- The bow and the photographs, on the same dark ground, print as they look on screen, and the key to the two voices of the listening desk keeps its colours.

## [2.70.1] - 2026-12-28

### Changed

- **Three.js is served minified.** A page with the Africa Re:Membered block downloads it as one file of about 195 KB compressed, where it took two of 433 KB together. `npm run build` makes that file, `asset/vendor/three.module.min.js`, since Three.js publishes no minified build.
- **The Africa Re:Membered block is covered by the browser tests and the Lighthouse budgets**, on the page its own PHP renders: both 3D views, what replaces them without WebGL or without Three.js, search, routes, the bow, the listening desk, the two paths and their accessibility.

### Fixed

- **A page with the Africa Re:Membered block no longer jumps while it loads.** The block came up under its loading message and moved up once the word counts had arrived, and what followed it was pushed off the screen: a layout shift of 0.47 on a phone with a footer below the block, now 0. A screenful is kept for the block, which takes that place as soon as it can be used.
- **An article with no year reads “Undated” in the bow’s Title matches**, not “null”.
- **The block’s path links, source links and notes are at least 24 pixels high**, the minimum WCAG 2.2 sets for a target. They were 17 to 21.
- The still picture of the bow (62 KB) is downloaded only where it replaces the 3D model.
- The Africa Re:Membered block’s styles are now in a stylesheet of their own, `asset/css/remembered.css`, which only a page with the block loads. In 2.70.0 they were part of the shared stylesheet, so every item page and dashboard downloaded about 2 KB of compressed CSS it did not use. An asset plan names such a stylesheet in `styles`.

## [2.70.0] - 2026-12-28

**After upgrading**, add the Africa Re:Membered block to a page on the public site or one of its translations. Existing published maps can be reused without regenerating the snapshot.

### Added

- **Africa Re:Membered** is now a native Omeka site-page block. Editors can show any combination of the Resonance atlas, Chapinga’s bow, the ILAM listening desk and guided narratives. The atlas accepts a featured collection or a public site item set, an opening record and an initial view. It reads published full-text or metadata maps and limits links to the chosen records. Three.js is served locally, with a canvas atlas and a still instrument available without WebGL.
- An offline Africa Re:Membered prototype under `tools/prototypes/africa-remembered/` lets visitors zoom and pan through a shaded relief of 657 ILAM articles. An interactive Three.js model based on Gerhard Kubik’s account of Chapinga’s playing links gesture, resonance, pitch and authorship to 14 selected readings. It distinguishes synthesised tones, editorial comparisons, title searches and full-text neighbours. The Three.js flight view traces mutual neighbours and lets readers travel between any two articles with a route overview and step controls. The listening desk turns the changing frequency of two chosen words into a duet. Two guided paths connect Mestre Nô’s teaching archive in Salvador with close readings and interactive string studies.

## [2.69.1] - 2026-12-28

**Regenerate after installing** to apply the updated top-authors and chord/institution-network data to the published snapshot; the existing snapshot continues serving until then.

### Fixed

- **Item-page location map markers are named for screen readers**, the sunburst `(no subject)` slice translates into French, the Photo Browsing block editor hides link-out audio collections that have no gallery, and the overview stat-card fallback includes Cluster Chronicles.
- **The maintenance page lists and repairs item-page blocks on grouped translated sites too**, and the module configuration form now reflects the bundled Natural Earth basemap and Noto Sans glyphs.
- **Co-author network edges repaint synchronously on theme switches and dark-mode printing.** `ForceGraph` now runs `onTheme` callbacks before its synchronous paint instead of scheduling a second frame, so dark-to-light printing captures the light edge palette too.
- **Word-cloud inputs skip empty language buckets.** Languages whose words all fall below the minimum threshold are now omitted by both the Python builder and the PHP snapshot reader, preventing blank panels or zero-maximum sliders, and `tools/wordclouds/` now runs unit tests in CI.
- **Subject chords, yearly subject chords and the institution collaboration network draw no unlinked nodes.** Subjects and institutions with no surviving pair above the co-occurrence threshold are now dropped before ranking, and the institution collaboration network resolves each item's project consistently with the Sankey and treemap.
- **Publications top authors counts people only.** Organisations linked on `bibo:authorList` (as ERef sometimes credits institutes) are now excluded from `topAuthors`, matching the co-author network and the Authors and editors card, and literal/linked author names merge case-insensitively.
- **Semantic-input and embedding lookups paginate past 100 GitHub Releases.** Both the module's release downloader and the nightly embeddings workflow previously inspected only the first 100 releases, which would stop finding builds once module releases pushed them onto page 2.

## [2.69.0] - 2026-12-23

### Changed

- **The pager in a map's popup** has names for screen readers ("Previous page", "Next page"), buttons large enough to touch, and keeps the keyboard focus when the page changes.

### Fixed

- **Charts print in light colours from a dark page.** The page turned light on paper but the charts did not: their labels came out pale grey on white. They are now drawn light for the sheet, and dark again afterwards. Maps print as they stand on screen, as before.
- **A light/dark switch keeps the reader's view of a chart**: the zoomed part of a timeline and the series switched off in the legend. Both used to be reset.
- **In French, an editor is "responsable d’édition" everywhere.** The role was "rédacteur" in one place.

## [2.68.2] - 2026-12-22

### Fixed

- **Maps print.** They came out blank on paper and in a saved PDF. A map now prints as it stands on screen, with its pins, the colours of its legend and its credit.
- **Ctrl+P (⌘P) prints every chart, map and photo.** The parts of a page the reader had not scrolled to printed as “Loading…”. They are loaded first now, and the print dialog opens when they are there, after 30 seconds at the latest; pressing the keys again prints at once. A print started from the browser’s menu cannot wait: it says which parts had not loaded, and how to print them.

## [2.68.1] - 2026-12-22

When upgrading from a version before 2.68.0, follow the 2.68.0 notes: regenerate once after installing. From 2.68.0 there is nothing to do.

### Fixed

- **The print styles apply.** The module's stylesheets were linked for screens only, so on a printed or saved page the charts collapsed to nothing, their toolbars stayed and the lists of similar records ran together. Charts, maps excepted, are also scaled to the sheet, which cut off their right side. An embed links the theme's stylesheet for print too.

### Changed

- A browser test of the Spatial Exploration map no longer fails at random when it reads the map’s labels while the map is changing its data.

## [2.68.0] - 2026-12-22

**Regenerate after installing.** The published snapshot keeps being served, but the corrected counts below only appear once it has been rebuilt, and a page with the Collection Dashboard block shows nothing there until then: that block now has its own data file.

### Fixed

- **A record that leaves the site and is then made private is withdrawn.** Since 2.65.0 a write on another site leaves the canonical snapshot alone. While that snapshot was out of date, a record taken off the canonical site and then made private stayed on its public pages until the next refresh. A write that hides something now withdraws a snapshot that is out of date, whichever site it was made on.
- **Charts count items, not links.** An item linked twice to the same partner, person or project was counted twice: in the collaboration network, the co-authors, the flow from people through projects to types (which also kept only the first three contributors of an item) and the inner rings of the sunburst. All count each item once, and no count exceeds the number of items. The places of a research section count an item in two of its projects once, an item in two projects sits under the same one in every chart, and "Authors and editors" counts people only.
- **No dot without a link.** The affiliation and contributor networks chose their dots on each side separately and could draw some with nothing attached. They now start from the largest hubs and show who is linked to them.
- **Coastal and island places get their country.** A place takes its country from its own place hierarchy first; the country outlines, too coarse for coasts and islands, are the fallback.
- **The nightly semantic build runs only after an edit.** Installing a build looked like an edit to the next night's check, so the model ran every night and the site regenerated every morning. The snapshot's manifest now also carries `contentChange`, which only a write to the records moves, and the workflow compares that. The map's dots also moved with each of those builds; they now stay where they are while the texts behind them are the same, and a build equal to the last one is not published.
- **The first regeneration of a new installation includes the semantic map**, when a build for it exists.
- **Embed codes work on a site with its own host name.** They carried the address twice. The gallery now lists only what is published.
- **Similar Items no longer requests a file that does not exist** on items without similar records.
- **Administration.** A rejected configuration form keeps what was typed (a pasted GitHub token has to be pasted again); the maintenance page's buttons work for 12 hours instead of ten minutes; editors get no link to a job log or configuration page Omeka refuses them; the menu entry has an icon; and the block editor's labels belong to their fields.

- **A click on a map's place opens that place**, not the line that ends there. Photos taken at one place open together from the photo map.
- **Data tables and CSV files.** Years read "2019", not "2,019". Networks, flows, keyword chords, box plots and profiles have a table and a CSV file too. A title that looks like a formula is neutralised in the CSV.
- **Printing.** Charts further down the page no longer print blank, and a panel with tabs prints the open one. A map or word cloud not yet drawn when printing starts can still be missing.
- **Readable in light mode.** The names of types stand in the text colour beside a coloured dot, and switched-off filters have enough contrast.
- **Hidden means hidden.** Hiding a type in the knowledge graph also clears its selected node, and the Entity Network's summary lists only the connections its filters show.
- **A failure says so.** When country shading or an item's location map cannot load, the panel shows a message and "Try again"; a code that could not be copied is no longer announced as copied.
- **The page scrolls past every graph and similarity map**, with the wheel or one finger. Ctrl (Command on a Mac) and scroll, two fingers or the toolbar buttons zoom.
- **Years without records keep their place** in time charts and in the sibling sparkline. A gap of more than 100 years stays closed.
- On phones, chart titles take their own line, keyword labels are no longer cut off, and the names in the flow chart and the years of the project timeline no longer run into each other. Compare keeps the keyboard focus when the type changes, and its search ignores accents. Map pins are named after their places, What's New dates follow the page's language, and the lightbox shows the thumbnail when a browser cannot display the original.

### Changed

- **One colour per category.** A resource type or language keeps its colour across a page's charts and on both sides of Compare. Categories beyond the available colours are drawn as "Other"; the data table still lists them all.
- **The similarity maps open on the bulk of their records**, not on a few far-off dots, and a search on Records by similarity marks the record it finds. "Show everything again" brings in the rest.
- Map clusters count items, not places, and the areas of the bubbles follow the counts. Tags in the Entity Network are drawn as rings, to tell them from subjects. The photo grid reads across its rows. Switchers share one style.
- **A smaller home page.** The Collection Overview's data file carries only what that block draws, and the titles in map popups are sent once per dashboard instead of once per place.
- The job log says when a prepared word list is too old to use, instead of dropping it silently.

- **Tested on Omeka S 4.3.0.** CI runs the PHP suites and the Omeka boot test on 4.3.0 as well as 4.2.1. The module needed no change for it. After upgrading Omeka, check that the new global "Server URL" setting is the public `https://` address: absolute URLs, the copied embed codes among them, are built from it.

## [2.67.0] - 2026-12-22

### Added

- **The visualisations on a translated site, in French.** A public site that the Internationalisation module groups with the canonical site is now served the canonical site's snapshot: every block, the data endpoint and the embed gallery answer there (`Service\CanonicalSite::serves()`). There is still one snapshot, with the canonical site's scope. A site outside that group stays blank, and without the module nothing changes. The module ships a complete French catalogue (`language/fr.mo`), its administration pages included. The titles, descriptions and category names the precompute writes in English are translated as the browser draws them, with English as the fallback, and charts write months, percentages and lists as the page's language does. Record titles, subjects, countries and template or vocabulary labels stay as they are recorded. **No regeneration is needed** and `SnapshotPublisher::SCHEMA_VERSION` is unchanged: the published snapshot keeps being served. The descriptions that quote a count, a name or a list of sources (the collection overview, the Publications map of co-authors and full-text word cloud) stay in English on a translated site until the next regeneration, which adds their parts (`descriptionParts`).

### Changed

- The full-text map tool (`tools/fulltext/`, not part of the module) links
  each record in its private review report through its persistent URI,
  `/resource/{id}`, instead of a hand-built `/s/amira/item/{id}` page URL,
  which AMIRA's move to `/amira/` turned into a redirect.

## [2.66.0] - 2026-12-21

### Fixed

- **Links follow a site to a new address.** Six templates (Featured Collections, the asynchronous surfaces, Photo Browsing, Closest in content, the sibling sparkline and Records on similar topics) wrote a site's links as `basePath() . '/s/' . slug`. They now take the site's base from Omeka's router (`$site->siteUrl()`), so with DRE Site URLs a site at the root of its own host, or without `/s/`, links to its real pages instead of a redirect. The scripts join paths onto that base through `ns.siteUrl()`, which drops the trailing slash of a site at the root of its host (`/`, not `//item/5`), and an embed code keeps the origin of an absolute base. Without DRE Site URLs, or with its rules off, every URL is the same as before.

## [2.65.0] - 2026-12-11

### Fixed

- **Writes on other sites no longer withdraw or rebuild the canonical site's visualisations.** `SnapshotInvalidation` previously treated every API write across the Omeka S installation as affecting the published snapshot, so editing or making private an item, medium, item set or site belonging solely to another site (such as the ICDL bibliography) marked AMIRA's snapshot stale or withdrew it immediately. Off-site writes are now ignored while any write that touches the canonical site (or cannot be proved off-site) keeps its fail-closed behaviour.
- **Non-canonical sites no longer load visualisation assets or expose a broken embed gallery.** `Module::addAssets()` now skips injecting the visualisation CSS/JS/JSON prelude on sites other than the configured canonical public site, and `/s/{slug}/dre-embed` returns 404 there (matching individual embed endpoints).
- **Maintenance block placement and embed links stay on the canonical site.** Installing the module, running the maintenance *Add the Visualisations block to item pages* action and listing the embed gallery now target only the configured canonical site instead of every site on the installation.

## [2.64.0] - 2026-12-07

### Changed

- **Gridlines on value axes.** Every chart with a value scale draws a faint dashed line at each tick (the theme's `--border` colour), so a bar can be read against its scale. Without them, a page of short bars (a publishers list's fourth page, all at 1 on a scale to 60) gave no way to tell one value from another. Category and time axes stay bare.

### Fixed

- **Map popups stay inside their map.** MapLibre opens a popup above or below its point but never shrinks it, and the map clips whatever overflows: a long list opened mid-map, like a city's publications, ran off the bottom of the frame. `ns.mapPopup`, which builds every map popup in the module, now caps each popup to the larger room around its point, refits it as the map pans, resizes or pages its list, and lets MapLibre re-anchor it. The list scrolls inside the popup. MapLibre also focused the popup's first link before it was placed, which scrolled the map's clipped container and shifted the whole map; that focus now comes after the fit and does not scroll.

## [2.63.0] - 2026-12-07

### Fixed

- **The Group overview is generated again.** Institutions and Groups share the institution item set, the class `foaf:Organization` and the Organisation template; only their `dcterms:type` (Institution or Group) tells them apart. The overviews split them by class, so all 84 Groups were counted as Institutions and the Group overview (item 22536) was never written. They are now split by type, as LCSH subjects and free tags already are; a record without either type stays an Institution.
- **The Entity Network types a subject by the record it names.** A `dcterms:subject` can link a person, an organisation or a place directly; every one that was not an LCSH heading was drawn as a Tag, so *Egypt*, *UNAIDS* and *Shakespeare, William* were coloured and filtered as tags. They are now a Location, an Organisation and a Person; only authority records are Subjects or Tags.
- **A knowledge graph no longer calls a podcast series a publication venue.** A parent of class `fabio:AuthorityFile` (a podcast series, a YouTube playlist, a partner category, the Cluster Chronicles) matched the `fabio:` rule meant for journals and books. It is now a *Collection*, in the same colour as the other groupings.
- **What's New lists new research content, not new authority records.** Every sync also creates the subjects, people, places and journals its records name, and those filled the list (nine of the ten newest entries on AMIRA). The feed now counts research items, projects, publications, podcasts, YouTube videos and Cluster Chronicles (the profile names their item set, `itemSets.clusterChronicles`). Its windows count back by calendar month, so three months before 31 May is 28 February, no longer 3 March, and projects with as many new records are ordered by title, not id.
- **A DRE Search failure no longer stops a regeneration.** The job asked DRE Search for its corpus counts without catching an error, so an exception there failed the whole precompute. As the theme's integration contract says, the snapshot now carries no corpus statistics in that case, and the job logs a warning.
- **A style URL written `/\host` is refused.** The basemap settings accepted a same-origin path beginning with `/` unless it began with `//`, but browsers read `/\host` as another host too.
- **A glyph template alone no longer asks for basemap attribution.** The form required an attribution whenever any map URL was set, glyphs included, although its own help text says attribution is for a basemap style.
- **Two admin messages are translatable.** The "embeddings were not rebuilt" error and the "Forget the saved GitHub token" label carried their `@translate` marker where the extractor could not see it, so they were missing from `language/template.pot`.
- **Headings no longer skip a level.** The featured-collection cards are `h2` when the block has no heading of its own, and the maintenance page's sections are `h2` under its title.
- **Cards no longer flash out and back in as a page opens.** The reveal-on-scroll script hid every card that fades in, the theme's resource cards included, even those already on screen; a card in the bottom strip of a page too short to scroll could stay invisible; and a reduced-motion setting changed after the page loaded was ignored. It now behaves as the theme's own: only cards still below the fold wait to fade in, a card the theme's script has already taken is left to it, the whole viewport counts as on screen, and reduced motion is read each time.
- **Printed pages keep their legends, photos and the name of what was printed.** The theme's print sheet hides every button not marked as content, and the module had marked none, so the legends of the collaboration, knowledge-graph, cluster-partner and spatial maps, the photo gallery's cards and timeline thumbnails, and the active colour mode or word-cloud language vanished on paper. They now print, the active tab as plain text; anything still waiting to fade in prints in full.
- **Focus and selection stay visible in Windows High Contrast.** The full-text map's word field showed no focus there (its ring was a shadow, which forced colours remove); legend colour swatches vanished; and the selected tab of every segmented control (compare type, photo view, word-cloud language, colour mode, entity-graph colouring, spatial lists) looked like its neighbours. Swatches now keep their data colour, selected segments and highlighted options take the system highlight, the field draws an outline, and the knowledge graph's range slider gets a visible track and thumb. Photo cards and timeline thumbnails show the focus ring when focused from the keyboard, not only the hover shadow.
- The full-text map's note on AI-generated group names is framed all round in the hairline border colour instead of carrying a coloured stripe down its left side.
- **Embeds with a light accent colour keep readable buttons.** An embed's `?primary=` colour (or the site's brand colour) was printed as the seed only, because the layout looked for a helper the theme does not have; a light seed such as `#f59c08` left white text on pale orange. The embed now uses the theme's `BrandPalette`, as its pages do, and darkens such a fill until its text is legible. The embed's page title is translated, the "cannot be embedded" message keeps its intended font, and the snippet gallery's body line height and its Copy buttons' hover transition now apply.
- The transition of a photo card's frame to the photo's proportions had an invalid timing value, so browsers dropped it; it is valid now.

- **Every visualisation repaints on a live light/dark switch.** The cluster-partner map kept the colours of the theme it was first drawn in, the co-authorship network kept its edge colours and their key, the item location map kept its legend dots, and the sibling-items sparkline kept its whole palette. Each now takes the new theme's colours. The sparkline is also named for screen readers (an image role and a label naming the project and this item's year) instead of reading as an unlabelled canvas.
- **Charts resize together.** When several charts changed size in the same frame (a grid reflow, a sidebar, fullscreen), only those reported first were resized and the others stayed at their old size until the next change. Every chart reported before the frame runs is now resized in it.
- **"Try again" on a country map fetches the country outlines afresh.** After one failed download, the failure was cached and every retry failed with it until the page was reloaded.
- **A plain click on a pinned node keeps it pinned.** Clicking a node that had been dragged into place released it to the simulation while its pin ring stayed drawn; only Alt-click releases a pin now, as the hint says.
- **The Network Explorer's institution network colours its first institution.** With no node for the page's own institution, the first node read a colour before the start of the palette and was drawn in ECharts' default instead.
- **The affiliation network's tooltip names the page's own institution as "this institution"** again; the node lost the flag the tooltip reads.
- **A stat card shows a value that is not a number as written.** It was escaped twice, so `R&D` read `R&amp;D`.
- **ILAM Words has its image and CSV downloads and its data table.** The year-by-word table was mounted before the counts had arrived, when there was nothing to tabulate, so it never appeared, and the view had no chart toolbar. Both now appear once the counts load.
- **The data tables and CSV downloads of six charts list readable rows.** The semantic map and the ILAM content map listed raw coordinates (`0.31 | -2.4`) with no titles; the Gantt chart wrote dates as milliseconds; the beeswarm wrote each dot as a year and a row number; the treemap and the sunburst listed their top level only. They now list each record's type, group and title, each article's group, title and year, each project's start and end day, each project's section, start year and items, and every level of the hierarchy with its path and value.
- **The Photo Browsing view tabs work from the keyboard as tabs.** The selected tab is the only tab stop, the arrow keys move between tabs and switch the view, Home and End go to the first and last, and the view area is a tab panel named by the selected tab.
- **"Embed this" keeps its name after "Copied".** Two seconds after a copy, the labelled button was given an `aria-label` that replaced its visible text as its accessible name. The block's "Embed this" and fullscreen buttons are also announced as a named toolbar.

### Changed

- **Records with nothing to show get no item-context file.** Every public record had one, including the people, places and subjects with no parent project, no abstract and no semantic neighbour: 12,361 files on AMIRA, two in five of the snapshot. They are no longer written, so those pages make no request for them and a regeneration writes and validates far fewer files. The item-context files now have a schema check like the other artifacts.
- `source.json` is read under the shared lock; only the first request on a fresh store, which creates the revision, takes it exclusively. Anonymous readers no longer queue behind one another.
- Snapshot pruning can no longer remove the generations directory itself, only what is inside it.
- The word-cloud workflow refreshes the README's repository tree when a corpus file is added or removed, so its pull request passes `check:tree`, and the embeddings workflow's ping to the site gives up after a minute.
- Documentation: the README and the security notes describe the self-hosted basemap (not CartoDB, not a blank style), the semantic-embeddings notes describe what the full-text map file and `ids.json` actually hold, and THIRD_PARTY_NOTICES points to `libs.d3` in `config/asset-plans.json` for the d3 load order.
- **Network Explorer and What's New load ECharts and d3-force on demand,** like the other dashboards, instead of loading them, the word-cloud extension included, before anything else on the page.

**Upgrade:** Regenerate now after updating. Until then the snapshot keeps the old overviews, Entity Network, knowledge graphs and What's New. The snapshot schema is unchanged.

### Security

- **An edit that hides a value now always withdraws the snapshot.** A value counted as hidden only when the record's number of private values grew, so one edit that hid a public value and deleted an unrelated private one left the hidden value published until the next refresh. The check now compares the private values themselves. An update whose result cannot be read, whose result leaves out a record it changed, or whose id the database cannot look up now withdraws the snapshot too, instead of counting as harmless.
- **The ILAM full-text tools leave private records out of everything public.** `fulltext_map.py export` filtered private records only after computing the shared-text exclusions and the file's counts, so the committed map counted them. It now drops them first. `analyse` wrote private records, with their titles, authors and positions, into `map-public.json` and `map-public.html`; those now show public records and their public neighbours only, with group sizes counted over what is shown. The review outputs still carry every record. The shipped map changes only when the export is re-run.
- Development tooling only: the npm `overrides` pin of `minimatch` moves from 11.0.7 to 11.0.10, past GHSA-c859-jr93-m5j4 (`minimatch.escape()` output matching more or less than its input, fixed in 11.0.8) and GHSA-3924-r96c-gp9w (proto keys in the shared matcher cache, fixed in 11.0.10). minimatch reaches the tree only through the development toolchain. Nothing in the release zip changes.

## [2.62.1] - 2026-12-02

### Fixed

- **The heatmap's data table and CSV match the chart.** Each heatmap cell is a column, a row and a count, but the shared table builder read it as a plain series: it labelled the cell by its position in the data, dropped the row name and wrote `1 | 0 | 7` as its value, so a count under French could appear under English. The heatmap now supplies its own rows (row, column, value), resolved as its tooltip resolves them, for the download and the accessible table alike.
- **Episode-length bands read in the page's language.** "Under 20 min" and the other podcast duration bands reached the chart, its table and its CSV in English on every page. The snapshot now carries a key per band beside the English name, and the browser words it through the translation catalogue, as the stat cards do since #41. **Regenerate now** after updating; until then the bands show the old snapshot's English. The schema is not bumped: an older snapshot's names still show as written.
- **A linked publisher keeps its spelling and link whatever the order of the records.** When a publication naming a publisher as text (`test press`) came before one linking its Omeka record (`Test Press`), the two were counted together but the row kept the literal spelling and lost its link. The row now starts from the linked record either way.
- **"Try again" recovers from a malformed snapshot file.** The loader shares each downloaded body between the blocks that ask for it and kept a body that failed to parse, so retrying parsed the same broken text again instead of downloading it. A body that is not JSON is now dropped, and the retry fetches it afresh.
- **ILAM Places: a country named inside a longer name counts once** (#32). Each name pattern ran on its own, so "Democratic Republic of the Congo" counted for both Congos, and "Belgian Congo", "Congo Free State", "Congo belge" and "Southern Rhodesia" counted twice for the Democratic Republic of the Congo or Zimbabwe, which could lift an article over the three-mention threshold. Each stretch of text now counts once, for the longest name found there; "Ruanda-Urundi" still names both Rwanda and Burundi. The shipped Places data is unchanged until `fulltext_map.py features` is re-run on the private harvest.

### Changed

- **ILAM group labels are tied to their articles, not only their group's size** (#32). HDBSCAN numbers groups by size, so two groups of the same size could trade numbers in a rebuild and keep each other's names. The labels file now records a digest of each group's sorted article ids (`fulltext_map.py label --pin`, run once after naming), and `label` applies a name only to a group with the same articles. The 21 current ILAM labels are pinned to the shipped map; nothing on the page changes.
- **The ILAM harvest keeps the last good copy when the key loses access to private text.** It wrote `items.jsonl` and its report before noticing that no item carried full text, so a metadata-only answer replaced a usable harvest. It now checks first, and writes both files beside the old ones before swapping them in.
- The full-text tools have their own tests (`python -m unittest discover -s tools/fulltext/tests -v`), run in CI's `embeddings` job.

## [2.62.0] - 2026-12-02

### Changed

- The vendored design-token rules follow DRE-theme's: a wrapped `var()` fallback is no longer linted as active lengths, `-1px` to `-3px` hairlines pass, and two-hyphen logical longhands are checked against the spacing scale. Nothing in this module needed to change.
- The vendored token table carries DRE-theme 2.56's `--sticky-top`, and the generated `asset/css/dre-tokens-fallback.min.css` is rebuilt from it (both vendorings had left it stale, failing CI's bundle check).
- Development tooling only: cross-spawn moves to 7.1.2 (GHSA-ghv9-86vm-4v8m, critical, through ESLint) and the `glob` override from 14.0.4 to 14.0.7 (GHSA-qxr8-q827-836c), as in DRE-theme and DRE Search; and ws, through Lighthouse's puppeteer-core, from 8.22.0 to 8.23.1 (GHSA-37g9-w4hg-h9qr, high). The release zip ships none of it.
- The vendored MapLibre GL JS moves from 6.16.0 to 6.20.0, and d3-force to 3.0.1 with d3-quadtree, d3-dispatch and d3-timer to 3.0.2, which the monthly vendored-libraries check had flagged as behind npm. The d3 releases change only their build and publishing (the UMD bundles keep their shape); each file is byte-identical to its npm tarball and recorded in `asset/vendor/versions.json` and `THIRD_PARTY_NOTICES`.
- The vendored design-token rules and table follow DRE-theme's again: the token lint no longer reads a `//` comment that names a glob such as `*.svg` as an unclosed block comment (which hid the rest of such a file from it), the table now carries the five `--panel-*` tokens, which the theme's Sass reader had missed, and the masthead field borders take their new values. The generated `asset/css/dre-tokens-fallback.min.css` is rebuilt from it.

### Fixed

- **Sections fade in on scroll instead of snapping into place.** The reveal transition was declared only on the hidden state, and a transition takes its timing from the state it moves to, so a section arriving at its shown state jumped there with no animation. It now sits on both states; reduced motion still turns it off.

## [2.61.0] - 2026-11-30

### Added

- **The semantic map names its groups of similar records** (#18). Coloured by group, the map's legend said "Group 1" to "Group 30". The embeddings build now names each group after the public subjects that set it apart (common on its records, rarer on the rest of the map), such as "COVID-19 Pandemic · French" or "Southern Cameroons · British Colonisation"; the legend shows two and a point's tooltip all three. A group with no subject common enough to name it, mostly publications and videos with few subjects, stays "Group n", as does every group until the next embeddings build, which adds `clusterLabels` to the map input. The schema is not bumped: an older build simply has no names.

### Fixed

- **The fill-pattern toggle tells a screen reader whether it is on** (#12). Switching patterns on changed the button's hover title to "Hide the fill patterns" but left its accessible name as "Tell the colours apart with fill patterns" and exposed no state, so a screen reader announced the same thing either way. The button now keeps one name and carries `aria-pressed`, updated on every chart's toggle when any one is pressed.

## [2.60.0] - 2026-11-30

### Fixed

- **Stat cards and radar axes read in the page's language** (#41). Their labels, the subtitles that carry a number ("in 13 countries", "39 minutes per episode on average") and the radar's axis names were written into the snapshot in English, so a German or French page showed them in English. The snapshot now carries keys and counts, and the browser words them through the translation catalogue, with the number formatted and pluralised for the page's locale. A list of language names under a card stays as it is: it is data, not interface text. **Regenerate now** after updating; until then the cards show the old snapshot's English, as before. The schema is not bumped: the browser still reads the old shape, so nothing goes offline in between.

## [2.59.0] - 2026-11-30

### Changed

- **Dark mode outside the DRE theme comes from the theme's own token table.** Where DRE-theme is not loaded, the module's colours fell back to values written into its stylesheet twice, once for each way of choosing dark mode, which had to be kept identical by hand. The module now serves DRE-theme's token table (`css/dre-tokens-fallback.min.css`) before its stylesheet, in a cascade layer the theme's own tokens always beat, and the two copies are gone. Under the DRE theme nothing changes: a probe on the live site found no token the table overrides, in either mode. Needs the DRE-theme change that layers that file, vendored here.

## [2.58.0] - 2026-11-30

### Changed

- **Item pages load a few hundred bytes instead of whole datasets** (#49). *Records on similar topics* downloaded the whole similar-items file (about 2 MB, 363 KB compressed) to show six links, and the project sparkline a project's whole dashboard (up to 319 KB) for its timeline, on every item page and before the reader scrolled anywhere near them. Both now read the item's own context file, which the precompute fills with the item's neighbours and its projects' timelines, and only once the reader nears the block. **Regenerate now** after updating; until then the blocks read the old files as before.
- **Every script is served minified** (#41). The two bundles were, but the 24 scripts that drive the explorers, graphs, maps and photo views (up to 60 KB each) shipped as written; they now ship minified with a source map, about a third of their size.

## [2.57.3] - 2026-11-30

### Fixed

- **Release packaging.** 2.57.2 was tagged with a stale translation template, so its release was not built. This release carries all of 2.57.1's and 2.57.2's changes.

## [2.57.2] - 2026-11-30

### Fixed

- **The Featured Collections block renders again.** 2.57.1 called `PublishedData` from the block without importing it, a fatal error on any page carrying the block; that build was tagged but never released. This release carries all of 2.57.1's changes.

## [2.57.1] - 2026-11-30

### Fixed

- **Blocks show nothing, not an error, when there is no data to show** (#52). The thirteen site-page blocks that load their data in the browser mounted a spinner whatever the snapshot held, so on a non-canonical site, before the first regeneration, or while publication was withdrawn (including the automatic withdrawal after a privatising edit), the home page's Collection Overview and every widget ended in the error state. Each block now renders only when its artifact is published for the canonical site, and its embed answers 404 otherwise.
- **Person networks colour their groups apart and keep top people connected** (#53). The Network Explorer's collaboration graph and the YouTube and podcast speaker networks now build their communities as the co-author network does: the people shown are chosen so that a top-ranked person is never an isolated dot, groups are found among those people only, numbered by size, and those past the palette's twelve colours share one *Smaller groups* colour instead of repeating others. **Regenerate now** after updating.
- **Screen readers hear what is drawn** (#51). A chart keeps its name after a light/dark switch instead of ECharts' generic English summary; the knowledge graph's connection list and the Places country list follow the sliders, legend and decade buttons while open; and the photo lightbox is named by the photo's title.
- **Anonymous visitors can load the default basemap** (#54). The `/dre-basemap/light` style, which every map (DRE Search's too) uses when no basemap is configured, required a login.
- **Smaller front-end fixes** (#54). Scrolling the page over the Photo Browsing map no longer zooms it; the Entity Network's arrow keys and search no longer throw without WebGL; switching What's New periods no longer leaks a chart; the first ArrowLeft in a graph lands on the last node; and the network and map legend swatches stay round at any font size.
- **Uninstalling removes the downloaded semantic inputs** too, as the administration guide says (#55).

### Changed

- **The semantic build pipeline** (#50). The newest release is chosen by its publication date, not its commit's date, which nightly builds on one commit share (in the workflow and in the module). The model is installed in a job whose token can only read, and a separate job publishes; the word-cloud workflow is split the same way. Full-vector releases are no longer published when the vectors are unchanged, and only the ten newest are kept, plus any tag listed in the new `SEMANTIC_VECTORS_PINNED` repository variable: add the tag amira-mcp-server pins (if any) there before the next nightly build.

## [2.57.0] - 2026-11-26

### Added

- **A word cloud of the publications' full texts.** The publications dashboard gains *Words in the full texts*, beside *Words in the abstracts*, with the same language switch. It reads the public `bibo:content` of the publications whose text is open on the site (EPub's open-access PDFs: 178 of 814 today), and the panel says how many. Every publication weighs the same: each spreads a weight of one over its own words. Summed counts let one 900,000-character book outweigh fifty articles, and counting the texts a word appears in surfaced only the words every text uses ("time", "way", "part"); the shares keep what the texts are about. Bibliographies and PDF boilerplate (DOIs, licences, publishers, affiliations) are left out, and the tooltip names how many texts use a word. It is built in PHP at each refresh; the lemmatised version comes from the **Build word clouds** Action (new `publications-fulltext` corpus, `"weighting": "document"` in the profile), which can run only once this release is deployed.

### Fixed

- **The abstracts cloud offers its "common academic words" switch again.** The words of scholarly prose ("article", "study", "paper") were flagged only by the in-PHP fallback, so the lemmatised input the site actually uses carried no flag and showed them unconditionally. Both publication clouds are now flagged after loading, whatever built them.

## [2.56.0] - 2026-11-26

### Changed

- **The ILAM project page shows the collection, not 1,000 covers.** A research project's page draws every image of its collections as a photo wall, with a timeline of photos; for ILAM those images are the cover scans of its journal's articles, so the page listed hundreds of identical-looking thumbnails. A project whose item set is a featured collection (the set names the project in `dcterms:isPartOf`) now shows that collection's gallery instead, as on its collection page: the articles grouped by journal issue, a timeline of issues, and the full-text *By content* and *Words* views. Other projects are unchanged, and any failure to read the set falls back to the project's own gallery.

## [2.55.4] - 2026-11-24

### Fixed

- **A failed clean-up no longer deletes the snapshot it follows** (#45). Removing old generations ran inside the publication's error handling, after `current.json` already named the new one, so a file the web user could not delete made the publisher remove the generation it had just published. Every block then went blank, and the store still reported the snapshot as current, so no refresh followed. Old generations are now removed after publication, best effort: a failure is logged as a warning and costs disk space only. The same clean-up now also removes the staging directory a run leaves when it dies mid-generation (memory limit, killed worker), which nothing removed before.
- **Deleted records leave the semantic map and Similar Items at the next refresh** (#46). Deleting a record, or taking it off the site, does not change the publication revision, so the installed semantic build stayed "current" and was copied into the snapshot as it was: the record's title, id and neighbour links stayed public until the next semantic build, while the dashboards had already dropped it. A current build that names a record no longer in the public corpus is now served from a filtered copy, as a carried build already was.
- **The item-page knowledge graph draws each record once** (#47). A record linked from the centre was a direct node, and the later passes added it again when it also shared a subject, creator or place with the centre (as *Shared Item*), was part of the centre (*Linked Item*) or referenced it: a research item's own project appeared twice, in two categories, with its edges split between the two. Every pass now reuses the node already drawn. **Regenerate now** after updating to redraw the graphs.
- **Project timelines show the right dates west of Greenwich** (#48). The Gantt chart's dates are calendar days, which parse as UTC midnight, but the chart read them in the visitor's time zone: in Brazil or the Americas a project starting on 1 January 2021 read "Dec 2020" on an axis starting a year early. The bars, the axis and the tooltip now all read the dates in UTC.

## [2.55.3] - 2026-11-24

Tagged but not published: static analysis rejected a closure in the semantic-build filter. Its changes ship in 2.55.4.

## [2.55.2] - 2026-11-24

Tagged but not published: the release workflow stopped on golden test files that the knowledge-graph fix had not regenerated. Its changes ship in 2.55.4.

## [2.55.1] - 2026-11-16

### Fixed

- The Collection Overview's Lighthouse performance fell from 0.74 to 0.52 in 2.54.0. It failed the budget (floor 0.61) on every release since. The new *What the collection holds* panel opens the overview, and its 230-character description became the page's largest text. It is drawn only once the scripts and data have loaded, so largest contentful paint moved from 0.8 s to 5.7 s. The description is now one shorter sentence.

## [2.55.0] - 2026-11-16

### Added

- **Where the co-authors are**, a map on the Publications dashboard after the *Collaboration network* (issue #43). Each circle is a geocoded institution the linked authors and editors are affiliated with (`dcterms:isPartOf` → Organisation with `geo:lat` / `geo:long`), sized by its people on a square-root scale and coloured as the University of Bayreuth, an Africa Multiple Research Centre, another cluster partner or another institution, from the cluster category authorities. Lines join Bayreuth, the institution most of the people work at, to every institution it shares publications with, weighted by those publications. A publication joins two institutions only through two different people credited on it, so one author affiliated with Bayreuth and elsewhere is not a collaboration on their own. A click on a circle lists its people. The description says that affiliations are the ones the person records hold today, not those at the time of publication, and the legend says how many of the linked people and publications the map places. On the current data that is 660 of 988 linked people and 800 of 813 publications, after MongoDB2OmekaS#34 completed the affiliations. The map has *Save as image*, *Download data (CSV)*, a data table and a single-chart embed (`/dre-embed/publications/coAuthorMap`), which no dashboard map offered before (`Aggregators::buildCoAuthorInstitutionMap`, `dashboard-charts-coauthor-map.js`; `ns.initMap` takes `exportable` to keep the drawing buffer). The new key is optional, so the snapshot schema is unchanged. **Regenerate now** after updating to draw it.

### Changed

- A map legend mounts above the panel's data table rather than below it.

## [2.54.1] - 2026-11-14

### Changed

- **Funders now close the Publications dashboard.** The panel moved from between the most published authors and the co-author network to the very bottom of the `publications` layout, after the similarity map.

## [2.54.0] - 2026-11-13

### Added

- **What the collection holds**, a treemap that opens the Collection Overview and joins the Collection Dashboard: every record side by side, grouped by source. Research items are split by research section, publications by type, YouTube videos by playlist and podcast episodes by series (`Aggregators::buildContentSources`). The overview has always counted publications, videos and podcast episodes, folded into one resource type each, but its first charts (partners, research sections, section by university) can only show research items. Nothing showed the 803 publications, 142 videos and 43 episodes beside the 3,793 research items, so the block read as an overview of research items alone. The new key is optional, so the snapshot schema is unchanged. **Regenerate now** after updating to draw it.
- **The collaboration and speaker networks zoom from buttons and say how to zoom with the wheel.** Zoom in, zoom out and *Show everything again* join the panel toolbar, as on the semantic maps (`core/toolbar.js` now takes any chart with `zoomBy` and `resetView`). Zooming used to need Ctrl + scroll, a double-click or the keyboard, and readers did not find any of them. A plain scroll over a d3-force graph still scrolls the page, but now veils the canvas for a moment with "Use Ctrl + scroll to zoom the graph" (⌘ on a Mac), like the cooperative-gesture hint on the maps; the item-page knowledge graph gets the veil too.

### Changed

- **The overview's chart subheaders name the sources each chart covers.** The shared wording said "research items" ("The languages recorded across the research items"), even where publications, videos and podcast episodes are counted too. The precompute now writes the subheaders of the Collection Overview and Collection Dashboard from the data (`OverviewDashboardGenerator::overviewDescriptions`). Where a source records nothing for a chart, the subheader says so rather than let the source look forgotten. On the live data, *Items by country* counts research items only, because publications, videos and podcast episodes record no place of origin. Subjects and tags come from research items and publications.

### Fixed

- **Treemap group headers were invisible.** ECharts' `levels[0]` is the series' invisible root, so the header style meant for the first data level never reached it. The header text was also painted in `--surface`, the colour of the strip behind it. The project treemap's project names, and now the source names, show in ink with their counts. Every box shows its count too. A click on a group, or on any box inside it, fills the panel with that group, and the breadcrumb ("All") leads back. The map also fills its panel instead of leaving a quarter of the height empty.

## [2.53.0] - 2026-11-13

Front end only: no regeneration is needed after upgrading.

### Changed

- **Large networks lay out in a Web Worker.** The Publications collaboration network (about 950 people and 2,600 links) ran its d3-force simulation on the page. Each step cost about 7 ms on a fast laptop and four times that on a mid-range phone. The warm-up blocked the page for up to 3 s, and every animated and dragged frame was a long task. From 120 nodes, the simulation now runs in a worker started from `graph-force.js` itself, so the physics exists only once. The page keeps the painting and the input. The force hooks (`distance`, `linkStrength`, `chargeOf`) are evaluated on the page once per pass and sent to the worker as numbers, and the seeded layout is the same as before. A worker that cannot start or cannot load d3 falls back to the page. Smaller graphs, the item-page knowledge graph among them, still simulate on the page, where the first picture is synchronous. A skeleton covers the stage until the worker's first positions arrive. Measured at a 4× CPU slowdown with the live network: the block on load drops from 2.9 s to 0.2 s, the settle from 11.5 s to 3.8 s, and a drag rises from about 20 to 50 frames a second, with no long tasks.
- **Graph frames are drawn in batches.** Edges and nodes are traced into one path per distinct stroke or fill, about a dozen draw calls instead of about 5,000. Label widths are measured once instead of on every frame, and label priorities once per frame instead of on every comparison. A full frame of the collaboration network now holds 60 frames a second at a 4× slowdown; before, it took 20–27 ms. Overlapping edges no longer darken each other, so dense clusters read a little lighter.
- **Hovering and selecting redraw only the neighbourhood.** A focus frame copies a cached, dimmed picture of the graph and draws the focused node, its neighbours and the labels on top. The frame with no focus is cached too, so pointing away from a node is also just a copy. The controller versions the picture (`scene.version`), so a moving graph never shows a stale copy. The tooltip rebuilds and measures itself only when the thing under the pointer changes, not on every pointer move.
- **A click no longer sets the graph moving.** Pressing a node used to reheat the whole layout even when the press was only a click to select it. The layout now reheats once the pointer has moved 3 px.
- **Every dashboard panel waits until it nears the viewport**, the first four included. On a phone the stat cards push even the first chart below the fold. The Publications dashboard's fourth panel is a MapLibre map about 2,500 px down, and it used to load and draw with the page, which cost seconds of main-thread work under PageSpeed's mobile profile. The page now makes 18 requests on load instead of 22.

### Fixed

- **The page no longer jumps when a site-page dashboard arrives.** The Publications, Collection Overview, Podcasts, YouTube and Collection Dashboard blocks reserved 200 px while loading, then grew by several thousand. The footer sat inside the first screen and was pushed out of it: a layout shift of 0.47 on the live Publications page, about a quarter of its PageSpeed score. These dashboards (the ones with an embed slug) now reserve 64 rem while loading, with the spinner near the top. Resource-page dashboards, which can be short, are unchanged.

## [2.52.0] - 2026-11-13

### Changed

- **Journals, publishers and book series share one panel on the Publications dashboard.** They were three half-width bar charts beside the most published authors, four look-alike panels in two rows where nothing said which belonged together. They answer one question, where the publications appeared, so one full-width panel, *Where they were published*, now switches between them. Each button gives the size of its list ("Journals (285)", "Publishers (116)", "Book series (88)"). The description, the image and CSV downloads, the data table and the copied embed code follow the chart on screen. The most published authors get their own full-width row. A layout declares such a group with `tabs` (`dashboard-layouts.js`). A group left with one chart is an ordinary panel, and the single-chart embeds of each list are unchanged.
- **Bar charts in a full-width panel show longer names.** Journal titles run past a hundred characters and were cut at 30. In a panel at least 700 px wide the labels now get twice the room (400 px, 60 characters). The tooltip still gives the whole name.

## [2.51.1] - 2026-11-11

### Fixed

- **No half-empty rows in a dashboard.** Layouts pair their half-width charts, but a chart without data drops out per record, and some layouts placed a half-width chart between two wide ones by design, so a chart often sat alone on half a row beside an empty cell: on a subject's page (item 25332) Languages and People linked most often each did. Across the golden dashboards 108 of 173 had at least one such gap, every person, subject and genre page among them. The renderer now pairs the charts that are actually drawn and widens the odd one out of each run (`packWidths` in `dashboard.js`); single-chart embeds stay full width.
- **Stat cards fill their rows.** The fixed three-column grid left empty cells for 4, 5 and 10 cards (one card alone under three). The row count now sets balanced columns, at most four (5 → 3 + 2, 9 → 3 × 3, 10 → 4 + 4 + 2), and a short last row's cards widen to fill it; narrow screens still drop to two columns, then one.
- **The comparison's summary cards** take one column each: without anything in common the overlap card is absent, and the fixed third column stood empty.

### Security

- Development tooling only: npm `overrides` lift `minimatch` to 11.0.7 (GHSA-g3hv-75wg-m249, ReDoS in 10.x) and, with it, `glob` to 14.0.4, the first release built on minimatch 11. eslint 10.14.0 and Lighthouse's Sentry bundler plugins still ask for minimatch 10 and glob 13; both only call `new Minimatch().match()`, `minimatch()` and `glob()`, which minimatch 11 and glob 14 keep. eslint lints the same files as before. Drop the overrides once eslint and Sentry depend on these versions themselves. Nothing in the release zip changes.

## [2.51.0] - 2026-11-11

### Fixed

- **The embeddings-refresh ping records its once-a-minute throttle before it asks GitHub**, not after the download. A look that timed out or failed with an unexpected error used to leave no trace, so every following anonymous `POST …/dre-data/embeddings-refresh` sent another outbound request.
- **British spelling in the last American strings.** The announcement after a chart loads reads "Visualisation ready." (it said "Visualization"), the maintenance notice after a withdrawal "Published visualisations withdrawn.", and the snapshot store's errors say "visualisation storage". The module's interface copy is British English, as the shared wording glossary of the DRE theme requires.

### Added

- `npm run i18n:check` (part of `npm run check`) and `npm run i18n:extract` fail on an American spelling in any catalogue string (`visualiz…`, `organiz…`, `color`, `center`, `behavior` and similar), so it cannot return. The names "DRE Visualizations" and the repository's stay as they are.
- A unit test holds stops 1–6 of the categorical palette to the vendored `--brand-*` tokens, as the data-colour contract requires; nothing checked it before.

### Changed

- **Checks that run code are tests now.** The tooltip-formatter sweep, the registry contracts and the graph contracts moved from `scripts/check-*.mjs` into `tests/js/` (`npm test`), and so did the treemap formatter's hostile-label run from `check-html-safety.mjs`, which keeps the static sink inventory. `npm run check:formatters`, `check:registry` and `check:graph` are gone; `npm run check` runs the same checks through `npm test`.
- **Rendered assertions instead of substring checks.** `check-accessibility-contracts.mjs` keeps only the source policies (one spinner partial, the touch-target and status styles, map popups). The async-surface markup is now checked on the real partial rendered through PHP (`tests/AsyncSurfaceTest.php`), the loading, ready, empty and error states on `core/async.js` itself (`tests/js/async.test.mjs`), and the chart headings and toolbars on every rendered golden block in the browser suite. The two checks that pinned the dashboard's second state implementation are gone.
- The PHP harnesses share one assertion helper, `tests/lib/assert.php`, instead of a copy of its own in each.
- **One loading, empty and error panel.** The dashboards drew their own empty and error notices and set their busy state by hand beside the shared `ns.asyncState` (`core/async.js`) every other block uses; they now go through it, so a dashboard's "Try again" works like every other surface's (it is disabled once pressed) and its empty notice is the shared one. `ns.asyncState` gains a `partial` outcome for a dashboard with a broken chart. The orchestrator's inline-dashboard path (`.dashboard-container` with a `data-dashboard` attribute), which nothing has rendered for several releases, is removed.
- Eighteen `innerHTML = ''` clears in the controllers use `ns.setChildren` instead; the reviewed `innerHTML` sink count drops from 43 to 25.
- The heatmap's axis and cell labels no longer drop to 8–10 px on narrow screens: they stay at the smallest type token (`--text-2xs`, 11 px, `THEME.fontSizeMin`).
- Documentation follows the split of the precompute into generators (`CONTRIBUTING.md` recipes, README, two code comments), `docs/SECURITY_AND_PRIVACY.md` explains why the full-text word counts are served publicly and how they are refreshed, and an `AGENTS.md` (with `CLAUDE.md`) gives coding agents the commands, gotchas and release steps. Neither ships in the release archive.
- **Precompute internals (no change to the generated data).** The vocabulary terms the precompute reads are named once, in `Precompute\Terms` (`Terms::IS_PART_OF`, `Terms::CLASS_ORGANIZATION`, …), with `Terms::isOrganisation()` and `Terms::isAffiliation()` for the "dcterms:isPartOf to a foaf:Organization" idiom that was spelled out at every use. `Runner` takes one `GeneratorPaths` (`GeneratorPaths::forGeneration()`) instead of eight path strings that it packed into one again; it has ten parameters instead of nineteen. The snapshot of the golden corpus is byte-identical before and after.
- **Releases bump the version by `npm version`, not by hand.** `npm version <patch|minor|major> -m "Release v%s"` writes `package.json` and `package-lock.json`, and its `version` hook (`scripts/sync-version.mjs`, as in DRE-theme) writes `config/module.ini`, `CITATION.cff` and the dated CHANGELOG section from the `[Unreleased]` notes, then npm commits and tags. `docs/RELEASING.md` describes it.

## [2.50.0] - 2026-11-06

**Upgrading:** install this release, then **Regenerate now**: the project galleries and the featured collections' new source arrive with the next snapshot. The installation profile changed, so semantic inputs and word clouds built against the earlier profile no longer match it. Until a new build is installed, the Semantic Map and Similar Items stay hidden and the word clouds use the module's own tokeniser. The nightly **Build semantic embeddings** run rebuilds after the deploy (or run it by hand with scope `all`); the word clouds need **Actions → Build word clouds**, its pull request merged and a release.

### Added

- **A research project's images on its page.** The Visualisations block of a project item shows, under the project dashboard, a Photo Browsing gallery (Grid, Map, Timeline) of every image-bearing record of the project, whichever of its collections holds it (`photo-galleries/project-<item id>.json`). A project with images but no dashboard shows the gallery alone.
- The **Photo Browsing** block can show a research project, picked by title, as well as a featured collection or an item set.

### Changed

- **Featured collections name their research project, not its item set.** The profile pins Museu Afro-Digital and "Beyond the Digital Return" by the project item's `dre:id` (`projects`, `projectKey`), not by item-set ids 6295 and 6262. A project's records are the items that name it in `dcterms:isPartOf` together with those of its collection sets, so the Museu Afro-Digital galleries and the DECCA and Jambo counts no longer come out empty if a set is made private. On the live data both ways give the same records (110 and 298), and the generated galleries are unchanged. ILAM, which belongs to no project, keeps its item set.
- The item-set gallery of a set that a sub-collection used to split (Museu Afro-Digital's) no longer carries each photo's identifier: only the featured galleries need it.

## [2.49.1] - 2026-11-04

Update the module to see the changes. No regeneration is needed: the generated data is unchanged. 2.49.0 was tagged but never published: its PHP checks failed on a contract test that did not yet allow the words file's new `suggested` list.

### Changed

- **Words: chips and frequent words instead of a comma-separated field.** Each word to compare is a chip in the field, in the colour of its line, with a button to remove it. Typing offers the counted words that start with the text, most frequent first, with their number of occurrences (arrow keys and Enter, or a click); a comma also adds. Under the field, the collection's sixteen most frequent words add with one click: the export now lists them (`suggested`, function words left out), and the committed ILAM words file carries them. The Show button is gone: the chart follows every change. The averaging switch sits on the label's line, so the field no longer shares a row with controls of other heights.
- **Places is a MapLibre map like the module's other country maps**, not an ECharts geo chart: the self-hosted basemap with country names, the choropleth's accent ramp and legend, zoom controls and the globe switch. The ECharts map stretched the countries to fill the panel. A decade repaints the map without moving it, and the selected country is outlined. The country-shading helpers (`ns.countryShading`) move from the choropleth chart into the shared core, so the gallery page can use them without the chart bundle, and the gallery's plan publishes MapLibre.
- The intros of the gallery's By content, Words and Places views run the full width of the view instead of a narrow column.

## [2.48.0] - 2026-11-04

Update the module to see the changes. No regeneration is needed: the generated data is unchanged.

### Added

- **Closest in content on every ILAM article's page.** The Similar Items block now opens, for an article of the ILAM journal, with the eight articles whose full text is closest to it, from any decade, each with its year and issue, and a link that opens the collection's "By content" map with the article selected. It needs no setup: the block is already on item pages.
- **Groups over time**, under the ILAM "By content" map: a grid of the 21 groups against the decades, each cell the number of articles, shaded by the group's share of the decade. It shows the journal moving from church music, instruments and colleges in the 1950s and 1960s to popular music, jazz and hip hop after 2000.
- **Words**, a new view of the ILAM gallery: how often words occur in each year's articles, per 10,000 words, for up to six words typed by the reader (mbira, guitar, church, jazz and women to start), averaged over five years or not. The counts come from the full text, for the 9,537 words found in at least ten articles; the page receives only the counts.
- **Places**, a new view of the ILAM gallery: the countries the articles write about, on a map of Africa and the African Americas shaded by the number of articles, for every decade or one. Selecting a country, on the map or in the list under it, lists its articles with how often each names it. An article counts for a country it names at least three times, by present or colonial name (Gold Coast, Nyasaland, Belgian Congo…), adjective or a few regions; the journal's own addresses are left out.

### Changed

- The gallery's view switch wraps on a narrow screen, now that a journal can have five views.

## [2.47.0] - 2026-11-04

Update the module to see the change. No regeneration is needed: the generated data is unchanged.

### Added

- The ILAM "By content" map says how it is made: a short paragraph under its introduction explains semantic embeddings and names the model (EmbeddingGemma 2, `google/embeddinggemma-2`), the passages of about 300 words, UMAP, HDBSCAN and cosine similarity.
- Experimental group names on the same map. An AI model (Claude Opus 5.5, Anthropic) named the 21 groups from the titles of their articles, never from the full text, so the legend reads "9 · Church music and Christian worship" instead of "Group 9". The names are marked as AI-generated wherever they appear: a notice above the map that names the model and says no editor has checked them, the tooltip ("named by AI") and the article list. A map whose file does not say who made its names shows none. The names live in `tools/fulltext/labels/` and are applied with `fulltext_map.py label`.

## [2.46.0] - 2026-11-04

Update the module to see the new view. No regeneration is needed: the generated data is unchanged.

### Added

- The ILAM journal page can be explored by what its articles say. Its gallery gains a third view, **By content**, beside Grid and Timeline: each of 657 articles is a dot placed by the words of its full text, so articles on the same subject sit together whatever their decade, coloured by group of similar articles or by decade. Selecting an article, by clicking its dot or finding it by title, rings its closest articles on the map and lists them under it as links; for "The structure of Kiganda xylophone music" (1960) they run from 1962 to 2012. The items that only carry their section's text (88), journal notices and lists such as contributors and books received (196) and very short texts (47) are left out. The full text stays private: the map is built offline and the module ships only ids, positions and neighbours (`config/fulltext-maps/`), shown for the records of the public gallery. It appears once the module is updated; no regeneration is needed.

## [2.45.3] - 2026-11-03

The module is unchanged: this release adds a development tool that is not part of the module archive. No regeneration is needed.

### Added

- An offline prototype that maps the ILAM journal *African Music* by the full text of its articles rather than their metadata, for curators and experts to judge before anything is published (`tools/fulltext/`). It harvests the private full text through the authenticated API, embeds about 8,600 passages with the module's own EmbeddingGemma 2 contract, and writes a public-ready map without any full text plus a private review page and sheet that quote the matching passages. Both pages explain in plain terms how the map was made and what it cannot tell. Nothing it produces is committed or served by the module.

## [2.45.2] - 2026-11-03

No regeneration is needed: the generated data is unchanged.

### Fixed

- The timeline of a journal collection (ILAM) shows each issue's cover whole. Its square frame cut off the masthead and the foot of every portrait cover; issue covers now sit in a 7:10 frame, while photo collections keep the square.

## [2.45.1] - 2026-11-02

Regenerate once after updating, so the projects without records get their map.

### Fixed

- A research project with no records yet shows the map of its members' institutions on its page. The map of where a project's principal investigator and team members are affiliated was only published with the project's record charts, so a project that had a team but no records had no Visualisations block at all. Its dashboard now carries the map alone, without the link to the Project explorer, which compares projects by their records.

## [2.45.0] - 2026-10-29

No regeneration is needed: the generated data is unchanged. Pages load the minified copies of the shared core, the chart bundle and the stylesheet, so a proxy or browser cache serving the old asset URLs simply refreshes with the new `?v=`.

### Fixed

- The dots of the Collection Overview's partner map are 24 px targets around the same small dot, and the place and entity lists of Spatial Exploration have 24 px rows, as WCAG 2.2 asks of touch targets.
- On a phone, Spatial Exploration's country picker drops under its label instead of pushing the page 57 px wider than the screen.

### Changed

- Pages download less: Omeka now serves minified copies of the shared core, the chart bundle and the stylesheet (`.min.js` / `.min.css`, built by `npm run build` with esbuild). Every item page carries the core and the stylesheet, which together go from about 71 to about 28 KB compressed; a dashboard's chart bundle goes from 42 to 22 KB. Each minified file has a source map back to the readable file, which still ships, so the browser's developer tools show readable code.
- No inline script anywhere the module renders: the page configuration travels as JSON that the shared core reads, and the embed page's height reporter and the snippet gallery are script files. A site with a `script-src 'self'` content-security policy runs every block and embed. `npm run check` fails on a new inline script, `appendScript()` call or event-handler attribute.
- Each block is declared once, in `src/Site/BlockRegistry.php`: its label, admin text, template, embed settings and asset plan. The block classes are one line each, the embed whitelist and the templates' embed slug come from the registry, and a new PHP test fails when the registry, the configuration, the classes and the templates disagree. Saved pages keep working: the layout names Omeka stores are unchanged.
- A Lighthouse workflow holds each block's page weight, request count and accessibility, best-practice and performance scores to a committed baseline, so a heavier page or a lower score fails the build (`npm run check:lighthouse`).
- The browser tests now open every interactive block, not three, on the precompute's real output, each with exactly the files its page loads, and check it for errors, with axe in light and dark, and at phone width. New unit tests cover the shared core.
- What each block loads is listed in `config/asset-plans.json`, which PHP, the build and the checks all read, instead of being spread over the asset helper's branches. An unknown plan fails loudly instead of loading nothing.
- CI installs the module into a real Omeka S on the MySQL version production runs, with PHP 8.4 and 8.5: Omeka's own module manager runs its install, upgrade and uninstall, one regeneration publishes a snapshot, and every block is rendered. Releases are gated on it.
- `asset/vendor/versions.json` records each vendored library's version and file hashes. `npm run check` holds THIRD_PARTY_NOTICES and the asset plans to it, and a monthly workflow flags a newer npm release and fails on any vendored file that differs from the published package.
- `npm run check` runs stylelint and fails on a class the stylesheet styles but nothing builds. One dead rule and one duplicated selector were removed; each remaining `!important` says why it is needed.
- The README's file tree is generated from the repository, and `npm run check` fails when it is out of date.
- PHPStan names the Laminas controller plugins and view helpers it lets through instead of accepting any method on those classes, so a misspelt call to one of the module's own methods there now fails the analysis.
- `CONTRIBUTING.md` describes the data as it is stored since 2.29 and 2.39: a private snapshot store read through the data route, no REST-API fallback, and semantic inputs downloaded from releases rather than committed.

## [2.44.1] - 2026-10-28

### Changed

- The *Colour by* switch under the Publications *Collaboration network* and the language toggle of *Words in the abstracts* are drawn like the theme's own segmented control (DRE Search's list/grid toggle): one outlined group, the current choice underlined in the accent colour, instead of a row of separate buttons with a filled green one.
- In the network's *Affiliation* colouring, the grey category is *Other*, not "No cluster affiliation recorded": most of these people are simply outside the cluster, which is no gap in the data.
- The network's hint says "Toggle a group in the legend", not "a cluster", now that "cluster" names the Africa Multiple cluster in the same panel.

### Fixed

- Paged ranked bar charts (*Journals*, *Publishers*, *Book series*, *Most published authors*) end their value axis on a round step (0–40) instead of the largest count, whose label (32) was squeezed against the last tick (30).

## [2.44.0] - 2026-10-28

**Upgrading:** install this release, then **Regenerate now**: the whole collaboration network, its affiliation colouring, the new panel order and "No type" arrive with the next snapshot.

### Added

- The Publications *Collaboration network* can be coloured by **Affiliation** as well as by collaboration group (a *Colour by* switch under the graph, on the same layout). Green marks the Africa Multiple cluster: anyone affiliated with an Africa Multiple Research Centre, through their institution or an institute above it, and every member or principal investigator of a cluster project or research section. A second colour marks people affiliated with another cluster partner, and grey the people with no cluster affiliation recorded, which is most authors for now.

### Changed

- The Publications *Collaboration network* shows the whole network, everyone with at least one collaborator (722 people and 2,080 ties on the live site), instead of the 120 best connected. Past eleven groups the palette would repeat, so the smallest groups share one grey *Smaller groups* entry in the legend.
- On a touch screen, the first tap on a bar, slice, word, node or dot shows its value, and a second tap on the same element opens its record. A tap used to leave the page at once, so readers could not read a value first. A mouse click still opens the record straight away. This covers every chart that links to records, on every dashboard.
- The tooltip of a stacked timeline or stacked area chart lists only the series present in that year, largest first, instead of every type with most at zero.
- Ranked bar charts show ten bars a page on a phone (twenty elsewhere), so every bar keeps its label. On the shorter phone chart, twenty bars made ECharts drop every other label.
- The Publications dashboard pairs *Journals* with *Publishers*, then *Book series* with *Most published authors*.
- Untyped items stack as "No type", not "(no type)".

### Removed

- *Keywords over time* is gone from the Publications dashboard.

## [2.43.0] - 2026-10-27

**Upgrading:** install this release, then **Regenerate now**: the new word clouds appear with the next snapshot.

### Added

- *Words in the abstracts* hides the words every abstract uses about itself ("article", "paper", "study", "Studie", "étude", "artigo"…), which topped each language's cloud without saying what the publications are about. A *Show common academic words* checkbox under the word-count slider brings them back; its caption names the current language's three commonest.

### Fixed

- *Words in the abstracts* on the Publications dashboard has a cloud per language again (English, French, German, Portuguese, with the language toggle), instead of one cloud where the German abstracts' "und", "die" and "der" outranked every English word. Each abstract is assigned the language whose function words it uses most, which agrees with every abstract's own language tag on the live site. The PHP word cloud also stops German and Portuguese function words. Since 2.29.0 the dashboard had used the single-language PHP fallback, because the committed lemmatised input predates scoped inputs and no longer loads.

## [2.42.1] - 2026-10-26

### Changed

- MapLibre GL JS 6.16.0 (was 6.13.0), re-vendored with `npm run vendor:maplibre`.
- Development dependencies updated: Playwright 1.64.1, axe-core/playwright 4.14.0, ESLint 10.13.0.

## [2.42.0] - 2026-10-21

### Added

- The maintenance page (**DRE Visualizations** in the admin menu) has a *Semantic map* section: the state of the installed build, and **Rebuild the semantic embeddings**, which starts a build on GitHub with the token saved in the module configuration. Without a token it links to the configuration and to the workflow on GitHub.

### Changed

- The GitHub token field shows *Saved (hidden)* once a token is saved, so a saved token no longer looks lost when the page reopens with the field empty.
- When GitHub refuses to start a build (403), the message now says the organisation may still have to approve the token, as well as naming the *Actions: Read and write* permission. A fine-grained token that is still pending reads public data but cannot start a build.

## [2.41.0] - 2026-10-17

### Changed

- Making a record private no longer takes the semantic map, the "by similarity" panels and the similar items offline until the next build. The site keeps the installed build, without the records hidden since and without anything that left the public corpus. Positions and neighbours of the remaining records still come from that build until a new one arrives. Each withdrawal now records what it hid (`revisions.json` in the snapshot store); a withdrawal that cannot say (a manual one, a canonical-site change, a write whose earlier state was unknown) still hides the map until a build for the current data arrives.
- With a GitHub token saved, the refresh that follows such a write asks GitHub for a new build straight away (once per revision) instead of waiting for the nightly check. Without a token, the job log says the nightly check will build it.
- The maintenance page and the module configuration say when the map is being served from an earlier build.

## [2.40.0] - 2026-10-16

**Upgrading:** to use the new button, create a fine-grained GitHub token for the `AM-Digital-Research-Environment/DRE-Visualizations` repository only, with *Actions: Read and write*, and paste it into the module configuration.

### Added

- The module configuration has a *Semantic embeddings* panel. It checks the connection to GitHub each time it opens, shows the last build on GitHub and the build this site downloaded, and says when a token has expired or the server cannot reach GitHub.
- **Save and rebuild the semantic embeddings** starts the embeddings workflow on GitHub (scope `missing`) with the saved token, so edits reach the semantic map without waiting for the nightly check. The token is never shown again; leave the field blank to keep it, or tick *Forget the saved GitHub token*.

## [2.39.1] - 2026-10-16

### Fixed

- Regenerating printed "Using null as the key parameter for array_key_exists() is deprecated" from `laminas-uri`. The semantic-input download reset Omeka's shared HTTP client, which re-applied its empty URI; it now starts from a fresh request.

## [2.39.0] - 2026-10-16

**Upgrading:** the server must reach `api.github.com` and GitHub release downloads. Install this release, then **Regenerate now**, and check the new *Semantic map* line on the maintenance page.

### Changed

- The semantic map, the "by similarity" panels and the similar items no longer ship in the module. The embeddings workflow publishes each build as a `semantic-inputs-<n>` GitHub release, and the module downloads the newest one made for its current revision before each regeneration. A new build reaches the site without a pull request, a module release or a deploy.
- The embeddings workflow runs every night and builds only when the site changed since the last build: a new revision (a record made private, publication withdrawn), a new published snapshot, or another profile. After a build it pings the site (`POST /s/<site>/dre-data/embeddings-refresh`), which installs the build and refreshes in the background. Until now a record made private hid the semantic map until someone rebuilt the inputs, merged them and released the module.
- The workflow no longer pushes an `automation/embeddings-*` branch, and `data/embeddings/` is no longer committed.

### Added

- The maintenance page says which semantic build is installed, whether it fits the current data, and when a look at GitHub last failed.

## [2.38.2] - 2026-10-16

**Upgrading:** install this release, then **Regenerate now**.

### Fixed

- The semantic map, the "by similarity" panels and the similar items were missing ("This map is not available yet"). An edit had made a record private, which changes the publication revision, and the semantic inputs shipped with 2.38.1 were built for the previous one, so regeneration rightly ignored them. This release carries a build made for the current revision (4,644 public records).

## [2.38.1] - 2026-10-15

### Fixed

- The Visualisations block broke on item pages (2.38.0, live on project 1797): "dashboard-core.js must load before graph-canvas.js", then `ns.t is not a function` and `ns.mountWhenVisible is not a function`, and no chart drew. An item-page block asked for its scripts before `Module::addAssets` added the shared prelude, because DRE-theme renders the blocks before it triggers `view.show.before`. The deferred scripts therefore ran ahead of the namespace they extend. A block now emits the prelude (`RV_LIBS` and `dashboard-core.js`) itself when it is not there yet, whatever the theme's order; the listener's later copy is dropped as a duplicate.

## [2.38.0] - 2026-10-15

**Upgrading:** install this release, then **Regenerate now**. The upgrade adds the Visualisations block to the item pages of every site that saved its resource pages without it; regeneration then writes the project collections and drops the dashboards of item sets that belong to a project.

### Added

- The **Visualisations** block places itself on item pages. Sites that never saved their resource pages get it as a module default; installing the module and upgrading to 2.38.0 add it to every saved item-page configuration that lacks it, right after the blocks that show the record (before *Linked resources* when there are none), without removing or reordering anything. The maintenance page shows, per site, whether item pages carry the block, and **Add the Visualisations block to item pages** repeats the repair for the sites you may edit. Until now no item page on amira showed a dashboard, because its saved configuration predated the block.
- A research project's dashboard opens with what it covers: its number of records, its collections ("Collection: *title* (*n* records)") and, when the site has a Project explorer page, a link to the project there.
- The precompute finds each research project's collections: the item sets whose `dcterms:isPartOf` links the project item or, for a project with no such link, the item set that shares its `dre:id`. The project's dashboard and its `projects-index.json` entry carry them as `collections: [{id, title, items}]`.

### Changed

- Item sets that belong to a research project no longer get an item-set dashboard: their pages redirect to the project item, whose Visualisations block shows the project dashboard. Every other item set keeps its dashboard.

## [2.37.2] - 2026-10-15

### Fixed

- Map popups close with Escape: the hover popups on the maps, which had no close button, and the pinned ones. Inside a fullscreen chart, the first Escape closes the popup and the next leaves fullscreen; focus inside a closing popup goes back to the map.
- Map markers open their popup with Enter or Space (partner institutions, affiliations, item locations). Giving a marker its popup before adding it to the map dropped MapLibre's key listener, so the popup opened only on a click.
- The partner-institution markers on the collection overview are now buttons named after the institution and its category, not unnamed tab stops.
- Each dashboard map is named after its chart ("Map: …"), so two maps on one page no longer share the name "Map".
- The map legend caption ("Items per country") is no longer faded below the contrast minimum in the light theme.
- The word cloud's "Number of words" slider wraps on narrow screens instead of running past the edge.

### Changed

- `npm run check:a11y` fails when a file builds a MapLibre popup directly or sets a marker's popup before adding the marker to the map.

## [2.37.1] - 2026-10-13

### Changed

- Plainer wording around the semantic map and the similarity panels: the Semantic Map's introduction, panel title, record count and notes, the three *by similarity* descriptions and the Similar Items introduction now say in short, everyday sentences what a dot is, what closeness means and how to zoom.

## [2.37.0] - 2026-10-13

**Upgrading:** install this release, then **Regenerate now**. The Podcasts and YouTube dashboards then show their similarity panels.

### Added

- **Episodes by similarity** on the Podcasts dashboard, coloured by series, and **Videos by similarity** on the YouTube dashboard, coloured by playlist (videos in none are grouped as "Not in a playlist"). Both use the corpus's own layout from the embeddings build, like *Publications by similarity*.
- **Zoom buttons** on the Semantic Map block and every similarity panel: zoom in, zoom out and show everything again, in the chart's toolbar. Ctrl + scroll and dragging still work, and the panel descriptions now say so.

### Changed

- A similarity panel keeps its eight largest groups in their own colours and folds the rest into "Other", so its legend stays short. *Publications by similarity* now shows its eight commonest publication types.

### Fixed

- The regeneration job's log can be read while the job runs. Omeka saves a job's log only when the job saves its record, which this job never did mid-run, so the job page showed "[No log]" until the end; the job now writes its log every few seconds. The confirmation after **Regenerate now** links straight to that log.

## [2.36.0] - 2026-10-13

**Upgrading:** install this release, then **Regenerate now**. The Publications dashboard then shows *Publications by similarity*.

### Added

- **Publications by similarity** on the Publications dashboard: each publication is a dot placed by what it is about, so publications whose titles, abstracts and keywords are close in meaning sit together, whatever their language. Colour shows the publication type, faint dots are publications too lightly described to place reliably, and a click opens the publication. The data table lists the publications by type. The panel appears once a semantic build matches the site.
- The embeddings build lays out publications, podcasts and YouTube videos each from their own vectors (`corpusLayouts` in `map.json`). In the shared map a corpus fills a small patch; its own layout spreads it over the panel.

## [2.35.1] - 2026-10-13

**Upgrading:** install this release, then **Regenerate now**. It is the first archive that carries the semantic inputs, so the Semantic Map and Similar Items have data after regeneration.

### Added

- The first EmbeddingGemma 2 semantic inputs (`data/embeddings/`): 4,637 public records, 3,212 of them with recommendations. Their full vectors are the `semantic-embeddings-v1-3` release. 2.35.0 was cut before this build, so its archive had none.

### Fixed

- The Build semantic embeddings and Build word clouds workflows no longer fail when the organisation forbids GitHub Actions to open pull requests. They push the bot branch and link to it in the job summary, and the vector release is published before that step.

## [2.35.0] - 2026-10-13

**Upgrading:** the semantic corpora in the installation profile changed, so semantic inputs built against an earlier profile no longer match it. After deploying, run **Actions → Build semantic embeddings** with scope `all`, merge its pull request, deploy, then **Regenerate now**. Until then the Semantic Map shows its unavailable state and Similar Items stays hidden. The `GEMINI_API_KEY` secret is no longer used.

### Changed

- **The semantic map and Similar Items are built with EmbeddingGemma 2**, Google's open-weights embedding model, pinned to one revision and run on the GitHub runner, instead of the paid `gemini-embedding-2` API. The build needs no API key or secret, and the Omeka server still only reads the precomputed map and recommendations. The vector release records the model revision and inference dtype, which consumers check along with the model.
- Semantic cards read a record's abstract or description, never its full text or transcript. A podcast, video or publication without an abstract is described by its title and metadata alone.
- A record is low-signal (kept on the map, left out of recommendations) when its own title, abstract or description, subjects and places come to fewer than 100 characters. The project and research-section lines it inherits no longer count, so a research item with only a shelf mark and its collection's context no longer recommends its siblings. Identical cards are embedded once, and a recommendation list never shows a record identical to the one on the page.
- Authority records (people, institutions, subjects, places, vocabularies) are never embedded; the profile validators reject a semantic corpus that selects them.

## [2.34.0] - 2026-10-12

### Added

- **The Publications map shows countries as well as cities.** Countries are shaded by the number of publications that appeared there: an article counts for the country its journal comes from (the Journal record's country of origin), a book or chapter for the country of its place of publication. The place-of-publication bubbles sit on top. Click a country to list its publications. On the live data that places 516 of the 555 publications in 36 countries; most of the rest are talks without proceedings. A new stat card counts the countries.
- **Journals, Book series and Publishers charts** on the Publications dashboard, ranked by the records the publications sync links: the Journal an article appeared in, the series a monograph, book or chapter belongs to (`dcterms:isPartOf` or `dre:series`), and the publisher Organisation. Bars click through to the record's page.
- Publisher and corporate-author pages: an organisation's dashboard now covers the publications it published (`dcterms:publisher`) or is credited on as an author or editor, alongside what it funds and holds.
- **Bar charts page through long lists.** A ranked list longer than twenty bars gets a pager under the chart (first, previous, "21–40 of 195", next, last), on every dashboard and block. Every page keeps the first page's value axis, so bar lengths compare across pages. The CSV download and the data table carry the whole list, not only the page on screen. The archive-wide lists are now complete — all 195 journals, 417 authors and 78 publishers on the Publications dashboard, and every member of a category overview (they were cut to the top 20) — and a page's contributors, co-authors and co-subjects keep 100 instead of 20 or 30.
- **Journal and book series pages get their own dashboard.** A Journal or Series record now shows the cluster publications that link to it — articles to their journal, monographs, books and chapters to their series (`dcterms:isPartOf` or `dre:series`) — by year and type, with their languages, most published authors, keywords and, from five publications on, the collaboration network of their authors and editors (new `venue` layout). On the live data that is 267 dashboards: 195 journals and 72 series. They show through the item page's *Visualisations* block, which Journal and Series records share with every other item.
- **Location pages show what was published there.** A new *Published here* panel counts, by year and type, the publications whose place of publication is the city, or for a country also the publications of its cities and the articles of the journals that come from it. It sits apart from the research-item charts, which keep counting only what comes from or is held at the place. A place reached only by publications gets a page with this panel alone. On the live data 98 places get the panel, led by Germany (178 publications), the United Kingdom (150) and Bayreuth (51).

### Changed

- The stat cards count journals and book series, and publishers, through their linked records. They counted only the text values the sync had not yet reconciled, so the more the reconciliation linked, the lower the numbers went: the Publishers card disappeared once every publisher was linked, and Venues counted 110 leftover titles.
- The *Journals and book series* chart (`topVenues`) is replaced by the Journals and Book series charts. It ranked the unreconciled text containers only, which by now are mostly edited volumes and conference names.
- Publication authors and editors count as contributors and roles wherever a dashboard covers publications (a subject, language or funder page, a person's roles), as `marcrel:aut` already did for research items. A publication's author is an "author" in the roles chart, not "list of authors".
- In a knowledge graph, `dcterms:isPartOf` is typed by what it links to: a journal, series or edited book is a *Publication venue*, a person's institution an *Institution*, a city's country a *Location*; only a project is a *Project*. A publisher is an *Institution*, and two works in one book series are related like two articles in one journal.

### Fixed

- **Places of publication were treated as people.** Every builder matched contributor roles on the `marcrel:` prefix, so `marcrel:pup` (place of publication) counted London, Bayreuth and Lagos as contributors on funder, subject and language pages, added a "Publication place" role, and drew them as *Person* nodes in the entity network (Discursive Communities). One rule (`Roles`) now decides which properties credit an agent, and leaves the place roles out.
- In the entity network, an organisation credited in a role (a sponsor, a corporate author) or holding an item is drawn as an *Organisation*, not a *Person* or a *Location*.
- Journal records carry their country of origin in `dcterms:spatial`. Spatial Exploration and Location pages no longer read it as a place a research item comes from, which would have added 70 journal records to the United Kingdom.
- The Sankey (contributor → project → type) followed any `dcterms:isPartOf`, so a publication's journal would have been drawn as its project.

**Upgrade:** run **Regenerate now** after deploying; most of the changes are in the precomputed data. The artifact schema is unchanged, so the published snapshot keeps being served until then, without the new charts. The Journal, Series and place dashboards show through the item page's *Visualisations* block (Admin → Sites → [site] → Theme → Configure resource pages → Item page), so check it is placed there.

## [2.33.0] - 2026-10-12

### Added

- **Every visualization can go fullscreen, with its controls.** A dashboard chart gets a *Fullscreen* button, last in its toolbar; the panel fills the screen with its description, word-count slider and languages, legend and data table. The single-view blocks (Spatial Exploration, Semantic Map, Network Explorer, Compare, Project Explorer, What's New) get one beside *Embed this* that expands the whole block, so the picker, tabs, selectors and search come along. The item page's location map has one too. The knowledge graph and the entity network keep the button they had.
- In fullscreen a map zooms on a plain scroll, and a word cloud scales its type to the larger stage. Escape leaves the innermost surface first (a chart opened inside the expanded Project Explorer, then the explorer). The page keeps the expanded surface's place, so leaving returns the reader to the same spot.

### Changed

- A map's fullscreen moved from a button on the map to its chart toolbar, like every other chart's.

### Fixed

- **The Network Explorer opens with the whole network in view.** Its People and projects, People and institutions, and Institutions tabs used ECharts' force layout, which spreads nodes out in pixels from the centre and never fits them to the frame: on the collection-wide data (157, 200 and 80 nodes) the graph opened zoomed in, with most of it off the panel. These networks are now laid out with d3-force before they are drawn, in the panel's proportions, and ECharts fits the result to the panel, on resize and in fullscreen too. On a phone the circles are drawn smaller so the network still fits without overlapping. The same builders draw the contributor, affiliation and collaboration networks on project and institution pages, which get the same fit. Without d3 they fall back to the old layout.
- In those networks a circle's area now follows its count against the largest in the network. The old fixed scale (2.5 px per item, capped at 35 px) put nearly everyone in a collection-wide network at the cap, so the size said nothing.
- **What's New period buttons are readable.** "Last 3 months", "Last 6 months" and "Last 12 months" used the square icon-button style, which squeezed each label into a 36 px box with the text spilling over its neighbours. They are now the same text pills as the Compare and Network Explorer switchers, grouped under a "Period" label, and the selected period is announced (`aria-pressed`).
- **The copy-embed-code button sits with the other chart actions again.** On a chart drawn as it scrolled into view (every chart after the fourth), the embed button made a toolbar of its own before the chart's arrived, and the two split the heading row, leaving the embed button stranded mid-panel. A chart panel now has one toolbar, and each button takes a fixed place in it: export buttons, then embed, then fullscreen.

**Upgrade:** no regeneration needed; the changes are all in the front end.

## [2.32.1] - 2026-10-11

### Fixed

- **The Publications collaboration network shows the collaborations again.** It kept the 60 top-ranked people and only the ties between two of them. The people who link the most prolific authors ranked lower and were cut, so on the live bibliography the chart showed 111 of nearly 2,000 ties, with several people standing alone. It now ranks people by PageRank over the whole network and grows outwards from the top-ranked person, adding the best-ranked collaborator of someone already shown, up to 120 people. On the live data that is 120 people and 564 ties in one connected network, with no one shown alone. Smaller groups that never co-publish with the main network are no longer shown.
- Its colour groups are computed over the people shown, with multi-level Louvain (local moving, then each group collapsed and moved again). The old one-pass grouping over the whole network split the 60 people shown into 25 groups; the live data now gives 10.
- A linked author or editor counts only when it is a Person record. ERef credits the Institute of African Studies as an author on 12 publications, and it appeared as a well-connected "person".
- The chart description now says how people are chosen, sized and coloured.

**Upgrade:** run **Regenerate now** after deploying; the change is in the precomputed data.

## [2.32.0] - 2026-10-11

### Changed

- **Editing or deleting an item no longer takes the visualisations offline.** An Omeka write marks the published snapshot stale and keeps serving it. When the request or job ends, one background regeneration is queued; it waits until edits have been quiet for five minutes, then publishes, and repeats if edits arrived meanwhile. An import or batch edit costs one run, not one per record. The maintenance page shows whether the published data is current or stale.
- Publication is still withdrawn at once when a write makes something private (an item, medium or item set made private, or a public value made private), because a stale snapshot could still show it. The automatic refresh republishes it after one quiet minute. **Withdraw published data** and canonical-site changes still wait for **Regenerate now**.
- Ordinary edits keep the source revision, so scoped word-cloud and semantic inputs stay valid across them. Only a withdrawal invalidates them.
- A regeneration waits up to 30 seconds for an in-flight write instead of failing, and discards its run only if a write lands before the corpus is fully read. **Regenerate now** retries up to three times when that happens.

**Upgrade:** no regeneration needed. The automatic refresh needs Omeka's default PHP-CLI job strategy and starts only after a snapshot has been published once.

## [2.31.2] - 2026-10-08

The first packaged release of the 2.31 line. Neither 2.31.0 nor 2.31.1 was packaged: each release run stopped at a gate. So read 2.31.0 (the shared interaction contract with DRE-theme and DRE Search) and 2.31.1 below as part of this release.

### Fixed

- Ships 2.31.1, which was tagged but never packaged. Its `module.ini` spelled the version line `version     = "2.31.1"`, and the release step looks for exactly `version = "…"`. `npm run check:release` now enforces that spelling, so the mismatch fails locally. There is no runtime change from 2.31.1.

## [2.31.1] - 2026-10-08

### Fixed

- The semantic map's record list gives every link at least a 24px target (WCAG 2.2). Padding plus line height reached it with Windows font metrics but not with the fallback font on Linux, where CI's axe run failed `target-size`.

## [2.31.0] - 2026-10-08

Brings the module onto the shared interaction contract in DRE-theme's
`docs/DESIGN-INTEGRATION.md`, so DRE-theme, DRE Search and DRE Visualizations behave as one product.

**Requires Omeka S 4.2.1 or later** (`^4.2.1`; was `^4.0.0`), the only core the CI and golden suites run against.

### Added

- A **Data table** disclosure under every chart, built from the same rows as the CSV download. The semantic map instead lists its records by type, each linking to the record.
- One loading, empty, error and unavailable pattern for every block (`partials/async-surface.phtml`, `core/async.js`). Each block has a persistent live region, `aria-busy` only while work is under way, a no-JavaScript message ("This visualisation needs JavaScript.") and a **Try again** button that reruns the failed request in place.
- One fullscreen control for the knowledge graph, the entity network and every map. It sets `aria-pressed`, switches its label between "Fullscreen" and "Exit fullscreen", sits at `--z-stage` and closes with Escape. It replaces MapLibre's own control and the knowledge graph's ⛶ glyph.
- The self-hosted basemap is served as a style URL (`/s/{site}/dre-basemap/{light|dark}`). `window.RV_MAP_CONFIG` names it when no basemap is configured, so a DRE Search map on the same page draws the same basemap. It never carries an empty style string.
- A translation catalogue, `language/template.pot`, covering the PHP strings and the browser strings.

### Changed

- Colours, fonts and the light/dark mode come from DRE-theme's `window.DRETokens` when it is present. The module keeps one theme subscription. Every fallback colour is the theme's generated value for its mode, and the retired teal and cold greys are gone.
- Focus rings stay visible in forced-colours (high-contrast) mode, MapLibre's controls included. Fields use `--field-border` and `--radius-md`. Toolbar controls share one height from the theme's control scale. Icon and text buttons use the theme's secondary-button style, and chips are pills with weight-600 labels.
- The dark fallback follows an explicit `data-theme="dark"` even when the OS is light. Breakpoints, reading widths and letter-spacing use the theme's tokens.
- Map controls (zoom, fullscreen, attribution, globe and the gesture hints) are translated, and every map uses the same zoom-only navigation control.
- Wording follows the shared glossary: "Loading…", "Try again", "Clear all filters", "No records match that search.", "The map could not be loaded.", "The visualisation could not be loaded.", "Download data (CSV)", "Copied" (for two seconds, announced) and "View as".
- Numbers are formatted in the page's language in the browser (not the browser's own locale) and with `NumberFormatter` on the server. The featured-collection counts are translated.
- Printing hides every module control, map controls included. The active tab still prints as text.
- The entity network and spatial exploration titles are `h2`, like every other block title.

### Fixed

- The Network Explorer and What's New blocks no longer import MapLibre from an inline `<script type="module">` in the head. Neither draws a map, so this cost about 1 MB per page for nothing. In Firefox it also disabled every import map after it, including Mirador's, so a viewer on the same page stayed blank. MapLibre's URLs are now published for `ns.ensureLibs`, which loads ES modules at run time. A unit test (`tests/js/import-maps.test.mjs`) keeps module scripts and `modulepreload` out of the head.

### Development

- The browser suite runs on `@playwright/test` with axe in light and dark, forced-colours focus checks, a 320px overflow check and fullscreen and map-locale tests (`npm run test:browser`).
- `npm run check` also runs ESLint, `npm audit --audit-level=high` and the translation-catalogue check.
- CI verifies the SHA-256 of the Omeka S and PHPStan downloads, and every job has a timeout.
- `CHANGELOG.md` uses Keep a Changelog, and the release notes come from it. `.editorconfig` is added, Dependabot runs weekly with a cooldown, and `engines.node` is `>=24`.

**Upgrade:** no regeneration is needed. The artifact schema is unchanged and the published snapshot keeps being served.

## [2.30.0] - 2026-10-07

Implements the review of 2.29.1; [docs/ROADMAP.md](docs/ROADMAP.md) tracks every item.

**Requires PHP 8.4 or later** (was 8.2).

### Fixed

- Clicking a cluster on the dashboard map zooms in again (MapLibre returns a Promise; the callback form was ignored).
- Map labels (cluster counts, place names, photo-map clusters) name the shipped Noto Sans glyphs; layers without `text-font` asked for a font the glyph endpoint does not serve.
- The publications abstract word cloud reads `bibo:abstract`, where publications keep their abstracts; asking the loader for a property it does not load now fails loudly.
- Entity-network PNG export keeps the drawing buffer (`canvasContextAttributes`).
- Network graphs keep two people (or projects, institutions) who share a title as two nodes, and count a person once per item however many roles they hold.
- Item links, popups, the embed snippet and the comparison statistics escape every value they insert; chart clicks follow the clicked datum rather than the first one with the same name, and the word cloud follows the current language.
- An unknown single-chart embed (`/dre-embed/<block>/<chart>`) returns 404.
- Faint, lightly described points on the semantic map stay faint at collection scale.
- Cover and photo URLs resolve through Omeka's file store, so S3 and other stores work.
- A browser without WebGL 2 shows a notice instead of a broken map (MapLibre now throws).
- A missing or unwritable private store hides the blocks instead of failing item pages, and no longer blocks Omeka edits when nothing was ever published; a failed edit can no longer leave regeneration blocked.

### Changed

- **Upgrades keep serving the published snapshot** unless the artifact schema changes (`SnapshotPublisher::SCHEMA_VERSION`; unchanged in this release). Withdrawal on upgrade is limited to upgrades from before 2.29.0.
- Snapshot reads share their lock and stream from disk, so concurrent page views no longer queue behind each other.
- MapLibre GL JS 6.13.0 (self-contained build; fixes for globe view, `setData` memory growth, attribution sanitising, right-to-left labels). First map load is about 150 KB (gzip) larger.
- Front end: theme colours are cached; entity-network selection uses feature-state; artifacts download once per page; only the libraries of the charts actually drawn load; panels below the fold build on approach; charts resize with their container; a light/dark switch recolours every chart; reduced motion turns chart animation off.
- Accessibility: charts are named images; the chart toolbar (image, CSV, patterns) appears on every chart surface; Network Explorer tabs and the photo dialogs manage focus; the sparkline heading is a link.
- Every interface string is translatable and plural-aware (`config/client-strings.json`, generated by the build). The copy-edited wording from 2.27.0 now shows everywhere; a stale server-side list had been overriding part of it.
- Uninstall removes generated data from private storage; the force-layout cache is pruned.
- `Module.php` is split into listeners, services and form classes; withdrawal from the maintenance page has its own action.

### Development

- Golden-output test of the whole precompute (899 artifacts), seeded property tests, a tooltip-formatter XSS sweep on hostile data, PHPStan level 5, and failure on any PHP warning in the harnesses.
- `npm run test:php` and `npm run phpstan` run the PHP gates in Docker.
- CI tests PHP 8.4 and 8.5 with every integration suite; releases run the full CI workflow and check the built archive. Node is pinned; bot PRs get CI; Dependabot watches actions, npm and pip.

**Upgrade:** install, then **Regenerate now** to pick up the abstract word cloud, the contributor-count and homonym fixes. The published snapshot keeps being served until then.

## [2.29.1] - 2026-10-07

### Fixed

- Upgrading to 2.29.0 stopped at `Class "DreVisualizations\Precompute\SnapshotStore" not found` and left the module in `needs_upgrade`, which hides every visualization. Omeka runs `upgrade()`, and `uninstall()` on a deactivated module, without loading the module, so none of its classes autoloaded. Both hooks now register the module autoloader themselves.
- Add an Omeka-core regression that runs both hooks as Omeka does: no module autoloader, no merged module configuration.
- Document creating the private storage directory, owned by the runtime user, before a Docker volume is first mounted there.

**Upgrade:** like 2.29.0, upgrading withdraws publication, so regenerate afterwards. Sites still on 2.28.x upgrade straight to 2.29.1; a 2.29.0 upgrade that was completed by hand needs nothing extra.

## [2.29.0] - 2026-10-05

- Serve only the current canonical-site snapshot through a no-store Omeka endpoint, backed by private storage outside the document root. Withdraw on data changes, reject stale publications, and honor job cancellation. Upgrade removes old public generated files.
- Filter private values, media and item sets in streamed, site-scoped SQL; honor explicit primary media and visible titles. Share one immutable corpus across focused entity, overview, media, gallery and graph generators.
- Deduplicate relationships and item counts; filter galleries before applying collection caps. Validate offline inputs against source/site/profile/revision metadata and remove permission-dependent live fallbacks.
- Bound graph candidate discovery; use deterministic Barnes–Hut repulsion and graph-hash layout caching. Replace mutable static aggregation configuration with immutable instance context.
- Add comparison error/retry states, renderer disposal and payload-driven library loading. Consolidate asset setup.
- Discover every PHP harness in CI/releases, lint templates, and add database integration, publication lifecycle, numerical accuracy, scoped Python and Chromium regressions.

**Upgrade:** configure durable private storage, upgrade the module, then regenerate. Optional word-cloud/semantic inputs need a scoped rebuild. See [Administration](docs/ADMINISTRATION.md).

All notable changes are documented here. Versions follow Semantic Versioning.

## [2.28.5] - 2026-09-07

### Fixed

- Only render an item's optional aggregate dashboard when its artifact exists in the published snapshot. Research records such as item 32328 retain their separate knowledge graph without requesting a dashboard that the generator never creates.
- Resolve availability through the current generation pointer, retaining legacy flat-data compatibility without using stale flat artifacts when an authoritative generation lacks the file.
- Add executable block-rendering regressions for missing, generated, graph-only, legacy and stale-generation data. Collection dashboards and the deployment health gate still expose snapshot outages.
- No regeneration is required. Preserve published data while replacing the module.

## [2.28.4] - 2026-09-07

### Fixed

- Spatial Exploration uses a named group of native toggle buttons instead of incomplete listbox semantics. Selection is always a boolean, and keyboard focus survives result-list updates.
- Underline MapLibre attribution links so they remain identifiable without colour perception.
- No data schema change or regeneration is needed for this patch. Preserve asset/data when replacing the module; see the theme's release-deployment guide and snapshot health gate.

## [2.28.3] - 2026-09-07

### Fixed

- Preserve configured dashboard titles and layouts during asynchronous rendering.
- Show accessible empty/error states and a reload action, and isolate chart failures so other charts remain usable.
- Refresh a pruned snapshot generation once before retrying a missing artifact.
- Use the optional DRESearch 1.21.0 public corpus-count service for overview totals, including configured extra sources and public site membership. Omit country subtitles from canonical location totals.

### Upgrade

Install DRESearch 1.21.0 and the DRE theme 2.30.2 alongside this module, then run **Regenerate now**. Preserve the installation's asset/data directory when upgrading; generated snapshots are intentionally not bundled in release archives. Without the new Search service, existing fallback count definitions remain in use.

## [2.28.2] - 2026-09-04

### Documentation

- The Collection Overview comment described the cluster bibliography as
  "templates 11–20". It now spans 11–20 **and** 24–32, a non-contiguous range
  that grows whenever a new upstream EP3 publication type appears. No code
  change: `publicationIds()` selects by the Publications item set and
  `buildTemplates()` reads its labels from `resource_template` at runtime, so
  nine new templates and 285 new publications flowed in with nothing to
  register in `config/amira-profile.json`.

> Run **Regenerate now** after upgrading — the upstream harvest grew from 277
> to 562 publications, and every dashboard renders precomputed JSON.

## [2.28.1] - 2026-08-28

### Fixed

- Dashboard action buttons now live in a named sibling toolbar instead of
  inside each chart heading. Heading navigation therefore announces only the
  chart title, while every icon-only action has an explicit accessible name.
- Async dashboards keep a persistent polite status region and expose
  `aria-busy` while data loads. Ready, empty, and unavailable outcomes are
  announced without moving focus or removing the readable page around a chart.
- On coarse pointers, native MapLibre navigation and popup-close controls now
  use the shared 44px touch-target token. Popup content reserves enough space
  for the enlarged close action, while fine-pointer layouts stay compact.

### Internal

- `npm run check` now pins the dashboard heading, toolbar, control-name,
  live-status, and MapLibre touch-target contracts with a dependency-free
  accessibility check.

## [2.28.0] - 2026-08-14

### Changed

- **One reflow.** The dashboards carried their own breakpoint ladder — 420, 600,
  680, 700, 720 and 768px — against the theme's 600 · 768 · 1024 · 1200 · 1460.
  The 720/768 pair left a 48px band in which a dashboard block had changed layout
  and the header around it had not. Every `@media` width now sits on the shared
  ladder (`max-width` one pixel below a step, as the convention has it), so a page
  carrying the theme's header, a facet panel and a dashboard turns at once.
- **One rhythm.** Twelve distinct raw line-heights, including a `24px`, with the
  theme's `--leading-*` tokens referenced nowhere. All 21 now read
  `--rv-leading-tight/-snug/-normal/-relaxed`.
- **Stacking is on the scale.** Sixteen hand-set `z-index` values, two of them
  `9999` — a fullscreen chart stage sitting above the theme's sticky header,
  drawer, modal layer *and* tooltip, i.e. above chrome it should never cover. The
  nine that are page layers now read `--rv-z-banner/-dropdown/-stage/-modal`;
  DRE-theme publishes `--z-stage` (290) for exactly this. Small integers that
  order siblings inside one component stay raw — they are not page layers.
- **Entity-type colour comes from the theme.** Person, Project, Organisation,
  Subject, Location and the rest were a private registry here, while DRE Search
  reached for a CSS variable nothing defined — two encodings of one meaning, so a
  Person chip in search results and a Person node in a graph could not be
  guaranteed the same hue. `ns.entityColor()` now resolves DRE-theme's published
  `--entity-*` family, with the existing palette slot as the fallback. The values
  are unchanged, so nothing re-colours.
- A map toolbar's `--rv-spatial-control-h` was `2rem` — 32px, under the 44px
  touch target the theme states as `--size-control-lg`, on the one surface where
  a thumb actually lands. It reads that token now.

### Fixed

- **The guard palettes were a shadow brand.** `ns.THEME`'s placeholders and
  `entity-graph.js`'s `THEME_FALLBACK` carried a teal accent (`#22817b`, not
  Uni-Grün), Material's `#b2dfdb`, the cold greys `#333` / `#666` / `#e0e0e0` /
  `#f0f0f0`, and a categorical fallback of stock Material purple, pink, blue and
  brown — all named as anti-patterns in DESIGN.md. They only paint before
  `dashboard-core` resolves, which is precisely how they came loose from the
  palette. They are the theme's own generated values now.
- Six `cssColor()` bridge fallbacks were off, including `--primary-contrast` and
  `--surface` falling back to `#ffffff` — the literal the theme retired `--white`
  to prevent — and `--accent` to the raw Braun pigment rather than `#ca7210`.
- 88 `var(--token, literal)` fallbacks corrected against the theme's resolved
  values, in both the light and the dark alias blocks. The dark block's header
  argued that syncing them was "pointless churn on inert values"; being
  unobservable is why they drifted, not a reason to let them, and they cost
  nothing to keep right now that they are generated rather than typed.
- `--rv-lift-sm` aliased `--lift-sm`, which DRE-theme retired in v2.22, so it was
  permanently on its fallback — a hard-coded `-4px` wearing a token's name.
  Nothing referenced it; it is gone.
- Two interaction transitions read `--rv-transition-slow` instead of hand-set
  `0.4s`/`0.3s`. The looping shimmer and spin placeholders keep their own
  durations — they are not interactions.

### Internal

- `scripts/check-design-tokens.mjs` is now a thin config over
  `scripts/lib/token-rules.mjs`, vendored verbatim from DRE-theme. It opened by
  claiming it mirrored the theme's check and did not: this repo enforced
  off-scale spacing and radius the theme did not, the theme measured contrast no
  module did, and all three stripped `var(--x, …)` before applying any rule, so
  no fallback was ever checked. Four rules are new — fallback literals (including
  `cssColor()` bridge arguments), `--leading-*`, the z-index scale, and `@media`
  widths against the shared ladder.
- `scripts/design-token-allowlist.txt` records what is not yet converted, per rule
  per file — a backlog, not exemptions. 10 lines today, 8 of them the canvas
  palettes that DESIGN.md's data-colour contract governs instead.

## [2.27.0] - 2026-08-11

### Changed

- **Every reader-facing string was copy-edited** for a visitor who does not work
  in digital humanities. Chart titles move to sentence case, which they were only
  half in before (`Items by Year and Type` beside `Subjects & Tags` beside
  `By Resource Template`), and the symbols that stood in for words are spelled
  out: `Resource Type × Language` is now "Resource type by language" and
  `Contributor → Project → Type` is "From contributor to project to resource
  type". A screen reader read those as "times" and "rightwards arrow".
- Chart descriptions no longer explain the data model to people who did not ask
  about it. The subjects chart described itself as *"dcterms:subject covers both
  controlled LCSH subjects and free tags"* and now says the controlled headings
  and the free-text tags are counted together; "cross-tabulation" is an item
  count for each combination; "LCSH" is spelled out as Library of Congress
  subject headings; "lemmatised" is glossed as reduced to a base form. The
  cluster-partners map carried *"Toggle categories in the legend"* as its entire
  description — an instruction in the slot where the reader expects to be told
  what they are looking at.
- Error and empty states say what happened and what to do next. `Map library
  failed to load.` and `No spatial data available yet.` were written for whoever
  would read the stack trace.
- Interface labels that only made sense from inside the code are gone: the entity
  network's `Min. link` is "Shared items", the knowledge graph's `Max.
  commonality` is "Hide the most common links", and the semantic map's
  `low-signal` records are "only lightly described".
- One vocabulary per concept. Community detection was variously `Cluster`,
  `Community` and `Group` across three blocks, and "cluster" collides with the
  Africa Multiple Cluster of Excellence on this very site; everything now says
  "group". The entity network's legend said `Organization` while the map beside
  it said `Organisation` — British spelling throughout now, including
  `visualization` in the admin maintenance page, and `Related Item` is
  `Related item`.
- Featured-collection copy: descriptions rewritten, and a Portuguese agreement
  error corrected in a public title (*Memória Periféricas* → *Memórias
  Periféricas*, which the slug and the English gloss both already had as plural).
- A single-chart embed titled its browser tab with the raw chart key
  (`stackedTimeline`); the key is now spelled out as words, since that title is
  also the iframe's accessible name.

### Compatibility

- The Entity Network's entity-type labels are baked into
  `communities/entity-graph.json`, so its legend and type filter keep saying
  `Organization` until the next **Regenerate**. Nothing breaks in the meantime —
  both spellings resolve to the same palette slot, so the colours are unchanged.
  The same applies to the per-dashboard titles the precompute writes for
  Publications, YouTube and Podcasts.
- No translation catalogues ship with the module, so the changed source strings
  fall through to English as before. A downstream catalogue keyed to the old
  strings will need re-extracting.

## [2.26.1] - 2026-08-05

### Added

- **`CITATION.cff`.** Machine-readable citation metadata (ORCID, affiliation,
  licence, version), which GitHub renders as *Cite this repository* with BibTeX
  and APA export. Release checks pin its `version` to `config/module.ini` and its
  `date-released` to this file's entry for that version, and assert the author
  ORCID is well-formed — nothing else reads the file, so it would otherwise go
  stale silently and offer a citation naming a version that was never tagged.
- A social preview card at `.github/social-preview.png` (1280×640, drawn in the
  module's own dark-mode palette). Development-only: `.github/` is
  `export-ignore`d, so it stays out of the runtime archive.

### Changed

- `.gitattributes` now normalises text to LF in the repository (`* text=auto`),
  so a Windows checkout cannot commit CRLF into PHP/JS bound for a Linux
  container, and marks images binary. `/.codex` joins the `export-ignore` list —
  it is git-ignored, but `git add -f` bypasses that and the release archive
  should not depend on it.
- README: documented the citation metadata, and corrected the dependency list,
  which still named MapLibre GL 5 after 2.26.0 shipped 6.1.0 and omitted
  d3-force entirely.

## [2.26.0] - 2026-08-05

### Changed

- **MapLibre GL JS 5.24.0 → 6.1.0.** Version 6 ships ES modules only, so the
  library is now imported rather than loaded as a classic script: `ns.ensureLibs`
  dynamic-imports it and publishes the namespace as `window.maplibregl`, and the
  eager dashboard surfaces (compare, explorer, network, what's new) do the same
  from an inline module. Every map builder keeps the API it already used — no
  call site changed. Brings upstream fixes for globe latitude precision on some
  GPUs, terrain reconfiguration, 3D buildings near the horizon, and raster tile
  error handling.
- MapLibre is vendored by `npm run vendor:maplibre`, which verifies the npm
  tarball against the registry's sha512 and rewrites exactly one import
  specifier so the three ES-module files can ship under `.js` names (stock
  nginx types no `.mjs`, and a module script served as the wrong type is
  refused) with the library version stamped into the two chunks that Omeka's
  `?v=` cache-buster cannot reach. Documented with hashes in
  `THIRD_PARTY_NOTICES`; release checks now assert the file names stay in sync.

### Compatibility

- MapLibre 6 requires **WebGL2** — Baseline in every browser since Safari 15
  (2021), but WebGL1-only clients will no longer render maps.
- Administrator-configured third-party basemap styles are validated against
  style-spec v25, which reports legacy expressions as errors. The self-hosted
  default basemap is unaffected.

## [2.25.0] - 2026-08-04

### Changed

- **Collection Overview drops the Type of Resource card.** Every other overview
  card answers "how much of X does the collection hold" and links to an authority
  page a reader can browse. Type of Resource is a controlled vocabulary
  describing the *other* records rather than a corpus of its own, and it is the
  one key the theme's masthead has no route for — so it rendered as the single
  dead row in an otherwise navigable catalogue. Ten cards now: research items,
  projects, people, organisations, locations, languages, subjects & tags,
  publications, podcasts, YouTube videos. The metric set changes in the
  precompute's `stats` array rather than in either renderer, because that array
  is what the theme reads from `collection-overview.json` to render the
  masthead's "In AMIRA" column. The `resourceTypes` entry stays in
  `dashboard-stat-cards.js`'s icon map — the `types` and `genres` aliases of
  other dashboards still resolve through it. **Needs a regeneration:** the
  published generation is what readers see, so the card only disappears after a
  precompute run.

## [2.24.0] - 2026-07-31

### Added

- **One multilingual semantic space across six public corpora.** The manual,
  secret-backed embedding workflow creates uniformly bounded cards for podcasts,
  YouTube videos, publications, projects, research sections, and research items;
  incrementally embeds changed cards with `gemini-embedding-2`; projects them with
  deterministic UMAP; reports quality/low-signal coverage; commits the compact
  map and recommendation contracts; and publishes normalized 768-dimensional
  float32 vectors as a versioned GitHub Release.
- **Semantic Map** site-page block and **Similar Items** resource-page block.
  The map supports title search, resource-type/cluster colouring, accessible
  controls, lazy ECharts loading, and embedding. Recommendations are progressive
  enhancement and never surface low-signal records.
- CI now validates the six-corpus profile, card construction, public filtering,
  incremental cache behaviour, recommendation eligibility, and vector release
  schema alongside the PHP and browser-contract matrices.

### Changed

- Podcasts now include linked subjects, subject trends/co-occurrence, locations,
  and an items-by-country choropleth. Transcript word clouds expose translated,
  accessible language controls, while the PHP fallback performs a curated layer
  of English/French inflection folding when the spaCy-built input is unavailable.
- Project and installation metadata use the canonical **DRE-Visualizations**
  repository name throughout.

## [2.23.0] - 2026-07-30

### Fixed

- **The Entity Network's dots now match its own legend.** Its legend, type chips and
  sidebar swatches resolved colour through the shared entity registry, but the
  MapLibre paint expression still coloured circles by their position in `types` — so
  Organization, Location and Tag each had a swatch in one hue and dots in another,
  and none of the three matched the same type elsewhere on the site. This is the
  defect 2.22.1 fixed for the graph categories, still live in the paint expression.
  `npm run check:graph` now fails if the expression stops going through the registry.

### Changed

- **The co-occurrence networks now use the d3-force canvas renderer.** The
  Publications co-author network, the Podcasts and YouTube speaker networks and the
  Network Explorer's co-authorship tab were the last ECharts `graph`/`force`
  series: the layout ran to a frozen state with no collision pass, so nodes
  overlapped, only the largest could carry a label, and dragging one moved it
  through a static picture. They now simulate with d3-force on their own canvas —
  drag a person and their collaborators relax around them, and the node keeps the
  position you gave it. Same renderer as the item-page knowledge graph, so there is
  one set of gestures to learn for every graph on the site.

  Kept: PageRank sizing, Louvain colouring, the co-author edge-relationship
  palette and its key, and click-through to a matched person's record. New:
  labels placed by collision test, a **clickable cluster legend** — which the
  co-author network never had, because colour there was spent on the edges — a
  detail card naming the kinds of connection, an edge list rather than a
  series/category/value CSV, deterministic layouts, keyboard and screen-reader
  access, and a PNG export that draws every label. The payload contract is
  unchanged, so no regeneration is needed for this part.

  One deliberate loss: the plain accent border that marked every matched person is
  now shown only when the data actually mixes matched records with external
  (literal) names, so the ring appears where it discriminates instead of on every
  node.

- Publication authors and editors reach the knowledge graph. Publications credit
  their people through `bibo:authorList` / `bibo:editorList` rather than
  `dcterms:creator`, and those two terms were missing from the graph's property
  whitelist — so a publication's graph showed no people at all, and a person's
  graph never reached the work they wrote. Both terms are now also *shareable*, so
  two publications by one author surface as each other's shared items. **Needs a
  regeneration.** (Podcast episodes and YouTube videos were already covered: their
  speaker credits use `marcrel:spk`, which the `marcrel:` prefix rule already
  matched.)

### Added

- **The Entity Network can be driven from the keyboard.** A WebGL canvas is opaque
  to a pointer-less reader, and this block carried `role="application"` with no key
  handling at all — there was no way in. Left/right now step through the entities
  and set the "hub", up/down walk that hub's own neighbours, Enter selects, `+`/`-`
  zoom, `0` refits and Escape unwinds; a `polite` live region announces each entity
  with its type and its item and link counts, and the cursor is drawn as an accent
  ring that outranks the hover ring. This is the same key model `graph-force.js`
  gives the knowledge graph, so there is one set of gestures for every graph on the
  site. MapLibre's own arrow-key panning is switched off to free the keys — `+`/`-`
  still zoom, so nothing is lost.
- **A text alternative for the Entity Network**: every visible entity as a real
  link, grouped by type and hubs-first, in a disclosure below the graph. The tabular
  fallback for MapLibre-only visualizations that `docs/ROADMAP_STATUS.md` asks for,
  and a Ctrl+F-able index for everyone else. It follows the active filters.
- **Export from the Entity Network** — the block previously had none. PNG (the map
  is now created with `preserveDrawingBuffer`, without which the canvas reads back
  blank) and CSV. The CSV is the *entity* table, not the edge list: the Louvain
  cluster and the dominant research section are computed by this precompute and
  published nowhere else, whereas the edges are the picture on screen. It follows
  the visible filters, so a reader exports what they narrowed to.
- **Isolate one co-occurrence cluster.** The block is called Discursive Communities
  and the clusters were the one axis a reader could not filter on — the chips filter
  by type, the select by link weight, and colouring by cluster only recoloured.
  Each cluster is named by its most central member, the camera flies to it, and
  edges need *both* ends inside it so an isolated cluster shows its own structure
  rather than a fringe running to hidden nodes.
- **Fullscreen for the Entity Network**, on the same `.rv-fullscreen` convention as
  the knowledge graph. The whole block expands, not just the canvas: the toolbar,
  sidebar and legend are how this graph is driven, so MapLibre's own control would
  have taken the map out from under them.
- The search box is a real combobox: type, then arrow through the hits and press
  Enter. Focus stays in the input via `aria-activedescendant` (so typing keeps
  working while the highlight moves), the results are `role="option"`, and a
  `focusout` guard replaces the 150 ms blur timeout that could close the list from
  under a click. Hits are also restricted to entities the current filters leave
  reachable, instead of offering dead ends.
- `entity-graph-ui.js` — the Entity Network's chrome (keyboard walker, text
  alternative, cluster filter, export and fullscreen controls), split out so
  `entity-graph.js` stays the controller that owns the payload, the MapLibre layers
  and the filter expressions. Mirrors the knowledge-graph.js / -ui.js split.
- `ns.mapPng(map)` — a MapLibre map as a PNG data URL, forcing a fresh frame first
  so the export cannot predate the filter change that prompted it.
- `graph-chrome.js` — the renderer-agnostic chrome (clickable legend, detail card,
  edge-colour key, gesture hint) shared by any graph built on `ns.ForceGraph`, so a
  second consumer no longer has to pull in the knowledge graph's own filter panel,
  relationship list and floating toolbar to reuse the four generic pieces.
- `graph-canvas.js` takes an optional per-link colour (`scene.linkColorOf`), which
  is what keeps the co-author network's relationship palette. Hover and focus
  emphasis still win over it.
- `ForceGraph.destroy()` — stops the simulation and disconnects the resize
  observer. The Network Explorer replaces one network with another in the same
  panel, and a simulation left running kept ticking and repainting into a detached
  canvas for the life of the page.
- `ns.chartCsvRows` honours a renderer-supplied `csvRows()`, so a graph can offer
  its natural tabular form (an edge list) instead of being walked as an ECharts
  option.

## [2.22.1] - 2026-07-30

### Fixed

- **Entity colours are consistent across every network.** A type was coloured by
  the palette slot its category happened to occupy, and the knowledge graph
  appends categories in per-item discovery order — so Person came out in the
  project colour on one item and a project in the research-item colour on the
  next, and nothing matched the Entity Network or the contributor networks. All
  three entity-typed graphs now resolve through one registry
  (`ns.entityColor`), seeded from the person/project/institution convention the
  contributor network already encoded, so those colours are unchanged and
  everything else lines up behind them. `npm run check:graph` fails if two types
  ever collide again.
- **The knowledge graph no longer grows without bound in fullscreen.** The canvas
  was in flow while carrying an inline pixel height measured from its own
  container, so each ResizeObserver pass made it taller. The canvas is now out of
  flow, the stage takes its height from the panel rather than its content, and
  `resize()` returns early when nothing changed. Also fixed the height that
  produced: `display: flex` on the `<details>` block never reached the panel,
  because modern Chromium wraps a `<details>` element's content in an internal
  `::details-content` box — so the stage had collapsed to its minimum instead of
  filling the viewport.
- Dropped the "Show patterns" control from the Contributor, Affiliation,
  Collaboration and Discursive Communities networks. Decal patterns exist to
  separate filled areas without relying on colour; on small graph nodes they read
  as noise. Chord, sankey, radar and the word cloud already opted out.
- The same linked resource stated twice on one property no longer counts twice
  toward a node's degree in the REST-API fallback either (the precompute was
  fixed in 2.22.0).

### Changed

- **Clicking an entity selects it instead of navigating away.** It anchors the
  neighbourhood, names its connections along their edges, and opens a card with
  the entity's type, stats, relationship kinds and an explicit link to its
  record; clicking it again, clicking the background or Escape clears it. The
  previous behaviour jumped straight to the Omeka page, which fought exploration
  and had no touch story — the tap-twice-to-open workaround is gone.
- Relationship names are drawn along the edges of the selected entity, with a
  toolbar toggle to name every connection. Edge labels share the node labels'
  collision pass, so the two never overlap.

### Internal

- `scripts/check-graph-contracts.mjs` (`npm run check:graph`, wired into CI):
  asserts the entity-colour registry's invariants and that the vendored d3 files
  only work in their declared order. Both are regressions that reached the site.

## [2.22.0] - 2026-07-30

### Changed

- The item-page Knowledge Graph is now a **live d3-force simulation on a canvas**
  instead of an ECharts `graph`/`force` series. ECharts ran its layout to a frozen
  state with no collision pass, so nodes overlapped, only the centre could carry a
  label, and dragging a node moved it through a static picture. Now a drag makes
  the neighbourhood relax around it and the node keeps the position you gave it
  (a ring marks it as pinned; Alt-click releases it, and a toolbar button releases
  every pin). The payload contract is unchanged, so **no regeneration is required**
  to get the new renderer.
- The graph block loads ~17 KiB of d3-force rather than the 1.1 MiB ECharts
  bundle, so an item page whose only visualization block is the graph is much
  lighter. MapLibre still loads only when the item has coordinates.

### Added

- **Cross edges in the precompute.** The graph also draws the statements *between*
  an item's neighbours — a person who is a member of its project, a project
  carrying its subjects, a project's items sharing its themes — instead of only
  the spokes from the item outwards. The picture is a network rather than
  hub-and-spokes, and community detection finally has real structure to find.
  Cross edges are drawn thinner and fainter so the item's own statements still
  read as the primary layer. Requires "Regenerate now".
- Raised node caps now the renderer can carry them: 220 direct (was 150), 90
  shared (was 60), 40 reverse (was 25), 60 referencing (was 40).
- Labels are placed by an actual collision test — as many as fit, prioritised by
  centrality, and more appear as you zoom in. A toolbar toggle forces all of them.
- A clickable legend below the graph toggles whole entity types in and out.
- Keyboard and screen-reader access to the graph: the canvas is focusable, ←/→
  walk every entity, ↑/↓ walk the focused entity's own neighbours, Enter opens
  one, and each move is announced through a live region. A *Relationships as a
  list* disclosure gives the same content as real links.
- Freeze the layout, reset the view, and a 2× PNG export that includes every
  label and a category legend.
- Pan by dragging the background; zoom with Ctrl/⌘ + scroll, a double-click,
  pinch, or `+`/`−`. A plain scroll still scrolls the page, so the graph never
  hijacks the wheel mid-article; in fullscreen the wheel zooms.
- `prefers-reduced-motion` is respected: the layout settles before first paint
  and never animates on its own, while a drag still relaxes its neighbourhood.
- Layouts are deterministic — the same item lays out identically on every load.

### Fixed

- The same linked resource stated twice on one property produced two edges, in both
  the precompute and the REST fallback. That now collapses to one — it had become
  visible, because edge count feeds the hub sizing and the "connections in view"
  count. The same resource under two *different* properties is still two statements.

### Internal

- New reusable front-end modules, none of which know about Omeka: `graph-canvas.js`
  (view transform, canvas painter, hit tests) and `graph-force.js` (simulation +
  interaction). `knowledge-graph-data.js`, `knowledge-graph-ui.js`,
  `item-location-map.js` and a thin `knowledge-graph.js` controller replace the
  former single file. The co-occurrence networks can adopt the renderer unchanged.
- `ns.iconSvg` / `ns.iconButton` in `dashboard-core.js` give the module one
  `innerHTML` sink for inline icons instead of one per button.
- `ns.trackRenderer` re-themes a canvas surface on a light/dark toggle without
  re-simulating, alongside the existing ECharts and MapLibre paths.
- `ns.ensureLibs({ d3: true })` loads the vendored d3-force stack in dependency
  order. Vendored: d3-force 3.0.0, d3-quadtree 3.0.1, d3-dispatch 3.0.1,
  d3-timer 3.0.1 — pinned by SHA-256 in `THIRD_PARTY_NOTICES`.
- `tests/KnowledgeGraphsTest.php` covers the IDF statistics, the cross-edge pass,
  community detection and the item location map.

## [2.21.6] - 2026-07-26

### Fixed

- Show one basemap credit instead of two. MapLibre already renders the credits a
  style declares for its own sources, so also passing the configured attribution
  printed the same tiles twice in different words. The style's own credit now
  wins and the setting is the fallback for a style that declares none, so an
  external basemap such as CARTO is credited exactly once.
- Stop crediting a basemap on the Entity Network, which renders no map data.

## [2.21.5] - 2026-07-26

### Added

- Country labels on the self-hosted basemap, sized by zoom and haloed against
  the land fill, and a stronger border colour so coastlines read at world zoom.

## [2.21.4] - 2026-07-26

### Added

- Self-hosted basemap. Maps now default to a style built from the Natural Earth
  outlines already shipped for the choropleth, with self-hosted Noto Sans glyph
  ranges for labels, themed from the DRE tokens. Land, coastlines, borders and
  labels render with no tile server and no third-party request, so the basemap
  settings can stay blank.

### Fixed

- Restore Entity Network and Spatial Exploration labels, which drew nothing
  unless an administrator had configured an external glyph endpoint.
- Stop showing two credits for the same basemap. The built-in style declares its
  own attribution, so the attribution setting is only needed for an external
  style; documented that an external style adds the provider's credit to
  whatever text is configured.

## [2.21.3] - 2026-07-26

### Fixed

- Publish `beeswarm-all-sections.json`, which is a JSON array of scatter points
  rather than a dashboard object. Snapshot validation had no schema for it, so a
  fully generated snapshot was discarded at the final publish step.
- Accept a featured-collections index with no qualifying collection, which
  encodes as `[]` rather than `{}`.

### Changed

- Mirror the full `item-dashboards` artifact inventory in the snapshot publisher
  fixture, so an artifact shape the validator has no schema for fails in CI
  rather than at the end of a regeneration.

## [2.21.2] - 2026-07-26

### Fixed

- Restore the module configuration form and every admin page that loads the
  module. `getConfigForm()` declared a `ViewModel` parameter where Omeka's
  `AbstractModule` declares a `PhpRenderer`, so PHP rejected the override at
  class-declaration time and the class could not be loaded at all — Configure
  and Upgrade returned a blank 500 with nothing in `application.log`.
- Regenerate now reads the site item pool from `item_site`, Omeka's actual join
  table; the reversed name `site_item` made every precompute run abort with
  "Base table or view not found".

### Changed

- Add a `module-contract` CI job (and release gate) that declares every module
  class against a real Omeka S core, so an incompatible override fails CI
  instead of a live admin page. `php -l` cannot detect this class of bug.

## [2.21.1] - 2026-07-21

### Changed

- Require PHP 8.2+ (8.1 is end-of-life and the precompute layer uses trait
  constants); CI and the security policy now cover PHP 8.2–8.5.

### Fixed

- Model a deleted item by its absence from the snapshot in the public-corpus
  regression fixture, which failed on every CI run.

## [2.21.0] - 2026-07-17

### Security

- Scope every generated artifact to one configured public Omeka site and
  remove private, deleted, and cross-site sources and relationship targets.
- Escape stored metadata at MapLibre and ECharts HTML sinks and add regression
  contracts using a malicious label fixture.
- Remove hard-coded third-party basemap calls; add configurable endpoints and
  visible attribution.

### Changed

- Publish validated, immutable generations behind an atomic `current.json`
  manifest with per-site locking, artifact schema checks, stale-generation
  pruning, and removal of legacy direct-output paths.
- Precompute item-set dashboards and cancel stale Compare/Explorer requests.
- Make date, coordinate, corpus, and tied-count selection deterministic.
- Ship one generated chart-builder bundle while preserving modular sources.
- Centralize installation IDs, featured collections, corpus definitions, and
  university labels in a validated AMIRA profile; introduce an immutable corpus
  boundary and focused knowledge-graph/item-set generators.
- Use the document locale for numbers and dates, emit translated runtime labels,
  and provide CSV downloads for ECharts canvas data.
- Correct canonical repository/install metadata and add CI/release automation.

### Fixed

- Correct counts in What's New, group/institution filtering, duplicate section
  membership, equatorial map coordinates, and unused geo-flow asset loading.

## [2.20.1]

- Previous repository state. Earlier history remains available in Git tags and
  commit history.

[Unreleased]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.71.0...HEAD
[2.71.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.70.2...v2.71.0
[2.70.2]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.70.1...v2.70.2
[2.70.1]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.70.0...v2.70.1
[2.70.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.69.1...v2.70.0
[2.69.1]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.69.0...v2.69.1
[2.69.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.68.2...v2.69.0
[2.68.2]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.68.1...v2.68.2
[2.68.1]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.68.0...v2.68.1
[2.68.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.67.0...v2.68.0
[2.67.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.66.0...v2.67.0
[2.66.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.65.0...v2.66.0
[2.65.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.64.0...v2.65.0
[2.64.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.63.0...v2.64.0
[2.63.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.62.1...v2.63.0
[2.62.1]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.62.0...v2.62.1
[2.62.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.61.0...v2.62.0
[2.61.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.60.0...v2.61.0
[2.60.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.59.0...v2.60.0
[2.59.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.58.0...v2.59.0
[2.58.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.57.3...v2.58.0
[2.57.3]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.57.2...v2.57.3
[2.57.2]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.57.1...v2.57.2
[2.57.1]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.57.0...v2.57.1
[2.57.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.56.0...v2.57.0
[2.56.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.55.4...v2.56.0
[2.55.4]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.55.3...v2.55.4
[2.55.3]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.55.2...v2.55.3
[2.55.2]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.55.1...v2.55.2
[2.55.1]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.55.0...v2.55.1
[2.55.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.54.1...v2.55.0
[2.54.1]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.54.0...v2.54.1
[2.54.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.53.0...v2.54.0
[2.53.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.52.0...v2.53.0
[2.52.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.51.1...v2.52.0
[2.51.1]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.51.0...v2.51.1
[2.51.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.50.0...v2.51.0
[2.31.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.30.0...v2.31.0
[2.30.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.29.1...v2.30.0
[2.29.1]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.29.0...v2.29.1
[2.29.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.28.5...v2.29.0
[2.28.5]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.28.4...v2.28.5
[2.28.4]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.28.3...v2.28.4
[2.28.3]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.28.2...v2.28.3
[2.28.2]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.28.1...v2.28.2
[2.28.1]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.28.0...v2.28.1
[2.28.0]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/compare/v2.26.1...v2.28.0
[2.26.1]: https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/releases/tag/v2.26.1
