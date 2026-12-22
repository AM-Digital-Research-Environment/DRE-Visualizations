<?php
declare(strict_types=1);

namespace DreVisualizations\Precompute;

/**
 * Dependency-free per-item knowledge-graph builder. Produces one graph per
 * Omeka item: its direct relationships, items that link back to it, and
 * IDF-ranked "shared" items that co-occur through rare (distinctive) resources.
 *
 * Output matches the shape asset/js/knowledge-graph.js consumes exactly:
 *   { nodes:[{id,name,category,symbolSize,itemId,isCenter?,freqPct?,strength?,sharedCount?}],
 *     edges:[{source,target,name,isShared?,idf?,freqPct?}],
 *     categories:[{name}], stats:{maxStrength,maxFreqPct}, itemMap?:{origins,current} }
 *
 * Reuses the structures {@see DataLoader} already loads (items, links,
 * reverseLinks, geo), so no extra DB work beyond the dashboard precompute.
 */
final class KnowledgeGraphs
{
    /** Shared-resource labels indexed once for every graph in a generation. */
    public static function shareableAdjacency(array $links): array
    {
        $index = [];
        foreach ($links as $source => $relations) foreach ($relations as [$term, $label, $target]) {
            if (self::isShareable($term)) $index[$source][$target] ??= $label;
        }
        return $index;
    }

    /** Property term => node category. */
    private const PROP_CAT = [
        Terms::CREATOR => 'Person', Terms::CONTRIBUTOR => 'Person', Terms::MEMBER => 'Person',
        // Publications credit their people through bibo: rather than dcterms:, so
        // without these two a publication's graph showed no authors at all and a
        // person's graph never reached the work they wrote. Both stay 'Person' — the
        // edge already carries the property label ("Author", "Editor"), which is
        // where that distinction belongs; a separate category would only split the
        // legend and give editors a non-person colour.
        Terms::AUTHOR_LIST => 'Person', Terms::EDITOR_LIST => 'Person',
        Terms::SUBJECT => 'Subject',
        Terms::SPATIAL => 'Location', Terms::PROVENANCE => 'Location',
        Terms::IS_PART_OF => 'Project',
        'dcterms:format' => 'Genre',
        Terms::IS_FUNDED_BY => 'Institution',
        Terms::PUBLISHER => 'Institution',
        'dcterms:relation' => 'Related item', 'dcterms:hasPart' => 'Related item',
        'dcterms:replaces' => 'Related item', 'dcterms:isReplacedBy' => 'Related item',
        'dcterms:hasVersion' => 'Related item', 'dcterms:isVersionOf' => 'Related item',
        'dcterms:hasFormat' => 'Related item',
    ];

    /**
     * Terms whose links are "shareable" — used to discover co-occurring items.
     *
     * The bibo: author/editor terms belong here for the same reason as the dcterms:
     * ones: two publications by one author are exactly the kind of co-occurrence
     * this pass exists to surface, and without them a person's own works never
     * showed up alongside each other.
     */
    private const SHAREABLE = [
        Terms::SUBJECT, Terms::IS_PART_OF, Terms::SPATIAL,
        Terms::CREATOR, Terms::CONTRIBUTOR,
        Terms::AUTHOR_LIST, Terms::EDITOR_LIST,
        // Two works in one book series are related the way two articles in one
        // journal are (dcterms:isPartOf, above).
        Terms::DRE_SERIES,
    ];

    /** Priority order for direct relationships when capping. */
    private const CAT_PRIORITY = [
        'Person', // @translate
        'Contributor', // @translate
        'Subject', // @translate
        'Project', // @translate
        'Publication venue', // @translate
        'Collection', // @translate
        'Location', // @translate
        'Institution', // @translate
        'Genre', // @translate
        'Related item', // @translate
    ];

    // The categories of a centre without a class and of the items the later passes find.
    private const CAT_ITEM = 'Item'; // @translate
    private const CAT_LINKED = 'Linked Item'; // @translate
    private const CAT_REFERENCING = 'Research Item'; // @translate
    private const CAT_SHARED = 'Shared Item'; // @translate

