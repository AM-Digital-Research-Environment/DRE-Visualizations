<?php
declare(strict_types=1);

namespace DreVisualizations\FeaturedCollections;

use DreVisualizations\Precompute\ItemContexts;
use DreVisualizations\Precompute\PublishedSnapshot;
use DreVisualizations\Precompute\SnapshotStore;

/** Join a projection to a public gallery or site item set. Never publish the raw export. */
final class ResonanceAtlas
{
    /** A dedicated full-text projection wins over the wider metadata projection. */
    public static function load(string $key, ?string $directory = null, ?array $memberTitles = null): ?array
    {
        if (!preg_match('/^[a-z0-9-]{1,100}$/D', $key)) return null;
        $set = preg_match('/^[1-9][0-9]{0,9}$/D', $key);
        $entry = $set ? null : Registry::bySlug($key);
        if (!$set && !$entry) return null;
        $directory ??= SnapshotStore::tryDefault()?->directory;
        if (!$directory) return null;
        $gallery = ContentMap::gallery($set ? $key : 'collection-' . $key, $directory);
        $public = self::records($gallery['photos'] ?? [], $entry['identifierPrefix'] ?? null);
        // Item sets also contain records without image derivatives. Public
        // membership comes from the site API, with dates from the gallery.
        if ($set) {
            if (!$memberTitles) return null;
            $members = [];
            foreach ($memberTitles as $id => $title) {
                if (!is_int($id) || $id < 1 || !is_string($title)) continue;
                $members[$id] = ['id' => $id, 'title' => $title, 'year' => $public[$id]['year'] ?? null];
            }
            $public = $members;
        }
        if (!$public) return null;
        $map = ContentMap::load($key);
        if ($set && !$map) {
            // A whole-set projection also applies when the editor picks the
            // set by ID. Never substitute one of its curated subsets.
            foreach (Registry::forItemSet((int) $key) as $candidate) {
                if ($candidate['identifierPrefix'] !== null || $candidate['producerId'] !== null
                    || $candidate['externalUrl'] !== null) continue;
                $map = ContentMap::load($candidate['slug']);
                if ($map) break;
            }
        }
        if ($map) {
            $filtered = ContentMap::forGallery($map, $public);
            if (!$filtered) return null;
            return self::project($public, $filtered['items'], $filtered['neighbours'], 'fulltext');
        }

        $layout = PublishedSnapshot::readJson($directory, 'embeddings/map.json');
        $similar = PublishedSnapshot::readJson($directory, 'embeddings/similar.json');
        if (!$layout || !$similar) return null;
        return self::semantic($public, $layout, $similar);
    }

    /** @return array<int,array{id:int,title:string,year:?int}> */
    public static function records(array $photos, ?string $prefix = null): array
    {
        $public = [];
        foreach ($photos as $photo) {
            $id = $photo['id'] ?? null;
            if (!is_int($id) || $id < 1 || !is_string($photo['title'] ?? null)) continue;
            if ($prefix !== null && !str_starts_with((string) ($photo['ident'] ?? ''), $prefix)) continue;
            $year = (int) ($photo['year'] ?? 0);
            $public[$id] = ['id' => $id, 'title' => $photo['title'], 'year' => $year > 0 ? $year : null];
        }
        return $public;
    }

    public static function semantic(array $public, array $layout, array $similar): ?array
    {
        if (($layout['schemaVersion'] ?? null) !== 1 || ($similar['schemaVersion'] ?? null) !== 1
            || ($layout['scope'] ?? null) !== ($similar['scope'] ?? null)
            || !is_array($layout['items'] ?? null) || !is_array($similar['items'] ?? null)) return null;
        $points = $edges = [];
        foreach ($layout['items'] as $point) {
            $id = $point['id'] ?? null;
            if (!is_int($id) || !isset($public[$id]) || !empty($point['lowSignal'])) continue;
            $points[] = [$id, $point['x'] ?? null, $point['y'] ?? null];
            $edges[$id] = array_column(ItemContexts::similar($similar, $id, PHP_INT_MAX), 'id');
        }
        return self::project($public, $points, $edges, 'semantic');
    }

    /** Normalise each axis for the camera, retaining rank even when some links disappear. */
    public static function project(array $public, array $points, array $edges, string $kind): ?array
    {
        $rows = [];
        foreach ($points as $point) {
            $id = $point[0] ?? null;
            if (!is_int($id) || !isset($public[$id]) || !is_numeric($point[1] ?? null)
                || !is_numeric($point[2] ?? null) || !is_finite((float) $point[1]) || !is_finite((float) $point[2])) continue;
            $rows[$id] = $public[$id] + ['x' => (float) $point[1], 'y' => (float) $point[2]];
        }
        if (count($rows) < 2) return null;
        foreach (['x', 'y'] as $axis) {
            $values = array_column($rows, $axis);
            $lo = min($values);
            $span = max($values) - $lo;
            foreach ($rows as $id => $row) {
                $rows[$id][$axis] = $span > 0 ? round(($row[$axis] - $lo) / $span, 6) : 0.5;
            }
        }
        foreach ($rows as $id => $_) {
            $links = [];
            foreach ($edges[$id] ?? [] as $other) {
                if (is_int($other) && $other !== $id && isset($rows[$other])) $links[$other] = $other;
            }
            $rows[$id]['neighbours'] = array_values($links);
        }
        return ['kind' => $kind, 'articles' => array_values($rows)];
    }
}
