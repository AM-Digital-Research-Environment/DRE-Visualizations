<?php
declare(strict_types=1);
require rtrim($argv[1], '/\\') . '/vendor/autoload.php';
require dirname(__DIR__) . '/bootstrap.php';
require dirname(__DIR__, 2) . '/Module.php';

use DreVisualizations\Precompute\{SnapshotStore, SnapshotPublisher, JsonArtifactWriter};
use DreVisualizations\Controller\Site\DataController;
use DreVisualizations\Site\BlockLayout\AfricaRemembered;
use Laminas\Mvc\Controller\Plugin\AbstractPlugin;

$root = sys_get_temp_dir() . '/dre-core-' . bin2hex(random_bytes(6));
putenv('DRE_VISUALIZATIONS_DATA_DIR=' . $root);
$store = new SnapshotStore($root);
$site = new class {
    public int $siteId = 1;
    public bool $public = true;
    public string $slug = 'amira';
    public function id() { return $this->siteId; }
    public function slug() { return $this->slug; }
    public function isPublic() { return $this->public; }
};
// The canonical site (1, "amira") and its translation (3, "traduction"), as the
// Internationalisation module groups them; site 2 belongs to no group.
$siteDb = Doctrine\DBAL\DriverManager::getConnection(['driver' => 'pdo_sqlite', 'memory' => true]);
$siteDb->executeStatement('CREATE TABLE site (id INTEGER, title TEXT, slug TEXT, is_public INTEGER)');
$siteDb->executeStatement("INSERT INTO site VALUES (1, 'AMIRA', 'amira', 1), (2, 'Other', 'other', 1), (3, 'AMIRA (fr)', 'traduction', 1)");
$canonicalSite = new DreVisualizations\Service\CanonicalSite($siteDb, new class implements Omeka\Settings\SettingsInterface {
    public function set($id, $value) {}
    public function delete($id) {}
    public function get($id, $default = null) {
        $group = ['amira', 'traduction'];
        return match ($id) {
            DreVisualizations\Module::SETTING_SITE_ID => 1,
            'internationalisation_site_groups' => ['amira' => $group, 'traduction' => $group],
            default => $default,
        };
    }
});
$plugins = new Laminas\Mvc\Controller\PluginManager(new Laminas\ServiceManager\ServiceManager());
$plugins->setService('currentSite', new class($site) extends AbstractPlugin {
    public function __construct(private object $site) {}
    public function __invoke() { return $this->site; }
});
$plugins->setService('settings', new class extends AbstractPlugin {
    public function __invoke() { return $this; }
    public function get($key, $default = null) { return 1; }
});
$controller = new DataController($canonicalSite);
$controller->setPluginManager($plugins);
$request = static function (string $path) use ($controller): Laminas\Http\Response {
    $event = new Laminas\Mvc\MvcEvent();
    $event->setRequest((new Laminas\Http\PhpEnvironment\Request())->setMethod('GET'));
    $event->setResponse(new Laminas\Http\PhpEnvironment\Response());
    $event->setRouteMatch(new Laminas\Router\RouteMatch(['path' => $path]));
    $controller->setEvent($event);
    return $controller->indexAction();
};
try {
    $defaults = AfricaRemembered::settings([]);
    verify($defaults['atlas'] && $defaults['bow'] && $defaults['listening'] && $defaults['paths'],
        'The editor defaults to the complete experience');
    foreach (['atlas', 'bow', 'listening', 'paths'] as $enabled) {
        $parts = ['atlas' => '0', 'bow' => '0', 'listening' => '0', 'paths' => '0'];
        $parts[$enabled] = '1';
        $only = AfricaRemembered::settings($parts);
        verify(array_keys(array_filter(array_intersect_key($only, $parts))) === [$enabled],
            'The editor can enable just ' . $enabled);
    }
    $options = AfricaRemembered::settings(['first' => '-3', 'view' => 'untrusted', 'set' => ['foo']]);
    verify($options['first'] === '' && $options['view'] === 'flight' && $options['set'] === '',
        'Invalid record, view and set values fall back safely');

    $source = $request('source.json');
    verify($source->getStatusCode() === 200 && isset(json_decode($source->getContent(), true)['revision']), 'Source endpoint exposes the canonical revision');
    $publish = static function () use ($root): array {
        return (new SnapshotPublisher($root, 1, 'test', 0.0))->publish(static function ($dir): array {
            $writer = new JsonArtifactWriter();
            $writer->write($dir . '/item-dashboards/projects-index.json', []);
            $writer->write($dir . '/item-dashboards/collection-overview.json', ['totalItems' => 1]);
            $writer->write($dir . '/network-explorer.json', []);
            return ['sourceCounts' => ['items' => 1]];
        });
    };
    $old = $publish();
    $current = $publish();
    verify($request('generations/' . $old['generationId'] . '/network-explorer.json')->getStatusCode() === 404, 'Retained old URL is inaccessible');
    $response = $request('generations/' . $current['generationId'] . '/network-explorer.json');
    verify($response->getStatusCode() === 200 && str_contains($response->getHeaders()->get('Cache-Control')->getFieldValue(), 'no-store'), 'Current artifact is served with no-store');
    verify($response instanceof Laminas\Http\Response\Stream && $response->getBody() === '[]', 'Artifacts stream from the open file');
    $site->public = false;
    verify($request('current.json')->getStatusCode() === 404, 'Private site denied even for a privileged viewer');
    $site->public = true; $site->siteId = 2; $site->slug = 'other';
    verify($request('current.json')->getStatusCode() === 404, 'Noncanonical site denied');
    $site->siteId = 3; $site->slug = 'traduction';
    verify($request('current.json')->getStatusCode() === 200, 'A translation of the canonical site is served its snapshot');
    $site->siteId = 1; $site->slug = 'amira';
    $shared = new Laminas\EventManager\SharedEventManager();
    (new DreVisualizations\Module())->attachListeners($shared);
    $fresh = static fn (): bool => $store->reading(fn () => $store->isFresh());
    foreach (['Item' => 'items', 'Media' => 'media', 'ItemSet' => 'item_sets', 'Site' => 'sites'] as $name => $resource) {
        $publish();
        $events = new Laminas\EventManager\EventManager($shared, ['Omeka\\Api\\Adapter\\' . $name . 'Adapter']);
        $apiRequest = new Omeka\Api\Request(Omeka\Api\Request::CREATE, $resource);
        $events->trigger('api.create.pre', null, ['request' => $apiRequest]);
        verify($request('current.json')->getStatusCode() === 200 && !$fresh(), $name . ' API write keeps serving the snapshot, now stale');
        try {
            $publish();
            throw new RuntimeException('Published during a source write');
        } catch (RuntimeException $e) {
            verify(str_contains($e->getMessage(), 'source write'), 'Active API write blocks publication');
        }
        $events->trigger('api.create.post', null, ['request' => $apiRequest, 'response' => new Omeka\Api\Response()]);
        verify($request('current.json')->getStatusCode() === 200 && !$fresh(), $name . ' write leaves a stale snapshot served after .post');
        $publish();
        verify($request('current.json')->getStatusCode() === 200 && $fresh(), $name . ' write releases its lock after .post');
    }

    // Updates compare what the public could see before (the database) and after (the entities).
    $db = Doctrine\DBAL\DriverManager::getConnection(['driver' => 'pdo_sqlite', 'memory' => true]);
    foreach (['CREATE TABLE resource (id INTEGER PRIMARY KEY, is_public INTEGER)',
        'CREATE TABLE value (id INTEGER, resource_id INTEGER, property_id INTEGER, type TEXT, lang TEXT, value TEXT, uri TEXT, value_resource_id INTEGER, is_public INTEGER)',
        'CREATE TABLE media (id INTEGER, item_id INTEGER)'] as $sql) $db->executeStatement($sql);
    $db->insert('resource', ['id' => 1, 'is_public' => 1]);
    $db->insert('resource', ['id' => 10, 'is_public' => 1]);
    $db->insert('media', ['id' => 10, 'item_id' => 1]);
    $db->insert('value', ['id' => 1, 'resource_id' => 1, 'property_id' => 1, 'type' => 'literal', 'value' => 'Title', 'is_public' => 1]);
    $db->insert('value', ['id' => 2, 'resource_id' => 1, 'property_id' => 2, 'type' => 'literal', 'value' => 'Abstract', 'is_public' => 1]);
    $services = new Laminas\ServiceManager\ServiceManager();
    $services->setService('Omeka\Connection', $db);
    $adapter = new class($services) {
        public function __construct(private Laminas\ServiceManager\ServiceManager $services) {}
        public function getServiceLocator() { return $this->services; }
    };
    $entity = static fn (bool $public, bool $abstractPublic = true, bool $mediaPublic = true): object => new class($public, $abstractPublic, $mediaPublic) {
        public function __construct(private bool $public, private bool $abstractPublic, private bool $mediaPublic) {}
        public function getId() { return 1; }
        public function isPublic() { return $this->public; }
        public function getValues() {
            $value = static fn (int $property, string $text, bool $public): object => new class($property, $text, $public) {
                public function __construct(private int $property, private string $text, private bool $public) {}
                public function getProperty() { return new class($this->property) { public function __construct(private int $id) {} public function getId() { return $this->id; } }; }
                public function getType() { return 'literal'; }
                public function getLang() { return null; }
                public function getValue() { return $this->text; }
                public function getUri() { return null; }
                public function getValueResource() { return null; }
                public function isPublic() { return $this->public; }
            };
            return [$value(1, 'Title', true), $value(2, 'Abstract', $this->abstractPublic)];
        }
        public function getMedia() {
            return [new class($this->mediaPublic) {
                public function __construct(private bool $public) {}
                public function getId() { return 10; }
                public function isPublic() { return $this->public; }
            }];
        }
    };
    $events = new Laminas\EventManager\EventManager($shared, ['Omeka\\Api\\Adapter\\ItemAdapter']);
    $update = static function (object $after, ?object $target = null) use ($events, $adapter): void {
        $apiRequest = (new Omeka\Api\Request(Omeka\Api\Request::UPDATE, 'items'))->setId(1);
        $events->trigger('api.update.pre', $target ?? $adapter, ['request' => $apiRequest]);
        $events->trigger('api.update.post', $target ?? $adapter, ['request' => $apiRequest, 'response' => new Omeka\Api\Response($after)]);
    };
    foreach ([
        'An update that keeps everything public keeps serving' => [$entity(true), 200],
        'Making the item private withdraws publication' => [$entity(false), 404],
        'Making a public value private withdraws publication' => [$entity(true, false), 404],
        'Making a public medium private withdraws publication' => [$entity(true, true, false), 404],
    ] as $message => [$after, $status]) {
        $publish();
        $update($after);
        verify($request('current.json')->getStatusCode() === $status, $message);
    }
    verify($store->reading(fn () => $store->refreshAllowed()), 'The automatic refresh may republish after a privatising write');
    $publish();
    $update($entity(true), new class {});
    verify($request('current.json')->getStatusCode() === 404, 'An update whose earlier state cannot be read is treated as privatising');
    // What the update did must be readable too, or it is treated as privatising.
    $updateWith = static function (mixed $id, array $postParams) use ($events, $adapter): void {
        $apiRequest = (new Omeka\Api\Request(Omeka\Api\Request::UPDATE, 'items'))->setId($id);
        $events->trigger('api.update.pre', $adapter, ['request' => $apiRequest]);
        $events->trigger('api.update.post', $adapter, ['request' => $apiRequest] + $postParams);
    };
    foreach ([
        'An update without a readable result is treated as privatising' => [1, []],
        'An update whose result omits the record is treated as privatising' => [1, ['response' => new Omeka\Api\Response([])]],
        'An update of an id the database cannot look up is treated as privatising' => ['not-an-id', ['response' => new Omeka\Api\Response([])]],
    ] as $message => [$id, $postParams]) {
        $publish();
        $updateWith($id, $postParams);
        verify($request('current.json')->getStatusCode() === 404, $message);
    }

    // A write that throws never fires .post; its lock must die with the request.
    $events = new Laminas\EventManager\EventManager($shared, ['Omeka\\Api\\Adapter\\ItemAdapter']);
    $failed = new Omeka\Api\Request(Omeka\Api\Request::CREATE, 'items');
    $events->trigger('api.create.pre', null, ['request' => $failed]);
    unset($failed);
    gc_collect_cycles();
    $publish();
    verify($request('current.json')->getStatusCode() === 200, 'An abandoned write does not keep blocking publication');
    $head = (function () use ($plugins, $canonicalSite): Laminas\Http\Response {
        // dispatch(), unlike indexAction(), installs this request on the controller.
        $headController = new DataController($canonicalSite);
        $headController->setPluginManager($plugins);
        $event = new Laminas\Mvc\MvcEvent();
        $event->setRouteMatch(new Laminas\Router\RouteMatch(['action' => 'index', 'path' => 'current.json']));
        $headController->setEvent($event);
        $headController->dispatch((new Laminas\Http\PhpEnvironment\Request())->setMethod('HEAD'), new Laminas\Http\PhpEnvironment\Response());
        return $event->getResult();
    })();
    verify($head->getStatusCode() === 200 && $head->getContent() === '', 'HEAD answers without a body');
    // Basemap credit is required for a basemap style, not for a glyph template.
    $glyphsOnly = DreVisualizations\Form\ConfigValues::fromPost([DreVisualizations\Module::SETTING_MAP_GLYPHS => 'https://fonts.example/{fontstack}/{range}.pbf']);
    verify($glyphsOnly instanceof DreVisualizations\Form\ConfigValues, 'A glyph template alone needs no basemap attribution');
    verify(is_string(DreVisualizations\Form\ConfigValues::fromPost([DreVisualizations\Module::SETTING_BASEMAP_DARK => 'https://tiles.example/dark.json'])),
        'A basemap style without attribution is refused');
    $config = (new DreVisualizations\Module())->getConfig();
    $route = Laminas\Router\Http\Segment::factory($config['router']['routes']['site']['child_routes']['dre-data']['options']);
    $url = $route->assemble(['path' => 'generations/' . $current['generationId'] . '/network-explorer.json']);
    $http = new Laminas\Http\Request(); $http->setUri('https://example.test' . $url);
    verify($route->match($http)?->getParam('path') === 'generations/' . $current['generationId'] . '/network-explorer.json', 'Nested data path routes and assembles correctly');

    // Off-site writes (e.g. a separate site such as ICDL on the same instance)
    // must neither withdraw nor stale the canonical site's published snapshot.
    foreach ([
        'CREATE TABLE item_site (item_id INTEGER, site_id INTEGER)',
        'CREATE TABLE site_item_set (site_id INTEGER, item_set_id INTEGER)',
        'CREATE TABLE item_item_set (item_id INTEGER, item_set_id INTEGER)',
    ] as $sql) $db->executeStatement($sql);
    $db->insert('item_site', ['item_id' => 1, 'site_id' => 1]);
    $db->insert('resource', ['id' => 2, 'is_public' => 1]);
    $db->insert('item_site', ['item_id' => 2, 'site_id' => 3]);
    $db->insert('resource', ['id' => 20, 'is_public' => 1]);
    $db->insert('media', ['id' => 20, 'item_id' => 2]);
    $db->insert('resource', ['id' => 30, 'is_public' => 1]);
    $db->insert('site_item_set', ['site_id' => 3, 'item_set_id' => 30]);
    $db->insert('item_item_set', ['item_id' => 2, 'item_set_id' => 30]);
    $services->setService('Omeka\Settings', new class {
        public function get(string $key, mixed $default = null): mixed {
            return $key === DreVisualizations\Module::SETTING_SITE_ID ? 1 : $default;
        }
    });
    $offSiteItem = static fn (int $id, bool $public, array $siteIds): object => new class($id, $public, $siteIds) {
        public function __construct(private int $id, private bool $public, private array $siteIds) {}
        public function getId() { return $this->id; }
        public function isPublic() { return $this->public; }
        public function getValues() { return []; }
        public function getMedia() { return []; }
        public function getSites() {
            return array_map(static fn (int $sid): object => new class($sid) {
                public function __construct(private int $sid) {}
                public function getId() { return $this->sid; }
            }, $this->siteIds);
        }
    };
    $publish();
    verify($fresh(), 'Canonical snapshot starts fresh before off-site writes');
    // Privatising an off-site item leaves the canonical snapshot fresh and served.
    $offUpdate = (new Omeka\Api\Request(Omeka\Api\Request::UPDATE, 'items'))->setId(2);
    $events->trigger('api.update.pre', $adapter, ['request' => $offUpdate]);
    $events->trigger('api.update.post', $adapter, ['request' => $offUpdate, 'response' => new Omeka\Api\Response($offSiteItem(2, false, [3]))]);
    verify($request('current.json')->getStatusCode() === 200 && $fresh(), 'Privatising an off-site item keeps the canonical snapshot fresh and served');
    // Creating an off-site item with explicit o:site leaves the snapshot fresh.
    $offCreate = (new Omeka\Api\Request(Omeka\Api\Request::CREATE, 'items'))->setContent(['o:site' => [['o:id' => 3]]]);
    $events->trigger('api.create.pre', $adapter, ['request' => $offCreate]);
    $events->trigger('api.create.post', $adapter, ['request' => $offCreate, 'response' => new Omeka\Api\Response($offSiteItem(99, true, [3]))]);
    verify($request('current.json')->getStatusCode() === 200 && $fresh(), 'Creating an off-site item leaves the canonical snapshot fresh');
    // Updating an off-site medium or item set or site leaves the snapshot fresh.
    $mediaEvents = new Laminas\EventManager\EventManager($shared, ['Omeka\\Api\\Adapter\\MediaAdapter']);
    $offMedia = (new Omeka\Api\Request(Omeka\Api\Request::UPDATE, 'media'))->setId(20);
    $mediaEvents->trigger('api.update.pre', $adapter, ['request' => $offMedia]);
    $mediaEvents->trigger('api.update.post', $adapter, ['request' => $offMedia, 'response' => new Omeka\Api\Response([])]);
    verify($request('current.json')->getStatusCode() === 200 && $fresh(), 'Privatising an off-site medium leaves the canonical snapshot fresh');
    $setEvents = new Laminas\EventManager\EventManager($shared, ['Omeka\\Api\\Adapter\\ItemSetAdapter']);
    $offSet = (new Omeka\Api\Request(Omeka\Api\Request::UPDATE, 'item_sets'))->setId(30);
    $setEvents->trigger('api.update.pre', $adapter, ['request' => $offSet]);
    $setEvents->trigger('api.update.post', $adapter, ['request' => $offSet, 'response' => new Omeka\Api\Response([])]);
    verify($request('current.json')->getStatusCode() === 200 && $fresh(), 'Updating an off-site item set leaves the canonical snapshot fresh');
    $siteEvents = new Laminas\EventManager\EventManager($shared, ['Omeka\\Api\\Adapter\\SiteAdapter']);
    $offSite = (new Omeka\Api\Request(Omeka\Api\Request::UPDATE, 'sites'))->setId(3);
    $siteEvents->trigger('api.update.pre', $adapter, ['request' => $offSite]);
    $siteEvents->trigger('api.update.post', $adapter, ['request' => $offSite, 'response' => new Omeka\Api\Response([])]);
    verify($request('current.json')->getStatusCode() === 200 && $fresh(), 'Updating another site leaves the canonical snapshot fresh');
    // A record that left the canonical site is still in the snapshot until the
    // refresh: hiding it then must withdraw, although the write is off-site now.
    $db->insert('resource', ['id' => 4, 'is_public' => 1]);
    $db->insert('item_site', ['item_id' => 4, 'site_id' => 1]);
    $publish();
    $detach = (new Omeka\Api\Request(Omeka\Api\Request::UPDATE, 'items'))->setId(4);
    $events->trigger('api.update.pre', $adapter, ['request' => $detach]);
    $db->delete('item_site', ['item_id' => 4]);
    $events->trigger('api.update.post', $adapter, ['request' => $detach, 'response' => new Omeka\Api\Response($offSiteItem(4, true, []))]);
    verify($request('current.json')->getStatusCode() === 200 && !$fresh(), 'Removing an item from the canonical site leaves the snapshot served, stale');
    $rename = (new Omeka\Api\Request(Omeka\Api\Request::UPDATE, 'items'))->setId(2);
    $events->trigger('api.update.pre', $adapter, ['request' => $rename]);
    $events->trigger('api.update.post', $adapter, ['request' => $rename, 'response' => new Omeka\Api\Response($offSiteItem(2, true, [3]))]);
    verify($request('current.json')->getStatusCode() === 200, 'An off-site write that hides nothing leaves a stale snapshot served');
    $hide = (new Omeka\Api\Request(Omeka\Api\Request::UPDATE, 'items'))->setId(4);
    $events->trigger('api.update.pre', $adapter, ['request' => $hide]);
    $events->trigger('api.update.post', $adapter, ['request' => $hide, 'response' => new Omeka\Api\Response($offSiteItem(4, false, []))]);
    verify($request('current.json')->getStatusCode() === 404, 'Hiding an item that has left the canonical site withdraws the stale snapshot');
    // A write that throws never reaches `.post`; the refresh its `.pre` made
    // necessary must be queued all the same.
    $publish();
    $queued = new ReflectionProperty(DreVisualizations\Service\AutomaticRefresh::class, 'queued');
    $queued->setValue(null, false);
    $failed = (new Omeka\Api\Request(Omeka\Api\Request::UPDATE, 'items'))->setId(1);
    $events->trigger('api.update.pre', $adapter, ['request' => $failed]);
    verify(!$fresh() && $queued->getValue() === true, 'A failed write that staled the snapshot still queues its refresh');
    unset($failed);
    $publish();
    // Privatising an item on the canonical site still withdraws immediately.
    $onUpdate = (new Omeka\Api\Request(Omeka\Api\Request::UPDATE, 'items'))->setId(1);
    $events->trigger('api.update.pre', $adapter, ['request' => $onUpdate]);
    $events->trigger('api.update.post', $adapter, ['request' => $onUpdate, 'response' => new Omeka\Api\Response($entity(false))]);
    verify($request('current.json')->getStatusCode() === 404, 'Privatising a canonical-site item still withdraws publication');
    // Embed gallery index rejects non-canonical and private sites.
    $embedPlugins = clone $plugins;
    $embedPlugins->setService('layout', new class extends AbstractPlugin {
        public function __invoke() {
            return new class {
                public function setTemplate(string $t) {}
                public function setVariable(string $k, mixed $v) {}
            };
        }
    });
    $embedController = new DreVisualizations\Controller\Site\EmbedController($canonicalSite);
    $embedController->setPluginManager($embedPlugins);
    $site->siteId = 2; $site->slug = 'other'; $site->public = true;
    $embedController->indexAction();
    verify($embedController->getResponse()->getStatusCode() === 404, 'Embed gallery returns 404 on a non-canonical site');
    $embedController3 = new DreVisualizations\Controller\Site\EmbedController($canonicalSite);
    $embedController3->setPluginManager($embedPlugins);
    $site->siteId = 3; $site->slug = 'traduction';
    $embedController3->indexAction();
    verify($embedController3->getResponse()->getStatusCode() === 200, 'Embed gallery answers on a translation of the canonical site');
    $site->slug = 'amira';
    $embedController2 = new DreVisualizations\Controller\Site\EmbedController($canonicalSite);
    $embedController2->setPluginManager($embedPlugins);
    $site->siteId = 1; $site->public = false;
    $embedController2->indexAction();
    verify($embedController2->getResponse()->getStatusCode() === 404, 'Embed gallery returns 404 on a private canonical site');
    $site->public = true;
    // Module::addAssets() skips non-canonical sites.
    $calledAssets = false;
    $fakeView = new class($calledAssets) extends Laminas\View\Renderer\PhpRenderer {
        public bool $served = false;
        public function __construct(private bool &$called) { parent::__construct(); }
        public function __call($method, $argv) {
            return match ($method) {
                'currentSite' => null,
                'dreServesSite' => $this->served,
                'dashboardAssets' => $this->called = true,
                default => parent::__call($method, $argv),
            };
        }
    };
    (new DreVisualizations\Module())->addAssets(new Laminas\EventManager\Event('view.show.before', $fakeView));
    verify(!$calledAssets, 'Module::addAssets skips a site that is not served');
    $fakeView->served = true;
    (new DreVisualizations\Module())->addAssets(new Laminas\EventManager\Event('view.show.before', $fakeView));
    verify($calledAssets, 'Module::addAssets loads the assets on a served site');
} finally {
    if (is_dir($root)) {
        foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::CHILD_FIRST) as $entry) {
            $entry->isDir() ? rmdir($entry->getPathname()) : unlink($entry->getPathname());
        }
        rmdir($root);
    }
    putenv('DRE_VISUALIZATIONS_DATA_DIR');
}
echo "Omeka core integration passed.\n";