    // What the edges of the reverse passes say: dcterms:isPartOf's own label,
    // and this module's word for any other property.
    private const EDGE_PART_OF = 'Is Part Of';
    private const EDGE_REFERENCES = 'references'; // @translate

    // Node budgets. Raised in v2.22 when the front end moved off the ECharts graph
    // series onto the d3-force canvas renderer: it lays out with Barnes–Hut plus a
    // collision pass and places labels by collision test, so a few hundred nodes
    // stay readable where the old renderer turned to soup well before 150. Readers
    // who want fewer still have the "Max. neighbours" slider.
    private const MAX_DIRECT_NODES = 220;
    private const MAX_REVERSE_NODES = 40;
    private const MAX_SHARED_NODES = 90;
    private const MAX_REVERSE_ITEMS = 60;

    // Budget for the cross pass (see addCrossEdges). Bounds both the work done per
    // item and the size of the emitted JSON; the scan cap keeps the cost linear in
    // the node budget rather than in the corpus.
    private const MAX_CROSS_EDGES = 400;
    private const MAX_CROSS_SCAN = 250;

    /**
     * A linked resource's node category, from the property and, where one
     * property links different kinds of record, the target's class.
     */
    private static function getCategory(string $term, array $target = []): ?string
    {
        $class = (string) ($target['class_term'] ?? '');
        // dcterms:isPartOf is a research item's project, a person's institution,
        // a city's country, an article's journal, a chapter's book and an
        // episode's series.
        if ($term === Terms::IS_PART_OF || $term === Terms::DRE_SERIES) {
            return match (true) {
                $class === Terms::CLASS_ORGANIZATION => 'Institution',
                $class === Terms::CLASS_LOCATION => 'Location',
                // An authority as a parent is a podcast series, a playlist, a
                // partner category or the Cluster Chronicles: a grouping, not
                // where a work was published.
                $class === Terms::CLASS_AUTHORITY_FILE => 'Collection',
                $class === Terms::CLASS_JOURNAL, $class === Terms::CLASS_SERIES, str_starts_with($class, 'fabio:') => 'Publication venue',
                default => $term === Terms::DRE_SERIES ? 'Publication venue' : 'Project',
            };
        }
        if (isset(self::PROP_CAT[$term])) {
            return self::PROP_CAT[$term];
        }
        // A publication's place of publication is a place, not a contributor.
        if (Roles::isPlaceRole($term)) {
            return 'Location';
        }
        if (str_starts_with($term, 'marcrel:')) {
            return $class === Terms::CLASS_ORGANIZATION ? 'Institution' : 'Contributor';
        }
        return null;
    }

    private static function isShareable(string $term): bool
    {
        return in_array($term, self::SHAREABLE, true) || str_starts_with($term, 'marcrel:');
    }

    /**
     * IDF + frequency-percentage for every resource that appears as a link
     * target. idf(r) = ln(N / df(r)); freqPct(r) = df(r) / N * 100.
     *
     * @return array{0:array<int,float>,1:array<int,float>} [idf, freqPct]
     */
    public static function computeResourceStats(array $links, int $totalItems): array
    {
        $docFreq = [];
        foreach ($links as $rels) {
            $seen = [];
            foreach ($rels as [$term, $label, $vrid]) {
                if (!isset($seen[$vrid])) {
                    $seen[$vrid] = true;
                    $docFreq[$vrid] = ($docFreq[$vrid] ?? 0) + 1;
                }
            }
        }
        $idf = [];
        $freqPct = [];
        if ($totalItems > 0) {
            foreach ($docFreq as $vrid => $df) {
                $idf[$vrid] = round(log($totalItems / $df), 2);
                $freqPct[$vrid] = round($df / $totalItems * 100, 1);
            }
        }
        return [$idf, $freqPct];
    }

