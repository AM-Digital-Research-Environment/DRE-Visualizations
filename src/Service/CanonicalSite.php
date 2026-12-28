<?php
declare(strict_types=1);

namespace DreVisualizations\Service;

use Doctrine\DBAL\Connection;
use DreVisualizations\Module;
use Omeka\Settings\SettingsInterface;

/**
 * The one public Omeka site whose items enter generated data, and the sites
 * that data is served on. Read directly from the database: a site's
 * visibility is checked at use, never cached.
 *
 * There is one snapshot, with the canonical site's scope. A translation of
 * that site shows the same records under another address, so it is served the
 * same snapshot; every other site on the installation is served nothing.
 */
final class CanonicalSite
{
    /**
     * The Internationalisation module's global setting: site slug => the slugs
     * of its translations, itself included. Absent without the module.
     */
    private const GROUPS_SETTING = 'internationalisation_site_groups';

    public function __construct(
        private readonly Connection $connection,
        private readonly SettingsInterface $settings,
    ) {}

    /** The configured site id, or 0 when none is. */
    public function id(): int
    {
        return (int) $this->settings->get(Module::SETTING_SITE_ID, 0);
    }

    /** @return array{id:int,title:string,slug:string}|null The configured site, when it is public. */
    public function publicSite(): ?array
    {
        $id = $this->id();
        $row = $id > 0 ? $this->connection->executeQuery(
            'SELECT id, title, slug FROM site WHERE id = ? AND is_public = 1', [$id]
        )->fetchAssociative() : false;
        return $row ? ['id' => (int) $row['id'], 'title' => (string) $row['title'], 'slug' => (string) $row['slug']] : null;
    }

    /**
     * Every public site the published data is served on: the canonical site
     * first, followed by any public site the Internationalisation module groups
     * with it as a translation. Empty when the canonical site is unset or
     * private.
     *
     * @return list<array{id:int,title:string,slug:string}>
     */
    public function servedPublicSites(): array
    {
        $canonical = $this->publicSite();
        if ($canonical === null) return [];
        $groups = $this->settings->get(self::GROUPS_SETTING, []);
        $otherSlugs = [];
        if (is_array($groups)) {
            foreach (array_keys($groups) as $slug) {
                $slug = (string) $slug;
                if ($slug !== '' && $slug !== $canonical['slug']
                    && in_array($canonical['slug'], self::groupOf($slug, $groups), true)) {
                    $otherSlugs[] = $slug;
                }
            }
        }
        if (!$otherSlugs) return [$canonical];

        $placeholders = implode(', ', array_fill(0, count($otherSlugs), '?'));
        $rows = $this->connection->executeQuery(
            "SELECT id, title, slug FROM site WHERE is_public = 1 AND slug IN ($placeholders) ORDER BY title ASC, id ASC",
            $otherSlugs
        )->fetchAllAssociative();
        $sites = [$canonical];
        foreach ($rows as $row) {
            if ((int) $row['id'] !== $canonical['id']) {
                $sites[] = ['id' => (int) $row['id'], 'title' => (string) $row['title'], 'slug' => (string) $row['slug']];
            }
        }
        return $sites;
    }

    public function isPublicSite(int $siteId): bool
    {
        return $siteId > 0 && (bool) $this->connection->executeQuery(
            'SELECT 1 FROM site WHERE id = ? AND is_public = 1', [$siteId]
        )->fetchOne();
    }

    /**
     * Whether the published data may be shown on this site: the canonical site,
     * or a site the Internationalisation module groups with it as one of its
     * translations. Both must be public: a translation never shows the data of
     * a canonical site that has been made private.
     *
     * @param \Omeka\Api\Representation\SiteRepresentation|null $site
     */
    public function serves($site): bool
    {
        if (!$site || !$site->isPublic()) return false;
        $id = $this->id();
        if ($id < 1) return false;
        if ((int) $site->id() === $id) return true;
        $groups = $this->settings->get(self::GROUPS_SETTING, []);
        $group = is_array($groups) ? self::groupOf((string) $site->slug(), $groups) : [];
        // Only a grouped site costs a query.
        return $group !== [] && in_array($this->publicSite()['slug'] ?? null, $group, true);
    }

    /**
     * The slugs of the sites grouped with $slug. The module maps each slug to
     * its group, either a list of slugs or an array keyed by them (DRE-theme's
     * SiteChrome::groupOf() reads the same setting).
     *
     * @param array<mixed> $groups
     * @return list<string>
     */
    private static function groupOf(string $slug, array $groups): array
    {
        $group = (array) ($groups[$slug] ?? []);
        return array_map('strval', is_array(reset($group)) ? array_keys($group) : array_values($group));
    }

    /** @return array<int,string> Public sites as select options: id => "Title (slug, #id)". */
    public function publicSiteOptions(): array
    {
        $options = [];
        foreach ($this->connection->executeQuery(
            'SELECT id, title, slug FROM site WHERE is_public = 1 ORDER BY title ASC, id ASC'
        )->fetchAllNumeric() as [$id, $title, $slug]) {
            $options[(int) $id] = sprintf('%s (%s, #%d)', (string) $title, (string) $slug, (int) $id);
        }
        return $options;
    }
}
