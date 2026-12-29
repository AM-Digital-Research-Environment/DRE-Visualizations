# DRE Visualizations

An [Omeka S](https://omeka.org/s/) module that adds interactive visualizations to resource pages using [ECharts](https://echarts.apache.org/) and [MapLibre GL](https://maplibre.org/).

Operational documentation: [administration](docs/ADMINISTRATION.md),
[architecture](docs/ARCHITECTURE.md), [security and privacy](docs/SECURITY_AND_PRIVACY.md),
[roadmap status](docs/ROADMAP_STATUS.md), [release procedure](docs/RELEASING.md),
[security reporting](SECURITY.md), and
[third-party notices](THIRD_PARTY_NOTICES).

## Features

### Knowledge Graph (Item Pages)

A **live force-directed network** the reader can handle directly: drag a node and its neighbourhood relaxes around it, and the node keeps the position you gave it. For items with rich outgoing links (research items, projects, people), shows linked persons, subjects, locations, and other items sharing the same properties. For items that are primarily linked TO (subjects, languages, locations, genres), shows the research items that reference them.

Rendered on a canvas by [d3-force](https://d3js.org/d3-force) (`graph-canvas.js` + `graph-force.js`), not ECharts — the previous `graph`/`force` series ran its layout to a frozen state with no collision pass, so nodes overlapped, only the centre could carry a label, and a drag moved one node through a static picture. The renderer is generic; only `knowledge-graph*.js` knows about research items.

- **Draggable, with live relaxation** — drag to curate the layout; a dragged node is pinned (a ring marks it), Alt-click releases it, and "Release all" clears every pin
- **Not just a star** — the precompute also draws the statements *between* the item's neighbours (a person who is a member of its project, a project carrying its subjects), so the picture is a network rather than hub-and-spokes. These cross edges are drawn thinner so the item's own statements still read as the primary structure
- **Labels placed by collision test** — as many as fit, prioritised by centrality; zoom in and more appear. Toolbar toggles force all entity labels, and name every connection rather than only the selected entity's
- **Consistent colours across every network** — an entity type keeps one hue on this graph, on the Entity Network and on the contributor/affiliation networks, resolved from a shared registry (`ns.entityColor`) rather than from whichever slot a category happened to land in
- Hover an entity to isolate its connections — its neighbours and their edges brighten while everything else fades
- **Community colours** — a coloured halo rings entities that co-occur, so connected clusters read at a glance (toggle in the toolbar); the busiest (hub) entities are drawn larger
- **Clickable legend** below the graph toggles whole entity types in and out
- Pan by dragging the background; zoom with Ctrl/⌘ + scroll, a double-click, pinch, or `+`/`−`. A plain scroll still scrolls the page — the graph never hijacks the wheel mid-article
- **Keyboard + screen reader** — the canvas is focusable: ←/→ walk every entity, ↑/↓ walk the focused entity's own neighbours, Enter opens one, and each move is announced. A *Relationships as a list* disclosure gives the same content as real links (also handy for Ctrl+F)
- **Freeze the layout** when you like it; **Reset view** re-fits; **Save as image** exports a 2× PNG with every label and a legend
- Deterministic — the same item lays out identically on every load, so a graph you share is the graph you return to
- **Click selects, it does not navigate.** Clicking an entity anchors it — neighbourhood highlighted, its connections named on their edges — and opens a card with its type, its stats, the kinds of relationship it participates in, and an explicit link to its record. Clicking it again, clicking the background, or Escape clears it. Navigation is always a second, deliberate act on a real link, which is what makes the graph usable on a touchscreen (there is no hover to fall back on) and stops the obvious "tell me more" gesture from throwing the graph away
- Fullscreen mode (Escape to exit); inside it a plain scroll zooms
- Node caps (220 direct + 90 shared + 40 reverse + 60 referencing) prevent overload on highly-connected entities; the "Max. neighbours" slider trims further
- Loads ~17 KiB of d3-force rather than the 1.1 MiB ECharts bundle, so an item page whose only visualization block is the graph is much lighter
- Respects `prefers-reduced-motion` — the layout settles before first paint and never animates on its own
- Collapsible section — a native `<details>` disclosure mirroring the DRE theme's *Linked resources* accordion (expanded by default; the graph re-fits on expand)

### Item Location Map (Item Pages)

Automatically rendered below the knowledge graph when an item has geographic data. Shows distinct markers for:

- **Origin** (teal) — where the resource was produced/fieldwork conducted (`dcterms:spatial`)
- **Current location** (orange) — where the resource is currently held (`dcterms:provenance`)

Coordinates are resolved from linked Location **or Institution** items with `geo:lat`/`geo:long` — so an item held at a geocoded institution (an archive, museum, or university) now shows a current-location marker too, not just origins.

### Sibling-items Sparkline (Item Pages)

For a research item that belongs to a project, a compact sparkline of the project's **items-per-year** with the current item's year marked — context for where the item sits in its project's timeline. A **resource page block** (Admin > Sites > [site] > Theme > Configure resource pages); it resolves the parent project + the project's precomputed timeline client-side and hides itself when not applicable.

### Visualizations Dashboard (Item Pages)

Contextual charts adapted per entity type. All chart elements are clickable, linking to the corresponding Omeka S item page. ~2,500 dashboards pre-computed across all entity types. The whole dashboard sits in a collapsible `<details>` header (matching the Knowledge Graph and the theme's *Linked resources* accordion); charts re-fit when a collapsed section is re-opened. The block (**Visualisations**, `dreLinkedItemsDashboard`) places itself on item pages — see [Configure Resource Pages](#configure-resource-pages) — and stays hidden on any record without a dashboard.

**Research projects: the project item page comes first.** A research project is an item (template *Projects*, `foaf:Project`) and usually also an item set holding its records. The project item page is the one page for both: its Visualisations block shows the project dashboard, and the project's item-set pages redirect to it (DRE SEO). The dashboard opens with what it covers: the number of records, the project's collections ("Collection: *title* (*n* records)", not linked, since their pages redirect back here) and, when the site has a page with the [Project Explorer](#project-explorer) block, a link to the same project there (`?project=ID`). A collection belongs to a project when its `dcterms:isPartOf` links the project item (written by the sync) or, for a project with no such link, when it shares the project's `dre:id`. The precompute writes the same `collections` list (`[{id, title, items}]`) into the project's dashboard JSON and its `projects-index.json` entry. A project with images also shows them under its dashboard, in the [Photo Browsing](#photo-browsing) gallery: every image-bearing record that names the project in `dcterms:isPartOf` or sits in one of its collections (`photo-galleries/project-<item id>.json`).

#### Charts by Entity Type

| Chart | Sections | Projects | People | Organisations | Locations | Subjects | Languages | Types | Genres |
|---|---|---|---|---|---|---|---|---|---|
| Stacked Timeline | x | x | | | | | | | |
| Language Timeline | x | x | | | | | | | |
| Timeline | x | x | x | x | x | x | x | x | x |
| Gantt (project timelines) | x | | | | | | | | |
| Beeswarm (projects by year) | x | | | | | | | | |
| Resource Types (pie) | x | x | x | x | x | x | x | | x |
| Languages | x | x | x | x | x | x | | x | x |
| Contributor Roles | x | x | x | | | | | | |
| Heatmap (type x language) | x | x | | | | | | | |
| Subjects (word cloud) | x | x | x | x | x | | x | x | |
| Subject Trends over Time | x | x | | | | | | | |
| Sunburst (type > language > subject) | x | x | | | | | | | |
| Treemap (project x type) | x | x | | | | | | | |
| Geographic Origins & Current Locations (map) | x | x | x | x | | | x | x | |
| Origin > Current Location (flow map) | x | x | | | x | | | | |
| Items by Country (choropleth) | x | x | | | | | | | |
| Self-location MiniMap | | | | x | x | | | | |
| Published here (publications by year and type) | | | | | x | | | | |
| Affiliation Map | | x | x | | | | | | |
| Profile (radar) | | x | x | x | | | | | |
| Subject Co-occurrence (chord) | x | x | | | | | | | |
| Collaboration Network | | | | x | | | | | |
| Contributor Network | x | x | x | | | | | | |
| Affiliation Network | | | | x | | | | | |
| Top Associated Persons | x | x | | x | x | x | x | x | x |
| Co-authors | | | x | | | | | | |
| Co-occurring Subjects | | | | | | x | | | |
| Items per Project | x | | | | | | | | |
| Sankey (contributor > project > type) | x | x | | | | | | | |

Note: The basic Timeline is automatically hidden when the Stacked Timeline is available (since it's redundant).

The collection / section / project overviews additionally carry a **box plot** of items-per-project across research sections, and a **time-aware chord** (subject co-occurrence with a year slider / play button). Single-project dashboards also carry an **affiliation map** of the geocoded institutions the project's members (PI + team) are affiliated with.

Dashboard layouts are resource-type-aware: each resource template has its own chart order and wide/tall configuration defined in `dashboard-layouts.js`. This prevents layout gaps in the 2-column grid by pairing half-width charts side by side.

#### Journals and book series

Journal records (`bibo:Journal`, template 23, item set 41268) and Series records (`bibo:Series`, template 33, item set 45028) get a dashboard of their own, built from the cluster publications that link to them: an article to its journal and a monograph to its series through `dcterms:isPartOf`, a book or chapter to its series through its series statement (`dre:series`). Only items of the Publications item set (29918) count. The dashboard shows the publications by year and type, their languages, the most published authors (linked Person records and names not yet reconciled alike), their keywords and, from five publications on, the collaboration network of their authors and editors. It uses the `venue` layout (`resourceType: "venue"`). The generator picks the records by resource class, so `templateResourceTypes` in `config/amira-profile.json` needs no entry for templates 23 and 33. On the live data every one of the 267 records (195 journals, 72 series) has at least one publication; eleven have five or more.

#### Published here (Locations)

A Location page adds a **Published here** panel (`publishedHere`): the cluster publications issued at the place, by year and type. A city counts the publications that name it as their place of publication (`marcrel:pup`). Every place it is part of (`dcterms:isPartOf`, up to its country) counts them too, and a country also counts the articles of the journals that come from it (the Journal record's `dcterms:spatial`) — the same two routes as the Publications map's countries (`Aggregators::publicationsByPlace`). The panel stays apart from the research-item charts, which keep counting only items whose `dcterms:spatial` or `dcterms:provenance` is the place. A place reached only by publications — a journal's country, a city named only as a place of publication — gets a dashboard with this panel alone; its `totalItems` counts the publications, because the page draws nothing when it is 0. The Collection Overview's *Locations* card still counts the places of research items only. On the live data 98 places get the panel, led by Germany (178 publications), the United Kingdom (150), the United States (90) and Bayreuth (51).

### Category Overviews (Item Pages)

Parent/category items get aggregate dashboards spanning their entire item set. Each overview includes a ranked distribution bar chart of the category members plus contextual charts. Like every ranked bar chart in the module, it shows twenty bars at a time with a pager under the chart (first, previous, next, last) when the list is longer; the pages share one value axis, and the CSV download and data table hold the whole list. Archive-wide lists are kept whole; per-entity lists (contributors, co-authors, co-subjects) keep the top 100 (`Aggregators::RANKED_LIST_CAP`).

| Overview | Profile key | Distribution Chart | Additional Charts |
|---|---|---|---|
| Genre | `overviewItems.genre` | Top genres (124) | Stacked timeline, types, languages, roles, heatmap, subjects, subject trends |
| Language | `overviewItems.language` | Top languages (28) | Stacked timeline, language timeline, types, roles, heatmap, subjects, subject trends |
| Resource Type | `overviewItems.resourceType` | Top types (16) | Stacked timeline, languages, roles, heatmap, subjects, subject trends |
| Target Audience | `overviewItems.targetAudience` | Top audiences (49) | Stacked timeline, types, languages, subjects |
| Person | `overviewItems.person` | Top persons (1,242) | Stacked timeline, types, languages, roles, heatmap, subjects, subject trends, choropleth |
| Institution | `overviewItems.institution` | Top institutions (552) | Stacked timeline, types, languages, roles, subjects, subject trends, choropleth |
| Group | `overviewItems.group` | Top groups | Stacked timeline, types, languages, roles, heatmap, subjects, subject trends |
| LCSH Subjects | `overviewItems.lcsh` | Top LCSH subjects (418) | Stacked timeline, types, languages, roles, heatmap, subjects, subject trends |
| Tags | `overviewItems.tag` | Top tags (773) | Stacked timeline, types, languages, roles, heatmap, subjects, subject trends |
| Research Project | `overviewItems.project` | Top projects (36) | Stacked timeline, language timeline, gantt, beeswarm, types, languages, roles, heatmap, subjects, subject trends, choropleth |

### Collection Overview & Collection Dashboard

Two collection-wide **site-page blocks** (Admin > Sites > [site] > Pages) over the same corpus, every research item **and cluster publication**. One regeneration writes both of their files: `item-dashboards/collection-dashboard.json`, with everything, and `item-dashboards/collection-overview.json`, cut down to the charts the Collection Overview draws, because the home page loads it.

- **Collection Overview** — a curated, home-page-friendly subset mirroring the [amira dashboard](https://amira.africamultiple.uni-bayreuth.de/) homepage, in this order: **What the collection holds** (every source side by side: research items by research section, publications by type, YouTube videos by playlist, podcast episodes by series) → **Africa Multiple Research Centres (AMRCs) and its partners** (cluster-geography map) → **Research Sections** (projects per section) → **Research Section × University** (research items by section and funding university) → **Items by Year and Type** → **Resource Type × Language** → **Languages** → **Resource Types** → **Subjects & Tags** → **Items by Country**. Uses the `collectionOverview` layout. Here "items" regroups research items, cluster publications (the curated Publications item set), cluster podcasts **and YouTube videos**: each publication, podcast or video is folded in under a single synthetic **Publication** / **Podcast** / **YouTube video** resource type — overriding any type of its own — so the whole bibliography reads as one **Publication** category, the podcast episodes as one **Podcast** category and the channel videos as one **YouTube video** category in *Items by Year and Type*, *Resource Types* **and *Resource Type × Language*** (drill into the Publications block for the per-type breakdown). *Subjects & Tags* spans both controlled LCSH subjects and free tags (both are `dcterms:subject`). The chart subheaders are written by the precompute (`OverviewDashboardGenerator::overviewDescriptions`) and name the sources each chart covers, saying so when a source records nothing for it (publications, videos and podcast episodes have no place of origin, so *Items by Country* counts research items only). The summary stat cards are not drawn here: the DRE theme's home banner shows them. *Resource Type × Language* drops any resource type that never co-occurs with a language, collapses its tall axis on mobile and hides the per-cell counts so the matrix stays legible on a phone.
- **Collection Dashboard** — the full set of collection-wide visualizations (the former "Collection Overview"): stacked timeline, resource-type / language breakdowns, subject trends, co-occurrence chord, sankey, sunburst, geo flows, choropleth, time-aware chord, items-per-project box plot, and more. Uses the full `section` layout.

The Collection Dashboard opens with a grid of **summary stat cards** — Research Items, Projects (with items), People, Organisations, Locations (with the number of countries they span), Languages, Subjects & Tags, Resource Types, Publications, Podcasts, and YouTube videos — each with a [lucide](https://lucide.dev) icon. All counts come from the precompute: **People, Organisations, Languages, Subjects & Tags, Resource Types, Publications, Podcasts and YouTube videos** are the sizes of their authority item sets (Persons, Institutions, Languages, Subjects, Type of Resource, Publications, Podcasts, YouTube videos); **Projects** counts projects that have research items, plus each external partner collection (ILAM, BayGlo) — which the amira dashboard models as a virtual project but which has no template-5 project entity of its own; **Research Items and Locations** reflect what is present in the corpus. Cards with a zero count are dropped.

The Collection Overview-only charts come from the precompute too: **What the collection holds** (`Aggregators::buildContentSources`) is a two-level treemap, also on the Collection Dashboard, that counts each record once under its first group and folds a source's groups past the twelfth into "Other"; **Research Sections** (`Aggregators::buildSectionsBar`) counts projects per `frapo:ResearchGroup`; **Research Section × University** (`Aggregators::buildSectionUniversity`) routes each project's items to its funding university, read from the project's `frapo:isFundedBy` link (UBT / UNILAG / UJKZ / UFBA / Rhodes); and the **AMRCs & partners** map (`Aggregators::clusterPartners`) is **data-driven from Omeka**: every institution that `dcterms:isPartOf` one of the four *African Multiple Partners* category authorities (Africa Multiple Research Centres, Privileged partner, Cooperation partners, Global partner Centres of African Studies) and carries `geo:lat`/`geo:long` coordinates, rendered as colour-coded MapLibre markers with a toggleable legend — the categories, their labels, and the coordinates all come from the authority records and institution items, so curation lives in Omeka (no hard-coded list). A project with no research-section assignment is omitted from the section charts.

The stat cards are a **reusable component**: any dashboard that emits a precomputed `stats` array (`Aggregators::buildStatCards()` on the PHP side, `ns.renderStatCards()` on the front end) gets the same icon grid — see *Recipe C* in [CONTRIBUTING.md](CONTRIBUTING.md). Like every dataset in this module, both blocks refresh on **"Regenerate now"** — run it once after installing this version so the snapshot picks up the stat cards, the new section/cluster charts, and the items-by-country map.

### Project Explorer

A single project selector that retunes a full project dashboard (~12 charts) beneath it — a meta-page over the precomputed per-project dashboards, with no navigation. Added as a **site-page block** (Admin > Sites > [site] > Pages); deep-links via `?project=ID`.

### Compare

Side-by-side comparison of two entities of the **same type** — paired charts, an overlaid A/B **radar** profile, and overlap statistics (shared-item percentage + shared badges). Added as the **Compare (any entity)** site-page block (Admin > Sites > [site] > Pages): an in-page type switcher across **projects, people, institutions, subjects, languages, genres** (opens on projects by default), each with its own paired-chart set + overlap key (e.g. co-occurring subjects when comparing subjects). Loads the matching `{type}-index.json`.

### Compare Genres

A single-purpose variant of Compare: the same paired-chart comparison **locked to genres**, so page authors can offer a genre-vs-genre view without exposing the type switcher. Added as the **Compare Genres** site-page block (Admin > Sites > [site] > Pages); it reuses the generic compare controller and loads `genres-index.json`.

### Discursive Communities — Entity Network

A collection-wide **entity network**: people, organisations, places, subjects and tags that co-occur across the research items, drawn as an explorable force-directed graph with **MapLibre GL** (WebGL). Positions are **precomputed** (ForceAtlas2 in PHP, projected onto a pseudo-Mercator plane), so the client renders ~15k edges with zero layout cost and the network looks identical on every load. Nodes are coloured by entity type and sized by connectivity; an optional toggle re-colours by Louvain co-occurrence cluster. Added as a **site-page block** (Admin > Sites > [site] > Pages), it loads the private snapshot's `communities/entity-graph.json`. Hover a node to isolate its links, scroll to zoom, search or filter by entity type, raise the minimum link weight, and click an entity for its details and page. Organisations are surfaced through their authors' affiliations (`person → dcterms:isPartOf → foaf:Organization`); subjects split into LCSH **Subjects** vs free **Tags**.

> The graph renders on the **MapLibre GL** the module already vendors for its maps — no extra front-end dependency. Node positions are baked by `src/Precompute/ForceLayout.php` (a pure-PHP ForceAtlas2 port of graphology's, projected to pseudo lng/lat). (The earlier ECharts subject-only `discursive.json` pipeline was removed in v2.20.0; its force-graph builder lives on as the Publications/Podcasts network chart.)

### Network Explorer

Collection-wide relationship networks in one tabbed block — **Contributors ↔ Projects** (who contributed items to which project), **Co-authorship** (people who worked on the same items), **People ↔ Institutions** (affiliations), and **Institution collaborations** (organisations connected through shared people) — each with its own summary stats. Added as a **site-page block** (Admin > Sites > [site] > Pages), it loads the private snapshot's `network-explorer.json` (rebuilt by "Regenerate now") and renders through the shared network chart builders. The three ECharts networks are laid out with d3-force before they are drawn, in the frame's proportions, so the whole network opens in view at any size (on a phone the circles are drawn smaller rather than overlapping); a circle's area follows its count against the largest in the network.

### Spatial Exploration

A collection-wide **places map**: every geocoded location the research items reference, drawn as **MapLibre GL** bubbles sized by referencing-item count and split into **two separately coloured, toggleable layers** — places of **origin** (`dcterms:spatial`, brand accent) and **current locations** (`dcterms:provenance`, cluster Hellblau), the same colour language as the per-entity dashboard map; the legend doubles as a show/hide toggle. Added as a **site-page block** (Admin > Sites > [site] > Pages), it loads the private snapshot's `item-dashboards/spatial-exploration.json`. A sidebar entity picker filters the map to a single **project, research section, person, organisation or subject** — the selection is served from a baked entity→places adjacency, so it filters client-side with no extra fetch — a country dropdown (built from the point-in-polygon country index, with per-country zoom bounds) focuses the map, and clicking a bubble opens that location's page. The high-cardinality picker types (people, organisations, subjects) are capped to the top entities by mapped-place count to keep the payload lean.

> Shares the **MapLibre GL** engine through the `spatial` asset plan (mirroring the entity network's `entityGraph` plan, both in `config/asset-plans.json`), so a page carrying this block alongside the Discursive Communities graph and the dashboards loads MapLibre exactly once. Built by `Aggregators\SpatialTrait` + `OverviewDashboardGenerator::generateSpatialExploration()`; rendered by `asset/js/spatial-exploration.js`.

### Publications

A bibliographic analytics view over the cluster **Publications** item set (articles, books, chapters, working papers, …). Added as a **site-page block** (Admin > Sites > [site] > Pages), it loads the private snapshot's `item-dashboards/publications.json` and shows:

- **summary stat cards** — publications, how many are **peer-reviewed** (`bibo:status`), how many carry a **full text** (EPub's open-access PDFs attached as media), publication types, languages, the people credited as **authors or editors** (distinct Person records across `bibo:authorList` + `bibo:editorList`), the distinct **journals** (with the number of **book series** beneath), **publishers** (Organisation links and any name not yet reconciled), and the **countries of publication** (with the number of cities named as places of publication) — the same reusable component as the Collection Overview;
- a **publication-type** breakdown (`dcterms:type`: Article vs. Book vs. Chapter …) and publications per year;
- **where the publications appeared** — one MapLibre map with two layers. Countries are shaded by the number of publications that appeared there: an article counts for its **journal's country of origin** (`dcterms:isPartOf` → a Journal record → its `dcterms:spatial`), a book, chapter or working paper for the country its **place of publication** is part of (`marcrel:pup` → a Location → its `dcterms:isPartOf` country). A publication counts once per country; a journal with two countries counts in both. Countries come from the Location hierarchy, not from the outline a point falls in (at 1:110m Singapore lies inside Malaysia's outline); a country too small for the outlines is drawn as a disc. Over the shading, the places of publication are clustered bubbles sized by publication count. Click a country or a bubble to list its publications. Places the sync couldn't reconcile to a Location item (literal-only values) stay off the map;
- **journals** (the Journal records articles link to through `dcterms:isPartOf`) and **book series** (Series records reached through `dcterms:isPartOf` or `dre:series`), both clickable through to the record's page; **publishers** (`dcterms:publisher` Organisation links, plus names not yet reconciled) and **top authors** (`bibo:authorList`, unifying literal names with linked Person records);
- **funders** (`frapo:isFundedBy` — the DFG, the EXC 2052 grant, partner foundations), clickable through to each funder's page;
- a **collaboration network** — authors and editors who appear together on a publication, with each edge coloured by the relationship (**co-authorship**, **author–editor**, or **co-editorship**) and people matched to a Person record drawn solid (click-through) versus external names muted. Up to 120 people are shown: ranked by PageRank over the whole network, chosen by growing outwards from the top-ranked person through the best-ranked collaborator of someone already shown, and grouped by multi-level Louvain over the people shown. Linked authors that are not Person records (institutes credited as authors) are left out;
- a **keyword** word cloud and **keyword co-occurrence** chord over `dcterms:subject`, plus Languages as a pie;
- an **abstract word cloud** — the most frequent words across the publication abstracts (`bibo:abstract`), lemmatised (see [Word clouds](#word-clouds-lemmatised) below);
- a **full-text word cloud** — the words of the publications whose full text is open on the site (the public `bibo:content` of EPub's open-access PDFs, about a fifth of the publications; the panel says how many). Every publication weighs the same: each spreads a weight of one over its own words, so a long book counts no more than a short article. Bibliographies (from the last references heading in a text's second half) and PDF boilerplate (DOIs, licences, publishers' names, affiliations) are left out, and the tooltip names how many texts use a word. Both publication clouds flag common academic words ("article", "study") for the viewer to show or hide.

Authors/editors matched to Person records and subjects matched to Authority/LCSH records are clickable through to their pages. (The **By Resource Template** chart still appears on person and organisation dashboards, and a person's authored publications surface on their own dashboard.)

### YouTube

Analytics for the cluster **YouTube channel** — the synced **YouTube videos** item set configured as `itemSets.youtube` in `config/amira-profile.json` (`bibo:AudioVisualDocument`). Added as a **site-page block** (Admin > Sites > [site] > Pages), it loads the private snapshot's `item-dashboards/youtube.json` and shows:

- **summary stat cards** — videos, playlists, languages, and the people credited as **speakers** (`marcrel:spk`, manually curated so often empty) — the same reusable component as the Collection Overview;
- **transcript word cloud** — the headline chart, from the videos' transcripts (`bibo:content`), split by language (English, French, German, Portuguese) from each video's `dcterms:language` — routing turns of multilingual videos separately — and with timestamped speaker headers, `Speaker N:` labels and bracketed cues stripped; lemmatised when the [Word clouds](#word-clouds-lemmatised) Action has run, with an in-PHP per-language fallback otherwise — the YouTube counterpart of the Publications and Podcasts clouds;
- **who appears together** — speakers (`marcrel:spk`) featuring on the same video, as the shared community force graph; auto-hidden until speaker credits are curated;
- **videos by playlist** — each video's `dcterms:isPartOf` links to a playlist authority item in `itemSets.youtubePlaylists`, so this ranks the channel's playlists by video count;
- **videos by year** (upload date, `dcterms:date`) and the **language mix** (`dcterms:language`) plus **languages over time**;
- **speakers**, when credited.

YouTube videos carry no `dcterms:type` of their own, so they don't appear in the resource-type pie *here*; instead they fold into the **Collection Overview** under a single synthetic **YouTube video** type (see above). Playlists and speakers are clickable through to their Omeka pages.

### Podcasts

Analytics for the cluster's curated **podcast episodes** — the manually-catalogued **Podcasts** item set configured as `itemSets.podcasts` in `config/amira-profile.json` (`fabio:AudioDocument`). Added as a **site-page block** (Admin > Sites > [site] > Pages), it loads the private snapshot's `item-dashboards/podcasts.json` and shows:

- **summary stat cards** — episodes, series, distinct **speakers** (`marcrel:spk`), total **hours of audio** (with the average length), and the languages — the same reusable component as the Collection Overview;
- **transcript word cloud** — the headline chart, from the episodes' AI-generated transcripts (`bibo:content`), split by language from each episode's `dcterms:language`, with audio cues (`[music]`), timestamped speaker headers, `Speaker N:` labels and numbers stripped. **Lemmatised** when the [Word clouds](#word-clouds-lemmatised) Action has run, with an in-PHP per-language fallback otherwise (with EN/FR/DE/PT stop-word/filler filtering and common English/French inflection folding);
- **speakers & hosts** (`marcrel:spk` / `hst` / `sde`), the **episode-length** distribution (`dcterms:extent`, ISO-8601, bucketed into bands by `Aggregators::buildDurationHistogram`), **episodes by year** (`dcterms:date`), and **episodes by series** (`dcterms:isPartOf`, clickable through to each series);
- **subjects and places** — ranked facets, subject trends, a subject co-occurrence chord, and an items-by-country choropleth using the same linked-value and geocoding rules as the other collection dashboards.

Podcasts carry no `dcterms:type` of their own, so (like YouTube videos) they don't appear in the resource-type pie *here*; instead they fold into the **Collection Overview** under a single synthetic **Podcast** type (see above). Speakers and series are clickable through to their Omeka pages.

### Word clouds (lemmatised)

The text word clouds (Podcasts transcripts, Publications abstracts and full texts, YouTube captions) are **lemmatised** so word forms collapse to their base (knowledge/knowledges, study/studies). Proper lemmatisation needs spaCy, which PHP can't do, so it runs as a small **CI step** rather than in-Omeka:

- `tools/wordclouds/build_wordclouds.py` reads each corpus's text from the **public REST API** (no VPN/auth), lemmatises it with spaCy (EN / FR / DE / PT models; content-word POS only, plus per-language + domain stop-words), and writes per-corpus, per-language frequencies to guarded `data/wordclouds/<corpus>.php` inputs.
- The **Build word clouds** GitHub Action (`.github/workflows/wordclouds.yml`, **manual** `workflow_dispatch`) runs the script and commits the regenerated inputs. It refuses to run unless the site's installed profile is the repository's (`/dre-data/source.json`), so a new corpus can be built only once the release that adds it is deployed.
- These are committed **static inputs** — like `geo/countries.geojson`, *not* the git-ignored generated dashboards. The precompute reads them via `MediaDashboardGenerator::wordCloudInput()` and folds the combined (`all`) frequencies into the dashboard; when a file is absent it **falls back** to the in-PHP tokeniser, so the clouds always render — just unlemmatised until the Action has run.
- **Reusable:** add a corpus under `wordcloudCorpora` in `config/amira-profile.json` (item-set key + text property, and `"weighting": "document"` for full texts, which weighs every record the same). The Python builder and PHP precompute share that profile, and the per-language buckets feed the word cloud's **language toggle** (shipped in v2.16.0).

### Semantic Map & Similar Items

The **Semantic Map** site-page block (Admin > Sites > [site] > Pages) places public podcasts, YouTube videos, publications, projects, research sections, and research items in one multilingual semantic space, embedded with Google's open-weights EmbeddingGemma 2 model. Its UMAP scatter can be coloured by resource type or semantic cluster, searched by title, zoomed, and embedded like the other site blocks. Low-signal records remain visible as faint context but do not produce recommendations.

The **Similar Items** resource-page block (Admin > Sites > [site] > Theme > Configure resource pages) adds up to six cross-type neighbours to an item page and stays hidden when no reliable recommendation exists. Both components read revision-validated semantic inputs through the current private snapshot; guarded inputs are `semantic-inputs-*` GitHub releases that the module downloads, rebuilt every night when the site changed; the full 768-dimensional float32 vectors are kept out of Git and published as a versioned GitHub Release for downstream search systems. See [Semantic embeddings](docs/SEMANTIC_EMBEDDINGS.md) for the shared card, schema, refresh, and compatibility contract.

### What's New

A recent-additions feed with a **3 / 6 / 12-month** window selector and a "most active projects" bar. Added as a **site-page block** (Admin > Sites > [site] > Pages), it loads the private snapshot's `item-dashboards/whats-new.json`. It lists research items, projects, publications, podcasts, YouTube videos and Cluster Chronicles, never the people, places, subjects or journals a sync creates alongside them. "Now" is the latest creation date among those records, so it stays meaningful regardless of when the data was imported, and each window counts back by calendar month.

### Featured Collections

A curated landing grid of **collection cards** (cover mosaic, title, description, partner credit and an item/photo count), added as a **site-page block** (Admin > Sites > [site] > Pages). The collections come from the module registry (`src/FeaturedCollections/Registry.php`, its entries in `config/amira-profile.json`) — add an entry and it appears here; the only per-block setting is an optional heading. Counts and cover thumbnails come from the current protected snapshot, and most cards link to an in-module **Photo Browsing** detail page.

An entry draws on a **research project** (`projectKey`, which `projects` maps to the project item's `dre:id`, such as `UFB_AfroDigital`) or, for a collection that belongs to no project, an **item set** (`itemSetKey`: ILAM). A project's records are the items that name it in `dcterms:isPartOf` together with those of its collection sets, so a card keeps its records if the set is made private, and the profile pins no Omeka id for it.

Two kinds of card are special:

- **Sub-collections** — one project or item set split into several cards, either by `dcterms:identifier` prefix (the three Museu Afro-Digital sub-collections belong to one project) or grouped into journal issues by DOI (ILAM).
- **Link-out cards** — a collection with no in-module gallery. The **DECCA** and **Jambo** record-label catalogues are image-less **Audio** recordings credited as the *producer* (`marcrel:prn`) of records of the "Beyond the Digital Return" project, so they are not collections of their own. Their cards show a producer-filtered count and link straight to the matching Omeka listing (the entry's `externalUrl`); set the entry's `thumbnail` to give the card a cover.

### Africa Re:Membered

In **Sites → Pages**, edit a page on the configured public site and add **Africa Re:Membered**. All four components start selected. Keep any combination or add several blocks with independent settings. Clear all four to hide the block.

* **Resonance atlas** opens in Flight, Relief, Year or Flat. Pick a featured collection or override it with a public item set. An optional opening item ID must belong to the result, otherwise the first available record opens. Use **Route** beside a search result to travel between reachable records. A reverse step follows a neighbour list backwards. Similarity indicates a connection between texts, without implying historical influence.
* **Musical instrument** explores Chapinga’s playing through Gerhard Kubik’s account, with synthesised tones and linked readings. **Listening desk** compares published ILAM word counts by decade. **Guided narratives** follow Mestre Nô’s archive and related research. These three retain their original sources whatever the atlas selection. Direct links into the atlas appear only for matching ILAM records.

Featured collections use the current public gallery and its sub-collection filter. Public item sets use site membership, including items without images. A collection-specific projection in `config/fulltext-maps/<slug>.json` (or `<set ID>.json`) uses the full-text export format and its minimum of 20 visible records. Otherwise the block uses the published semantic map and ranked neighbours, keeping only records in the selection and excluding low-signal entries. Metadata maps need at least two placed records. Dates come from gallery records. The year view is hidden when dates cannot distinguish records. Isolated records remain searchable.

Publish the usual DRE snapshot with the relevant gallery and embedding data. No new snapshot schema or external Three.js service is needed. A missing map leaves the other components available. The archive images use current public gallery derivatives. The offline prototypes under `tools/` are excluded from releases.

### Photo Browsing

Image-first browsing for an image-heavy collection, as a **site-page block** (Admin > Sites > [site] > Pages). Pick a featured collection, a research project (its records from all of its collections) or an item set in the block settings, in that order of precedence; the page renders their image-bearing items into three browsers sharing one keyboard-navigable **lightbox** (← / → / Esc, with a metadata sidebar and an item deep-link):

- **Grid** — a responsive masonry of lazy-loaded thumbnails;
- **Map** — a clustered MapLibre map of the geolocated photos, loaded on demand so the default Grid view ships zero map weight. Coordinates are resolved by following each photo's `dcterms:spatial` link to a Location item (`geo:lat` / `geo:long`) — the photos themselves rarely carry coordinates;
- **Timeline** — a chronological grid that fills the row width, with a year tick above the first cover of each year (a single-year collection shows one year header instead of repeating it). For a journal-issue collection (ILAM) the units are **issues** placed by year, each opening its table of contents; otherwise they are the photos, each opening the lightbox.

The gallery is **precomputed** per item set, per research project and per featured collection (like every other dataset — see [Pre-computing Data](#pre-computing-data)), and only for those with at least one image-bearing item. Until the next "Regenerate" a newly added block renders nothing: a live API fallback would depend on the viewer's permissions. The Timeline tab appears when the set has dated items and the Map tab when it has coordinates (Map is off for journal-issue collections); the default tab is configurable.

### Item Set Dashboard

Inline dashboard for item set pages with server-side aggregation. Every public item set with public records gets one — authority sets, Publications, YouTube, the featured collections — except a research project's own collections: their pages redirect to the project item, whose Visualisations block shows the project dashboard instead (see [Research projects](#visualizations-dashboard-item-pages)).

#### Chart Features

- **Toolbox**: Save-as-image (2x resolution) and restore on all ECharts charts
- **Word count slider**: Adjust the number of words displayed in the word cloud (5 to max)
- **DataZoom**: Interactive slider on timeline charts with >15 data points
- **ARIA**: Screen reader descriptions on all charts; global decal pattern toggle for accessibility (excluded on wordcloud, chord, heatmap, and sankey where patterns are not meaningful)
- **Cooperative gestures**: Main maps require Ctrl+scroll to zoom (prevents scroll hijacking); in fullscreen a plain scroll zooms
- **Fullscreen**: every visualization has one fullscreen button, and what expands is the smallest surface holding the picture *and* its controls. A dashboard chart expands its panel (last button in the chart toolbar), so a word cloud's slider and languages, a map's legend and the data table come along; the single-view blocks (Spatial Exploration, Semantic Map, Network Explorer, Compare, Project Explorer, What's New) expand as a whole, next to *Embed this*, so their picker, tabs, selectors and search stay in reach. Escape leaves the innermost surface first, and the page keeps its place underneath
- **Globe projection**: Main maps default to globe view with a toggle control
- **Scale control**: Metric scale bar on all maps

## Embedding visualizations

Every site-page visualization block can be embedded on another website via an `<iframe>`. The embed renders on a bare, chrome-less page that still **follows the active theme** — it loads the site theme's stylesheet, so the design tokens, self-hosted fonts, and light/dark mode all carry over and an embed reads as a native DRE panel rather than a generic chart.

Each site exposes a **snippet gallery** at `/s/<site-slug>/dre-embed` (also linked from **Admin → DRE Visualizations**): it lists every embeddable block with a live preview and a copy-paste iframe + auto-resize snippet.

- **Whole block** — `/s/<site-slug>/dre-embed/<block>`, e.g. `…/dre-embed/publications`. Renders the exact on-page block.
- **Single chart** (dashboard blocks only) — `/s/<site-slug>/dre-embed/<block>/<chart>`, e.g. `…/dre-embed/publications/coAuthorNetwork`. Renders one chart full-bleed, without the dashboard header/accordion. The gallery lists each dashboard's available charts, enumerated live from the layout definitions and filtered to the charts that actually carry data.

You can also grab the code **without leaving the page**: every embeddable visualization on the live site carries a small **copy-embed-code** button — one per chart in the dashboards' toolbars (after *Save as image* and *Download data*, before *Fullscreen*), and one per block on the single-view maps/networks — that copies the matching snippet to the clipboard. It reuses the chart toolbar styling, follows light/dark, and never appears inside an embed itself.

Embeddable blocks: **Collection Overview**, **Collection Dashboard**, **Publications**, **YouTube**, **Podcasts** (these five also support single-chart embeds), **Discursive Communities**, **Spatial Exploration**, **Network Explorer**, **Compare (any entity)**, **Compare Genres**, **Project Explorer**, **What's New**.

The iframe auto-resizes to its content (the snippet pairs each frame with a tiny `postMessage` listener). Two optional query params:

- `?theme=dark` — switch to dark mode. Embeds render **light by default** (an iframe can't read its host page's colour scheme, so light is the safe match for most pages); the embedder opts into dark explicitly.
- `?primary=RRGGBB` — override the brand seed; the theme re-tints every accent, hover, and focus colour from it.

Every embed shows a small **source** link back to the site, and the endpoint sends `Content-Security-Policy: frame-ancestors *` in place of the site-wide `X-Frame-Options: SAMEORIGIN` (set in `Listener\EmbedFraming`) so it can be framed on any origin. If a reverse proxy forces `X-Frame-Options` with `always`, that header must also be relaxed for the `/dre-embed` path there — PHP can't drop a proxy-added header.

> The endpoint is public (it is served into third-party pages), reuses each block's existing precomputed JSON over same-origin fetches, and adds no build step. Single-chart embeds work by pinning the dashboard orchestrator to one chart key via `data-chart-only` (see `asset/js/dashboard.js`), wired up in `src/Controller/Site/EmbedController.php` and `view/dre-visualizations/layout/embed.phtml` + `view/dre-visualizations/embed/*.phtml`.

## Installation

Download via Omeka S CLI:

```bash
docker compose exec php omeka-s-cli module:download --base-path /var/www/html https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/releases/latest/download/DreVisualizations.zip
```

Then activate in **Admin > Modules**.

> **Module folder name.** Omeka loads this module from a directory named `DreVisualizations`, matching the PHP namespace. Official release archives already contain that top-level directory. For development installs, clone the `DRE-Visualizations` repository explicitly into it: `git clone https://github.com/AM-Digital-Research-Environment/DRE-Visualizations.git modules/DreVisualizations`.

### Configure Resource Pages

The **Visualisations** block is placed on item pages for you:

- A site that never saved its resource pages (**Admin > Sites > [site] > Theme > Configure resource pages**) shows it by default: the module registers it as a default item-page block, which Omeka appends to the theme's own defaults.
- Once a site has saved that screen, Omeka shows only the blocks saved there and ignores every default. Installing the module, and upgrading to 2.38.0, therefore add the block to each such site's saved item page: in the main region, right after the last block that shows the record itself (*Media embeds*, *Values*, *Item sets*, *Media list*, Mirador, *Media render*), or before *Linked resources* when there is none. Nothing else is removed or reordered, and a site where the block already sits in any item-page region is left alone.
- **Admin → DRE Visualizations** lists, per site, whether item pages show the block, and **Add the Visualisations block to item pages** runs the same repair again — for instance after the block was removed by mistake. It changes only the sites you may edit. Later upgrades do not put back a block an administrator removed.

The other blocks stay opt-in. In **Configure resource pages**:

- **Item page**: add "Knowledge Graph" (and, if wanted, "Similar Items" and "Sibling Items Sparkline")
- **Item set page**: add "Item Set Dashboard" (optional)

Omeka configures resource pages per resource type, not per resource template, so every item — research projects, sections, people, institutions, places, subjects, journals and series — shares the item page's blocks; the Visualisations block stays hidden on any record without a dashboard.

## Pre-computing Data

Visualizations load from the current private snapshot through a checked Omeka endpoint. See [Administration](docs/ADMINISTRATION.md) for the 2.29 storage migration and regeneration steps. Dashboard snapshots
regenerate inside Omeka with no Python at runtime, shell access, or extra database
credentials. The optional lemmatised word-cloud inputs are refreshed separately by
the repository's Python-based GitHub Action.

**Admin → Modules → DRE Visualizations → "Regenerate now"** dispatches an Omeka background job (`src/Precompute/`, pure PHP) that rebuilds, straight from the Omeka database via Omeka's own connection:

- per-entity & category **dashboards** + the **collection overview**
- the **Discursive Communities** graph
- the **Spatial Exploration** places map (`spatial-exploration.json`)
- the **Publications** analytics (`publications.json`)
- the **Photo Browsing** galleries (one JSON per image-bearing item set, research project and featured collection)
- the per-item **knowledge graphs** + item location maps

Watch progress and any errors at **Admin → Jobs → the job's log**. After an edit, deletion or import, the published snapshot stays online and the same job runs by itself once edits have been quiet for five minutes; making something private hides the visualisations until it has run. "Regenerate now" is for when you want the update straight away.

> Knowledge graphs require a current published snapshot. There is no live API fallback after withdrawal.

> Upgrading to 2.22: the new graph renderer works against existing precomputed files, so it needs no regeneration. The **cross edges** between an item's neighbours, and the raised node caps, are produced by the precompute — click "Regenerate now" to get them.

### Updating the module

To pull a new module **release** into the container:

```bash
docker compose exec php omeka-s-cli module:download --base-path /var/www/html --force https://github.com/AM-Digital-Research-Environment/DRE-Visualizations/releases/latest/download/DreVisualizations.zip
docker compose restart php
```

Then click **"Regenerate now"** to rebuild the precomputed data.

## Architecture

<!-- BEGIN GENERATED TREE (npm run build:tree) -->

```
DreVisualizations/
├── .github/
│   ├── workflows/                                   # 6 files — CI, release, embeddings, word clouds and the watches
│   ├── dependabot.yml
│   └── social-preview.png
├── asset/
│   ├── css/
│   │   ├── dre-tokens-fallback.min.css
│   │   ├── dre-visualizations.css                   # Hand-written styles over the DRE theme tokens (--rv-* aliases)
│   │   ├── dre-visualizations.min.css               # GENERATED by npm run build: what Omeka serves
│   │   ├── dre-visualizations.min.css.map
│   │   ├── remembered.css                           # The Africa Re:Membered block's own styles, linked by its plan alone
│   │   ├── remembered.min.css                       # GENERATED: its minified copy, what Omeka serves (+ .map)
│   │   └── remembered.min.css.map
│   ├── data/
│   │   ├── fulltext/
│   │   │   └── international-library-of-african-music-ilam-words.json
│   │   └── geo/
│   │       └── countries.geojson                    # Natural Earth 110m boundaries (choropleth) — committed INPUT
│   ├── fonts/                                       # 8 files — self-hosted MapLibre glyph ranges
│   ├── js/
│   │   ├── core/                                    # 16 files — the dashboard-core sources, in scripts/lib/frontend-sources.mjs order
│   │   ├── dashboard-charts-affiliation-map.js      # Geocoded affiliation markers
│   │   ├── dashboard-charts-bar.js                  # Horizontal bar chart, paged 20 bars at a time
│   │   ├── dashboard-charts-beeswarm.js             # Beeswarm scatter (projects by year)
│   │   ├── dashboard-charts-boxplot.js              # Box plot (items-per-project spread)
│   │   ├── dashboard-charts-chord.js                # Chord diagram (co-occurrence)
│   │   ├── dashboard-charts-choropleth.js           # Country choropleth (MapLibre fill)
│   │   ├── dashboard-charts-cluster-map.js          # AMRCs & partners map (category legend)
│   │   ├── dashboard-charts-coauthor-map.js         # Map of the co-authors’ institutions (Publications)
│   │   ├── dashboard-charts-communities.js          # Community force graph (co-author / speaker networks)
│   │   ├── dashboard-charts-contributor-network.js  # Contributor + affiliation networks
│   │   ├── dashboard-charts-gantt.js                # Gantt chart (project timelines)
│   │   ├── dashboard-charts-heatmap.js              # Heatmap (type × language)
│   │   ├── dashboard-charts-histogram.js            # Histogram (episode-length bands)
│   │   ├── dashboard-charts-map.js                  # Geographic origins map, mini map
│   │   ├── dashboard-charts-pie.js                  # Pie/donut chart
│   │   ├── dashboard-charts-radar.js                # Entity breadth-profile radar
│   │   ├── dashboard-charts-sankey.js               # Sankey flow diagram
│   │   ├── dashboard-charts-semantic.js             # By-similarity scatter panels
│   │   ├── dashboard-charts-stacked-area.js         # Subject trends, language timeline
│   │   ├── dashboard-charts-stacked-timeline.js     # Stacked bar by year and type
│   │   ├── dashboard-charts-sunburst.js             # Sunburst hierarchy
│   │   ├── dashboard-charts-time-chord.js           # Subject co-occurrence with a year slider
│   │   ├── dashboard-charts-timeline.js             # Timeline (bar by year)
│   │   ├── dashboard-charts-treemap.js              # Hierarchical treemap
│   │   ├── dashboard-charts-wordcloud.js            # Word cloud with slider
│   │   ├── dashboard-charts.bundle.js               # GENERATED: the chart builders, concatenated
│   │   ├── dashboard-charts.bundle.min.js           # GENERATED: its minified copy, what Omeka serves (+ .map)
│   │   ├── dashboard-charts.bundle.min.js.map
│   │   ├── dashboard-collab-network.js              # Institution collaboration network
│   │   ├── dashboard-compare.js                     # Compare controller (any entity type)
│   │   ├── dashboard-compare.min.js
│   │   ├── dashboard-compare.min.js.map
│   │   ├── dashboard-core.js                        # GENERATED from core/: THEME, COLORS, helpers (window.RV)
│   │   ├── dashboard-core.min.js                    # GENERATED: its minified copy, what Omeka serves (+ .map)
│   │   ├── dashboard-core.min.js.map
│   │   ├── dashboard-explorer.js                    # Project Explorer controller
│   │   ├── dashboard-explorer.min.js
│   │   ├── dashboard-explorer.min.js.map
│   │   ├── dashboard-layouts.js                     # Per-resource-type layout configs
│   │   ├── dashboard-network-explorer.js            # Network Explorer controller (tabbed graphs)
│   │   ├── dashboard-network-explorer.min.js
│   │   ├── dashboard-network-explorer.min.js.map
│   │   ├── dashboard-registry.js                    # CHART_MAP, labels, descriptions
│   │   ├── dashboard-stat-cards.js                  # Summary stat cards; renders any dashboard's `stats`
│   │   ├── dashboard-whats-new.js                   # What's New controller (window selector)
│   │   ├── dashboard-whats-new.min.js
│   │   ├── dashboard-whats-new.min.js.map
│   │   ├── dashboard.js                             # Orchestrator: render + async/inline init
│   │   ├── dashboard.min.js
│   │   ├── dashboard.min.js.map
│   │   ├── embed-gallery.js
│   │   ├── embed-gallery.min.js
│   │   ├── embed-gallery.min.js.map
│   │   ├── embed-height.js
│   │   ├── embed-height.min.js
│   │   ├── embed-height.min.js.map
│   │   ├── entity-graph-ui.js                       # Entity Network chrome: keyboard walker, text alternative, filters
│   │   ├── entity-graph-ui.min.js
│   │   ├── entity-graph-ui.min.js.map
│   │   ├── entity-graph.js                          # Entity Network: MapLibre renderer + controller
│   │   ├── entity-graph.min.js
│   │   ├── entity-graph.min.js.map
│   │   ├── graph-canvas.js                          # Reusable: view transform, canvas painter, hit tests
│   │   ├── graph-canvas.min.js
│   │   ├── graph-canvas.min.js.map
│   │   ├── graph-chrome.js                          # Reusable: graph toolbar, legend, fullscreen
│   │   ├── graph-chrome.min.js
│   │   ├── graph-chrome.min.js.map
│   │   ├── graph-force.js                           # Reusable: d3-force simulation (a worker from 120 nodes) + pointer/keyboard interaction
│   │   ├── graph-force.min.js
│   │   ├── graph-force.min.js.map
│   │   ├── item-location-map.js                     # MapLibre origin / current-location panel
│   │   ├── item-location-map.min.js
│   │   ├── item-location-map.min.js.map
│   │   ├── item-set-content-extras.js               # Photo Browsing: the Words and Places views of a full-text export
│   │   ├── item-set-content-extras.min.js
│   │   ├── item-set-content-extras.min.js.map
│   │   ├── item-set-content-map.js                  # Photo Browsing: the "By content" full-text map
│   │   ├── item-set-content-map.min.js
│   │   ├── item-set-content-map.min.js.map
│   │   ├── item-set-photo-views.js                  # Photo Browsing: masonry / map / timeline + lightbox
│   │   ├── item-set-photo-views.min.js
│   │   ├── item-set-photo-views.min.js.map
│   │   ├── knowledge-graph-data.js                  # Protected payload load + IDF filters (pure data)
│   │   ├── knowledge-graph-data.min.js
│   │   ├── knowledge-graph-data.min.js.map
│   │   ├── knowledge-graph-ui.js                    # Toolbar, filter panel, legend, text alternative
│   │   ├── knowledge-graph-ui.min.js
│   │   ├── knowledge-graph-ui.min.js.map
│   │   ├── knowledge-graph.js                       # Knowledge Graph controller
│   │   ├── knowledge-graph.min.js
│   │   ├── knowledge-graph.min.js.map
│   │   ├── point-map-controls.js
│   │   ├── point-map-controls.min.js
│   │   ├── point-map-controls.min.js.map
│   │   ├── point-map.js
│   │   ├── point-map.min.js
│   │   ├── point-map.min.js.map
│   │   ├── remembered-atlas.js
│   │   ├── remembered-atlas.min.js
│   │   ├── remembered-atlas.min.js.map
│   │   ├── remembered-bow.js
│   │   ├── remembered-bow.min.js
│   │   ├── remembered-bow.min.js.map
│   │   ├── remembered-flight.js
│   │   ├── remembered-flight.min.js
│   │   ├── remembered-flight.min.js.map
│   │   ├── remembered-paths.js
│   │   ├── remembered-paths.min.js
│   │   ├── remembered-paths.min.js.map
│   │   ├── remembered-readings.js
│   │   ├── remembered-readings.min.js
│   │   ├── remembered-readings.min.js.map
│   │   ├── remembered-scene.js
│   │   ├── remembered-scene.min.js
│   │   ├── remembered-scene.min.js.map
│   │   ├── remembered-score.js
│   │   ├── remembered-score.min.js
│   │   ├── remembered-score.min.js.map
│   │   ├── remembered.js
│   │   ├── remembered.min.js
│   │   ├── remembered.min.js.map
│   │   ├── semantic-map.js                          # Semantic Map controller
│   │   ├── semantic-map.min.js
│   │   ├── semantic-map.min.js.map
│   │   ├── semantic-similar.js                      # Similar Items block
│   │   ├── semantic-similar.min.js
│   │   ├── semantic-similar.min.js.map
│   │   ├── sibling-sparkline.js                     # Sibling-items sparkline
│   │   ├── sibling-sparkline.min.js
│   │   ├── sibling-sparkline.min.js.map
│   │   ├── spatial-exploration.js                   # Spatial Exploration: places map controller
│   │   ├── spatial-exploration.min.js
│   │   └── spatial-exploration.min.js.map
│   ├── vendor/                                      # 15 files — third-party builds, pinned by versions.json (THIRD_PARTY_NOTICES), and the Three.js bundle npm run build makes
│   └── bow-still.png
├── config/
│   ├── fulltext-maps/                               # 1 file — Full-text maps by collection slug, exported by tools/fulltext (ids and coordinates only)
│   ├── amira-profile.json                           # Templates, item sets and authorities the precompute reads
│   ├── asset-plans.json
│   ├── client-strings.json                          # GENERATED by npm run build: every browser interface string and snapshot text
│   ├── dashboard-layouts.json                       # GENERATED by npm run build: each layout's chart keys
│   ├── module.config.php                            # Block layouts, routes, controllers, helpers
│   └── module.ini                                   # Module metadata; the version drives the asset ?v= cache-bust
├── data/
│   └── wordclouds/                                  # 4 files — lemmatised frequencies from the Build word clouds Action — committed INPUT
├── docs/                                            # 7 files — administration, architecture, releasing, roadmap, security, embeddings
├── language/
│   ├── fr.mo                                        # GENERATED by npm run build:mo: what Omeka loads
│   ├── fr.po                                        # French translation; its terms are DRE-theme docs/GLOSSARY-FR.md
│   └── template.pot
├── reports/
│   └── amira-visualization-porting-report.md
├── scripts/
│   ├── lib/                                         # 9 files — shared by the build and the checks; token rules vendored from DRE-theme
│   ├── benchmark-precompute.php
│   ├── build-frontend-bundles.mjs                   # npm run build: bundles, minified copies, layouts, strings
│   ├── build-mo.mjs
│   ├── build-tree.mjs                               # Writes this tree (npm run build:tree)
│   ├── changelog-section.mjs
│   ├── check-accessibility-contracts.mjs
│   ├── check-css-dead.mjs                           # Fails on a class the stylesheet styles and nothing builds
│   ├── check-design-tokens.mjs
│   ├── check-html-safety.mjs
│   ├── check-js-syntax.mjs
│   ├── check-lighthouse.mjs
│   ├── check-module-contract.php
│   ├── check-release-archive.mjs
│   ├── check-release-metadata.mjs
│   ├── check-vendor.mjs                             # asset/vendor against versions.json, npm latest and the tarballs
│   ├── design-token-allowlist.txt
│   ├── extract-translations.mjs
│   ├── phpstan.mjs
│   ├── sync-version.mjs                             # The npm version hook: module.ini, CITATION.cff, CHANGELOG
│   ├── test-php-docker.mjs
│   ├── test-php.php
│   └── vendor-maplibre.mjs
├── src/
│   ├── Controller/
│   │   ├── Admin/
│   │   │   ├── MaintenanceController.php
│   │   │   └── MaintenanceControllerFactory.php
│   │   └── Site/
│   │       ├── BasemapController.php
│   │       ├── CanonicalSiteControllerFactory.php
│   │       ├── DataController.php                   # Streams the published snapshot; fails closed
│   │       └── EmbedController.php                  # Public iframe-embed endpoint (gallery + block/chart)
│   ├── FeaturedCollections/
│   │   ├── ContentMap.php                           # A collection's committed full-text map, restricted to the public gallery
│   │   ├── Registry.php
│   │   └── ResonanceAtlas.php
│   ├── Form/
│   │   ├── ConfigForm.php
│   │   ├── ConfigValues.php
│   │   └── MaintenanceForm.php
│   ├── Job/
│   │   └── PrecomputeDashboards.php                 # The "Regenerate now" background job
│   ├── Listener/
│   │   ├── EmbedFraming.php
│   │   ├── SnapshotInvalidation.php
│   │   └── VisibilityState.php
│   ├── Precompute/
│   │   ├── Aggregators/
│   │   │   ├── BasicChartsTrait.php                 # aggregateItems, heatmap, roles, templates
│   │   │   ├── EntityGraphTrait.php                 # global multi-entity co-occurrence graph (MapLibre block)
│   │   │   ├── GeoChartsTrait.php                   # choropleth, geo-flows, country index, publication countries
│   │   │   ├── HierarchyChartsTrait.php             # sunburst, treemap
│   │   │   ├── MediaChartsTrait.php                 # episode-length histogram, transcript word cloud
│   │   │   ├── NetworkChartsTrait.php               # chord, sankey, contributor/affiliation/collab/co-author networks
│   │   │   ├── OverviewChartsTrait.php              # radar, stat cards, sections/section×university, cluster map
│   │   │   ├── PublicationChartsTrait.php           # journals/series/publishers/funders, top authors, stat-card counts
│   │   │   ├── SpatialTrait.php                     # the place index behind Spatial Exploration
│   │   │   ├── SupportTrait.php                     # sort/lookup + PageRank/Louvain primitives
│   │   │   └── TemporalChartsTrait.php              # timelines, trends, boxplot, time-chord, what's-new
│   │   ├── Aggregators.php                          # Facade: composes the trait builders + shared constants (unit-tested)
│   │   ├── AmiraProfile.php
│   │   ├── CollectionGalleryGenerator.php
│   │   ├── CorpusSnapshot.php                       # Validates and freezes the generator input
│   │   ├── DashboardGenerator.php
│   │   ├── DashboardLayouts.php
│   │   ├── DataLoader.php                           # Public, site-scoped rows via Omeka\Connection
│   │   ├── DataSelection.php
│   │   ├── EmbeddingInputs.php                      # Downloads the semantic-inputs releases into the store
│   │   ├── EmbeddingWorkflow.php
│   │   ├── EntityDashboardGenerator.php
│   │   ├── ForceLayout.php                          # Pure-PHP ForceAtlas2: bakes entity-network positions
│   │   ├── GenerationCancelled.php
│   │   ├── GeneratorPaths.php
│   │   ├── ItemContexts.php
│   │   ├── ItemSetDashboardGenerator.php
│   │   ├── JsonArtifactWriter.php                   # Consistent, temp-file-backed JSON artifact writes
│   │   ├── KnowledgeGraphGenerator.php
│   │   ├── KnowledgeGraphs.php                      # Per-item knowledge-graph builder (IDF-ranked)
│   │   ├── LegacyPublicOutputs.php
│   │   ├── MediaDashboardGenerator.php
│   │   ├── OverviewDashboardGenerator.php
│   │   ├── ProjectCollections.php                   # A research project's item sets (isPartOf, then dre:id)
│   │   ├── PublicationBusy.php
│   │   ├── PublicCorpus.php                         # Deduplicated statements, consistent relationship indexes
│   │   ├── PublishedSnapshot.php
│   │   ├── RepulsionTree.php                        # Barnes–Hut tree for ForceAtlas2 repulsion
│   │   ├── Roles.php
│   │   ├── Runner.php                               # Loads once, then runs every generator
│   │   ├── SafeFilesystem.php
│   │   ├── ScopedInput.php
│   │   ├── SemanticCarry.php                        # Keeps the semantic map online after a privatising write
│   │   ├── Sentence.php                             # Chart descriptions composed from data, kept in translatable parts
│   │   ├── SnapshotPublisher.php                    # Locked, validated, atomic publication
│   │   ├── SnapshotStore.php                        # The private store outside the document root
│   │   ├── SourceChanged.php
│   │   └── Terms.php
│   ├── Service/
│   │   ├── AutomaticRefresh.php
│   │   ├── CanonicalSite.php                        # The canonical site, and the translations its snapshot is served on
│   │   └── CanonicalSiteFactory.php
│   ├── Site/
│   │   ├── BlockLayout/                             # 17 files — site-page block layouts
│   │   ├── ResourcePageBlockLayout/                 # 6 files — item and item-set page blocks
│   │   ├── AssetPlans.php
│   │   ├── BasemapStyle.php
│   │   ├── BlockRegistry.php
│   │   ├── PublishedData.php
│   │   └── ResourcePagePlacement.php                # Adds the visualizations block to saved item-page configurations
│   └── View/
│       └── Helper/
│           ├── DashboardAssets.php                  # The script chains every block loads
│           ├── FileUrl.php
│           ├── FileUrlFactory.php
│           ├── ProjectExplorerUrl.php
│           ├── ProjectExplorerUrlFactory.php
│           ├── ServesSite.php
│           └── ServesSiteFactory.php
├── tests/                                           # 295 files — PHP harnesses, the Omeka-core and golden suites, node and Playwright tests
├── tools/
│   ├── embeddings/                                  # 6 files — the Build semantic embeddings Action (EmbeddingGemma 2)
│   ├── fulltext/                                    # 9 files — full-text map of the ILAM journal: offline build and public export (not shipped)
│   ├── prototypes/
│   │   └── africa-remembered/
│   │       ├── atlas-data.js
│   │       ├── atlas-flight.js
│   │       ├── atlas-scene.js
│   │       ├── atlas.css
│   │       ├── atlas.js
│   │       ├── bow-still.png
│   │       ├── bow-three.min.js
│   │       ├── bow.css
│   │       ├── bow.js
│   │       ├── exhibit.css
│   │       ├── exhibit.js
│   │       ├── index.html
│   │       ├── letter.webp
│   │       ├── list.webp
│   │       ├── mestre-no.webp
│   │       ├── pathways.js
│   │       └── score.js
│   ├── wordclouds/
│   │   ├── tests/
│   │   │   └── test_wordclouds.py
│   │   ├── build_wordclouds.py
│   │   └── requirements.txt
│   └── scoped_source.py
├── view/
│   ├── common/
│   │   ├── block-layout/                            # 22 files — one template per site-page block, plus the shared partials
│   │   └── resource-page-block-layout/              # 6 files — one template per resource-page block
│   └── dre-visualizations/
│       ├── admin/
│       │   └── maintenance/
│       │       └── index.phtml
│       ├── embed/
│       │   ├── block.phtml                          # Whole-block or single-chart embed body
│       │   ├── index.phtml                          # Per-site embed snippet gallery
│       │   └── not-found.phtml                      # Bare 404 inside the frame
│       ├── layout/
│       │   └── embed.phtml                          # Bare, theme-following layout for iframes
│       └── config-form.phtml
├── .stylelintrc.json
├── AGENTS.md                                        # Instructions for coding agents (CLAUDE.md imports it)
├── CHANGELOG.md                                     # Version history (Keep a Changelog)
├── CITATION.cff
├── CLAUDE.md
├── CONTRIBUTING.md                                  # How to add a visualization (recipes + guardrails)
├── eslint.config.mjs
├── LICENSE
├── Module.php                                       # Wiring only: lifecycle hooks, configuration, ACL, listeners
├── package-lock.json
├── package.json
├── phpstan-baseline.neon
├── phpstan.neon.dist
├── playwright.config.mjs
├── README.md
├── SECURITY.md
└── THIRD_PARTY_NOTICES                              # Vendored libraries and their licences
```

<!-- END GENERATED TREE -->

What each surface loads is data: `config/asset-plans.json` names, per plan, the
stylesheets, the library URLs handed to the core and the scripts in load order, and
`src/View/Helper/DashboardAssets.php` (`$this->dashboardAssets(['plan' => $plan])`)
turns a plan into head tags. Each block's plan, label, template and embed settings
live in one row of `src/Site/BlockRegistry.php`. Registering a new chart means
adding its builder file to the manifest's `chartSources` once and running
`npm run build`. Omeka loads the generated, minified
`dashboard-charts.bundle.min.js`, reducing the modular builder chain to one request;
`npm run check` rejects a stale bundle.

The **in-Omeka regeneration** (the admin "Regenerate" button) is a self-contained PHP
port of the precompute under `src/Precompute/` (`DataLoader` loads once; `Runner` hands the
corpus to the `*Generator` classes, which build with `Aggregators` and `KnowledgeGraphs`),
run by the background job `src/Job/PrecomputeDashboards.php` via the admin
`src/Controller/Admin/MaintenanceController.php`. The `Aggregators` are dependency-free
and unit-testable; the job reuses Omeka's `Omeka\Connection`, so no MySQL variables or
Python are needed at runtime.

## Local checks

The module ships plain PHP, CSS and JavaScript. Its dependency-free Node build
concatenates the modular chart builders into one release asset. Before committing
front-end or styling changes, run:

```bash
npm run build
npm run check
```

The check rejects a stale bundle, then runs the DRE design-token contract lint,
a syntax sweep, HTML-safety checks, and registry/layout/embed/release contracts.
The dependency-free PHP harnesses cover public scope, deterministic metadata
selection, snapshot publication, and aggregators:

```bash
docker run --rm -v "$PWD:/m" php:8.4-cli sh -c \
  'php /m/tests/PublicCorpusTest.php && php /m/tests/DataSelectionTest.php && php /m/tests/SnapshotPublisherTest.php && php /m/tests/AggregatorsTest.php'
```

## Theming — follows the DRE theme

This module is styled to match, and stay visually consistent with, the Africa
Multiple **Digital Research Environment (DRE) theme**:

> **https://github.com/AM-Digital-Research-Environment/DRE-theme**

It does **not** define its own colours. Every surface, border, text colour,
accent, radius and shadow is taken from the DRE theme's **CSS custom properties
(design tokens)** — `--surface`, `--ink`, `--primary`, `--border`, `--radius-*`,
`--shadow-*`, … — and the chart colours are read from those same tokens at
runtime.

Because the theme re-defines its tokens for dark mode, the module
**automatically follows the active light / dark theme** — including the theme's
live toggle (`body[data-theme="dark"|"light"]`) and the system preference
(`prefers-color-scheme`). No configuration is required.

> [!IMPORTANT]
> **Always reference the DRE theme's variables — never hard-code a colour.**
> - In **CSS**, use the `--rv-*` aliases declared at the top of
>   `asset/css/dre-visualizations.css`; they map straight onto the theme
>   tokens.
> - In **JavaScript**, resolve colours with `ns.cssColor('--token', fallback)`
>   (see `asset/js/dashboard-core.js`).
>
> The `fallback` is used **only** when the module is dropped into a non-DRE
> theme that lacks the token; whenever the DRE theme is present its token wins.
> This is what keeps the module consistent with the theme and dark-mode aware.
> Both files start with a "design contract" comment restating this rule.

### How light / dark works

| Layer | Mechanism |
|---|---|
| CSS chrome (panels, buttons, sliders, popups, legends, cards) | The `--rv-*` aliases resolve theme tokens live, so they flip with `body[data-theme]` / `prefers-color-scheme` with **zero JS**. |
| ECharts charts | `dashboard-core.js` builds an ECharts theme from the tokens and re-applies it live with `chart.setTheme()` (ECharts 6) whenever the theme changes. |
| MapLibre maps | The self-hosted basemap (or the light and dark styles an administrator configured) follows the mode; maps rebuild with the new basemap and marker colours on toggle. |

The active theme is watched in `dashboard-core.js` (`ns.refresh()`) via a
`MutationObserver` on `body[data-theme]` plus a `prefers-color-scheme` listener.

### CSS tokens used (alias → DRE theme token)

| Module alias (`--rv-*`) | DRE theme token(s) |
|---|---|
| `--rv-bg`, `--rv-bg-raised`, `--rv-bg-sunken`, `--rv-overlay` | `--surface`, `--surface-raised`, `--surface-sunken`, `--surface-overlay` |
| `--rv-border`, `--rv-border-light`, `--rv-border-strong` | `--border`, `--border-light`, `--border-strong` |
| `--rv-heading-color`, `--rv-text-strong`, `--rv-text-color` | `--ink-strong`, `--ink`, `--ink-light` |
| `--rv-accent`, `--rv-accent-hover`, `--rv-accent-contrast` | `--primary`, `--primary-hover`, `--primary-contrast` |
| `--rv-radius`, `--rv-radius-sm` | `--radius-lg`, `--radius-sm` |
| `--rv-shadow`, `--rv-shadow-sm`, `--rv-focus-ring` | `--shadow-lg`, `--shadow-sm`, `--ring-focus` |

### Chart tokens used (`THEME` key → DRE theme token)

`dashboard-core.js`'s shared `THEME` object is populated from these tokens on
load and on every theme change:

| `THEME` key | DRE theme token | Used for |
|---|---|---|
| `accent` | `--primary` | map markers, network hubs, flow lines, accents |
| `text` / `heading` | `--ink` / `--ink-strong` | chart text, titles |
| `textMuted` | `--ink-light` | axis labels, secondary text |
| `border` | `--surface` | segment gaps, marker outlines |
| `grid` / `gridLight` | `--border` / `--border-light` | axis lines, split lines |

The 12-colour categorical palette (`COLORS`) for multi-series charts follows the
data-colour contract: **stops 1–6 are the `--brand-*` pigments and must stay in
sync; stops 7–12 are an independent harmonious extension.** Stops 1–6 therefore
duplicate the brand tokens on purpose — change them in lockstep with `--brand-*`
(see the theme's [DESIGN.md §9](https://github.com/AM-Digital-Research-Environment/DRE-theme/blob/master/DESIGN.md)).
Compare-mode relies on a stable colour-by-index mapping, and the brand identity is
carried by `THEME.accent` (= `--primary`).

## Dependencies

Self-hosted from committed vendored bundles under `asset/vendor/`:

- [ECharts 6](https://echarts.apache.org/)
- [echarts-wordcloud 2](https://github.com/ecomfe/echarts-wordcloud)
- [MapLibre GL 6](https://maplibre.org/)
- [d3-force 3](https://d3js.org/d3-force)
- [Three.js](https://threejs.org/), for the Africa Re:Membered block only

## Related project

This module is the Omeka S half of a two-project initiative with the sibling **[amira dashboard](https://github.com/AM-Digital-Research-Environment/amira)** — a SvelteKit static site (ECharts 6 + MapLibre GL) that browses and visualizes the same **Africa Multiple Cluster of Excellence** research data. (amira was formerly the "WissKI dashboard"; some historical names in the codebase and commit history reflect that.)

The two are complementary and were brought to **analytical parity** over the shared dataset — tracked in [AM-Digital-Research-Environment/amira#10](https://github.com/AM-Digital-Research-Environment/amira/issues/10):

- **This module** renders a full per-entity dashboard (7–20 charts) inline on each Omeka resource page, plus cross-cutting site-page blocks — Collection Overview, Collection Dashboard, Compare, Project Explorer, What's New, Discursive Communities, Spatial Exploration, Publications, YouTube, Podcasts, and Photo Browsing.
- **amira** provides the broad cross-archive overviews as a standalone site.

A reader should find roughly the same analytical toolkit on either side. The "how to add a visualization" recipes and architecture guardrails distilled from that initiative live in [CONTRIBUTING.md](CONTRIBUTING.md).

## Citation

Machine-readable metadata lives in [CITATION.cff](CITATION.cff) — GitHub renders
it as **Cite this repository** in the sidebar, and it exports to BibTeX and APA
from there. Its `version` and `date-released` are checked against
`config/module.ini` on every release, so a citation always names a real tag.

## License

GPL-3.0-or-later

### Preserve generated data during release updates

Before replacing this module directory, preserve the complete published data
pointer and generations outside it. Restore generated files with the correct
web-server ownership, without replacing newer static inputs from the release.
A persistent data volume avoids losing generations during module replacement.
Follow the [release deployment procedure and executable health gate](https://github.com/AM-Digital-Research-Environment/DRE-theme/blob/master/docs/RELEASE-DEPLOYMENT.md).
Do not consider an update complete until the snapshot gate and live smoke suite
pass. Whether a release needs a regeneration is said in its CHANGELOG entry.