    /**
     * Shareable reverse index: resourceId => [sourceItemId => true], limited to
     * SHAREABLE / marcrel: terms. Derived from DataLoader's reverseLinks. Powers
     * the IDF-ranked shared-item discovery.
     *
     * @return array<int,array<int,bool>>
     */
    public static function buildShareableReverse(array $reverseLinks): array
    {
        $reverse = [];
        foreach ($reverseLinks as $vrid => $byTerm) {
            foreach ($byTerm as $term => $rids) {
                if (!self::isShareable((string) $term)) {
                    continue;
                }
                foreach ($rids as $rid) {
                    $reverse[$vrid][$rid] = true;
                }
            }
        }
        // Bound ubiquitous postings once per corpus, retaining evenly spaced, deterministic representatives.
        foreach ($reverse as &$posting) {
            if (count($posting) <= 256) continue;
            $ids = array_keys($posting);
            sort($ids, SORT_NUMERIC);
            $sample = [];
            for ($i = 0; $i < 256; $i++) $sample[$ids[(int) floor($i * count($ids) / 256)]] = true;
            $posting = $sample;
        }
        unset($posting);
        return $reverse;
    }

    /** Origin (dcterms:spatial) + current (dcterms:provenance) locations with coordinates. */
    public static function buildItemMap(int $itemId, array $links, array $geo): ?array
    {
        $origins = [];
        $current = [];
        $seen = [];
        foreach ($links[$itemId] ?? [] as [$term, $label, $vrid]) {
            if ($term !== Terms::SPATIAL && $term !== Terms::PROVENANCE) {
                continue;
            }
            if (isset($seen[$vrid]) || !isset($geo[$vrid])) {
                continue;
            }
            $seen[$vrid] = true;
            $loc = $geo[$vrid];
            $entry = ['name' => $loc['name'], 'lat' => $loc['lat'], 'lon' => $loc['lon'], 'itemId' => $loc['itemId']];
            if ($term === Terms::SPATIAL) {
                $origins[] = $entry;
            } else {
                $current[] = $entry;
            }
        }
        if (!$origins && !$current) {
            return null;
        }
        return ['origins' => $origins, 'current' => $current];
    }

