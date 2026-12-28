<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

use DreVisualizations\Precompute\EmbeddingInputs;
use DreVisualizations\Precompute\ScopedInput;

const INPUTS_API = 'https://api.github.com/repos/' . EmbeddingInputs::REPOSITORY . '/releases?per_page=100';
const INPUTS_DOWNLOADS = 'https://github.com/' . EmbeddingInputs::REPOSITORY . '/releases/download/';

function inputsEnvelope(string $revision, string $name): string
{
    return ScopedInput::PREFIX . json_encode(['scope' => ['siteId' => 1, 'revision' => $revision, 'profile' => 'p'], 'name' => $name]);
}

/** A release listing entry plus the downloads it points to. */
function inputsRelease(array &$web, string $tag, string $publishedAt, string $revision, ?string $base = null, ?string $createdAt = null): array
{
    $assets = [];
    foreach (['map', 'similar', 'report', 'source-state'] as $name) {
        $url = ($base ?? INPUTS_DOWNLOADS) . $tag . '/' . $name . ($name === 'source-state' ? '.json' : '.php');
        $web[$url] = $name === 'source-state' ? '{}' : inputsEnvelope($revision, $name . '@' . $tag);
        $assets[] = ['name' => basename($url), 'browser_download_url' => $url];
    }
    // created_at is the target commit's date, so it defaults to one shared by
    // every build: only published_at may order them.
    return ['tag_name' => $tag, 'draft' => false, 'created_at' => $createdAt ?? '2026-10-01T00:00:00Z',
        'published_at' => $publishedAt, 'assets' => $assets];
}

$root = temporaryDirectory('dre-embedding-inputs-');
$web = [];
$clock = 1_000_000;
$fetch = static function (string $url) use (&$web): ?string {
    return $web[$url] ?? null;
};
$inputs = new EmbeddingInputs($root . '/embedding-inputs', $fetch, static function () use (&$clock): int {
    return $clock;
});
$scope = ['siteId' => 1, 'revision' => 'r1', 'profile' => 'p'];

// Listed newest-last on purpose, and both built on one commit (one created_at,
// and a later one on the older build): the newest is chosen by published_at.
$web[INPUTS_API] = json_encode([
    inputsRelease($web, 'semantic-inputs-7', '2026-10-15T00:00:00Z', 'r1', null, '2026-10-02T00:00:00Z'),
    inputsRelease($web, 'semantic-inputs-8', '2026-10-16T00:00:00Z', 'r1'),
    ['tag_name' => 'v2.39.0', 'draft' => false, 'created_at' => '2026-10-17T00:00:00Z', 'published_at' => '2026-10-17T00:00:00Z', 'assets' => []],
]);
check($inputs->currentDirectory() === null, 'nothing is installed before the first look');
check($inputs->refresh($scope) === 'installed', 'the newest build for this revision is installed');
$dir = $inputs->currentDirectory();
check($dir !== null && basename($dir) === 'semantic-inputs-8', 'the newest release wins whatever the listing order');
check(ScopedInput::read($dir . '/similar.php', $scope)['name'] === 'similar@semantic-inputs-8', 'every file comes from that one build');
check(!is_file($dir . '/source-state.php') && !is_file($dir . '/source-state.json'), 'only the three inputs are kept');
check($inputs->status($scope)['matches'] === true, 'the status reports a build for the current revision');

check($inputs->refresh($scope) === 'throttled', 'a second look within the interval is skipped');
$clock += EmbeddingInputs::CHECK_EVERY;

// A look that dies on the way (here an uncaught error from the fetcher, as a
// timeout would) still counts: the throttle is recorded before the request.
$calls = 0;
$dying = new EmbeddingInputs($root . '/embedding-inputs', static function () use (&$calls): ?string {
    $calls++;
    throw new LogicException('connection dropped');
}, static fn (): int => $clock);
try {
    $dying->refresh($scope);
} catch (LogicException) {
}
check($calls === 1 && $dying->refresh($scope) === 'throttled' && $calls === 1,
    'a look that failed mid-request is throttled like any other: no second outbound request');
$clock += EmbeddingInputs::CHECK_EVERY;
check($inputs->refresh($scope) === 'current', 'the installed build is not downloaded again');

// A build for another revision (made before something became private) is never installed.
$web[INPUTS_API] = json_encode([inputsRelease($web, 'semantic-inputs-9', '2026-10-18T00:00:00Z', 'r0')]);
$clock += EmbeddingInputs::CHECK_EVERY;
check($inputs->refresh($scope) === 'none', 'a build for another revision is left on GitHub');
check(basename((string) $inputs->currentDirectory()) === 'semantic-inputs-8', 'the installed build stays');
$moved = ['siteId' => 1, 'revision' => 'r2', 'profile' => 'p'];
check($inputs->status($moved)['matches'] === false, 'the status reports a build for an older revision');

// Assets must come from this repository's own release downloads.
$web[INPUTS_API] = json_encode([inputsRelease($web, 'semantic-inputs-10', '2026-10-19T00:00:00Z', 'r1', 'https://evil.example/')]);
$clock += EmbeddingInputs::CHECK_EVERY;
check($inputs->refresh($scope) === 'none', 'assets hosted elsewhere are ignored');

