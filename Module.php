<?php
declare(strict_types=1);
namespace DreVisualizations;

use DreVisualizations\Form\ConfigForm;
use DreVisualizations\Form\ConfigValues;
use DreVisualizations\Listener\EmbedFraming;
use DreVisualizations\Listener\SnapshotInvalidation;
use DreVisualizations\Service\CanonicalSite;
use Laminas\EventManager\SharedEventManagerInterface;
use Laminas\Mvc\Controller\AbstractController;
use Laminas\Mvc\MvcEvent;
use Laminas\ServiceManager\ServiceLocatorInterface;
use Laminas\View\Renderer\PhpRenderer;
use Omeka\Module\AbstractModule;
use Omeka\Permissions\Acl;

/**
 * Module wiring only: lifecycle hooks, configuration, ACL and listeners. The
 * behaviour lives in src/ (Listener\, Form\, Service\, Precompute\).
 */
class Module extends AbstractModule
{
    public const SETTING_SITE_ID = 'dre_visualizations_site_id';
    public const SETTING_BASEMAP_LIGHT = 'dre_visualizations_basemap_light';
    public const SETTING_BASEMAP_DARK = 'dre_visualizations_basemap_dark';
    public const SETTING_MAP_GLYPHS = 'dre_visualizations_map_glyphs';
    public const SETTING_BASEMAP_ATTRIBUTION = 'dre_visualizations_basemap_attribution';
    /** Lets the configuration page start the embeddings workflow; never rendered back. */
    public const SETTING_GITHUB_TOKEN = 'dre_visualizations_github_token';
    public const SETTINGS = [self::SETTING_SITE_ID, self::SETTING_BASEMAP_LIGHT, self::SETTING_BASEMAP_DARK,
        self::SETTING_MAP_GLYPHS, self::SETTING_BASEMAP_ATTRIBUTION, self::SETTING_GITHUB_TOKEN];

    private ?SnapshotInvalidation $invalidation = null;

    /** @var array<string,string> What a rejected configuration form held, for the page that shows it again. */
    private array $rejectedConfig = [];

    public function getConfig()
    {
        return include __DIR__ . '/config/module.config.php';
    }

    public function install(ServiceLocatorInterface $serviceLocator)
    {
        self::registerAutoloader();
        $connection = $serviceLocator->get('Omeka\Connection');
        $ids = $connection->executeQuery(
            'SELECT id FROM site WHERE is_public = 1 ORDER BY id ASC'
        )->fetchFirstColumn();
        if (count($ids) === 1) {
            $canonicalId = (int) $ids[0];
            $serviceLocator->get('Omeka\Settings')->set(self::SETTING_SITE_ID, $canonicalId);
            // A site whose item-page blocks were saved ignores the module default
            // (config resource_page_blocks_default): add the Visualisations there.
            Site\ResourcePagePlacement::repair($connection, [$canonicalId]);
        }
    }

    public function upgrade($oldVersion, $newVersion, ServiceLocatorInterface $serviceLocator)
    {
        self::registerAutoloader();
        // A published snapshot keeps being served across upgrades unless this
        // version reads a different artifact schema; SnapshotStore::manifest()
        // rejects those by itself (see SnapshotPublisher::SCHEMA_VERSION).
        if (version_compare((string) $oldVersion, '2.29.0', '<')) {
            // Before 2.29.0 generated JSON lived under the public asset/data
            // directory and bypassed the manifest; nothing may serve it now.
            Precompute\LegacyPublicOutputs::purge(__DIR__ . '/asset/data');
            SnapshotInvalidation::withdraw();
        }
        if (version_compare((string) $oldVersion, '2.38.0', '<')) {
            // Project dashboards live on the project item page, so the
            // Visualisations block must be there on the canonical site,
            // including when its saved Resource pages configuration predates it.
            $settings = $serviceLocator->get('Omeka\Settings');
            $canonicalId = is_object($settings) && method_exists($settings, 'get')
                ? (int) $settings->get(self::SETTING_SITE_ID, 0)
                : 0;
            Site\ResourcePagePlacement::repair(
                $serviceLocator->get('Omeka\Connection'),
                $canonicalId > 0 ? [$canonicalId] : null,
            );
        }
    }