    /**
     * Build the knowledge graph centred on $itemId. Returns null when the item
     * has fewer than two nodes (nothing worth rendering).
     *
     * @param array $reverse       shareable reverse index (see buildShareableReverse)
     * @param array $idf           resourceId => IDF score
     * @param array $freqPct       resourceId => frequency percentage (0–100)
     */
    public static function buildGraph(int $itemId, array $items, array $links, array $reverseLinks, array $reverse, array $idf, array $freqPct, ?array $adjacency = null): ?array
    {
        if (!isset($items[$itemId])) {
            return null;
        }
        $adjacency ??= self::shareableAdjacency($links);
        $item = $items[$itemId];
        $centerCat = ($item['class_label'] ?? '') !== '' ? (string) $item['class_label'] : self::CAT_ITEM;

        $nodes = [];
        $edges = [];
        $categories = [['name' => $centerCat]];
        $catMap = [$centerCat => 0];
        $seen = [];
        $centerLinked = []; // vrid => node-id for shareable direct resources
        // Item id => the one node that shows it. Direct targets are `resource_`
        // nodes and the later passes add `item_` ones, so without this a project
        // the centre is part of, and also shares a subject with, is drawn twice.
        $nodeOf = [$itemId => 'item_' . $itemId];

        $ensureCat = function (string $name) use (&$catMap, &$categories): int {
            if (!isset($catMap[$name])) {
                $catMap[$name] = count($categories);
                $categories[] = ['name' => $name];
            }
            return $catMap[$name];
        };

        $nodes[] = [
            'id' => 'item_' . $itemId, 'name' => $item['title'] ?? ('Item ' . $itemId),
            'category' => 0, 'symbolSize' => 45, 'isCenter' => true, 'itemId' => $itemId,
        ];

        // ── Direct relationships, prioritised by category ──────────────
        $directRels = [];
        foreach ($links[$itemId] ?? [] as [$term, $label, $vrid]) {
            $cat = self::getCategory($term, $items[$vrid] ?? []);
            if ($cat === null) {
                continue;
            }
            $pri = array_search($cat, self::CAT_PRIORITY, true);
            $directRels[] = [$pri === false ? count(self::CAT_PRIORITY) : $pri, $term, $label, $vrid, $cat];
        }
        usort($directRels, static fn ($a, $b) => ($a[0] <=> $b[0])
            ?: ((int) $a[3] <=> (int) $b[3])
            ?: strcmp((string) $a[1], (string) $b[1]));

        // Omeka happily stores the same linked resource twice on one property. That
        // is one statement, and emitting it twice would double the node's degree —
        // which the front end now uses for hub sizing and the connection count.
        // Keyed by property as well, so the same resource under two DIFFERENT
        // properties stays two statements; only exact repeats collapse.
        $edgeSeen = [];

        $directCount = 0;
        foreach ($directRels as [$pri, $term, $label, $vrid, $cat]) {
            $nid = 'resource_' . $vrid;
            if (!isset($seen[$nid])) {
                if ($directCount >= self::MAX_DIRECT_NODES) {
                    continue;
                }
                $seen[$nid] = true;
                $nodeOf[$vrid] ??= $nid;
                $node = [
                    'id' => $nid, 'name' => $items[$vrid]['title'] ?? ('Resource ' . $vrid),
                    'category' => $ensureCat($cat), 'symbolSize' => 22, 'itemId' => $vrid,
                ];
                if (isset($freqPct[$vrid])) {
                    $node['freqPct'] = $freqPct[$vrid];
                }
                $nodes[] = $node;
                $directCount++;
            }
            $ekey = $nid . "\0" . $term;
            if (!isset($edgeSeen[$ekey])) {
                $edgeSeen[$ekey] = true;
                $edges[] = ['source' => 'item_' . $itemId, 'target' => $nid, 'name' => $label];
            }
            if (self::isShareable($term)) {
                $centerLinked[$vrid] = $nid;
            }
        }

        // ── Reverse lookups: items linking TO this via isPartOf ─────────
        $isSection = ($item['class_term'] ?? '') === Terms::CLASS_RESEARCH_GROUP;
        $reverseCount = 0;
        foreach ($reverseLinks[$itemId][Terms::IS_PART_OF] ?? [] as $rid) {
            if ($reverseCount >= self::MAX_REVERSE_NODES) {
                break;
            }
            if ($rid === $itemId) {
                continue;
            }
            // Already drawn as a direct target: the isPartOf edge joins that node.
            $rnid = $nodeOf[$rid] ?? 'item_' . $rid;
            if (!isset($nodeOf[$rid])) {
                $nodeOf[$rid] = $rnid;
                $nodes[] = [
                    'id' => $rnid, 'name' => $items[$rid]['title'] ?? ('Item ' . $rid),
                    'category' => $ensureCat($isSection ? 'Project' : self::CAT_LINKED),
                    'symbolSize' => 22, 'itemId' => $rid,
                ];
                $reverseCount++;
            }
            $ekey = $rnid . "\0dcterms:isPartOf";
            if (!isset($edgeSeen[$ekey])) {
                $edgeSeen[$ekey] = true;
                $edges[] = ['source' => $rnid, 'target' => 'item_' . $itemId, 'name' => self::EDGE_PART_OF];
            }
        }

        // ── Low-connectivity fallback: items that reference this entity ─
        if ($directCount < 5) {
            $referencing = [];
            foreach ($reverseLinks[$itemId] ?? [] as $rids) {
                foreach ($rids as $rid) {
                    $referencing[$rid] = true;
                }
            }
            if ($referencing) {
                $refCat = $ensureCat(self::CAT_REFERENCING);
                $refCount = 0;
                foreach (array_keys($referencing) as $rid) {
                    if ($refCount >= self::MAX_REVERSE_ITEMS) {
                        break;
                    }
                    if (isset($nodeOf[$rid])) {
                        continue;
                    }
                    $rnid = 'item_' . $rid;
                    $nodeOf[$rid] = $rnid;
                    $nodes[] = [
                        'id' => $rnid, 'name' => $items[$rid]['title'] ?? ('Item ' . $rid),
                        'category' => $refCat, 'symbolSize' => 16, 'itemId' => $rid,
                    ];
                    $edges[] = ['source' => $rnid, 'target' => 'item_' . $itemId, 'name' => self::EDGE_REFERENCES];
                    $refCount++;
                }
            }
        }

        // ── Shared items — IDF-ranked co-occurrence discovery ──────────
        $sharedCandidates = []; // sid => list of edge dicts
        $strengths = [];        // sid => sum of shared IDF
        $discovered = [];
        $visits = 0;
        $truncated = false;
        foreach ($centerLinked as $resourceId => $_nid) {
            if (count($reverse[$resourceId] ?? []) >= 256) $truncated = true;
        }
        $rankedResources = array_keys($centerLinked);
        usort($rankedResources, static fn ($a, $b) => (($idf[$b] ?? 0) <=> ($idf[$a] ?? 0)) ?: ($a <=> $b));
        foreach ($rankedResources as $vrid) {
            foreach (array_keys($reverse[$vrid] ?? []) as $sid) {
                // A direct target is not "discovered" again; addCrossEdges still
                // draws what it shares with the centre's other neighbours.
                if ($sid === $itemId || isset($discovered[$sid])
                    || str_starts_with($nodeOf[$sid] ?? '', 'resource_')) {
                    continue;
                }
                if ($visits >= 2048) { $truncated = true; break 2; }
                $visits++;
                $discovered[$sid] = true;
                $snid = 'item_' . $sid;
                $matched = [];
                $matchedKeys = [];
                foreach ($centerLinked as $sv => $_nid) {
                    $sl = $adjacency[$sid][$sv] ?? null;
                    if ($sl === null) {
                        continue;
                    }
                    $ek = $snid . '>' . $centerLinked[$sv];
                    if (isset($matchedKeys[$ek])) {
                        continue;
                    }
                    $matchedKeys[$ek] = true;
                    $matched[] = [
                        'source' => $snid, 'target' => $centerLinked[$sv], 'name' => $sl,
                        'isShared' => true, 'idf' => round($idf[$sv] ?? 0, 2), 'freqPct' => round($freqPct[$sv] ?? 0, 1),
                    ];
                }
                if ($matched) {
                    $sharedCandidates[$sid] = $matched;
                    $s = 0.0;
                    foreach ($matched as $m) {
                        $s += $m['idf'];
                    }
                    $strengths[$sid] = $s;
                }
            }
        }
        $strengthSnapshot = $strengths;
        uksort($strengths, static fn ($a, $b) => (($strengthSnapshot[$b] ?? 0) <=> ($strengthSnapshot[$a] ?? 0))
            ?: ((int) $a <=> (int) $b));
        $topSids = array_slice(array_keys($strengths), 0, self::MAX_SHARED_NODES);

        $siCat = null;
        $maxStrength = 0.0;
        foreach ($topSids as $sid) {
            $matched = $sharedCandidates[$sid];
            $snid = 'item_' . $sid;
            $strength = round($strengths[$sid], 2);
            if ($strength > $maxStrength) {
                $maxStrength = $strength;
            }
            if (!isset($nodeOf[$sid])) {
                $nodeOf[$sid] = $snid;
                if ($siCat === null) {
                    $siCat = $ensureCat(self::CAT_SHARED);
                }
                $nodes[] = [
                    'id' => $snid, 'name' => $items[$sid]['title'] ?? ('Item ' . $sid),
                    'category' => $siCat, 'symbolSize' => 16, 'itemId' => $sid,
                    'strength' => $strength, 'sharedCount' => count($matched),
                ];
            }
            foreach ($matched as $m) {
                $edges[] = $m;
            }
        }

        if (count($nodes) <= 1) {
            return null;
        }

        // Close the triangles among everything gathered above.
        $edges = self::addCrossEdges($nodes, $edges, $links, $itemId);

        $maxFreq = 0.0;
        foreach ($edges as $e) {
            if (!empty($e['isShared']) && ($e['freqPct'] ?? 0) > $maxFreq) {
                $maxFreq = $e['freqPct'];
            }
        }

        [$nodes, $communityCount] = self::assignCommunities($nodes, $edges);

        return [
            'nodes' => $nodes,
            'edges' => $edges,
            'categories' => $categories,
            'stats' => [
                'maxStrength' => round($maxStrength, 2),
                'maxFreqPct' => round($maxFreq, 1),
                'communityCount' => $communityCount,
                'candidateSearchTruncated' => $truncated,
                'maxPostingSample' => 256,
                'candidatesExamined' => $visits,
            ],
        ];
    }

