<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

use DreVisualizations\Precompute\{AmiraProfile, CorpusSnapshot, GeneratorPaths, MediaDashboardGenerator, ScopedInput};

$root = temporaryDirectory('dre-wc-input-');
mkdir($root, 0775, true);
$scope = ['siteId' => 1, 'revision' => 'rev-1', 'profile' => 'prof-1'];
$write = static function (string $name, array $payload) use ($root, $scope): void {
    file_put_contents(
        $root . '/' . $name . '.php',
        ScopedInput::PREFIX . json_encode(['scope' => $scope] + $payload, JSON_THROW_ON_ERROR),
    );
};

$write('partial', [
    'languages' => ['pt', 'en'],
    'byLang' => [
        'pt' => [],
        'en' => [['name' => 'archive', 'value' => 5]],
    ],
]);
$write('all-empty', [
    'languages' => ['pt'],
    'byLang' => ['pt' => []],
]);

$data = array_fill_keys([
    'links', 'reverseLinks', 'childrenOf', 'itemYear', 'itemDate', 'temporal',
    'geo', 'itemSets', 'templateLabels', 'literals', 'primaryMedia',
], []);
$data['items'] = [1 => ['public' => true]];
$data['scope'] = ['type' => 'canonical-site', 'siteId' => 1, 'itemCount' => 1];

$gen = new MediaDashboardGenerator(
    CorpusSnapshot::fromArray($data),
    AmiraProfile::fromFile(dirname(__DIR__) . '/config/amira-profile.json'),
    GeneratorPaths::forGeneration($root, $root . '/countries.geojson', $root),
    sourceScope: $scope,
);
$read = new ReflectionMethod($gen, 'wordCloudInput');

$partial = $read->invoke($gen, 'partial');
checkSame(['languages' => ['en'], 'byLang' => ['en' => [['name' => 'archive', 'value' => 5]]]], $partial,
    'wordCloudInput drops languages whose bucket is empty');
checkSame(null, $read->invoke($gen, 'all-empty'),
    'wordCloudInput returns null when every language bucket is empty');

finish('Word cloud input filtering passed.');
