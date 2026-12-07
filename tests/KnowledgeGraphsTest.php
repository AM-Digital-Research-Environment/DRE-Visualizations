<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

require dirname(__DIR__) . '/src/Precompute/KnowledgeGraphs.php';

use DreVisualizations\Precompute\KnowledgeGraphs;

/** Find an edge between two node ids, in either direction. */
function findEdge(array $edges, string $a, string $b): ?array
{
    foreach ($edges as $e) {
        if (($e['source'] === $a && $e['target'] === $b)
            || ($e['source'] === $b && $e['target'] === $a)) {
            return $e;
        }
    }
    return null;
}

/* ------------------------------------------------------------------ */
/*  computeResourceStats                                               */
/* ------------------------------------------------------------------ */

// Three items; resource 100 appears in all three, resource 300 in one.
[$idf, $freqPct] = KnowledgeGraphs::computeResourceStats([
    1 => [['dcterms:subject', 'Subject', 100], ['dcterms:subject', 'Subject', 200]],
    2 => [['dcterms:subject', 'Subject', 100], ['dcterms:subject', 'Subject', 100]],
    3 => [['dcterms:subject', 'Subject', 100], ['dcterms:subject', 'Subject', 300]],
], 3);

check(($freqPct[100] ?? null) === 100.0,
    'a resource on every item is 100% common — and counting it twice on one item still counts once');
check(($idf[100] ?? null) === 0.0, 'a universal resource carries no distinctiveness');
check(($freqPct[300] ?? null) === 33.3, 'a resource on one of three items is 33.3% common');
check(($idf[300] ?? null) === round(log(3), 2),
    'a resource on one item carries the full ln(N/df) weight');
check(($idf[300] ?? null) > ($idf[100] ?? null),
    'a rare resource outranks a universal one');

/* ------------------------------------------------------------------ */
/*  addCrossEdges — the pass that turns the star into a network         */
/* ------------------------------------------------------------------ */

// Centre item 1 links to person 10, project 20 and subject 30. Person 10 is a
// member of project 20, and project 20 carries subject 30 — statements the star
// never showed.
$nodes = [
    ['id' => 'item_1', 'itemId' => 1, 'isCenter' => true],
    ['id' => 'resource_10', 'itemId' => 10],
    ['id' => 'resource_20', 'itemId' => 20],
    ['id' => 'resource_30', 'itemId' => 30],
];
$starEdges = [
    ['source' => 'item_1', 'target' => 'resource_10', 'name' => 'Creator'],
    ['source' => 'item_1', 'target' => 'resource_20', 'name' => 'Is Part Of'],
    ['source' => 'item_1', 'target' => 'resource_30', 'name' => 'Subject'],
];
$links = [
    1 => [['dcterms:creator', 'Creator', 10], ['dcterms:isPartOf', 'Is Part Of', 20], ['dcterms:subject', 'Subject', 30]],
    10 => [['foaf:member', 'Member Of', 20], ['dcterms:subject', 'Subject', 999]],
    20 => [['dcterms:subject', 'Subject', 30], ['dcterms:isPartOf', 'Is Part Of', 1]],
];

$edges = KnowledgeGraphs::addCrossEdges($nodes, $starEdges, $links, 1);

check(count($edges) === 5, 'two cross edges are added to the three spokes');
$personProject = findEdge($edges, 'resource_10', 'resource_20');
check($personProject !== null && ($personProject['kind'] ?? null) === 'cross',
    'the person-to-project statement is drawn and tagged as a cross edge');
check($personProject !== null && $personProject['name'] === 'Member Of',
    'a cross edge carries the property label from the data');
check(findEdge($edges, 'resource_20', 'resource_30') !== null,
    'the project-to-subject statement is drawn');
check(findEdge($edges, 'resource_10', 'resource_30') === null,
    'no edge is invented between neighbours the data does not connect');

