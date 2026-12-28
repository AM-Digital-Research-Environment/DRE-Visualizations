<?php
declare(strict_types=1);

namespace DreVisualizations\Precompute\Aggregators;

use DreVisualizations\Precompute\Roles;
use DreVisualizations\Precompute\Terms;

/**
 * Force-graph / flow builders: subject chord, contributor→project→type
 * sankey, and the contributor / affiliation / collaboration / co-author
 * networks.
 *
 * Composed into {@see \DreVisualizations\Precompute\Aggregators}; its methods
 * reach shared constants and helpers on that class through `self::`.
 */
trait NetworkChartsTrait
{
    // Provided by SupportTrait / Aggregators (or another trait); declared so
    // this trait states what it relies on and PHP checks the signatures.
    abstract public function findItemsLinkingTo(int $entityId, array $reverseLinks, array $terms): array;
    abstract private function connectedTopNodes(array $adj, array $rankNodes, int $maxNodes): array;
    abstract private function linkedSides(array $hubsOf, array $members, array $hubs, int $maxMembers, int $maxHubs): array;
    abstract private function louvainMultiLevel(array $adj, array $deg, float $m): array;
    abstract private function personTemplateId(): int;
    abstract private function projectOf(int $iid, array $links, array $items): ?int;
    abstract private function projectTemplateId(): int;
    abstract private function sortCounts(array &$counts): void;
    abstract private function sortCountsByName(array &$counts, array $titles): void;
    abstract private function titlesFor(array $ids, array $items, string $placeholder): array;
    abstract private function uniqueNames(array $titles): array;
    abstract private function weightedPagerank(array $adj, array $deg, float $alpha = 0.85, int $iters = 100, float $tol = 1.0e-6): array;

    private function isPersonContributionTerm(string $term): bool
    {
        return Roles::isCredit($term);
    }

    /** Build a co-occurrence chord diagram for a given property. */
    public function buildChord(array $itemIds, array $links, array $items, string $termFilter = Terms::SUBJECT, int $maxNodes = 20, int $minCooccurrence = 2): ?array
    {
        $itemValues = [];
        $valueTitles = [];
        foreach ($itemIds as $iid) {
            $vals = [];
            foreach ($links[$iid] ?? [] as [$term, $label, $vrid]) {
                if ($term === $termFilter) {
                    $title = $items[$vrid]['title'] ?? '';
                    if ($title !== '') {
                        $vals[] = $vrid;
                        $valueTitles[$vrid] = $title;
                    }
                }
            }
            if (count($vals) >= 2) {
                $itemValues[$iid] = $vals;
            }
        }

        $pairCounts = [];
        $nodeCounts = [];
        foreach ($itemValues as $vals) {
            foreach ($vals as $v) {
                $nodeCounts[$v] = ($nodeCounts[$v] ?? 0) + 1;
            }
            $n = count($vals);
            for ($i = 0; $i < $n; $i++) {
                for ($j = $i + 1; $j < $n; $j++) {
                    $a = $vals[$i];
                    $b = $vals[$j];
                    if ($a > $b) {
                        [$a, $b] = [$b, $a];
                    }
                    $pairCounts[$a . ',' . $b] = ($pairCounts[$a . ',' . $b] ?? 0) + 1;
                }
            }
        }

        $adj = [];
        foreach ($pairCounts as $key => $count) {
            if ($count < $minCooccurrence) {
                continue;
            }
            [$a, $b] = array_map('intval', explode(',', $key));
            if ($a === $b) {
                continue;
            }
            $adj[$a][$b] = $count;
            $adj[$b][$a] = $count;
        }
        if (!$adj) {
            return null;
        }

        $linkedCounts = array_intersect_key($nodeCounts, $adj);
        $this->sortCounts($linkedCounts);
        $topNodes = $this->connectedTopNodes($adj, array_keys($linkedCounts), $maxNodes);
        $topSet = array_flip($topNodes);
        $names = $this->uniqueNames(array_intersect_key($valueTitles, $topSet));

        $chordLinks = [];
        foreach ($pairCounts as $key => $count) {
            if ($count < $minCooccurrence) {
                continue;
            }
            [$a, $b] = array_map('intval', explode(',', $key));
            if ($a !== $b && isset($topSet[$a], $topSet[$b])) {
                $chordLinks[] = ['source' => $names[$a], 'target' => $names[$b], 'value' => $count];
            }
        }
        if (!$chordLinks) {
            return null;
        }

        $chordNodes = [];
        foreach (array_keys($linkedCounts) as $v) {
            if (isset($topSet[$v], $names[$v])) {
                $chordNodes[] = ['name' => $names[$v], 'value' => $nodeCounts[$v], 'itemId' => $v];
            }
        }
        return ['nodes' => $chordNodes, 'links' => $chordLinks];
    }

