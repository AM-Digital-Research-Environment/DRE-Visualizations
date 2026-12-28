<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

use DreVisualizations\Precompute\{AmiraProfile, CorpusSnapshot, GeneratorPaths, OverviewDashboardGenerator};

$data = array_fill_keys([
    'links', 'reverseLinks', 'childrenOf', 'itemYear', 'itemDate', 'temporal',
    'geo', 'itemSets', 'templateLabels', 'literals', 'primaryMedia',
], []);
$data['items'] = [1 => ['public' => true]];
$data['scope'] = ['type' => 'canonical-site', 'siteId' => 1, 'itemCount' => 1];

// Exercise normal construction rather than reflection on the child class.
$runner = new OverviewDashboardGenerator(
    CorpusSnapshot::fromArray($data),
    AmiraProfile::fromFile(dirname(__DIR__) . '/config/amira-profile.json'),
    new GeneratorPaths(...array_fill(0, 8, sys_get_temp_dir() . '/dre-overview-test/generations/test/item-dashboards')),
    corpusStats: [['k' => 'locations', 'l' => 'Locations', 'n' => 205, 's' => '']],
);
$stats = (new ReflectionMethod($runner, 'buildOverviewStats'))->invoke($runner, 999, 12);
check(($stats[0]['value'] ?? null) === 205 && empty($stats[0]['subtitle']),
    'Canonical counts replace linked-only totals and country subtitles');
check(($stats[0]['label'] ?? null) === 'locations', 'A DRE Search metric with a label key carries the key, not its English label');

$runner = new OverviewDashboardGenerator(
    CorpusSnapshot::fromArray($data),
    AmiraProfile::fromFile(dirname(__DIR__) . '/config/amira-profile.json'),
    new GeneratorPaths(...array_fill(0, 8, sys_get_temp_dir() . '/dre-overview-test/generations/test/item-dashboards')),
    corpusStats: [['k' => 'podcasts', 'l' => 'Podcasts', 'n' => 4, 's' => ''], ['k' => 'newMetric', 'l' => 'New metric', 'n' => 2, 's' => '']],
);
$stats = (new ReflectionMethod($runner, 'buildOverviewStats'))->invoke($runner, 999, 12);
check(array_column($stats, 'label') === ['podcastEpisodes', 'New metric'],
    "Podcasts take the overview's own label key; an unknown metric keeps DRE Search's label");

// Fallback counts without DRE Search include Cluster Chronicles when its set is populated.
$profile = AmiraProfile::fromFile(dirname(__DIR__) . '/config/amira-profile.json');
$fallbackData = $data;
$fallbackData['items'] = [1 => ['public' => true], 2 => ['public' => true], 3 => ['public' => true]];
$fallbackData['scope']['itemCount'] = 3;
$fallbackData['itemSets'] = [
    $profile->itemSet('publications') => [1, 2],
    $profile->itemSet('clusterChronicles') => [3],
];
$fallback = new OverviewDashboardGenerator(
    CorpusSnapshot::fromArray($fallbackData),
    $profile,
    new GeneratorPaths(...array_fill(0, 8, sys_get_temp_dir() . '/dre-overview-test/generations/test/item-dashboards')),
);
$fallbackStats = (new ReflectionMethod($fallback, 'buildOverviewStats'))->invoke($fallback, 1, 0);
$byKey = array_column($fallbackStats, 'value', 'key');
check(($byKey['clusterChronicles'] ?? null) === 1,
    'Fallback overview stats include clusterChronicles when the item set has records');
finish('Canonical overview counts passed.');