// A link out to a resource that is not on this graph must be ignored (999), and
// the spoke back to the centre must not be duplicated (20 -> 1).
$centreDupes = 0;
foreach ($edges as $e) {
    if ($e['source'] === 'item_1' || $e['target'] === 'item_1') {
        $centreDupes++;
    }
}
check($centreDupes === 3, 'a neighbour linking back to the centre adds no second spoke');

// Idempotence: running the pass again must add nothing, since every statement is
// already drawn in one direction or the other.
check(count(KnowledgeGraphs::addCrossEdges($nodes, $edges, $links, 1)) === count($edges),
    'the cross pass is idempotent');

// A graph with a single neighbour has no triangles to close.
check(KnowledgeGraphs::addCrossEdges(
    [['id' => 'item_1', 'itemId' => 1, 'isCenter' => true], ['id' => 'resource_10', 'itemId' => 10]],
    [['source' => 'item_1', 'target' => 'resource_10', 'name' => 'Creator']],
    $links,
    1
) === [['source' => 'item_1', 'target' => 'resource_10', 'name' => 'Creator']],
    'a graph with one neighbour is returned unchanged');

/* ------------------------------------------------------------------ */
/*  buildGraph — the whole pass, end to end                            */
/* ------------------------------------------------------------------ */

$items = [
    1 => ['title' => 'A photograph', 'class_label' => 'Still Image', 'class_term' => 'bibo:Image'],
    10 => ['title' => 'Islam'],
    11 => ['title' => 'A photographer'],
];
// The centre states the same subject twice (Omeka allows it) and names one person
// twice under two different roles. Node 10 also links to node 11.
$graph = KnowledgeGraphs::buildGraph(
    1,
    $items,
    [
        1 => [
            ['dcterms:subject', 'Subject', 10],
            ['dcterms:subject', 'Subject', 10],
            ['dcterms:creator', 'Creator', 11],
            ['marcrel:pht', 'Photographer', 11],
        ],
        10 => [['dcterms:subject', 'Related Subject', 11]],
    ],
    [],   // reverseLinks
    [],   // shareable reverse index
    [],   // idf
    []    // freqPct
);

check($graph !== null, 'a graph is built for an item with relationships');
check(count($graph['nodes']) === 3, 'a resource named twice becomes one node');
check($graph['nodes'][0]['isCenter'] === true && $graph['nodes'][0]['name'] === 'A photograph',
    'the centre is the item itself');
check(($graph['categories'][0]['name'] ?? null) === 'Still Image',
    'the centre category comes from the resource class label');

$spokes = 0;
foreach ($graph['edges'] as $e) {
    if ($e['source'] === 'item_1' || $e['target'] === 'item_1') {
        $spokes++;
    }
}
check($spokes === 3,
    'a subject repeated on one property is one spoke, but one person under two roles is two');

$crossEdge = findEdge($graph['edges'], 'resource_10', 'resource_11');
check($crossEdge !== null && ($crossEdge['kind'] ?? null) === 'cross',
    'buildGraph runs the cross pass, so a statement between two neighbours is drawn');

check(KnowledgeGraphs::buildGraph(1, $items, [1 => []], [], [], [], []) === null,
    'an item with no relationships yields no graph');
check(KnowledgeGraphs::buildGraph(999, $items, [], [], [], [], []) === null,
    'an unknown item yields no graph');

// A node carries ONE category, decided by the highest-priority property that
// introduced it: the person above is named as both Creator and Photographer, and
// Person outranks Contributor in CAT_PRIORITY, so no Contributor category is
// created at all. The second role still gets its own edge (checked above).
$cats = array_column($graph['categories'], 'name');
check(in_array('Person', $cats, true) && !in_array('Contributor', $cats, true),
    'the highest-priority role decides a node category, and unused categories are not created');
$person = null;
foreach ($graph['nodes'] as $n) {
    if (($n['itemId'] ?? null) === 11) {
        $person = $n;
    }
}
check($person !== null && ($cats[$person['category']] ?? null) === 'Person',
    'the person is filed under Person, not Contributor');