    /**
     * Build contributor -> project -> resource type Sankey flow, for the ten
     * contributors with the most items. Every link counts distinct items: an
     * item counts once per contributor whatever roles they hold on it, and once
     * between its project and its type however many people contributed. Flows
     * are keyed by item id, not title: a contributor and a type that share a
     * title would otherwise collapse into one node and turn the flow into a cycle.
     */
    public function buildSankey(array $itemIds, array $links, array $items): ?array
    {
        $rows = [];
        $titles = [];
        $contribCounts = [];
        foreach (array_unique($itemIds) as $iid) {
            $contributors = [];
            $types = [];
            foreach ($links[$iid] ?? [] as [$term, , $vrid]) {
                $title = $items[$vrid]['title'] ?? '';
                if ($title === '') {
                    continue;
                }
                if (Roles::isCredit($term)) {
                    $contributors[$vrid] = true;
                } elseif ($term === Terms::TYPE) {
                    $types[$vrid] = true;
                } else {
                    continue;
                }
                $titles[$vrid] = $title;
            }
            $project = $this->projectOf($iid, $links, $items);
            $projectTitle = $project === null ? '' : ($items[$project]['title'] ?? '');
            if ($projectTitle === '' || !$contributors || !$types) {
                continue;
            }
            $titles[$project] = $projectTitle;
            $rows[] = [array_keys($contributors), $project, array_keys($types)];
            foreach (array_keys($contributors) as $c) {
                $contribCounts[$c] = ($contribCounts[$c] ?? 0) + 1;
            }
        }
        if (!$rows) {
            return null;
        }
        $this->sortCountsByName($contribCounts, $titles);
        $topContribs = array_flip(array_slice(array_keys($contribCounts), 0, 10));

        $linkMap = [];
        $nodeIds = [];
        foreach ($rows as [$contributors, $project, $types]) {
            $shown = array_filter($contributors, static fn (int $c): bool => isset($topContribs[$c]));
            if (!$shown) {
                continue;
            }
            foreach ($shown as $c) {
                $nodeIds[$c] = true;
                $linkMap[$c . ',' . $project] = ($linkMap[$c . ',' . $project] ?? 0) + 1;
            }
            $nodeIds[$project] = true;
            foreach ($types as $t) {
                $nodeIds[$t] = true;
                $linkMap[$project . ',' . $t] = ($linkMap[$project . ',' . $t] ?? 0) + 1;
            }
        }
        $names = $this->uniqueNames(array_intersect_key($titles, $nodeIds));

        $nodes = [];
        foreach (array_keys($nodeIds) as $id) {
            $nodes[] = ['name' => $names[$id]];
        }
        $flowLinks = [];
        foreach ($linkMap as $k => $v) {
            [$s, $t] = array_map('intval', explode(',', $k));
            $flowLinks[] = ['source' => $names[$s], 'target' => $names[$t], 'value' => $v];
        }
        return ['nodes' => $nodes, 'links' => $flowLinks];
    }

    /** Build person -> project force graph from an entity's research items. */
    public function buildContributorNetwork(array $itemIds, array $items, array $links, int $maxNodes = 30): ?array
    {
        return $this->personProjectGraph($itemIds, $items, $links, $maxNodes, 15);
    }

    /**
     * Collection-wide person -> project force graph from research items.
     *
     * Same chart shape as buildContributorNetwork(), but without anchoring the
     * graph to one entity. This backs the Network Explorer page block.
     */
    public function buildGlobalContributorNetwork(array $itemIds, array $items, array $links, int $maxPersons = 120, int $maxProjects = 80): ?array
    {
        return $this->personProjectGraph($itemIds, $items, $links, $maxPersons, $maxProjects);
    }

    /**
     * People linked to the projects their research items belong to, weighted by
     * the number of items. A person counts once per item, however many roles
     * (creator, contributor, marcrel:*) they hold on it.
     */
    private function personProjectGraph(array $itemIds, array $items, array $links, int $maxPersons, int $maxProjects): ?array
    {
        $personProject = [];
        $projectsOf = [];
        $personCounts = [];
        $projectCounts = [];

        foreach ($itemIds as $iid) {
            $itemPersons = [];
            foreach ($links[$iid] ?? [] as [$term, , $vrid]) {
                if ($this->isPersonContributionTerm($term) && ($items[$vrid]['template_id'] ?? null) === $this->personTemplateId()) {
                    $itemPersons[$vrid] = true;
                }
            }
            $itemProject = $this->projectOf($iid, $links, $items);
            if (!$itemProject || !$itemPersons) {
                continue;
            }
            foreach (array_keys($itemPersons) as $pid) {
                $personProject[$pid . ',' . $itemProject] = ($personProject[$pid . ',' . $itemProject] ?? 0) + 1;
                $projectsOf[$pid][$itemProject] = $itemProject;
                $personCounts[$pid] = ($personCounts[$pid] ?? 0) + 1;
            }
            $projectCounts[$itemProject] = ($projectCounts[$itemProject] ?? 0) + 1;
        }
        if (!$personProject) {
            return null;
        }

        $this->sortCounts($personCounts);
        $this->sortCounts($projectCounts);
        [$persons, $projects] = $this->linkedSides(array_map('array_values', $projectsOf),
            array_keys($personCounts), array_keys($projectCounts), $maxPersons, $maxProjects);
        $topPersons = array_flip($persons);
        $topProjects = array_flip($projects);
        $names = $this->uniqueNames(
            $this->titlesFor(array_keys($topPersons), $items, 'Person')
            + $this->titlesFor(array_keys($topProjects), $items, 'Project')
        );

        $nodes = [];
        foreach (array_keys($topPersons) as $pid) {
            $nodes[] = ['name' => $names[$pid], 'value' => $personCounts[$pid], 'itemId' => $pid, 'category' => 'person'];
        }
        foreach (array_keys($topProjects) as $pid) {
            $nodes[] = ['name' => $names[$pid], 'value' => $projectCounts[$pid], 'itemId' => $pid, 'category' => 'project'];
        }

        $netLinks = [];
        foreach ($personProject as $key => $count) {
            [$personId, $projId] = array_map('intval', explode(',', $key));
            if (isset($topPersons[$personId], $topProjects[$projId])) {
                $netLinks[] = ['source' => $names[$personId], 'target' => $names[$projId], 'value' => $count];
            }
        }

        return $netLinks ? ['nodes' => $nodes, 'links' => $netLinks, 'categories' => ['person', 'project']] : null;
    }

