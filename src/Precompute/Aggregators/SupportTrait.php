<?php
declare(strict_types=1);

namespace DreVisualizations\Precompute\Aggregators;

use DreVisualizations\Precompute\Terms;

/**
 * Shared, low-level helpers used across the chart builders: list sorting,
 * reverse-link lookups, and the weighted-PageRank / Louvain primitives the
 * network and community graphs share.
 *
 * Composed into {@see \DreVisualizations\Precompute\Aggregators}; its methods
 * reach shared constants and helpers on that class through `self::`.
 */
trait SupportTrait
{
    abstract private function projectTemplateId(): int;

    /** Sort an associative count map by value descending, then key ascending. */
    private function sortCounts(array &$counts): void
    {
        $snapshot = $counts;
        uksort($counts, function (int|string $a, int|string $b) use ($snapshot): int {
            return (($snapshot[$b] ?? 0) <=> ($snapshot[$a] ?? 0))
                ?: strnatcasecmp((string) $a, (string) $b);
        });
    }

    /**
     * Sort a count map keyed by item id: value descending, then by the items'
     * titles (natural, case-insensitive), then by id — the order sortCounts()
     * gives a map keyed by title, without merging two items that share one.
     *
     * @param array<int,int> $counts
     * @param array<int,string> $titles
     */
    private function sortCountsByName(array &$counts, array $titles): void
    {
        $snapshot = $counts;
        uksort($counts, fn (int|string $a, int|string $b): int => (($snapshot[$b] ?? 0) <=> ($snapshot[$a] ?? 0))
            ?: strnatcasecmp((string) ($titles[$a] ?? ''), (string) ($titles[$b] ?? ''))
            ?: ((int) $a <=> (int) $b));
    }

    /**
     * Item titles for the given ids, with a typed placeholder for an item
     * without one.
     *
     * @param int[] $ids
     * @return array<int,string>
     */
    private function titlesFor(array $ids, array $items, string $placeholder): array
    {
        $titles = [];
        foreach ($ids as $id) {
            $titles[$id] = (string) ($items[$id]['title'] ?? ($placeholder . ' ' . $id));
        }
        return $titles;
    }

    /**
     * Node names unique within one chart. ECharts graph, sankey and chord
     * series join links to nodes by name, so two items with one title (two
     * people called "Smith, John") would merge into a single node; each of
     * them is suffixed with its id instead.
     *
     * @param array<int,string> $titles item id => title
     * @return array<int,string>
     */
    private function uniqueNames(array $titles): array
    {
        $byTitle = [];
        foreach ($titles as $id => $title) {
            $byTitle[$title][] = $id;
        }
        foreach ($byTitle as $title => $ids) {
            if (count($ids) > 1) {
                foreach ($ids as $id) {
                    $titles[$id] = $title . ' (#' . $id . ')';
                }
            }
        }
        return $titles;
    }

    /** Find item IDs that link to $entityId via any of the given terms. */
    public function findItemsLinkingTo(int $entityId, array $reverseLinks, array $terms): array
    {
        $result = [];
        $rev = $reverseLinks[$entityId] ?? [];
        foreach ($terms as $term) {
            foreach ($rev[$term] ?? [] as $id) {
                $result[$id] = true;
            }
        }
        return array_keys($result);
    }

    /** Sort a list of {name,value,...} rows by value descending (stable-ish). */
    private function sortByValueDesc(array $rows): array
    {
        usort($rows, fn ($a, $b) => ($b['value'] <=> $a['value'])
            ?: strnatcasecmp((string) ($a['name'] ?? ''), (string) ($b['name'] ?? '')));
        return $rows;
    }