    public function uninstall(ServiceLocatorInterface $serviceLocator)
    {
        self::registerAutoloader();
        SnapshotInvalidation::withdraw();
        // Reclaim the generated data, the downloaded semantic inputs (and their
        // carried copies) included. The store directory itself stays: it may
        // be a mounted volume, and the tombstone keeps it fail-closed.
        $store = Precompute\SnapshotStore::tryDefault();
        $store?->locked(static function () use ($store): void {
            foreach (['generations', 'layout-cache', 'embedding-inputs'] as $dir) {
                if (is_dir($store->directory . '/' . $dir)) {
                    Precompute\SafeFilesystem::removeTree($store->directory . '/' . $dir, $store->directory);
                }
            }
        });
        $settings = $serviceLocator->get('Omeka\Settings');
        foreach (self::SETTINGS as $key) {
            $settings->delete($key);
        }
    }

    /**
     * Omeka loads only active modules, yet runs upgrade() on a needs_upgrade
     * module and uninstall() on a deactivated one. There the src/ autoloader was
     * never registered (nor the module config merged), so register it before
     * touching any module class.
     */
    private static function registerAutoloader(): void
    {
        static $registered = false;
        if ($registered) return;
        $registered = true;
        spl_autoload_register(static function (string $class): void {
            $prefix = __NAMESPACE__ . '\\';
            if (!str_starts_with($class, $prefix)) return;
            $path = __DIR__ . '/src/' . str_replace('\\', '/', substr($class, strlen($prefix))) . '.php';
            if (is_file($path)) require_once $path;
        });
    }

    public function getConfigForm(PhpRenderer $renderer)
    {
        $services = $this->getServiceLocator();
        $settings = $services->get('Omeka\Settings');
        $values = [];
        foreach (array_diff(self::SETTINGS, [self::SETTING_GITHUB_TOKEN]) as $key) {
            $values[$key] = (string) $settings->get($key, '');
        }
        // After a rejected submission Omeka draws the form again: keep what was typed.
        $values = array_intersect_key($this->rejectedConfig, $values) + $values;
        $workflow = Precompute\EmbeddingWorkflow::fromServices($services);
        $form = new ConfigForm($services->get(CanonicalSite::class)->publicSiteOptions(), $values, $workflow->hasToken());
        $site = $services->get(CanonicalSite::class)->publicSite();
        return $renderer->render('dre-visualizations/config-form', [
            'form' => $form,
            'hasToken' => $workflow->hasToken(),
            'latest' => $workflow->latestRun(),
            'embeddings' => Controller\Admin\MaintenanceController::embeddingStatus(
                Precompute\SnapshotStore::tryDefault(), $site === null ? 0 : (int) $site['id']
            ),
        ]);
    }

    public function handleConfigForm(AbstractController $controller)
    {
        $services = $this->getServiceLocator();
        $post = $controller->getRequest()->getPost()->toArray();
        // getConfigForm() takes only the plain settings from this: a pasted
        // token is never sent back to the page.
        $this->rejectedConfig = array_map('strval', array_filter($post, 'is_scalar'));
        $siteId = is_scalar($post[self::SETTING_SITE_ID] ?? null) ? (int) $post[self::SETTING_SITE_ID] : 0;
        if (!$services->get(CanonicalSite::class)->isPublicSite($siteId)) {
            $controller->messenger()->addError('Select a public canonical site.'); // @translate
            return false;
        }
        $values = ConfigValues::fromPost($post);
        if (is_string($values)) {
            $controller->messenger()->addError($values);
            if (trim($this->rejectedConfig[self::SETTING_GITHUB_TOKEN] ?? '') !== '') {
                $controller->messenger()->addWarning('Paste the GitHub token again: it was not saved.'); // @translate
            }
            return false;
        }
        $this->rejectedConfig = [];

        $settings = $services->get('Omeka\Settings');
        // A different site means a different public corpus: stop serving the old one.
        if ((int) $settings->get(self::SETTING_SITE_ID, 0) !== $values->siteId) SnapshotInvalidation::withdraw();
        $settings->set(self::SETTING_SITE_ID, $values->siteId);
        foreach ($values->settings as $key => $value) {
            $settings->set($key, $value);
        }
        if ($values->githubToken === '') {
            $settings->delete(self::SETTING_GITHUB_TOKEN);
        } elseif ($values->githubToken !== null) {
            $settings->set(self::SETTING_GITHUB_TOKEN, $values->githubToken);
        }

        if ($values->rebuild) {
            // The settings are saved whatever happens to the build.
            Controller\Admin\MaintenanceController::reportRebuild(
                $controller, Precompute\EmbeddingWorkflow::fromServices($services)->dispatch()
            );
        }
        return true;
    }