    /**
     * Collection-wide person-person collaboration network from research items.
     *
     * This is a projection of the contributor graph: two persons are linked when
     * they appear together on the same research item. The shown people and their
     * communities come from shownCommunities(), as in the co-author network, so
     * the community graph builder can render the result.
     */
    public function buildPersonCollaborationNetwork(array $itemIds, array $items, array $links, int $minCooccurrence = 2, int $maxNodes = 120): ?array
    {
        $pairCounts = [];
        $nodeCounts = [];

        foreach ($itemIds as $iid) {
            $persons = [];
            foreach ($links[$iid] ?? [] as [$term, , $vrid]) {
                if (!$this->isPersonContributionTerm($term)) {
                    continue;
                }
                if (($items[$vrid]['template_id'] ?? null) === $this->personTemplateId()) {
                    $persons[$vrid] = true;
                }
            }
            $persons = array_keys($persons);
            foreach ($persons as $pid) {
                $nodeCounts[$pid] = ($nodeCounts[$pid] ?? 0) + 1;
            }
            $n = count($persons);
            for ($i = 0; $i < $n; $i++) {
                for ($j = $i + 1; $j < $n; $j++) {
                    $a = $persons[$i];
                    $b = $persons[$j];
                    if ($a > $b) {
                        [$a, $b] = [$b, $a];
                    }
                    $pairCounts[$a . ',' . $b] = ($pairCounts[$a . ',' . $b] ?? 0) + 1;
                }
            }
        }

        $adj = [];
        $deg = [];
        $edges = 0;
        foreach ($pairCounts as $key => $w) {
            if ($w < $minCooccurrence) {
                continue;
            }
            [$a, $b] = array_map('intval', explode(',', $key));
            $adj[$a][$b] = $w;
            $adj[$b][$a] = $w;
            $deg[$a] = ($deg[$a] ?? 0) + $w;
            $deg[$b] = ($deg[$b] ?? 0) + $w;
            $edges++;
        }
        if (count($adj) < 3 || $edges < 2) {
            return null;
        }

        $pr = $this->weightedPagerank($adj, $deg);
        [$ranked, $topSet, $commOf, $mergedId] = $this->shownCommunities($adj, $pr, $maxNodes);
        $names = $this->uniqueNames($this->titlesFor($ranked, $items, 'Person'));

        $nodes = [];
        foreach ($ranked as $nd) {
            $nodes[] = [
                'name' => $names[$nd],
                'value' => $nodeCounts[$nd] ?? 0,
                'itemId' => $nd,
                'community' => $commOf[$nd] ?? 0,
                'rank' => round($pr[$nd] ?? 0, 6),
                'matched' => true,
                'role' => 'contributor',
            ];
        }

        $outLinks = [];
        foreach ($pairCounts as $key => $w) {
            if ($w < $minCooccurrence) {
                continue;
            }
            [$a, $b] = array_map('intval', explode(',', $key));
            if (isset($topSet[$a], $topSet[$b])) {
                $outLinks[] = ['source' => $names[$a], 'target' => $names[$b], 'value' => $w];
            }
        }

        $summary = [];
        foreach ($ranked as $nd) {
            $ci = $commOf[$nd] ?? 0;
            if (!isset($summary[$ci])) {
                $summary[$ci] = ['id' => $ci, 'size' => 0, 'anchor' => null, '_rank' => -1.0];
            }
            $summary[$ci]['size']++;
            if (($pr[$nd] ?? 0) > $summary[$ci]['_rank']) {
                $summary[$ci]['_rank'] = $pr[$nd] ?? 0;
                $summary[$ci]['anchor'] = $names[$nd];
            }
        }
        return ['nodes' => $nodes, 'links' => $outLinks, 'communities' => $this->communityList($summary, $mergedId)];
    }

