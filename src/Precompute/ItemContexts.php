<?php
declare(strict_types=1);

namespace DreVisualizations\Precompute;

/**
 * What an item page needs beyond the item itself, read from data the
 * precompute already holds, so the item-page blocks fetch one small
 * `item-contexts/<id>.json` instead of a whole dataset: Similar Items used to
 * download the ~2 MB similar.json for six links, and the sibling sparkline a
 * project's whole dashboard for its timeline.
 *
 * Both keys are written whenever their source exists (an empty list, a null
 * timeline), so the browser can tell "nothing to show" from a snapshot made
 * before they existed, which it still reads the old way.
 */
final class ItemContexts
{
    /** Neighbours listed on an item page. */
    public const SIMILAR_LIMIT = 6;

    /**
     * An item's semantic neighbours from the similar.json input, closest first:
     * only records the catalogue describes and that are not low-signal, with
     * what the list shows (type, title, score).
     *
     * @param array{items?: array, catalog?: array} $similar
     * @return list<array{id:int, score:float, type:string, typeLabel:string, title:string}>
     */
    public static function similar(array $similar, int $id, int $limit = self::SIMILAR_LIMIT): array
    {
        $catalog = is_array($similar['catalog'] ?? null) ? $similar['catalog'] : [];
        $out = [];
        foreach ((array) ($similar['items'][$id] ?? []) as $neighbour) {
            $nid = is_array($neighbour) && is_numeric($neighbour['id'] ?? null) ? (int) $neighbour['id'] : 0;
            $record = $catalog[$nid] ?? null;
            if ($nid < 1 || $nid === $id || !is_array($record) || !empty($record['lowSignal'])) continue;
            $out[] = [
                'id' => $nid,
                'score' => round((float) ($neighbour['score'] ?? 0), 4),
                'type' => (string) ($record['type'] ?? ''),
                'typeLabel' => (string) ($record['typeLabel'] ?? ''),
                'title' => (string) ($record['title'] ?? ''),
            ];
            if (count($out) >= $limit) break;
        }
        return $out;
    }

    /**
     * A project dashboard's timeline (year => count) when it spans more than
     * one year, the only case the sparkline draws; null otherwise.
     *
     * @return array<int|string, int>|null
     */
    public static function timeline(?array $dashboard): ?array
    {
        $timeline = $dashboard['timeline'] ?? null;
        return is_array($timeline) && count($timeline) > 1 ? $timeline : null;
    }
}