check($graph['nodes'][0]['symbolSize'] === 45, 'the centre is the largest node');
check(count($graph['edges']) === 4, 'three spokes plus one cross edge');

/* ------------------------------------------------------------------ */
/*  Publications: the bibo: author/editor terms                        */
/* ------------------------------------------------------------------ */

// A publication credits its people through bibo:authorList / bibo:editorList, not
// dcterms:creator. Until those terms were whitelisted, a publication's graph had no
// people on it at all and a person's graph never reached the work they wrote.
$pubItems = [
    5 => ['title' => 'An article', 'class_label' => 'Article', 'class_term' => 'fabio:JournalArticle'],
    20 => ['title' => 'An author'],
    21 => ['title' => 'An editor'],
    22 => ['title' => 'Another article by the same author', 'class_label' => 'Article'],
];
$pubLinks = [
    5 => [
        ['bibo:authorList', 'Author', 20],
        ['bibo:editorList', 'Editor', 21],
    ],
    22 => [['bibo:authorList', 'Author', 20]],
];
// reverseLinks: resource => [term => [itemIds]]
$pubReverse = KnowledgeGraphs::buildShareableReverse([
    20 => ['bibo:authorList' => [5, 22]],
]);
check(isset($pubReverse[20][22]),
    'bibo:authorList is shareable, so the reverse index reaches a second work by that author');
$pubGraph = KnowledgeGraphs::buildGraph(5, $pubItems, $pubLinks, [], $pubReverse, [], []);

check($pubGraph !== null, 'a publication with only bibo: people yields a graph');
$pubCats = array_column($pubGraph['categories'] ?? [], 'name');
$pubNames = array_column($pubGraph['nodes'] ?? [], 'name');
check(in_array('An author', $pubNames, true) && in_array('An editor', $pubNames, true),
    'bibo:authorList and bibo:editorList both put their person on the graph');
check(in_array('Person', $pubCats, true) && !in_array('Editor', $pubCats, true),
    'an editor is filed under Person — the edge label carries the role, not the category');
$authorNode = null;
foreach ($pubGraph['nodes'] as $n) {
    if (($n['itemId'] ?? null) === 20) {
        $authorNode = $n;
    }
}
check($authorNode !== null && findEdge($pubGraph['edges'], 'item_5', $authorNode['id']) !== null,
    'the author is joined to the publication');
$authorEdge = findEdge($pubGraph['edges'], 'item_5', $authorNode['id']);
check(($authorEdge['name'] ?? null) === 'Author',
    'the edge is named by the property label, so Author and Editor stay distinguishable');
check(in_array('Another article by the same author', $pubNames, true),
    'bibo:authorList is shareable, so a second work by the same author co-occurs');

// A publication's containers, place and publisher are typed by what they link to:
// dcterms:isPartOf reaches a journal or a book (a venue) as readily as a project,
// and marcrel:pup is a place, not a contributor.
$venueItems = [
    30 => ['title' => 'A chapter', 'class_label' => 'Book Chapter', 'class_term' => 'fabio:BookChapter'],
    31 => ['title' => 'An edited book', 'class_term' => 'fabio:Book'],
    32 => ['title' => 'A book series', 'class_term' => 'bibo:Series'],
    33 => ['title' => 'London', 'class_term' => 'dcterms:Location'],
    34 => ['title' => 'A press', 'class_term' => 'foaf:Organization'],
    35 => ['title' => 'A project', 'class_term' => 'foaf:Project'],
    36 => ['title' => 'A sponsor', 'class_term' => 'foaf:Organization'],
    37 => ['title' => 'A podcast series', 'class_term' => 'fabio:AuthorityFile'],
];
$venueGraph = KnowledgeGraphs::buildGraph(30, $venueItems, [30 => [
    ['dcterms:isPartOf', 'Is part of', 31],
    ['dre:series', 'Series', 32],
    ['marcrel:pup', 'Place of publication', 33],
    ['dcterms:publisher', 'Publisher', 34],
    ['dcterms:isPartOf', 'Is part of', 35],
    ['marcrel:spn', 'Sponsor', 36],
    ['dcterms:isPartOf', 'Is part of', 37],
]], [], [], [], []);
$venueCats = array_column($venueGraph['categories'] ?? [], 'name');
$venueCatOf = [];
foreach ($venueGraph['nodes'] ?? [] as $n) {
    $venueCatOf[$n['itemId']] = $venueCats[$n['category']] ?? null;
}
check(($venueCatOf[31] ?? null) === 'Publication venue' && ($venueCatOf[32] ?? null) === 'Publication venue',
    'the book and series of a chapter are publication venues');