    /** Build a collection-wide person -> institution affiliation network. */
    public function buildGlobalAffiliationNetwork(array $items, array $links, int $maxPersons = 120, int $maxInstitutions = 80): ?array
    {
        $personAffiliations = [];
        $personCounts = [];
        $institutionCounts = [];

        foreach ($items as $pid => $info) {
            if (($info['template_id'] ?? null) !== $this->personTemplateId()) {
                continue;
            }
            $affiliations = [];
            foreach ($links[$pid] ?? [] as [$term, , $vrid]) {
                if (Terms::isAffiliation($term, $items, $vrid)) {
                    $affiliations[$vrid] = true;
                }
            }
            if (!$affiliations) {
                continue;
            }
            $personAffiliations[$pid] = array_keys($affiliations);
            $personCounts[$pid] = count($affiliations);
            foreach (array_keys($affiliations) as $iid) {
                $institutionCounts[$iid] = ($institutionCounts[$iid] ?? 0) + 1;
            }
        }
        if (!$personAffiliations) {
            return null;
        }

        $this->sortCounts($personCounts);
        $this->sortCounts($institutionCounts);
        [$persons, $institutions] = $this->linkedSides($personAffiliations,
            array_keys($personCounts), array_keys($institutionCounts), $maxPersons, $maxInstitutions);
        $topPersons = array_flip($persons);
        $topInstitutions = array_flip($institutions);
        $names = $this->uniqueNames(
            $this->titlesFor(array_keys($topPersons), $items, 'Person')
            + $this->titlesFor(array_keys($topInstitutions), $items, 'Institution')
        );

        $nodes = [];
        foreach (array_keys($topPersons) as $pid) {
            $nodes[] = ['name' => $names[$pid], 'value' => $personCounts[$pid], 'itemId' => $pid, 'category' => 'person'];
        }
        foreach (array_keys($topInstitutions) as $iid) {
            $nodes[] = ['name' => $names[$iid], 'value' => $institutionCounts[$iid], 'itemId' => $iid, 'category' => 'institution'];
        }

        $netLinks = [];
        foreach ($personAffiliations as $pid => $affiliations) {
            if (!isset($topPersons[$pid])) {
                continue;
            }
            foreach ($affiliations as $iid) {
                if (isset($topInstitutions[$iid])) {
                    $netLinks[] = ['source' => $names[$pid], 'target' => $names[$iid], 'value' => 1];
                }
            }
        }

        return $netLinks ? ['nodes' => $nodes, 'links' => $netLinks, 'categories' => ['person', 'institution']] : null;
    }

    /**
     * Build a collection-wide institution collaboration graph.
     *
     * Institutions are linked when they co-occur through direct research-item
     * organisation links, contributor affiliations on the same item, or project
     * funding organisations associated with that item's project.
     */
    public function buildGlobalInstitutionCollaborationNetwork(array $itemIds, array $items, array $links, int $minShared = 1, int $maxNodes = 80): ?array
    {
        $pairCounts = [];
        $nodeCounts = [];

        foreach ($itemIds as $iid) {
            $institutions = [];
            $projectId = $this->projectOf($iid, $links, $items);
            foreach ($links[$iid] ?? [] as [$term, , $vrid]) {
                $isOrg = Terms::isOrganisation($items, $vrid);
                if ($isOrg && ($term === Terms::IS_FUNDED_BY || $term === Terms::PROVENANCE || Roles::isCredit($term))) {
                    $institutions[$vrid] = true;
                } elseif ($this->isPersonContributionTerm($term) && ($items[$vrid]['template_id'] ?? null) === $this->personTemplateId()) {
                    foreach ($links[$vrid] ?? [] as [$pTerm, , $affId]) {
                        if (Terms::isAffiliation($pTerm, $items, $affId)) {
                            $institutions[$affId] = true;
                        }
                    }
                }
            }
            if ($projectId !== null) {
                foreach ($links[$projectId] ?? [] as [$pTerm, , $fundId]) {
                    if ($pTerm === Terms::IS_FUNDED_BY && Terms::isOrganisation($items, $fundId)) {
                        $institutions[$fundId] = true;
                    }
                }
            }

            $ids = array_keys($institutions);
            foreach ($ids as $instId) {
                $nodeCounts[$instId] = ($nodeCounts[$instId] ?? 0) + 1;
            }
            $n = count($ids);
            for ($i = 0; $i < $n; $i++) {
                for ($j = $i + 1; $j < $n; $j++) {
                    $a = $ids[$i];
                    $b = $ids[$j];
                    if ($a > $b) {
                        [$a, $b] = [$b, $a];
                    }
                    $pairCounts[$a . ',' . $b] = ($pairCounts[$a . ',' . $b] ?? 0) + 1;
                }
            }
        }
        $adj = [];
        foreach ($pairCounts as $key => $count) {
            if ($count < $minShared) {
                continue;
            }
            [$a, $b] = array_map('intval', explode(',', $key));
            $adj[$a][$b] = $count;
            $adj[$b][$a] = $count;
        }
        if (!$adj) {
            return null;
        }

        $linkedCounts = array_intersect_key($nodeCounts, $adj);
        $this->sortCounts($linkedCounts);
        $topList = $this->connectedTopNodes($adj, array_keys($linkedCounts), $maxNodes);
        $topInstitutions = array_flip($topList);
        $names = $this->uniqueNames($this->titlesFor($topList, $items, 'Institution'));
        $nodes = [];
        foreach (array_keys($linkedCounts) as $iid) {
            if (isset($topInstitutions[$iid])) {
                $nodes[] = ['name' => $names[$iid], 'value' => $nodeCounts[$iid], 'itemId' => $iid];
            }
        }

        $netLinks = [];
        foreach ($pairCounts as $key => $count) {
            if ($count < $minShared) {
                continue;
            }
            [$a, $b] = array_map('intval', explode(',', $key));
            if (isset($topInstitutions[$a], $topInstitutions[$b])) {
                $netLinks[] = ['source' => $names[$a], 'target' => $names[$b], 'value' => $count];
            }
        }

        return $netLinks ? ['nodes' => $nodes, 'links' => $netLinks] : null;
    }

