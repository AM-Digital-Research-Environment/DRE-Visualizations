<?php
declare(strict_types=1);

namespace DreVisualizations\Listener;

use Doctrine\DBAL\Connection;
use DreVisualizations\Module;
use DreVisualizations\Precompute\SnapshotStore;
use DreVisualizations\Service\AutomaticRefresh;
use Laminas\EventManager\EventInterface;
use Omeka\Api\Request;

/**
 * Keeps the published snapshot honest around every Omeka API write that can
 * change what it would contain.
 *
 * An ordinary write marks the snapshot stale and leaves it served; once the
 * request ends, an automatic refresh is queued (AutomaticRefresh). A write that
 * makes something private (VisibilityState::privatised()) withdraws the
 * snapshot instead, so visitors never see data that has since become private.
 *
 * Writes that demonstrably belong only to another site (such as a separate
 * bibliography site on the same Omeka instance) are ignored so they neither
 * withdraw nor rebuild the canonical site's snapshot. The exception is a stale
 * snapshot, which may still show a record that has since left the canonical
 * site: hiding any record then withdraws it. Whenever membership
 * cannot be determined (missing settings, unrecognised ids or database errors),
 * the listener fails closed and treats the write as affecting the canonical site.
 *
 * `.pre` takes a shared source-write lock, `.post` releases it.
 * SnapshotStore::quiescent() needs that lock exclusively to capture a revision
 * or commit, and the publisher discards a generation whose corpus read overlaps
 * a write, so no snapshot mixes the states before and after one.
 */
final class SnapshotInvalidation
{
    /** Adapters whose writes can change the public corpus. */
    public const RESOURCES = ['Item', 'Media', 'ItemSet', 'Site', 'ValueAnnotation', 'ResourceTemplate',
        'Property', 'ResourceClass', 'Vocabulary'];
    public const OPERATIONS = ['create', 'update', 'delete', 'batch_create', 'batch_update', 'batch_delete'];

    /**
     * API request => [shared source-write lock, visibility before the write].
     * Weak keys: when a write throws, `.post` never fires, but the request
     * object is freed with its caller, which frees the handle and so the lock.
     */
    private \WeakMap $writes;

    /**
     * API requests proved off-site in `.pre` => [canonical site id, visibility
     * before the write]. Re-checked in `.post` for creations/updates that could
     * have attached the record to the canonical site (e.g. via
     * `o:assign_new_items`), and for what they hid.
     */
    private \WeakMap $skipped;

    public function __construct()
    {
        $this->writes = new \WeakMap();
        $this->skipped = new \WeakMap();
    }

    public function __invoke(EventInterface $event): void
    {
        $store = self::storeForWithdrawal();
        if ($store === null) return;
        $request = $event->getParam('request');
        if (!$request instanceof Request) {
            // Not an event Omeka's API manager fires: nothing to compare, fail closed.
            $store->withdraw(automatic: true);
        } elseif (str_ends_with((string) $event->getName(), '.pre')) {
            $siteId = self::canonicalSiteId($event);
            if ($siteId !== null && self::isOffSitePre($event, $request, $siteId)) {
                // Membership is read from the database as it is now, but a stale
                // snapshot was read earlier: the record may have been on the site
                // then, and still be shown. Only a fresh one is known not to.
                $fresh = $store->reading(fn (): bool => $store->isFresh());
                $this->skipped[$request] = ['site' => $siteId,
                    'before' => $fresh ? [] : $this->visibilityBefore($event, $request)];
                return;
            }
            // Queued now and not in `.post`, which never fires when the write
            // throws, although beginWrite() has marked the snapshot stale by then.
            // The queue is one shutdown function, so it still runs after the write.
            self::queueRefresh($event);
            $lock = $store->beginWrite();
            $this->writes[$request] = ['lock' => $lock, 'before' => $this->visibilityBefore($event, $request)];
            return;
        } else {
            if (isset($this->skipped[$request])) {
                ['site' => $siteId, 'before' => $before] = $this->skipped[$request];
                unset($this->skipped[$request]);
                $hidden = self::hiddenBy($event, $before);
                if ($hidden !== []) {
                    $store->withdraw(automatic: true, hidden: $hidden);
                } elseif (self::postEnteredSite($event, $request, $siteId)) {
                    $store->markChanged();
                } else {
                    return;
                }
                self::queueRefresh($event);
                return;
            }
            $write = $this->writes[$request] ?? null;
            unset($this->writes[$request]);
            if ($write === null) {
                // `.post` without `.pre` (the caller skipped initialisation): no
                // earlier state to compare, so an update may have hidden anything.
                $this->isVisibilityUpdate($request) ? $store->withdraw(automatic: true) : $store->markChanged();
            } else {
                $hidden = self::hiddenBy($event, $write['before']);
                $store->endWrite($write['lock'], $hidden === null || $hidden !== [], $hidden);
            }
        }
        self::queueRefresh($event);
    }

    private static function queueRefresh(EventInterface $event): void
    {
        $target = $event->getTarget();
        if (is_object($target) && method_exists($target, 'getServiceLocator')) {
            AutomaticRefresh::queue($target->getServiceLocator());
        }
    }