    /**
     * Translated strings used by controls that JavaScript creates at runtime.
     *
     * Every key comes from config/client-strings.json, generated by `npm run
     * build` from each literal `ns.t('key', 'English')` / `ns.plural(...)` call
     * and the chart registry (scripts/lib/client-strings.mjs), so the list
     * cannot drift from the code: the English in the JavaScript is the source
     * text a translation catalog keys on. To change a wording, change it in the
     * JavaScript and rebuild; there is deliberately no server-side override
     * list, because one silently undid the 2.27.0 copy edit for every key it
     * named.
     *
     * Only what reads differently in the page's language: the scripts hold the
     * English themselves, and on an English page the full list was 38% of a
     * record's compressed HTML.
     */
    public static function clientTranslations($view): array
    {
        $strings = [];
        foreach (self::clientStrings()['strings'] ?? [] as $key => $english) {
            if (!is_string($key) || !is_string($english)) continue;
            $translated = $view->translate($english);
            if ($translated !== $english) $strings[$key] = $translated;
        }
        return $strings;
    }

    /**
     * The texts the snapshot carries in English (chart titles, entity types,
     * fallbacks such as "No type") that read differently in the page's
     * language, English => translation. The snapshot is one file for every
     * language, so the browser translates it as it draws (ns.snapshotText).
     * Empty on an English page, which is then sent nothing at all.
     *
     * @return array<string, string>
     */
    public static function snapshotTranslations($view): array
    {
        $texts = [];
        foreach (self::clientStrings()['snapshot'] ?? [] as $list) {
            foreach ($list as $english) {
                $translated = $view->translate($english);
                if ($translated !== $english) $texts[$english] = $translated;
            }
        }
        return $texts;
    }

    /**
     * The heading of one chart in the page's language, or $english, the words
     * its key spells, where the catalogue has no translation of its title.
     */
    public static function chartTitle($view, string $chart, string $english): string
    {
        $title = self::clientStrings()['strings']['chartLabel.' . $chart] ?? '';
        $translated = $title === '' ? '' : $view->translate($title);
        return $translated === $title ? $english : $translated;
    }

    /** config/client-strings.json, generated by `npm run build`. */
    private static function clientStrings(): array
    {
        static $generated = null;
        return $generated ??= (array) json_decode((string) @file_get_contents(__DIR__ . '/config/client-strings.json'), true);
    }

    public function onBootstrap(MvcEvent $event)
    {
        parent::onBootstrap($event);

        // Let editors and admins reach the maintenance / regenerate page.
        // The /admin/ parent route already enforces authentication; this just
        // narrows which logged-in roles pass the controller ACL check.
        $acl = $event->getApplication()->getServiceManager()->get('Omeka\Acl');
        $acl->allow(
            [Acl::ROLE_EDITOR, Acl::ROLE_SITE_ADMIN, Acl::ROLE_GLOBAL_ADMIN],
            [Controller\Admin\MaintenanceController::class]
        );

        // The embed endpoint is served into third-party pages via <iframe>, so it
        // must be reachable by everyone — including anonymous visitors. Grant the
        // null (all) role access to the site-facing embed, data and basemap
        // controllers only; the public site route itself still scopes them to a
        // published site. The basemap style is the URL every map (DRE Search's
        // too) loads when no basemap is configured.
        $acl->allow(null, [
            Controller\Site\EmbedController::class,
            Controller\Site\DataController::class,
            Controller\Site\BasemapController::class,
        ]);

        // Allow that widget to be framed cross-origin (slides, project sites, …).
        $event->getApplication()->getEventManager()->attach(MvcEvent::EVENT_FINISH, new EmbedFraming(), 100);
    }

    public function attachListeners(SharedEventManagerInterface $sharedEventManager)
    {
        // Mark the snapshot stale (or withdraw it, when a write makes something private)
        // before AND after writes, so an overlapping job cannot publish a mixed snapshot.
        $this->invalidation ??= new SnapshotInvalidation();
        foreach (SnapshotInvalidation::RESOURCES as $resource) {
            foreach (SnapshotInvalidation::OPERATIONS as $operation) {
                foreach (['pre', 'post'] as $phase) {
                    $sharedEventManager->attach('Omeka\\Api\\Adapter\\' . $resource . 'Adapter',
                        'api.' . $operation . '.' . $phase, $this->invalidation);
                }
            }
        }
        foreach (['Omeka\Controller\Site\Item', 'Omeka\Controller\Site\ItemSet'] as $controller) {
            $sharedEventManager->attach($controller, 'view.show.before', [$this, 'addAssets']);
        }
    }

    public function addAssets($event)
    {
        $view = $event->getTarget();
        if (!Site\PublishedData::onServedSite($view)) {
            return;
        }
        $view->dashboardAssets(['plan' => 'prelude']);
    }
}