    /** Build person -> institution affiliation network centred on an institution. */
    public function buildAffiliationNetwork(int $instId, string $instTitle, array $items, array $links, array $reverseLinks, int $maxNodes = 30): ?array
    {
        $affiliated = $reverseLinks[$instId][Terms::IS_PART_OF] ?? [];
        $affiliatedPersons = [];
        foreach ($affiliated as $pid) {
            if (($items[$pid]['template_id'] ?? null) === $this->personTemplateId()) {
                $affiliatedPersons[$pid] = $pid;
            }
        }
        if (!$affiliatedPersons) {
            return null;
        }

        $instCounts = [];
        $personAffl = [];
        foreach ($affiliatedPersons as $pid) {
            $affls = [];
            foreach ($links[$pid] ?? [] as [$term, , $vrid]) {
                if (Terms::isAffiliation($term, $items, $vrid)) {
                    $affls[$vrid] = $vrid;
                }
            }
            foreach ($affls as $vrid) {
                $instCounts[$vrid] = ($instCounts[$vrid] ?? 0) + 1;
            }
            $personAffl[$pid] = array_values($affls);
        }

        $this->sortCounts($instCounts);
        // Everyone here is linked to this institution, so ranking people by their
        // affiliations keeps the ones who tie it to another.
        $affiliationCounts = array_map('count', $personAffl);
        $this->sortCounts($affiliationCounts);
        [$shownPersons, $shownInsts] = $this->linkedSides($personAffl,
            array_keys($affiliationCounts), array_keys($instCounts), $maxNodes, $maxNodes);
        $topInsts = array_flip($shownInsts);
        $topInsts[$instId] = true;

        $names = $this->uniqueNames([$instId => $instTitle]
            + $this->titlesFor(array_keys($topInsts), $items, 'Institution')
            + $this->titlesFor($shownPersons, $items, 'Person'));

        $nodes = [['name' => $names[$instId], 'value' => count($affiliatedPersons), 'itemId' => $instId, 'category' => 'institution', 'isSelf' => true]];
        foreach (array_keys($topInsts) as $iid) {
            if ($iid === $instId) {
                continue;
            }
            $nodes[] = ['name' => $names[$iid], 'value' => $instCounts[$iid], 'itemId' => $iid, 'category' => 'institution'];
        }
        foreach ($shownPersons as $pid) {
            $nodes[] = ['name' => $names[$pid], 'value' => count($personAffl[$pid] ?? []), 'itemId' => $pid, 'category' => 'person'];
        }

        $netLinks = [];
        foreach ($shownPersons as $pid) {
            foreach ($personAffl[$pid] ?? [] as $iid) {
                if (isset($topInsts[$iid])) {
                    $netLinks[] = ['source' => $names[$pid], 'target' => $names[$iid], 'value' => 1];
                }
            }
        }
        return $netLinks ? ['nodes' => $nodes, 'links' => $netLinks, 'categories' => ['person', 'institution']] : null;
    }

    /** Build institution collaboration network from shared research items. */
    public function buildCollabNetwork(int $instId, string $instTitle, array $itemIds, array $items, array $links, array $reverseLinks, array $instSet, array $instTerms, int $maxNodes = 25): ?array
    {
        $collabCounts = [];
        $instTermsSet = array_flip($instTerms);
        foreach ($itemIds as $iid) {
            // Once per item: a partner that both holds and is credited on it shares one item.
            $partners = [];
            foreach ($links[$iid] ?? [] as [$term, , $vrid]) {
                if (isset($instTermsSet[$term]) && $vrid !== $instId && isset($instSet[$vrid])) {
                    $partners[$vrid] = true;
                }
            }
            foreach (array_keys($partners) as $vrid) {
                $collabCounts[$vrid] = ($collabCounts[$vrid] ?? 0) + 1;
            }
        }
        if (!$collabCounts) {
            return null;
        }
        $this->sortCounts($collabCounts);
        $topCollabs = array_slice($collabCounts, 0, $maxNodes, true);
        $topIds = array_keys($topCollabs);

        $names = $this->uniqueNames([$instId => $instTitle] + $this->titlesFor($topIds, $items, 'Institution'));
        $nodes = [['name' => $names[$instId], 'value' => count($itemIds), 'itemId' => $instId, 'isSelf' => true]];
        foreach ($topCollabs as $cid => $count) {
            $nodes[] = ['name' => $names[$cid], 'value' => $count, 'itemId' => $cid];
        }

        $netLinks = [];
        foreach ($topCollabs as $cid => $count) {
            $netLinks[] = ['source' => $names[$instId], 'target' => $names[$cid], 'value' => $count];
        }

        $collabItems = [];
        foreach ($topIds as $cid) {
            $collabItems[$cid] = array_flip($this->findItemsLinkingTo($cid, $reverseLinks, $instTerms));
        }
        $n = count($topIds);
        for ($i = 0; $i < $n; $i++) {
            for ($j = $i + 1; $j < $n; $j++) {
                $a = $topIds[$i];
                $b = $topIds[$j];
                $shared = count(array_intersect_key($collabItems[$a], $collabItems[$b]));
                if ($shared >= 2) {
                    $netLinks[] = ['source' => $names[$a], 'target' => $names[$b], 'value' => $shared];
                }
            }
        }
        return $netLinks ? ['nodes' => $nodes, 'links' => $netLinks] : null;
    }