    /**
     * Which resources a write hid, so the semantic map can keep the rest until
     * a new build; null (unknown) withdraws it altogether, as does an update
     * whose result cannot be read.
     *
     * @param array<int,array<string,mixed>>|null $before
     * @return list<int>|null
     */
    private static function hiddenBy(EventInterface $event, ?array $before): ?array
    {
        if ($before === null || $before === []) return $before;
        $response = $event->getParam('response');
        return is_object($response) && method_exists($response, 'getContent')
            ? VisibilityState::privatisedIds($before, VisibilityState::fromEntities($response->getContent()))
            : null;
    }

    /** Withdraw the published snapshot until someone regenerates, if there is one to withdraw. */
    public static function withdraw(): void
    {
        self::storeForWithdrawal()?->withdraw();
    }

    /** The configured canonical site id, or null when it cannot be read (fail closed). */
    private static function canonicalSiteId(EventInterface $event): ?int
    {
        $target = $event->getTarget();
        if (!is_object($target) || !method_exists($target, 'getServiceLocator')) {
            return null;
        }
        try {
            $services = $target->getServiceLocator();
            if (!is_object($services) || !method_exists($services, 'has') || !$services->has('Omeka\Settings')) {
                return null;
            }
            $id = (int) $services->get('Omeka\Settings')->get(Module::SETTING_SITE_ID, 0);
            return $id > 0 ? $id : null;
        } catch (\Throwable) {
            return null;
        }
    }

    /**
     * Whether a `.pre` write can be proved to touch only records outside `$siteId`.
     * Any ambiguity or database error returns false so the write fails closed.
     */
    private static function isOffSitePre(EventInterface $event, Request $request, int $siteId): bool
    {
        $resource = $request->getResource();
        $op = $request->getOperation();

        if ($resource === 'sites') {
            if (in_array($op, [Request::CREATE, Request::BATCH_CREATE], true)) {
                return true;
            }
            $ids = self::requestNumericIds($request);
            return $ids !== null && !in_array($siteId, $ids, true);
        }

        if (!in_array($resource, ['items', 'media', 'item_sets'], true)) {
            return false;
        }

        $connection = self::connectionFrom($event);
        if ($connection === null) {
            return false;
        }

        try {
            if ($resource === 'items') {
                if ($op === Request::CREATE) {
                    $content = $request->getContent();
                    return is_array($content)
                        && array_key_exists('o:site', $content)
                        && is_array($content['o:site'])
                        && !self::refsIncludeId($content['o:site'], $siteId);
                }
                if ($op === Request::BATCH_CREATE) {
                    return false;
                }
                $ids = self::requestNumericIds($request);
                if ($ids === null) {
                    return false;
                }
                if (in_array($op, [Request::UPDATE, Request::BATCH_UPDATE], true)
                    && self::payloadMayAssignSite($request, $siteId)) {
                    return false;
                }
                return !self::anyItemInSite($connection, $siteId, $ids);
            }

            if ($resource === 'media') {
                if ($op === Request::CREATE) {
                    $itemId = self::refId($request->getContent()['o:item'] ?? null);
                    return $itemId !== null && !self::anyItemInSite($connection, $siteId, [$itemId]);
                }
                if ($op === Request::BATCH_CREATE) {
                    return false;
                }
                $ids = self::requestNumericIds($request);
                if ($ids === null) {
                    return false;
                }
                $in = implode(',', $ids);
                return $connection->executeQuery(
                    "SELECT 1 FROM media m JOIN item_site s ON s.item_id = m.item_id WHERE s.site_id = ? AND m.id IN ($in) LIMIT 1",
                    [$siteId],
                )->fetchOne() === false;
            }

            // item_sets
            if (in_array($op, [Request::CREATE, Request::BATCH_CREATE], true)) {
                return true;
            }
            $ids = self::requestNumericIds($request);
            if ($ids === null) {
                return false;
            }
            $in = implode(',', $ids);
            $attached = $connection->executeQuery(
                "SELECT 1 FROM site_item_set WHERE site_id = ? AND item_set_id IN ($in) LIMIT 1",
                [$siteId],
            )->fetchOne();
            if ($attached !== false) {
                return false;
            }
            $used = $connection->executeQuery(
                "SELECT 1 FROM item_item_set iis JOIN item_site s ON s.item_id = iis.item_id WHERE s.site_id = ? AND iis.item_set_id IN ($in) LIMIT 1",
                [$siteId],
            )->fetchOne();
            return $used === false;
        } catch (\Throwable) {
            return false;
        }
    }