    /**
     * Close the triangles: draw the statements that exist BETWEEN the nodes already
     * gathered, not only from the centre out to each of them.
     *
     * Everything above builds a star. The centre links to its subjects, its people,
     * its project; items link back to it — but the graph never showed that one of
     * those people is a member of that project, that a location is part of another,
     * or that a project's items carry the project's own subjects. Those statements
     * are all present in $links; this pass reads them back and draws them. It is
     * what turns the picture from a hub-and-spokes diagram into a network, and it is
     * also what gives the community detection real structure to find — label
     * propagation over a star can only ever return one cluster per spoke.
     *
     * Bounded twice over: MAX_CROSS_SCAN nodes are scanned (in node order, so the
     * centre's own highest-priority relationships come first) and at most
     * MAX_CROSS_EDGES edges are added. Edges already drawn are skipped in both
     * directions, so the shared-item pass is never duplicated.
     *
     * Cross edges carry `kind => 'cross'`; the front end draws them thinner and
     * fainter than the centre's own spokes, so the item's own statements still read
     * as the primary structure.
     *
     * @param array $nodes  the graph's nodes (each non-centre one carrying itemId)
     * @param array $edges  the edges built so far
     * @param array $links  DataLoader's itemId => [[term, label, valueResourceId], …]
     * @return array the edges, with the cross edges appended
     */
    public static function addCrossEdges(array $nodes, array $edges, array $links, int $centerItemId): array
    {
        // Resource/item id => node id, for every non-centre node in the graph.
        $nodeByRid = [];
        foreach ($nodes as $n) {
            if (!empty($n['isCenter']) || !isset($n['itemId'])) {
                continue;
            }
            $nodeByRid[(int) $n['itemId']] = (string) $n['id'];
        }
        if (count($nodeByRid) < 2) {
            return $edges;
        }

        // Seed the dedupe set with what is already drawn, both directions.
        $seen = [];
        foreach ($edges as $e) {
            $seen[$e['source'] . "\0" . $e['target']] = true;
            $seen[$e['target'] . "\0" . $e['source']] = true;
        }

        $added = 0;
        $scanned = 0;
        foreach ($nodeByRid as $rid => $nid) {
            if ($scanned >= self::MAX_CROSS_SCAN || $added >= self::MAX_CROSS_EDGES) {
                break;
            }
            $scanned++;
            foreach ($links[$rid] ?? [] as [$term, $label, $vrid]) {
                $vrid = (int) $vrid;
                if ($vrid === $centerItemId || $vrid === $rid) {
                    continue;   // the spoke to the centre is already drawn
                }
                if (!isset($nodeByRid[$vrid])) {
                    continue;   // the other end is not on this graph
                }
                $target = $nodeByRid[$vrid];
                $key = $nid . "\0" . $target;
                if (isset($seen[$key])) {
                    continue;
                }
                $seen[$key] = true;
                $seen[$target . "\0" . $nid] = true;
                $edges[] = [
                    'source' => $nid,
                    'target' => $target,
                    'name' => $label,
                    'kind' => 'cross',
                ];
                if (++$added >= self::MAX_CROSS_EDGES) {
                    break;
                }
            }
        }

        return $edges;
    }