    /**
     * Where each Person stands towards the Africa Multiple cluster, for colouring
     * a collaboration network: 'cluster' for a member or principal investigator
     * of a cluster project or research section (foaf:member, dcterms:creator) and
     * for anyone affiliated with an Africa Multiple Research Centre; 'partner'
     * for anyone affiliated with another cluster partner. An affiliation counts
     * when the person's dcterms:isPartOf Institution, or an institution above it,
     * is `dcterms:isPartOf` one of the cluster category authorities
     * ($authorityKeys: authority item id => category key, 'amrc' for the research
     * centres). People with neither are left out: most have no affiliation recorded.
     *
     * @param array<int,string> $authorityKeys
     * @param list<int> $membershipTemplates project and research section templates
     * @return array<int,string> person item id => 'cluster' | 'partner'
     */
    public function personAffiliations(array $items, array $links, array $authorityKeys, array $membershipTemplates): array
    {
        $categoryOf = [];   // institution id => category key | null, memoised
        $resolve = fn (int $id): ?string => $this->clusterCategoryOf($id, $links, $authorityKeys, $categoryOf);

        $out = [];
        $person = $this->personTemplateId();
        $membership = array_flip($membershipTemplates);
        foreach ($items as $iid => $info) {
            $template = $info['template_id'] ?? null;
            if ($template === $person) {
                foreach ($links[$iid] ?? [] as [$term, , $vrid]) {
                    if ($term === Terms::IS_PART_OF && ($category = $resolve($vrid)) !== null) {
                        $out[$iid] = $category === 'amrc' ? 'cluster' : ($out[$iid] ?? 'partner');
                    }
                }
            } elseif ($template !== null && isset($membership[$template])) {
                foreach ($links[$iid] ?? [] as [$term, , $vrid]) {
                    if (($term === Terms::MEMBER || $term === Terms::CREATOR)
                        && ($items[$vrid]['template_id'] ?? null) === $person) {
                        $out[$vrid] = 'cluster';
                    }
                }
            }
        }
        ksort($out);
        return $out;
    }

    /**
     * The cluster category of an institution: the key of the category authority
     * it, or an institution up to four levels above it, is dcterms:isPartOf
     * ('amrc' wins over any other key), or null. $memo caches the answer per id
     * across calls and breaks an isPartOf cycle.
     *
     * @param array<int,string> $authorityKeys
     * @param array<int,?string> $memo
     */
    private function clusterCategoryOf(int $id, array $links, array $authorityKeys, array &$memo, int $depth = 0): ?string
    {
        if (array_key_exists($id, $memo)) {
            return $memo[$id];
        }
        $memo[$id] = null;
        $found = null;
        foreach ($links[$id] ?? [] as [$term, , $vrid]) {
            if ($term !== Terms::IS_PART_OF) {
                continue;
            }
            $found = $authorityKeys[$vrid]
                ?? ($depth < 4 ? $this->clusterCategoryOf($vrid, $links, $authorityKeys, $memo, $depth + 1) : null)
                ?? $found;
            if ($found === 'amrc') {
                break;
            }
        }
        return $memo[$id] = $found;
    }