    /**
     * Guard in `.post` for a write skipped in `.pre`: returns true if an item or
     * medium ended up assigned to `$siteId` (for example through automatic site
     * assignment or a module listener), so the snapshot still marks itself stale.
     */
    private static function postEnteredSite(EventInterface $event, Request $request, int $siteId): bool
    {
        $resource = $request->getResource();
        $op = $request->getOperation();
        if (!in_array($resource, ['items', 'media'], true)
            || !in_array($op, [Request::CREATE, Request::UPDATE, Request::BATCH_UPDATE], true)) {
            return false;
        }
        $response = $event->getParam('response');
        if (!is_object($response) || !method_exists($response, 'getContent')) {
            return false;
        }
        $content = $response->getContent();
        $entities = is_array($content) ? $content : [$content];
        foreach ($entities as $entity) {
            if (!is_object($entity)) {
                continue;
            }
            $item = $resource === 'media' && method_exists($entity, 'getItem') ? $entity->getItem() : $entity;
            if (!is_object($item) || !method_exists($item, 'getSites')) {
                continue;
            }
            foreach ($item->getSites() as $site) {
                if (is_object($site) && method_exists($site, 'getId') && (int) $site->getId() === $siteId) {
                    return true;
                }
            }
        }
        return false;
    }

    /** @return list<int>|null */
    private static function requestNumericIds(Request $request): ?array
    {
        $raw = in_array($request->getOperation(), [Request::UPDATE, Request::DELETE], true)
            ? [$request->getId()]
            : (array) $request->getIds();
        if ($raw === []) {
            return null;
        }
        $ids = [];
        foreach ($raw as $id) {
            if (!is_numeric($id) || (int) $id <= 0) {
                return null;
            }
            $ids[] = (int) $id;
        }
        return array_values(array_unique($ids));
    }

    /** @param list<int> $ids */
    private static function anyItemInSite(Connection $connection, int $siteId, array $ids): bool
    {
        $in = implode(',', $ids);
        return $connection->executeQuery(
            "SELECT 1 FROM item_site WHERE site_id = ? AND item_id IN ($in) LIMIT 1",
            [$siteId],
        )->fetchOne() !== false;
    }

    private static function payloadMayAssignSite(Request $request, int $siteId): bool
    {
        $content = $request->getContent();
        if (!is_array($content)) {
            return false;
        }
        if (array_key_exists('o:site', $content)) {
            return !is_array($content['o:site']) || self::refsIncludeId($content['o:site'], $siteId);
        }
        if (array_key_exists('site_id', $content) || array_key_exists('assign_to_sites', $content)) {
            return true;
        }
        return false;
    }

    /** @param array<mixed> $refs */
    private static function refsIncludeId(array $refs, int $siteId): bool
    {
        foreach ($refs as $ref) {
            if (self::refId($ref) === $siteId) {
                return true;
            }
        }
        return false;
    }

    private static function refId(mixed $ref): ?int
    {
        if (is_int($ref) || (is_string($ref) && is_numeric($ref))) {
            $id = (int) $ref;
            return $id > 0 ? $id : null;
        }
        if (is_array($ref) && isset($ref['o:id']) && is_numeric($ref['o:id'])) {
            $id = (int) $ref['o:id'];
            return $id > 0 ? $id : null;
        }
        return null;
    }

    private static function connectionFrom(EventInterface $event): ?Connection
    {
        $target = $event->getTarget();
        if (!is_object($target) || !method_exists($target, 'getServiceLocator')) {
            return null;
        }
        try {
            $conn = $target->getServiceLocator()->get('Omeka\Connection');
            return $conn instanceof Connection ? $conn : null;
        } catch (\Throwable) {
            return null;
        }
    }

    /**
     * What the public could see of the resources an update targets: [] for a
     * write that cannot hide anything, null when that state is unknown (the
     * write is then treated as privatising rather than blocked).
     *
     * @return array<int,array<string,mixed>>|null
     */
    private function visibilityBefore(EventInterface $event, Request $request): ?array
    {
        if (!$this->isVisibilityUpdate($request)) return [];
        $ids = $request->getOperation() === Request::UPDATE ? [$request->getId()] : (array) $request->getIds();
        if (!$ids) return [];
        // An id the database cannot be asked about leaves the state unknown.
        if (count(array_filter($ids, 'is_numeric')) !== count($ids)) return null;
        $target = $event->getTarget();
        if (!is_object($target) || !method_exists($target, 'getServiceLocator')) return null;
        try {
            return VisibilityState::load($target->getServiceLocator()->get('Omeka\Connection'), $ids);
        } catch (\Throwable) {
            return null;
        }
    }

    private function isVisibilityUpdate(Request $request): bool
    {
        return in_array($request->getOperation(), [Request::UPDATE, Request::BATCH_UPDATE], true)
            && in_array($request->getResource(), VisibilityState::RESOURCES, true);
    }

    /**
     * The store a write must update, or null when nothing was ever published
     * there. A missing or unwritable store with no publication cannot serve
     * stale data, so Omeka writes go through; a publication that cannot be
     * updated still blocks them (the exception propagates).
     */
    private static function storeForWithdrawal(): ?SnapshotStore
    {
        try {
            return new SnapshotStore(SnapshotStore::defaultDirectory());
        } catch (\RuntimeException $e) {
            if (SnapshotStore::hasPublicationAtDefaultPath()) throw $e;
            return null;
        }
    }
}
