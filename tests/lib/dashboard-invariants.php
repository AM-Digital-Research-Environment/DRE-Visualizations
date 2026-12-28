<?php
declare(strict_types=1);

/**
 * What must hold in every dashboard whatever the corpus: a count of items is
 * never larger than the number of items the dashboard is about, and a network
 * draws no node without a link. A golden file cannot say this: it freezes a
 * wrong number as faithfully as a right one.
 */

/** @return list<string> what is wrong, empty when nothing is */
function dashboardViolations(array $dashboard): array
{
    $total = $dashboard['totalItems'] ?? null;
    $wrong = [];
    if (is_int($total)) {
        $limit = static function (string $where, int|float $count) use ($total, &$wrong): void {
            // Sizes shared out in fractions may round up a hair.
            if ($count > $total + 0.01) $wrong[] = "$where counts $count of $total items";
        };
        foreach (['types', 'languages', 'subjects', 'contributors', 'coAuthors', 'coSubjects', 'templates',
            'locations', 'currentLocations', 'projects', 'choropleth', 'publicationCountries'] as $key) {
            foreach ($dashboard[$key] ?? [] as $row) {
                $limit($key . ' / ' . ($row['name'] ?? $row['country'] ?? '?'), $row['value'] ?? $row['count'] ?? 0);
            }
        }
        foreach ($dashboard['timeline'] ?? [] as $year => $count) $limit("timeline / $year", $count);
        foreach ($dashboard['sankey']['links'] ?? [] as $link) {
            $limit("sankey / {$link['source']} → {$link['target']}", $link['value']);
        }
        foreach (['collabNetwork', 'contributorNetwork'] as $key) {
            foreach ($dashboard[$key]['nodes'] ?? [] as $node) $limit("$key / {$node['name']}", $node['value']);
        }
        $walk = static function (array $nodes, string $path) use (&$walk, $limit): void {
            $size = 0;
            foreach ($nodes as $node) {
                $limit($path . ' / ' . $node['name'], $node['items'] ?? $node['value'] ?? 0);
                $size += $node['value'] ?? 0;
                $walk($node['children'] ?? [], $path . ' / ' . $node['name']);
            }
            $limit($path . ' (slices together)', $size);
        };
        $walk($dashboard['sunburst'] ?? [], 'sunburst');
        foreach ($dashboard['treemap'] ?? [] as $node) $limit('treemap / ' . $node['name'], $node['value'] ?? 0);
    }
    foreach (['collabNetwork', 'contributorNetwork', 'affiliationNetwork', 'chord'] as $key) {
        if (isset($dashboard[$key])) $wrong = [...$wrong, ...unlinkedNodes($key, $dashboard[$key])];
    }
    foreach ($dashboard['timeChord']['buckets'] ?? [] as $bucket) {
        $year = (string) ($bucket['year'] ?? '?');
        $wrong = [...$wrong, ...unlinkedNodes("timeChord ($year)", $bucket)];
    }
    return $wrong;
}

/** @return list<string> */
function unlinkedNodes(string $where, array $graph): array
{
    $linked = [];
    foreach ($graph['links'] ?? [] as $link) $linked[$link['source']] = $linked[$link['target']] = true;
    $alone = array_filter(array_column($graph['nodes'] ?? [], 'name'), static fn ($name): bool => !isset($linked[$name]));
    return $alone ? [$where . ' draws ' . count($alone) . ' node(s) without a link: ' . implode(', ', array_slice($alone, 0, 3))] : [];
}