    /**
     * Co-author network: authors and editors co-occurring on the same publication,
     * as a force graph in the {nodes, links, communities} shape buildCommunities
     * consumes. Contributors come from both literal and Person-linked
     * bibo:authorList / bibo:editorList values; nodes carry a `matched` flag (true
     * = linked Person) and a `role` ('author' | 'editor' | 'both'), and each link
     * carries a `relation` ('coauthor' | 'coeditor' | 'mixed') — its dominant
     * relationship across the publications the pair shares — so the front-end can
     * tell co-authorship apart from author–editor and co-editorship ties.
     * A linked value counts only when it points at a Person record: ERef also
     * credits institutes as authors, and they are not collaborators.
     *
     * Nodes are ranked by weighted PageRank over the whole graph, then up to
     * $maxNodes are chosen by connectedTopNodes(), so the chart shows a connected
     * stretch of the network and not its top-ranked people cut off from the
     * people who link them. Communities come from multi-level Louvain over the
     * chosen nodes only, so the legend describes the groups the reader sees.
     * Past COMMUNITY_COLOURS groups the palette would repeat, so the rest — always
     * the smallest — share one `merged` community the legend calls smaller groups.
     *
     * $affiliations (person item id => 'cluster' | 'partner', from
     * personAffiliations()) tags each linked person's node with an `affiliation`
     * the front-end can colour by; a node without one has none recorded.
     *
     * @param array<int,string> $affiliations
     * @return array{nodes:list<array>,links:list<array>,communities:list<array>}|null
     */
    public function buildCoAuthorNetwork(array $itemIds, array $links, array $literals, array $items, int $minCooccurrence = 1, int $maxNodes = 120, array $affiliations = []): ?array
    {
        // Map each distinct contributor name to an integer node id so the integer-
        // keyed louvain()/weightedPagerank() helpers apply unchanged. Each node
        // tracks a role mask (bit 1 = listed as author, bit 2 = listed as editor)
        // and whether it resolved to a linked Person record (matched).
        $nameId = [];
        $idName = [];
        $matched = [];
        $personId = [];
        $roleMask = [];
        $next = 0;
        $ensure = function (string $name) use (&$nameId, &$idName, &$matched, &$roleMask, &$next): int {
            if (!isset($nameId[$name])) {
                $nameId[$name] = $next;
                $idName[$next] = $name;
                $matched[$next] = false;
                $roleMask[$next] = 0;
                $next++;
            }
            return $nameId[$name];
        };

        $pairCounts = [];   // "a,b" => number of publications the pair shares
        $pairRel = [];      // "a,b" => [relation => count] across those publications
        $nodeCounts = [];
        foreach ($itemIds as $iid) {
            $authorIds = [];
            $editorIds = [];
            foreach ($links[$iid] ?? [] as [$term, $label, $vrid]) {
                if ($term !== Terms::AUTHOR_LIST && $term !== Terms::EDITOR_LIST) {
                    continue;
                }
                if (($items[$vrid]['template_id'] ?? null) !== $this->personTemplateId()) {
                    continue;
                }
                $title = trim((string) ($items[$vrid]['title'] ?? ''));
                if ($title === '') {
                    continue;
                }
                $aid = $ensure($title);
                $matched[$aid] = true;
                $personId[$aid] = $vrid;
                if ($term === Terms::AUTHOR_LIST) {
                    $roleMask[$aid] |= 1;
                    $authorIds[$aid] = true;
                } else {
                    $roleMask[$aid] |= 2;
                    $editorIds[$aid] = true;
                }
            }
            foreach ($literals[$iid][Terms::AUTHOR_LIST] ?? [] as $name) {
                $name = trim((string) $name);
                if ($name === '') {
                    continue;
                }
                $aid = $ensure($name);
                $roleMask[$aid] |= 1;
                $authorIds[$aid] = true;
            }
            foreach ($literals[$iid][Terms::EDITOR_LIST] ?? [] as $name) {
                $name = trim((string) $name);
                if ($name === '') {
                    continue;
                }
                $aid = $ensure($name);
                $roleMask[$aid] |= 2;
                $editorIds[$aid] = true;
            }

            // Contributors on this publication = the union of its authors and editors.
            $contribs = array_keys($authorIds + $editorIds);
            foreach ($contribs as $a) {
                $nodeCounts[$a] = ($nodeCounts[$a] ?? 0) + 1;
            }
            $n = count($contribs);
            for ($i = 0; $i < $n; $i++) {
                for ($j = $i + 1; $j < $n; $j++) {
                    $a = $contribs[$i];
                    $b = $contribs[$j];
                    if ($a > $b) {
                        [$a, $b] = [$b, $a];
                    }
                    $key = $a . ',' . $b;
                    $pairCounts[$key] = ($pairCounts[$key] ?? 0) + 1;
                    // Relationship on THIS publication: co-authorship when both are
                    // listed as authors, co-editorship when both editors, else an
                    // author–editor (mixed) tie. Someone listed as both on one item
                    // counts as an author for that item.
                    $ra = isset($authorIds[$a]) ? 'a' : 'e';
                    $rb = isset($authorIds[$b]) ? 'a' : 'e';
                    $rel = ($ra === 'a' && $rb === 'a') ? 'coauthor'
                        : (($ra === 'e' && $rb === 'e') ? 'coeditor' : 'mixed');
                    $pairRel[$key][$rel] = ($pairRel[$key][$rel] ?? 0) + 1;
                }
            }
        }

        $adj = [];
        $deg = [];
        $edges = 0;
        foreach ($pairCounts as $key => $w) {
            if ($w < $minCooccurrence) {
                continue;
            }
            [$a, $b] = array_map('intval', explode(',', $key));
            $adj[$a][$b] = $w;
            $adj[$b][$a] = $w;
            $deg[$a] = ($deg[$a] ?? 0) + $w;
            $deg[$b] = ($deg[$b] ?? 0) + $w;
            $edges++;
        }
        if (count($adj) < 3 || $edges < 2) {
            return null;
        }

        $pr = $this->weightedPagerank($adj, $deg);
        [$ranked, $topSet, $commOf, $mergedId] = $this->shownCommunities($adj, $pr, $maxNodes);

        $roleName = function (int $mask): string {
            if ($mask === 3) {
                return 'both';
            }
            return $mask === 2 ? 'editor' : 'author';
        };

        $nodes = [];
        foreach ($ranked as $nd) {
            $node = [
                'name' => $idName[$nd], 'value' => $nodeCounts[$nd] ?? 0,
                'community' => $commOf[$nd] ?? 0, 'rank' => round($pr[$nd] ?? 0, 6),
                'matched' => $matched[$nd] ?? false, 'role' => $roleName($roleMask[$nd] ?? 1),
            ];
            if (!empty($matched[$nd]) && isset($personId[$nd])) {
                $node['itemId'] = $personId[$nd];
                if (isset($affiliations[$personId[$nd]])) {
                    $node['affiliation'] = $affiliations[$personId[$nd]];
                }
            }
            $nodes[] = $node;
        }

        $outLinks = [];
        foreach ($pairCounts as $key => $w) {
            if ($w < $minCooccurrence) {
                continue;
            }
            [$a, $b] = array_map('intval', explode(',', $key));
            if (isset($topSet[$a], $topSet[$b])) {
                // Dominant relationship across the publications this pair shares.
                $rels = $pairRel[$key] ?? [];
                $this->sortCounts($rels);
                $relation = $rels ? (string) array_key_first($rels) : 'coauthor';
                $outLinks[] = ['source' => $idName[$a], 'target' => $idName[$b], 'value' => $w, 'relation' => $relation];
            }
        }

        $summary = [];
        foreach ($ranked as $nd) {
            $ci = $commOf[$nd] ?? 0;
            if (!isset($summary[$ci])) {
                $summary[$ci] = ['id' => $ci, 'size' => 0, 'anchor' => null, '_rank' => -1.0];
            }
            $summary[$ci]['size']++;
            if (($pr[$nd] ?? 0) > $summary[$ci]['_rank']) {
                $summary[$ci]['_rank'] = $pr[$nd] ?? 0;
                $summary[$ci]['anchor'] = $idName[$nd] ?? null;
            }
        }
        return ['nodes' => $nodes, 'links' => $outLinks, 'communities' => $this->communityList($summary, $mergedId)];
    }

