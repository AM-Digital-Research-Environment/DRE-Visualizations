<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

// The helper extends Laminas' AbstractHelper; a stand-in keeps this harness free of Omeka.
if (!class_exists(\Laminas\View\Helper\AbstractHelper::class)) {
    eval('namespace Laminas\View\Helper; abstract class AbstractHelper { protected $view; public function setView($v) { $this->view = $v; return $this; } public function getView() { return $this->view; } }');
}

use DreVisualizations\Site\AssetPlans;
use DreVisualizations\View\Helper\DashboardAssets;

/** A head that records script files and JSON payloads in order and drops a repeated src, as Laminas does. */
final class AssetsTestHead
{
    public array $files = [];
    public array $payloads = [];
    public array $stylesheets = [];
    /** The media each link was made for; Laminas's own default is `screen`. */
    public array $media = [];
    public function appendFile($src, $type = null, $attrs = []): self
    {
        if (!in_array($src, $this->files, true)) $this->files[] = $src;
        return $this;
    }
    public function appendScript($script, $type = 'text/javascript', $attrs = []): self
    {
        $this->payloads[] = ['type' => $type, 'id' => $attrs['id'] ?? null, 'json' => json_decode($script, true)];
        return $this;
    }
    public function appendStylesheet($href, $media = 'screen'): self
    {
        $this->media[] = $media;
        if (!in_array($href, $this->stylesheets, true)) $this->stylesheets[] = $href;
        return $this;
    }
}

final class AssetsTestView
{
    public AssetsTestHead $head;
    public function __construct() { $this->head = new AssetsTestHead(); }
    public function headScript(): AssetsTestHead { return $this->head; }
    public function headLink(): AssetsTestHead { return $this->head; }
    public function assetUrl(string $path, ?string $module = null): string { return $path; }
    public function currentSite() { return null; }
}

function assetsHelper(AssetsTestView $view): DashboardAssets
{
    $helper = new DashboardAssets();
    $helper->setView($view);
    // The i18n and basemap payload needs Omeka services; it is not what is tested here.
    (new ReflectionProperty(DashboardAssets::class, 'pageConfigInjected'))->setValue($helper, true);
    return $helper;
}

// An item-page block asks for its plan before Module::addAssets runs: DRE-theme
// renders the blocks before `view.show.before`, so the prelude must still come first.
$view = new AssetsTestView();
$helper = assetsHelper($view);
$helper(['plan' => 'dashboard']);
$helper(['plan' => 'prelude']); // Module::addAssets, later
$core = array_search('js/dashboard-core.min.js', $view->head->files, true);
$first = array_search('js/graph-canvas.min.js', $view->head->files, true);
$controller = array_search('js/dashboard.min.js', $view->head->files, true);
check($core !== false && $first !== false && $core < $first,
    'the core precedes the graph renderers when a block asks first');
check($controller !== false && $core < $controller, 'the core precedes the dashboard controller');
check(count(array_keys($view->head->files, 'js/dashboard-core.min.js', true)) === 1, 'the core is emitted once');
check(count($view->head->payloads) === 1, 'a plan emitted twice publishes its library URLs once');
check($view->head->stylesheets === ['css/dre-tokens-fallback.min.css', 'css/dre-visualizations.min.css'],
    'the token fallbacks, then the minified stylesheet, are each linked once');
check(array_unique($view->head->media) === ['all'], 'both are linked for print as well as screen');

// The usual order (prelude by the listener, then the block) is unchanged.
$view = new AssetsTestView();
$helper = assetsHelper($view);
$helper(['plan' => 'prelude']);
$helper(['plan' => 'dashboard']);
check(array_search('js/dashboard-core.min.js', $view->head->files, true) === 0,
    'with the prelude already emitted, nothing is moved');

// The configuration travels as JSON payloads with distinct ids.
$payload = $view->head->payloads[0] ?? [];
check(($payload['type'] ?? '') === 'application/json' && ($payload['id'] ?? '') === 'rv-config-1',
    'library URLs are inert JSON, never inline script');
check(($payload['json']['libs']['d3'] ?? null) === AssetPlans::manifest()['libs']['d3'],
    'the d3 stack is published as its ordered list');

// The network explorer and What's New load their libraries on demand
// (ns.ensureLibs), like the other dashboards: the core first, no vendor file.
foreach (['network' => 'js/dashboard-network-explorer.min.js', 'whatsNew' => 'js/dashboard-whats-new.min.js'] as $plan => $controller) {
    $view = new AssetsTestView();
    $helper = assetsHelper($view);
    $helper(['plan' => $plan]);
    $files = $view->head->files;
    check(($files[0] ?? null) === 'js/dashboard-core.min.js'
        && array_filter($files, static fn (string $file): bool => str_starts_with($file, 'vendor/')) === [],
        $plan . ' loads the core first and no library eagerly');
    check(end($files) === $controller, $plan . ': the controller loads last');
}

// A block's own CSS is linked by its plan alone, after the shared stylesheet
// whose aliases it reads: the shared one loads on every item page.
$view = new AssetsTestView();
assetsHelper($view)(['plan' => 'remembered']);
check($view->head->stylesheets === ['css/dre-tokens-fallback.min.css', 'css/dre-visualizations.min.css', 'css/remembered.min.css'],
    'Africa Re:Membered links its own stylesheet, last');
check(array_unique($view->head->media) === ['all'], 'its own stylesheet is linked for print as well as screen');

// A wrong name fails loudly instead of loading nothing.
foreach ([['plan' => 'no-such-plan'], ['cdn' => true], ['plan' => 'dashboard', 'controller' => 'x']] as $options) {
    $threw = false;
    try { assetsHelper(new AssetsTestView())($options); } catch (InvalidArgumentException) { $threw = true; }
    check($threw, 'rejects ' . json_encode($options));
}

// Every plan resolves to files that exist, and every `after` names a plan.
$manifest = AssetPlans::manifest();
$root = dirname(__DIR__) . '/asset/';
check(is_file($root . $manifest['stylesheet']), 'the stylesheet exists');
check(is_file($root . $manifest['tokenFallback']), 'the token-fallback stylesheet exists');
foreach ($manifest['plans'] as $name => $plan) {
    $missing = array_filter(AssetPlans::scripts($name), static fn (string $path): bool => !is_file($root . $path));
    check($missing === [], "plan $name: every script exists" . ($missing ? ' (missing ' . implode(', ', $missing) . ')' : ''));
    if (isset($plan['after'])) check(isset($manifest['plans'][$plan['after']]), "plan $name: after names a plan");
    foreach ($plan['styles'] ?? [] as $path) check(is_file($root . $path), "plan $name: $path exists");
    foreach ($plan['publish'] ?? [] as $key) {
        check(isset($manifest['libs'][$key]), "plan $name: publishes a known library ($key)");
    }
}
foreach ($manifest['libs'] as $key => $paths) {
    foreach ((array) $paths as $path) check(is_file($root . $path), "library $key: $path exists");
}

finish('Dashboard assets passed.');
