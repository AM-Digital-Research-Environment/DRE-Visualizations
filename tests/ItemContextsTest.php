<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

/**
 * ItemContexts: what an item page reads from item-contexts/<id>.json instead
 * of the whole similar.json or a project's whole dashboard.
 */

use DreVisualizations\Precompute\ItemContexts;

// similar.json as the embeddings build writes it: keys are id strings, which
// json_decode turns into integer keys.
$similar = json_decode((string) json_encode([
    'schemaVersion' => 1,
    'catalog' => [
        '11' => ['title' => 'Close', 'type' => 'podcasts', 'typeLabel' => 'Podcast', 'lowSignal' => false],
        '12' => ['title' => 'Thin', 'type' => 'publications', 'typeLabel' => 'Publication', 'lowSignal' => true],
        '13' => ['title' => 'Further', 'type' => 'youtube', 'typeLabel' => 'YouTube video', 'lowSignal' => false],
        '10' => ['title' => 'Itself', 'type' => 'research-items', 'typeLabel' => 'Research item', 'lowSignal' => false],
    ],
    'items' => [
        '10' => [
            ['id' => 11, 'score' => 0.912345678],
            ['id' => 12, 'score' => 0.9],
            ['id' => 99, 'score' => 0.85],
            ['id' => 10, 'score' => 0.8],
            ['id' => 13, 'score' => 0.7],
        ],
    ],
]), true);

$list = ItemContexts::similar($similar, 10);
check(array_column($list, 'id') === [11, 13],
    'neighbours keep their order and drop low-signal, uncatalogued and self entries');
check($list[0] === ['id' => 11, 'score' => 0.9123, 'type' => 'podcasts', 'typeLabel' => 'Podcast', 'title' => 'Close'],
    'a neighbour carries what the list shows, its score rounded');
check(ItemContexts::similar($similar, 10, 1) === [$list[0]], 'the list stops at the limit');
check(ItemContexts::similar($similar, 42) === [], 'an item without recommendations gets an empty list');
check(ItemContexts::similar([], 10) === [], 'a malformed input gives an empty list');

check(ItemContexts::timeline(['timeline' => [2019 => 2, 2021 => 5]]) === [2019 => 2, 2021 => 5],
    'a multi-year timeline is kept');
check(ItemContexts::timeline(['timeline' => [2020 => 9]]) === null, 'a single year is not drawn, so it is null');
check(ItemContexts::timeline(['timeline' => (object) []]) === null && ItemContexts::timeline(null) === null,
    'no dashboard or no timeline is null');

check(!ItemContexts::hasContent(['itemId' => 1, 'year' => 2020, 'parents' => [], 'abstract' => '', 'similar' => []]),
    'a record with no parent, abstract or neighbour has nothing to show');
check(ItemContexts::hasContent(['parents' => [['id' => 5]], 'abstract' => ''])
    && ItemContexts::hasContent(['parents' => [], 'abstract' => 'Text'])
    && ItemContexts::hasContent(['parents' => [], 'abstract' => '', 'similar' => [['id' => 2]]]),
    'a parent, an abstract or a neighbour is something to show');

finish('Item contexts passed.');