check(($venueCatOf[33] ?? null) === 'Location', 'a place of publication is a Location, not a Contributor');
check(($venueCatOf[34] ?? null) === 'Institution', 'a publisher is an Institution');
check(($venueCatOf[35] ?? null) === 'Project', 'dcterms:isPartOf still files a project under Project');
check(($venueCatOf[37] ?? null) === 'Collection',
    'an authority parent (podcast series, playlist, partner category) is a Collection, not a publication venue');
check(($venueCatOf[36] ?? null) === 'Institution', 'an organisation in a marcrel role is an Institution');

/* ------------------------------------------------------------------ */
/*  assignCommunities                                                  */
/* ------------------------------------------------------------------ */

// Two disjoint triangles among the neighbours, plus a leaf reachable only via the
// centre. The triangles must become two communities; the leaf must stay unhaloed.
$commNodes = [
    ['id' => 'item_1', 'isCenter' => true],
    ['id' => 'a1'], ['id' => 'a2'], ['id' => 'a3'],
    ['id' => 'b1'], ['id' => 'b2'], ['id' => 'b3'],
    ['id' => 'leaf'],
];
$commEdges = [
    ['source' => 'item_1', 'target' => 'leaf'],
    ['source' => 'a1', 'target' => 'a2'], ['source' => 'a2', 'target' => 'a3'], ['source' => 'a3', 'target' => 'a1'],
    ['source' => 'b1', 'target' => 'b2'], ['source' => 'b2', 'target' => 'b3'], ['source' => 'b3', 'target' => 'b1'],
];
[$withComms, $count] = KnowledgeGraphs::assignCommunities($commNodes, $commEdges);
$commOf = [];
foreach ($withComms as $n) {
    $commOf[$n['id']] = $n['community'];
}

check($count === 2, 'two disjoint triangles are found as two communities');
check($commOf['a1'] === $commOf['a2'] && $commOf['a2'] === $commOf['a3'],
    'a triangle shares one community id');
check($commOf['a1'] !== $commOf['b1'], 'the two triangles get different community ids');
check($commOf['item_1'] === -1, 'the centre is excluded from the communities');
check($commOf['leaf'] === -1, 'a node reachable only through the centre gets no community');

// Determinism: the same input must produce the same labels on a second run.
[$again] = KnowledgeGraphs::assignCommunities($commNodes, $commEdges);
$againOf = [];
foreach ($again as $n) {
    $againOf[$n['id']] = $n['community'];
}
check($againOf === $commOf, 'community assignment is reproducible');

/* ------------------------------------------------------------------ */
/*  One record, one node                                               */
/* ------------------------------------------------------------------ */