    /**
     * The people a person network shows and the colour groups among them,
     * shared by the co-author and collaboration builders.
     *
     * Up to $maxNodes nodes, by weighted PageRank ($pr) but chosen through
     * connectedTopNodes(), so a top-ranked person is not drawn as an isolated
     * dot cut off from the people who link them. Communities come from
     * multi-level Louvain over the chosen nodes only, so the legend describes
     * the groups the reader sees. They are numbered 0… by size, largest first,
     * since the front end picks a group's colour by its id; past
     * COMMUNITY_COLOURS groups the palette would repeat, so the rest — always
     * the smallest — fold into one id the legend calls smaller groups.
     *
     * @param array<int, array<int, int|float>> $adj
     * @param array<int, float> $pr
     * @return array{0: list<int>, 1: array<int, int>, 2: array<int, int>, 3: ?int}
     *         the shown nodes by rank, the same as a set, each one's community,
     *         and the folded community's id (null when nothing was folded)
     */
    private function shownCommunities(array $adj, array $pr, int $maxNodes): array
    {
        $rankNodes = array_keys($adj);
        usort($rankNodes, fn ($x, $y) => (($pr[$y] ?? 0) <=> ($pr[$x] ?? 0))
            ?: strnatcasecmp((string) $x, (string) $y));
        $topSet = array_flip($this->connectedTopNodes($adj, $rankNodes, $maxNodes));
        $ranked = array_values(array_filter($rankNodes, fn ($u) => isset($topSet[$u])));

        // Louvain visits nodes in key order; keeping $adj's order makes the
        // grouping independent of the order the selection added them in.
        $shownAdj = [];
        $shownDeg = [];
        foreach ($adj as $a => $neighbours) {
            if (!isset($topSet[$a])) {
                continue;
            }
            foreach ($neighbours as $b => $w) {
                if (isset($topSet[$b])) {
                    $shownAdj[$a][$b] = $w;
                    $shownDeg[$a] = ($shownDeg[$a] ?? 0) + $w;
                }
            }
        }
        $rawComm = $this->louvainMultiLevel($shownAdj, $shownDeg, array_sum($shownDeg) / 2.0);

        // Size order, ties in the order the groups first appear.
        $size = [];
        foreach ($rawComm as $c) {
            $size[$c] = ($size[$c] ?? 0) + 1;
        }
        $order = array_keys($size);
        $first = array_flip($order);
        usort($order, fn ($a, $b) => ($size[$b] <=> $size[$a]) ?: ($first[$a] <=> $first[$b]));
        $mergedId = count($order) > self::COMMUNITY_COLOURS ? self::COMMUNITY_COLOURS - 1 : null;
        $relabel = [];
        foreach ($order as $i => $c) {
            $relabel[$c] = $mergedId === null ? $i : min($i, $mergedId);
        }
        $commOf = [];
        foreach ($rawComm as $node => $c) {
            $commOf[$node] = $relabel[$c];
        }
        return [$ranked, $topSet, $commOf, $mergedId];
    }

    /**
     * The legend rows from a per-community summary (id, size, anchor): largest
     * first, the folded remainder last whatever its size, with no anchor.
     *
     * @param array<int, array{id: int, size: int, anchor: ?string}> $summary
     * @return list<array>
     */
    private function communityList(array $summary, ?int $mergedId): array
    {
        $list = [];
        foreach ($summary as $row) {
            $list[] = $row['id'] === $mergedId
                ? ['id' => $row['id'], 'size' => $row['size'], 'anchor' => null, 'merged' => true]
                : ['id' => $row['id'], 'size' => $row['size'], 'anchor' => $row['anchor']];
        }
        usort($list, fn ($a, $b) => (!empty($a['merged']) <=> !empty($b['merged']))
            ?: ($b['size'] <=> $a['size'])
            ?: ((int) $a['id'] <=> (int) $b['id']));
        return $list;
    }
}