    /** Pure-PHP weighted PageRank (power iteration), matching the Python. */
    private function weightedPagerank(array $adj, array $deg, float $alpha = 0.85, int $iters = 100, float $tol = 1.0e-6): array
    {
        $nodes = array_keys($adj);
        $n = count($nodes);
        if ($n === 0) {
            return [];
        }
        $pr = [];
        foreach ($nodes as $u) {
            $pr[$u] = 1.0 / $n;
        }
        $base = (1.0 - $alpha) / $n;
        for ($it = 0; $it < $iters; $it++) {
            $prev = $pr;
            $pr = [];
            foreach ($nodes as $u) {
                $pr[$u] = $base;
            }
            foreach ($nodes as $u) {
                $d = $deg[$u] ?: 1;
                $share = $alpha * $prev[$u] / $d;
                foreach ($adj[$u] as $v => $w) {
                    $pr[$v] += $share * $w;
                }
            }
            $err = 0.0;
            foreach ($nodes as $u) {
                $err += abs($pr[$u] - $prev[$u]);
            }
            if ($err < $tol) {
                break;
            }
        }
        $total = array_sum($pr) ?: 1.0;
        foreach ($pr as $u => $v) {
            $pr[$u] = $v / $total;
        }
        return $pr;
    }

    /**
     * The project an item belongs to: the first dcterms:isPartOf link to one.
     * (A publication's isPartOf is its journal or book.) Every chart that files
     * an item under a single project asks here, so an item in two projects sits
     * under the same one in all of them.
     */
    private function projectOf(int $iid, array $links, array $items): ?int
    {
        foreach ($links[$iid] ?? [] as [$term, , $vrid]) {
            if ($term === Terms::IS_PART_OF && ($items[$vrid]['template_id'] ?? null) === $this->projectTemplateId()) {
                return $vrid;
            }
        }
        return null;
    }

    /**
     * Which nodes of a two-sided graph to draw (people and their institutions or
     * projects) so that none is drawn without a link. Ranking each side on its
     * own left dots with nothing attached: a busy person whose institutions were
     * all cut, an institution whose people were. The top hubs are taken first,
     * then each hub's best-ranked member, then members in rank order; a hub left
     * with no member is dropped.
     *
     * @param array<int,list<int>> $hubsOf member id => the hubs it is linked to
     * @param list<int> $members member ids, best first
     * @param list<int> $hubs hub ids, best first
     * @return array{0:list<int>,1:list<int>} shown members and hubs, best first
     */
    private function linkedSides(array $hubsOf, array $members, array $hubs, int $maxMembers, int $maxHubs): array
    {
        $top = array_flip(array_slice($hubs, 0, $maxHubs));
        $linked = array_values(array_filter($members,
            static fn (int $id): bool => array_intersect_key($top, array_flip($hubsOf[$id] ?? [])) !== []));
        $best = [];
        foreach ($linked as $id) {
            foreach ($hubsOf[$id] as $hub) {
                if (isset($top[$hub])) $best[$hub] ??= $id;
            }
        }
        $shown = [];
        foreach (array_keys($top) as $hub) {
            if (count($shown) >= $maxMembers) break;
            if (isset($best[$hub])) $shown[$best[$hub]] = true;
        }
        foreach ($linked as $id) {
            if (count($shown) >= $maxMembers) break;
            $shown[$id] = true;
        }
        $reached = [];
        foreach (array_keys($shown) as $id) $reached += array_flip($hubsOf[$id]);
        return [
            array_values(array_filter($linked, static fn (int $id): bool => isset($shown[$id]))),
            array_values(array_filter(array_keys($top), static fn (int $hub): bool => isset($reached[$hub]))),
        ];
    }

    /**
     * Choose up to $maxNodes nodes of a graph so that the chosen ones stay
     * connected: start from the best-ranked node and keep adding the
     * best-ranked neighbour of the nodes already chosen. A component that runs
     * out before the cap is followed by the next one, from its best-ranked
     * node, so a graph within the cap comes back whole.
     *
     * Taking the top N by rank instead keeps the hubs but drops the people
     * between them, and with them most of the ties: on a sparse
     * co-authorship graph the hubs end up as scattered, often isolated, dots.
     *
     * @param array<int, array<int, int|float>> $adj undirected adjacency
     * @param list<int> $rankNodes every node of $adj, best-ranked first
     * @return list<int> the chosen nodes, in the order they were added
     */
    private function connectedTopNodes(array $adj, array $rankNodes, int $maxNodes): array
    {
        $pos = array_flip($rankNodes);
        $chosen = [];
        $frontier = [];  // rank position => node, for neighbours of chosen nodes
        $seed = 0;       // cursor into $rankNodes for the next component
        $total = count($rankNodes);
        while (count($chosen) < $maxNodes) {
            if ($frontier) {
                $p = min(array_keys($frontier));
                $node = $frontier[$p];
                unset($frontier[$p]);
            } else {
                while ($seed < $total && isset($chosen[$rankNodes[$seed]])) {
                    $seed++;
                }
                // A new component needs room for one of its ties too, or its
                // first node would be drawn on its own.
                if ($seed >= $total || $maxNodes - count($chosen) < 2) {
                    break;
                }
                $node = $rankNodes[$seed];
            }
            $chosen[$node] = true;
            foreach ($adj[$node] ?? [] as $nb => $_) {
                if (!isset($chosen[$nb])) {
                    $frontier[$pos[$nb]] = $nb;
                }
            }
        }
        return array_keys($chosen);
    }