// Research item 1 is part of project 20, and both carry subject 30: the
// project is a direct target AND shares a resource with the centre.
$oneItems = [
    1 => ['title' => 'Research item', 'class_label' => 'Text', 'class_term' => 'bibo:Document'],
    20 => ['title' => 'Project X', 'class_label' => 'Project', 'class_term' => 'foaf:Project'],
    30 => ['title' => 'Subject S'],
];
$oneLinks = [
    1 => [['dcterms:isPartOf', 'Is Part Of', 20], ['dcterms:subject', 'Subject', 30]],
    20 => [['dcterms:subject', 'Subject', 30]],
];
$oneReverse = [20 => ['dcterms:isPartOf' => [1]], 30 => ['dcterms:subject' => [1, 20]]];
[$oneIdf, $oneFreq] = KnowledgeGraphs::computeResourceStats($oneLinks, 3);
$oneGraph = KnowledgeGraphs::buildGraph(1, $oneItems, $oneLinks, $oneReverse,
    KnowledgeGraphs::buildShareableReverse($oneReverse), $oneIdf, $oneFreq);
$projectNodes = array_values(array_filter($oneGraph['nodes'], static fn (array $n): bool => ($n['itemId'] ?? null) === 20));
check(count($projectNodes) === 1 && $projectNodes[0]['id'] === 'resource_20',
    'a direct target that also shares a resource with the centre is one node, not a second "shared item"');
check(findEdge($oneGraph['edges'], 'resource_20', 'resource_30') !== null,
    'what it shares is still drawn, as a statement between the two neighbours');

// The centre is project 20 here, and research item 1 both is part of it and
// is named on it directly: the isPartOf statement joins the direct node.
$partGraph = KnowledgeGraphs::buildGraph(20, $oneItems,
    [20 => [['dcterms:hasPart', 'Has Part', 1]], 1 => [['dcterms:isPartOf', 'Is Part Of', 20]]],
    [20 => ['dcterms:isPartOf' => [1]]], [], [], []);
$partNodes = array_values(array_filter($partGraph['nodes'], static fn (array $n): bool => ($n['itemId'] ?? null) === 1));
check(count($partNodes) === 1, 'an item linked both ways is one node');
check(findEdge($partGraph['edges'], 'resource_1', 'item_20') !== null
    && count(array_filter($partGraph['edges'], static fn (array $e): bool => in_array('item_1', [$e['source'], $e['target']], true))) === 0,
    'its isPartOf statement joins the node already drawn');

/* ------------------------------------------------------------------ */
/*  buildItemMap                                                       */
/* ------------------------------------------------------------------ */

$geo = [
    50 => ['name' => 'Ouagadougou', 'lat' => 12.5, 'lon' => -1.5, 'itemId' => 50],
    60 => ['name' => 'Bayreuth', 'lat' => 49.9, 'lon' => 11.6, 'itemId' => 60],
    70 => ['name' => 'Not a place', 'lat' => 0.0, 'lon' => 0.0, 'itemId' => 70],
];
$map = KnowledgeGraphs::buildItemMap(1, [
    1 => [
        ['dcterms:spatial', 'Origin', 50],
        ['dcterms:provenance', 'Held at', 60],
        ['dcterms:spatial', 'Origin', 50],   // duplicate
        ['dcterms:subject', 'Subject', 70],  // not a place property
        ['dcterms:spatial', 'Origin', 80],   // no coordinates on record
    ],
], $geo);

check($map !== null && count($map['origins']) === 1, 'a repeated origin is listed once');
check($map !== null && $map['origins'][0]['name'] === 'Ouagadougou', 'the origin carries its name');
check($map !== null && count($map['current']) === 1, 'provenance becomes the current location');
check($map !== null && $map['current'][0]['itemId'] === 60, 'the current location links to its own item');
check($map !== null
    && !in_array(70, array_column($map['origins'], 'itemId'), true)
    && !in_array(70, array_column($map['current'], 'itemId'), true),
    'a non-place property is not mapped even when the target has coordinates');
check(KnowledgeGraphs::buildItemMap(2, [2 => [['dcterms:subject', 'Subject', 70]]], $geo) === null,
    'an item with no located places yields no map');

finish('ALL KNOWLEDGE GRAPH TESTS PASS');
