<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

require dirname(__DIR__) . '/src/Precompute/JsonArtifactWriter.php';
require dirname(__DIR__) . '/src/Precompute/SnapshotPublisher.php';

use DreVisualizations\Precompute\JsonArtifactWriter;
use DreVisualizations\Precompute\SnapshotPublisher;

function snapshotFixture(string $dir, int $marker): array
{
    $writer = new JsonArtifactWriter();
    $writer->write($dir . '/item-dashboards/projects-index.json', [[
        'id' => $marker,
        'name' => 'Project ' . $marker,
        'items' => 1,
    ]]);
    $writer->write($dir . '/item-dashboards/collection-overview.json', ['totalItems' => $marker]);
    // Mirror every artifact shape Runner writes into item-dashboards, so a shape
    // the publisher has no schema for fails here rather than mid-regeneration.
    $writer->write($dir . '/item-dashboards/' . $marker . '.json', [
        'resourceType' => 'section',
        'projects' => [['name' => 'Project ' . $marker, 'value' => 1, 'itemId' => $marker]],
    ]);
    $writer->write($dir . '/item-dashboards/beeswarm-all-sections.json', [[
        'category' => 'Section ' . $marker,
        'value' => 2024,
        'label' => 'Project ' . $marker,
        'size' => 1,
        'itemId' => $marker,
    ]]);
    $writer->write($dir . '/item-dashboards/spatial-exploration.json', [
        'meta' => ['locations' => 1],
        'types' => ['Project'],
        'locations' => [],
        'countries' => [],
        'pickers' => [],
        'entityPlaces' => new stdClass(),
    ]);
    $writer->write($dir . '/item-dashboards/whats-new.json', [
        'reference' => '2026-07-01',
        'windows' => [],
    ]);
    $writer->write($dir . '/network-explorer.json', ['contributors' => []]);
    $writer->write($dir . '/knowledge-graphs/' . $marker . '.json', ['nodes' => [], 'edges' => []]);
    $writer->write($dir . '/item-contexts/' . $marker . '.json', [
        'itemId' => $marker, 'year' => null, 'parents' => [], 'abstract' => 'An abstract.', 'similar' => [],
    ]);
    // An index with no qualifying collection encodes as [], not {}.
    $writer->write($dir . '/featured-collections/index.json', $marker === 1 ? [] : [
        'museu' => ['itemCount' => $marker, 'photoCount' => null, 'covers' => []],
    ]);
    return [
        'sourceCounts' => ['items' => $marker],
        'warnings' => $marker === 1 ? ['fixture warning'] : [],
    ];
}

function removeFixtureTree(string $path): void
{
    if (!is_dir($path)) return;
    $it = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($path, FilesystemIterator::SKIP_DOTS),
        RecursiveIteratorIterator::CHILD_FIRST
    );
    foreach ($it as $entry) {
        $entry->isDir() ? rmdir($entry->getPathname()) : unlink($entry->getPathname());
    }
    rmdir($path);
}

$root = sys_get_temp_dir() . '/dre-snapshot-' . bin2hex(random_bytes(6));
$publisher = new SnapshotPublisher($root, 7, '2.21.0');