// A failed download records the error and keeps the installed build.
$web[INPUTS_API] = json_encode([inputsRelease($web, 'semantic-inputs-11', '2026-10-20T00:00:00Z', 'r1')]);
unset($web[INPUTS_DOWNLOADS . 'semantic-inputs-11/similar.php']);
$clock += EmbeddingInputs::CHECK_EVERY;
check($inputs->refresh($scope) === 'error', 'a failed download is an error');
$status = $inputs->status($scope);
check(str_contains((string) $status['error'], 'similar.php') && $status['tag'] === 'semantic-inputs-8', 'the error is recorded and the build kept');
// A file GitHub lists as too large is refused before it is downloaded.
$huge = inputsRelease($web, 'semantic-inputs-11', '2026-10-20T00:00:00Z', 'r1');
$huge['assets'][0]['size'] = 65 * 1024 * 1024;
$web[INPUTS_API] = json_encode([$huge]);
$clock += EmbeddingInputs::CHECK_EVERY;
check($inputs->refresh($scope) === 'error' && str_contains((string) $inputs->status($scope)['error'], 'too large'),
    'an oversized file is refused from its listing');
unset($web[INPUTS_API]);
$clock += EmbeddingInputs::CHECK_EVERY;
check($inputs->refresh($scope) === 'error', 'an unreachable GitHub is an error, not a crash');

// Installing more builds keeps only the current one and the one before it.
foreach ([12, 13] as $n) {
    $web[INPUTS_API] = json_encode([inputsRelease($web, 'semantic-inputs-' . $n, '2026-10-2' . $n % 10 . 'T00:00:00Z', 'r1')]);
    $clock += EmbeddingInputs::CHECK_EVERY;
    check($inputs->refresh($scope) === 'installed', "build $n is installed");
}
$kept = array_values(array_filter(scandir($root . '/embedding-inputs'), static fn (string $name): bool => str_starts_with($name, 'semantic-inputs-')));
sort($kept);
check($kept === ['semantic-inputs-12', 'semantic-inputs-13'], 'older builds are pruned');
check($inputs->status($scope)['error'] === null, 'a successful look clears the error');

check(ScopedInput::parse(str_replace("\n", "\r\n", inputsEnvelope('r1', 'x')), $scope) !== null, 'parse accepts CRLF envelopes');
check(ScopedInput::parse('{"scope":{"siteId":1,"revision":"r1","profile":"p"}}', $scope) === null, 'parse rejects plain JSON');
check(preg_match('/^[a-f0-9]{64}$/', ScopedInput::profileHash()) === 1, 'the profile hash is a sha256');

// Pagination: a build pushed onto page 2 by 100 module releases is still found.
$moduleReleases = [];
for ($i = 1; $i <= 100; $i++) {
    $moduleReleases[] = [
        'tag_name' => 'v2.' . $i . '.0',
        'draft' => false,
        'created_at' => sprintf('2026-11-%02dT00:00:00Z', max(1, 30 - intdiv($i, 4))),
        'published_at' => '2026-11-30T00:00:00Z',
        'assets' => [],
    ];
}
$web[INPUTS_API] = json_encode($moduleReleases);
$web[INPUTS_API . '&page=2'] = json_encode([
    inputsRelease($web, 'semantic-inputs-14', '2026-12-01T00:00:00Z', 'r1', null, '2026-10-30T00:00:00Z'),
]);
$clock += EmbeddingInputs::CHECK_EVERY;
check($inputs->refresh($scope) === 'installed', 'a build on page 2 behind 100 module releases is installed');
check(basename((string) $inputs->currentDirectory()) === 'semantic-inputs-14', 'page 2 build becomes current');

// A created_at tie split across page 1 and page 2 still picks the newer published_at on page 2.
$tiePage1 = array_slice($moduleReleases, 0, 99);
$tiePage1[] = inputsRelease($web, 'semantic-inputs-15', '2026-12-02T01:00:00Z', 'r1', null, '2026-11-05T00:00:00Z');
$web[INPUTS_API] = json_encode($tiePage1);
$web[INPUTS_API . '&page=2'] = json_encode([
    inputsRelease($web, 'semantic-inputs-16', '2026-12-03T01:00:00Z', 'r1', null, '2026-11-05T00:00:00Z'),
]);
$clock += EmbeddingInputs::CHECK_EVERY;
check($inputs->refresh($scope) === 'installed', 'a newer build sharing created_at on page 2 is installed');
check(basename((string) $inputs->currentDirectory()) === 'semantic-inputs-16', 'page 2 tie-break wins by published_at');

// When page 1 already has a build and ends on an older created_at, page 2 is never fetched.
$page1Done = [inputsRelease($web, 'semantic-inputs-17', '2026-12-04T00:00:00Z', 'r1', null, '2026-12-04T00:00:00Z')];
for ($i = 1; $i <= 99; $i++) {
    $page1Done[] = [
        'tag_name' => 'v1.' . $i . '.0',
        'draft' => false,
        'created_at' => '2026-10-01T00:00:00Z',
        'published_at' => '2026-10-01T00:00:00Z',
        'assets' => [],
    ];
}
$web[INPUTS_API] = json_encode($page1Done);
unset($web[INPUTS_API . '&page=2']);
$fetchedUrls = [];
$countingInputs = new EmbeddingInputs($root . '/embedding-inputs', static function (string $url) use (&$web, &$fetchedUrls): ?string {
    $fetchedUrls[] = $url;
    return $web[$url] ?? null;
}, static function () use (&$clock): int {
    return $clock;
});
$clock += EmbeddingInputs::CHECK_EVERY;
check($countingInputs->refresh($scope) === 'installed', 'a build on page 1 installs without needing page 2');
check(!in_array(INPUTS_API . '&page=2', $fetchedUrls, true), 'page 2 is not requested when page 1 already ends before the match');

finish('Embedding inputs passed.');