    /**
     * Single-level Louvain (modularity-maximising local moving) on a weighted
     * undirected graph. Returns [node => communityRepresentativeId]. Sufficient
     * for well-separated subject co-occurrence graphs; relabelled by the caller.
     */
    private function louvain(array $adj, array $deg, float $m): array
    {
        $comm = [];
        $sigmaTot = [];
        foreach ($adj as $u => $_) {
            $comm[$u] = $u;
            $sigmaTot[$u] = $deg[$u];
        }
        $twoM = 2.0 * $m;
        if ($twoM <= 0) {
            return $comm;
        }
        $nodes = array_keys($adj);
        $improved = true;
        $passes = 0;
        while ($improved && $passes < 50) {
            $improved = false;
            $passes++;
            foreach ($nodes as $u) {
                $ku = $deg[$u];
                $cu = $comm[$u];
                $sigmaTot[$cu] -= $ku;
                $kIn = [];
                foreach ($adj[$u] as $v => $w) {
                    if ($v === $u) {
                        continue;
                    }
                    $cv = $comm[$v];
                    $kIn[$cv] = ($kIn[$cv] ?? 0.0) + $w;
                }
                $best = $cu;
                $bestGain = ($kIn[$cu] ?? 0.0) - $sigmaTot[$cu] * $ku / $twoM;
                foreach ($kIn as $c => $w) {
                    $gain = $w - $sigmaTot[$c] * $ku / $twoM;
                    if ($gain > $bestGain) {
                        $bestGain = $gain;
                        $best = $c;
                    }
                }
                $comm[$u] = $best;
                $sigmaTot[$best] += $ku;
                if ($best !== $cu) {
                    $improved = true;
                }
            }
        }
        return $comm;
    }

    /**
     * Multi-level Louvain: the local moving of louvain(), then every community
     * collapsed into one node and moved again, until a pass merges nothing.
     * The single pass stops at small, tight groups; on a sprawling
     * co-authorship network that leaves dozens of them. Returns
     * [node => communityRepresentativeId], like louvain().
     */
    private function louvainMultiLevel(array $adj, array $deg, float $m): array
    {
        $member = [];
        foreach ($adj as $u => $_) {
            $member[$u] = $u;
        }
        $levelAdj = $adj;
        $levelDeg = $deg;
        for ($level = 0; $level < 20; $level++) {
            $comm = $this->louvain($levelAdj, $levelDeg, $m);
            if (count(array_unique($comm)) === count($comm)) {
                break;
            }
            // Collapse: a community's internal ties become a self-loop, which
            // keeps its degree and the graph's total weight unchanged.
            $nextAdj = [];
            $nextDeg = [];
            foreach ($levelAdj as $u => $neighbours) {
                $cu = $comm[$u];
                $nextDeg[$cu] = ($nextDeg[$cu] ?? 0) + $levelDeg[$u];
                foreach ($neighbours as $v => $w) {
                    $cv = $comm[$v];
                    $nextAdj[$cu][$cv] = ($nextAdj[$cu][$cv] ?? 0) + $w;
                }
            }
            foreach ($member as $u => $super) {
                $member[$u] = $comm[$super];
            }
            $levelAdj = $nextAdj;
            $levelDeg = $nextDeg;
        }
        return $member;
    }
}