try {
    $first = $publisher->publish(static fn (string $dir): array => snapshotFixture($dir, 1));
    check(($first['scope']['siteId'] ?? null) === 7, 'manifest declares the site scope');
    check(($first['scope']['itemCount'] ?? null) === 1, 'manifest declares the scoped item count');
    check(($first['sourceCounts']['items'] ?? null) === 1, 'manifest carries source counts');
    check(($first['artifactCounts']['total'] ?? null) === 10, 'all staged JSON is counted');
    check(is_file($root . '/' . $first['basePath'] . '/featured-collections/index.json'),
        'an empty featured-collections index passes validation');
    check(is_file($root . '/' . $first['basePath'] . '/knowledge-graphs/1.json'),
        'validated generation is published under an immutable path');
    check(is_file($root . '/' . $first['basePath'] . '/item-dashboards/beeswarm-all-sections.json'),
        'the list-shaped beeswarm artifact passes validation');
    check(($first['schemaVersion'] ?? null) === SnapshotPublisher::SCHEMA_VERSION, 'manifest records the artifact schema');
    $store = new DreVisualizations\Precompute\SnapshotStore($root);
    check(($store->reading(fn () => $store->manifest())['generationId'] ?? null) === $first['generationId'],
        'the store serves a manifest of the current schema');
    $manifest = json_decode((string) file_get_contents($root . '/current.json'), true);
    file_put_contents($root . '/current.json', json_encode(['schemaVersion' => SnapshotPublisher::SCHEMA_VERSION + 1] + $manifest));
    check($store->reading(fn () => $store->manifest()) === null, 'a manifest of another schema is not served');
    file_put_contents($root . '/current.json', json_encode($manifest));

    // Generated JSON that pre-2.29 versions wrote under the public asset/data.
    $public = $root . '-public';
    $fixtureWriter = new JsonArtifactWriter();
    $fixtureWriter->write($public . '/item-dashboards/private-legacy.json', ['title' => 'must disappear']);
    $fixtureWriter->write($public . '/network-explorer.json', ['legacy' => true]);
    $fixtureWriter->write($public . '/geo/countries.geojson', ['static' => true]);
    DreVisualizations\Precompute\LegacyPublicOutputs::purge($public);
    check(!is_dir($public . '/item-dashboards') && !is_file($public . '/network-explorer.json'),
        'legacy public generated paths are purged');
    check(is_file($public . '/geo/countries.geojson'), 'static public inputs are preserved');
    removeFixtureTree($public);

    $currentBeforeFailure = (string) file_get_contents($root . '/current.json');
    try {
        $publisher->publish(static function (string $dir): array {
            snapshotFixture($dir, 99);
            throw new RuntimeException('simulated generator failure');
        });
        check(false, 'generation failure is propagated');
    } catch (RuntimeException $e) {
        check($e->getMessage() === 'simulated generator failure', 'generation failure is propagated');
    }
    check(file_get_contents($root . '/current.json') === $currentBeforeFailure,
        'failed generation leaves the current manifest unchanged');
    check(count(glob($root . '/generations/.staging-*') ?: []) === 0,
        'failed staging directory is removed');

    try {
        $publisher->publish(static function (string $dir): array {
            $stats = snapshotFixture($dir, 98);
            (new JsonArtifactWriter())->write($dir . '/photo-galleries/10.json', [
                'total' => 1,
                'photos' => 'not-a-list',
            ]);
            return $stats;
        });
        check(false, 'invalid artifact schema is rejected');
    } catch (RuntimeException $e) {
        check(str_contains($e->getMessage(), 'Photo gallery'), 'invalid artifact schema is rejected');
    }

    try {
        $publisher->publish(static function (string $dir): array {
            $stats = snapshotFixture($dir, 97);
            (new JsonArtifactWriter())->write($dir . '/item-dashboards/beeswarm-all-sections.json', [[
                'category' => 'Section',
                'label' => 'Project',
                'value' => '2024', // the plotted year must stay an int
                'size' => 1,
                'itemId' => 97,
            ]]);
            return $stats;
        });
        check(false, 'invalid beeswarm point is rejected');
    } catch (RuntimeException $e) {
        check(str_contains($e->getMessage(), 'Beeswarm'), 'invalid beeswarm point is rejected');
    }

    try {
        $publisher->publish(static function (string $dir): array {
            $stats = snapshotFixture($dir, 96);
            (new JsonArtifactWriter())->write($dir . '/item-contexts/96.json', [
                'itemId' => 96, 'parents' => [], 'abstract' => null, // the abstract must be a string
            ]);
            return $stats;
        });
        check(false, 'invalid item context is rejected');
    } catch (RuntimeException $e) {
        check(str_contains($e->getMessage(), 'Item context'), 'invalid item context is rejected');
    }
    check(file_get_contents($root . '/current.json') === $currentBeforeFailure,
        'schema failure leaves the current manifest unchanged');

    $nestedLocked = false;
    $publisher->publish(static function (string $dir) use ($publisher, &$nestedLocked): array {
        try {
            $publisher->publish(static fn (string $nested): array => snapshotFixture($nested, 50));
        } catch (RuntimeException $e) {
            $nestedLocked = str_contains($e->getMessage(), 'already running');
        }
        return snapshotFixture($dir, 2);
    });
    check($nestedLocked, 'overlapping generation is rejected by the site lock');

    $latest = $publisher->publish(static fn (string $dir): array => snapshotFixture($dir, 3));
    $generationDirs = array_filter(glob($root . '/generations/*') ?: [], 'is_dir');
    check(count($generationDirs) === 2, 'only current and previous generations are retained');
    check(is_dir($root . '/' . $latest['basePath']), 'pruning never removes the current generation');

    // A run that died before its own cleanup (fatal error, killed worker)
    // leaves its staging directory; the next publication clears it.
    (new JsonArtifactWriter())->write($root . '/generations/.staging-20260101T000000Z-abandoned0000/network-explorer.json', []);

    // The previous generation becomes unremovable: a read-only file stops
    // unlink on Windows, a read-only directory on Linux. Run as root, neither
    // holds, and only the invariants that matter in every case are checked.
    $stuck = null;
    foreach (array_filter(glob($root . '/generations/*') ?: [], 'is_dir') as $dir) {
        if (basename($dir) !== $latest['generationId']) $stuck = $dir;
    }
    // Retention goes by mtime; generations made in one second would tie.
    touch($root . '/' . $latest['basePath'], time() - 60);
    touch($stuck, time() - 120);
    chmod($stuck . '/network-explorer.json', 0444);
    chmod($stuck, 0555);
    try {
        $afterStuck = $publisher->publish(static fn (string $dir): array => snapshotFixture($dir, 4));
        $published = true;
    } catch (Throwable $e) {
        $published = false;
    } finally {
        chmod($stuck, 0755);
        chmod($stuck . '/network-explorer.json', 0644);
    }
    check($published, 'a generation that cannot be pruned does not fail the publication');
    $current = json_decode((string) file_get_contents($root . '/current.json'), true);
    check(is_dir($root . '/' . ($current['basePath'] ?? 'missing')),
        'a failed prune never removes the generation current.json names');
    if ($published && is_dir($stuck)) {
        check(($afterStuck['pruneErrors'] ?? []) !== [], 'the failed removal is reported to the caller');
        check(!array_key_exists('pruneErrors', $current), 'the report is not written into the manifest');
    }
    check(glob($root . '/generations/.staging-*') === [], 'an abandoned staging directory is cleared');
} finally {
    removeFixtureTree($root);
}

finish('ALL SNAPSHOT PUBLISHER TESTS PASS');