    /**
     * Assign each non-centre node a community id via label propagation, so that
     * entities tied together by the items they share (e.g. a subject and a person
     * that co-occur in the same shared items) read as one coloured cluster.
     *
     * The centre is a universal hub — it links to every direct neighbour — so it
     * is excluded from the propagation graph; leaf nodes reachable only through
     * the centre therefore stay isolated and get community = -1 (no halo).
     * Communities are relabelled by size (largest = 0) and singletons dropped, so
     * the colour indices are stable and only meaningful clusters are highlighted.
     *
     * Deterministic (sorted-id processing order + lowest-label tie-break +
     * in-place/asynchronous updates), so the precompute output is reproducible.
     *
     * @return array{0:array,1:int} [nodes each carrying 'community', community count]
     */
    public static function assignCommunities(array $nodes, array $edges): array
    {
        // Centre id(s) — excluded from the propagation graph.
        $centerIds = [];
        foreach ($nodes as $n) {
            if (!empty($n['isCenter'])) {
                $centerIds[$n['id']] = true;
            }
        }

        // Undirected adjacency over non-centre nodes only.
        $adj = [];
        foreach ($edges as $e) {
            $a = $e['source'];
            $b = $e['target'];
            if ($a === $b || isset($centerIds[$a]) || isset($centerIds[$b])) {
                continue;
            }
            $adj[$a][$b] = true;
            $adj[$b][$a] = true;
        }

        // Non-centre node ids, sorted for deterministic propagation.
        $ids = [];
        foreach ($nodes as $n) {
            if (!isset($centerIds[$n['id']])) {
                $ids[] = (string) $n['id'];
            }
        }
        sort($ids);

        // Each node starts in its own community.
        $label = [];
        foreach ($ids as $id) {
            $label[$id] = $id;
        }

        // Asynchronous label propagation: each node adopts the most frequent label
        // among its neighbours (lowest label breaks ties). Converges quickly on
        // these small ego graphs; capped to stay bounded.
        for ($iter = 0; $iter < 20; $iter++) {
            $changed = false;
            foreach ($ids as $id) {
                $nbrs = $adj[$id] ?? [];
                if (!$nbrs) {
                    continue;
                }
                $counts = [];
                foreach (array_keys($nbrs) as $nb) {
                    $l = $label[$nb];
                    $counts[$l] = ($counts[$l] ?? 0) + 1;
                }
                $best = null;
                $bestCount = -1;
                foreach ($counts as $l => $c) {
                    if ($c > $bestCount || ($c === $bestCount && strcmp((string) $l, (string) $best) < 0)) {
                        $best = (string) $l;
                        $bestCount = $c;
                    }
                }
                if ($best !== null && $best !== $label[$id]) {
                    $label[$id] = $best;
                    $changed = true;
                }
            }
            if (!$changed) {
                break;
            }
        }

        // Group connected nodes by final label; keep only multi-node communities.
        $groups = [];
        foreach ($ids as $id) {
            if (isset($adj[$id])) {
                $groups[$label[$id]][] = $id;
            }
        }
        $multi = [];
        foreach ($groups as $members) {
            if (count($members) >= 2) {
                $multi[] = $members;
            }
        }
        usort($multi, static function (array $a, array $b): int {
            sort($a, SORT_STRING);
            sort($b, SORT_STRING);
            return (count($b) <=> count($a)) ?: strcmp((string) ($a[0] ?? ''), (string) ($b[0] ?? ''));
        }); // largest first

        $communityOf = [];
        foreach ($multi as $cidx => $members) {
            foreach ($members as $id) {
                $communityOf[$id] = $cidx;
            }
        }

        foreach ($nodes as &$n) {
            $n['community'] = $communityOf[(string) $n['id']] ?? -1;
        }
        unset($n);

        return [$nodes, count($multi)];
    }
}
