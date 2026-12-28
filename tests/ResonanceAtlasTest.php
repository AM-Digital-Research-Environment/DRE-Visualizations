<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

use DreVisualizations\FeaturedCollections\ContentMap;
use DreVisualizations\FeaturedCollections\Registry;
use DreVisualizations\FeaturedCollections\ResonanceAtlas;

$photos = [
    ['id' => 7, 'title' => 'A', 'ident' => 'A1', 'year' => '1901', 'storage' => 'file'],
    ['id' => 13, 'title' => 'B', 'ident' => 'A2'],
    ['id' => 21, 'title' => 'C', 'ident' => 'A3', 'year' => 2026],
    ['id' => 99, 'title' => 'Other collection', 'ident' => 'B1'],
];
$public = ResonanceAtlas::records($photos, 'A');
checkSame([7, 13, 21], array_keys($public), 'A prefix-split gallery excludes its siblings');
checkSame(['id' => 7, 'title' => 'A', 'year' => 1901], $public[7], 'Only catalogue fields are forwarded');
checkSame(null, $public[13]['year'], 'An unknown year stays unknown');
$layout = ['schemaVersion' => 1, 'items' => [
    ['id' => 7, 'x' => -10, 'y' => 5],
    ['id' => 13, 'x' => 1, 'y' => 5],
    ['id' => 21, 'x' => 10, 'y' => 5],
    ['id' => 99, 'x' => 999, 'y' => 10],
]];
$similar = ['schemaVersion' => 1, 'catalog' => $public + [99 => $photos[3]], 'items' => [
    7 => [['id' => 99], ['id' => 7], ['id' => 21], ['id' => 13], ['id' => 21]],
]];
$result = ResonanceAtlas::semantic($public, $layout, $similar);
checkSame('semantic', $result['kind'], 'Metadata is distinct from full-text similarity');
checkSame([0.0, 0.55, 1.0], array_column($result['articles'], 'x'), 'Normalisation uses only included points');
checkSame([0.5, 0.5, 0.5], array_column($result['articles'], 'y'), 'Constant axes are centred');
checkSame([21, 13], $result['articles'][0]['neighbours'], 'Edges are unique, public, in the selection and ordered');
checkSame([], $result['articles'][1]['neighbours'], 'Isolated records are not given fictional neighbours');
$layout['items'][2]['lowSignal'] = true;
checkSame([13], ResonanceAtlas::semantic($public, $layout, $similar)['articles'][0]['neighbours'], 'Low-signal data also leaves the links');
checkSame(null, ResonanceAtlas::semantic($public, $layout, $similar + ['scope' => ['siteId' => 2]]), 'Different embedding scopes fail closed');
checkSame(null, ResonanceAtlas::load('../outside'), 'No arbitrary snapshot paths');
$slug = 'international-library-of-african-music-ilam';
$set = (string) Registry::bySlug($slug)['itemSetId'];
$ids = array_column(array_slice(ContentMap::load($slug)['items'], 0, ContentMap::MIN_RECORDS), 0);
$members = array_fill_keys($ids, 'Public title');
$directory = sys_get_temp_dir() . '/dre-atlas-' . bin2hex(random_bytes(8));
try {
    $subset = ResonanceAtlas::load($set, $directory, $members);
    checkSame('fulltext', $subset['kind'], 'Selecting a whole collection by set ID reuses its full-text map');
    checkSame($ids, array_column($subset['articles'], 'id'), 'Only current site members appear, even without gallery images');
    checkSame(null, ResonanceAtlas::load($set, $directory, []), 'An empty site selection cannot fall back to the full gallery');
} finally {
    if (is_file($directory . '/.policy.lock')) unlink($directory . '/.policy.lock');
    if (is_dir($directory)) rmdir($directory);
}
checkSame(null, ResonanceAtlas::project($public, [[7,0,1],[9,0,2]], [], 'fulltext'), 'No map with fewer than two public points');
finish('Resonance atlas passed.');
