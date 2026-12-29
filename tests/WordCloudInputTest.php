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

// End-to-end fallback when no committed word-cloud input matches the live
// scope: YouTube and Podcasts must still distinguish languages by dcterms:language.
$outRoot = temporaryDirectory('dre-wc-fallback-');
mkdir($outRoot, 0775, true);
$profile = AmiraProfile::fromFile(dirname(__DIR__) . '/config/amira-profile.json');
$ytSet = $profile->itemSet('youtube');
$podSet = $profile->itemSet('podcasts');
$fallbackData = array_fill_keys([
    'reverseLinks', 'childrenOf', 'itemYear', 'itemDate', 'temporal',
    'geo', 'templateLabels', 'primaryMedia',
], []);
$fallbackData['items'] = [
    10 => ['title' => 'English', 'template_id' => 6, 'class_term' => '', 'class_label' => '', 'created' => '2025-01-01', 'public' => true],
    11 => ['title' => 'French', 'template_id' => 6, 'class_term' => '', 'class_label' => '', 'created' => '2025-01-01', 'public' => true],
    12 => ['title' => 'German', 'template_id' => 6, 'class_term' => '', 'class_label' => '', 'created' => '2025-01-01', 'public' => true],
    13 => ['title' => 'Swahili', 'template_id' => 6, 'class_term' => '', 'class_label' => '', 'created' => '2025-01-01', 'public' => true],
    101 => ['title' => 'Video EN', 'template_id' => 22, 'class_term' => '', 'class_label' => '', 'created' => '2025-01-02', 'public' => true],
    102 => ['title' => 'Video FR', 'template_id' => 22, 'class_term' => '', 'class_label' => '', 'created' => '2025-01-03', 'public' => true],
    103 => ['title' => 'Video EN+FR', 'template_id' => 22, 'class_term' => '', 'class_label' => '', 'created' => '2025-01-04', 'public' => true],
    104 => ['title' => 'Video DE', 'template_id' => 22, 'class_term' => '', 'class_label' => '', 'created' => '2025-01-05', 'public' => true],
    105 => ['title' => 'Video SW', 'template_id' => 22, 'class_term' => '', 'class_label' => '', 'created' => '2025-01-06', 'public' => true],
    201 => ['title' => 'Pod EN 1', 'template_id' => 21, 'class_term' => '', 'class_label' => '', 'created' => '2025-01-02', 'public' => true],
    202 => ['title' => 'Pod EN 2', 'template_id' => 21, 'class_term' => '', 'class_label' => '', 'created' => '2025-01-03', 'public' => true],
    203 => ['title' => 'Pod FR', 'template_id' => 21, 'class_term' => '', 'class_label' => '', 'created' => '2025-01-04', 'public' => true],
];
$fallbackData['itemSets'] = [
    $ytSet => [101, 102, 103, 104, 105],
    $podSet => [201, 202, 203],
];
$fallbackData['links'] = [
    101 => [['dcterms:language', 'Language', 10]],
    102 => [['dcterms:language', 'Language', 11]],
    103 => [['dcterms:language', 'Language', 10], ['dcterms:language', 'Language', 11]],
    104 => [['dcterms:language', 'Language', 12]],
    105 => [['dcterms:language', 'Language', 13]],
    201 => [['dcterms:language', 'Language', 10]],
    202 => [['dcterms:language', 'Language', 10]],
    203 => [['dcterms:language', 'Language', 11]],
];
$fallbackData['literals'] = [
    101 => ['bibo:content' => ['[00:00:04] Ute Fendler: The colonial archive and the memory of the archive.']],
    102 => ['bibo:content' => ['[00:00:05] Jean-Luc: La mémoire de la ville et les archives de la ville.']],
    103 => ['bibo:content' => ["[00:00:05] Host: The archive of the city is the memory of the archive.\n[00:01:00] Invité: La ville et la mémoire dans les récits de la ville."]],
    104 => ['bibo:content' => ['[00:00:04] Moderator: Die Geschichte der Stadt und die Geschichte im Museum.']],
    105 => ['bibo:content' => ['[00:00:08] Clarissa Vierke: Asalamu alaykum na watu na mji na bahari na mji.']],
    201 => ['bibo:content' => ['[00:00:08] Announcer: The heritage of the archive and the heritage of music.']],
    202 => ['bibo:content' => ['[00:00:08] Host: The heritage of music in the colonial archive.']],
    203 => ['bibo:content' => ['[00:00:08] Animatrice: Le théâtre et la mémoire du théâtre africain.']],
];
$fallbackData['scope'] = ['type' => 'canonical-site', 'siteId' => 1, 'itemCount' => count($fallbackData['items'])];

$fallbackGen = new MediaDashboardGenerator(
    CorpusSnapshot::fromArray($fallbackData),
    $profile,
    GeneratorPaths::forGeneration($outRoot, dirname(__DIR__) . '/asset/data/geo/countries.geojson', $outRoot . '/no-wordclouds'),
    sourceScope: $scope,
);
$fallbackGen->generate();

$ytOut = json_decode((string) file_get_contents($outRoot . '/item-dashboards/youtube.json'), true, 512, JSON_THROW_ON_ERROR);
$ytWc = $ytOut['transcriptWordcloud'] ?? null;
checkSame(['en', 'fr', 'de'], $ytWc['languages'] ?? null,
    'YouTube fallback builds per-language transcript clouds and omits unsupported languages');
$ytEn = array_column($ytWc['byLang']['en'] ?? [], 'value', 'name');
$ytFr = array_column($ytWc['byLang']['fr'] ?? [], 'value', 'name');
checkSame(4, $ytEn['archive'] ?? null, 'YouTube fallback aggregates English and bilingual English turns');
check(!isset($ytEn['ute'], $ytEn['fendler'], $ytEn['ville']),
    'YouTube fallback strips speaker headers and keeps French words out of English');
checkSame(4, $ytFr['ville'] ?? null, 'YouTube fallback aggregates French and bilingual French turns');

$podOut = json_decode((string) file_get_contents($outRoot . '/item-dashboards/podcasts.json'), true, 512, JSON_THROW_ON_ERROR);
$podWc = $podOut['transcriptWordcloud'] ?? null;
checkSame(['en', 'fr'], $podWc['languages'] ?? null,
    'Podcasts fallback builds per-language transcript clouds');

finish('Word cloud input filtering passed.');
