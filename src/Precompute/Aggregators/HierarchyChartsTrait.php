<?php
declare(strict_types=1);

namespace DreVisualizations\Precompute\Aggregators;

use DreVisualizations\Precompute\Terms;

/**
 * Hierarchical breakdowns: the type→language→subject sunburst and the
 * project→type treemap.
 *
 * Composed into {@see \DreVisualizations\Precompute\Aggregators}; its methods
 * reach shared constants and helpers on that class through `self::`.
 */
trait HierarchyChartsTrait
{
    // Provided by SupportTrait / Aggregators (or another trait); declared so
    // this trait states what it relies on and PHP checks the signatures.
    abstract private function projectOf(int $iid, array $links, array $items): ?int;
    abstract private function sortCounts(array &$counts): void;

    /**
     * Build type -> language -> subject sunburst hierarchy.
     *
     * Every node carries `items`, the number of distinct items under it, which
     * is what the chart says. Its `value` only sizes the slice: an item is
     * shared out equally over its types, languages and subjects, because a ring
     * is as wide as the rings inside it add up to, and counting an item once
     * per subject made an item with five subjects five times as wide. Each
     * language keeps its eight largest subjects and folds the rest into one.
     */
    public function buildSunburst(array $itemIds, array $links, array $items): ?array
    {
        $value = [];    // [type][language][subject] => shared-out size
        $members = [];  // "type", "type\0language", "type\0language\0subject" => item set
        $noSubject = '(no subject)'; // @translate
        foreach (array_unique($itemIds) as $iid) {
            $of = [Terms::TYPE => [], Terms::LANGUAGE => [], Terms::SUBJECT => []];
            foreach ($links[$iid] ?? [] as [$term, , $vrid]) {
                $title = $items[$vrid]['title'] ?? '';
                if ($title !== '' && isset($of[$term])) {
                    $of[$term][$title] = true;
                }
            }
            [$types, $langs, $subjects] = array_map(
                static fn (array $names): array => array_map('strval', array_keys($names)), array_values($of));
            if (!$types || !$langs) {
                continue;
            }
            $subjects = $subjects ?: [$noSubject];
            $share = 1 / (count($types) * count($langs) * count($subjects));
            foreach ($types as $t) {
                $members[$t][$iid] = true;
                foreach ($langs as $l) {
                    $members["$t\0$l"][$iid] = true;
                    foreach ($subjects as $s) {
                        $value[$t][$l][$s] = ($value[$t][$l][$s] ?? 0) + $share;
                        $members["$t\0$l\0$s"][$iid] = true;
                    }
                }
            }
        }
        if (!$value) {
            return null;
        }

        $rest = 'Other subjects'; // @translate
        $result = [];
        foreach ($value as $t => $langs) {
            $typeNode = ['name' => (string) $t, 'items' => count($members[$t]), 'children' => []];
            foreach ($langs as $l => $subjects) {
                $langNode = ['name' => (string) $l, 'items' => count($members["$t\0$l"]), 'children' => []];
                $counts = [];
                foreach (array_keys($subjects) as $s) {
                    $counts[$s] = count($members["$t\0$l\0$s"]);
                }
                $this->sortCounts($counts);
                foreach (array_slice($counts, 0, 8, true) as $s => $count) {
                    $langNode['children'][] = ['name' => (string) $s, 'value' => round($subjects[$s], 4), 'items' => $count];
                }
                $folded = array_keys(array_slice($counts, 8, null, true));
                if ($folded) {
                    $size = 0.0;
                    $under = [];
                    foreach ($folded as $s) {
                        $size += $subjects[$s];
                        $under += $members["$t\0$l\0$s"];
                    }
                    $langNode['children'][] = ['name' => $rest, 'value' => round($size, 4), 'items' => count($under)];
                }
                $typeNode['children'][] = $langNode;
            }
            $result[] = $typeNode;
        }
        return $result;
    }

    /** Build Project -> Type treemap hierarchy. */
    public function buildTreemap(array $itemIds, array $links, array $items, array $childrenOf, string $parentTitle): ?array
    {
        $projectItems = [];
        $unassigned = [];
        foreach ($itemIds as $iid) {
            $project = $this->projectOf($iid, $links, $items);
            if ($project !== null) {
                $projectItems[$project][] = $iid;
            } else {
                $unassigned[] = $iid;
            }
        }
        if (!$projectItems && !$unassigned) {
            return null;
        }

        $typeChildren = function (array $iids) use ($links, $items): array {
            $types = [];
            foreach ($iids as $iid) {
                foreach ($links[$iid] ?? [] as [$term, $label, $vrid]) {
                    if ($term === Terms::TYPE) {
                        $title = $items[$vrid]['title'] ?? '';
                        if ($title !== '') {
                            $types[$title] = ($types[$title] ?? 0) + 1;
                        }
                    }
                }
            }
            $this->sortCounts($types);
            $children = [];
            foreach ($types as $t => $c) {
                $children[] = ['name' => $t, 'value' => $c];
            }
            return $children;
        };

        // Sort projects by descending item count.
        uksort($projectItems, fn ($a, $b) => count($projectItems[$b]) <=> count($projectItems[$a]));

        $result = [];
        foreach ($projectItems as $pid => $iids) {
            $ptitle = $items[$pid]['title'] ?? ('Project ' . $pid);
            $children = $typeChildren($iids);
            if ($children) {
                $result[] = ['name' => $ptitle, 'value' => count($iids), 'children' => $children];
            }
        }
        if ($unassigned) {
            $children = $typeChildren($unassigned);
            if ($children) {
                $name = '(unassigned)'; // @translate
                $result[] = ['name' => $name, 'value' => count($unassigned), 'children' => $children];
            }
        }
        return $result ?: null;
    }
}
