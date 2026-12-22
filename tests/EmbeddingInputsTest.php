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

finish('Embedding inputs passed.');
