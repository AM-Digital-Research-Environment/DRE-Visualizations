<?php
declare(strict_types=1);

namespace DreVisualizations\Precompute;

use DreVisualizations\Precompute\Aggregators\SupportTrait;
use DreVisualizations\Precompute\Aggregators\BasicChartsTrait;
use DreVisualizations\Precompute\Aggregators\TemporalChartsTrait;
use DreVisualizations\Precompute\Aggregators\NetworkChartsTrait;
use DreVisualizations\Precompute\Aggregators\GeoChartsTrait;
use DreVisualizations\Precompute\Aggregators\SpatialTrait;
use DreVisualizations\Precompute\Aggregators\HierarchyChartsTrait;
use DreVisualizations\Precompute\Aggregators\EntityGraphTrait;
use DreVisualizations\Precompute\Aggregators\PublicationChartsTrait;
use DreVisualizations\Precompute\Aggregators\OverviewChartsTrait;
use DreVisualizations\Precompute\Aggregators\MediaChartsTrait;

// The builders are split into focused traits under Aggregators/. They are
// required explicitly (not just autoloaded) so this class works both under
// Omeka's PSR-4 autoloader and from the dependency-free test harness
// (tests/AggregatorsTest.php), which requires this file directly.
require_once __DIR__ . '/Aggregators/SupportTrait.php';
require_once __DIR__ . '/Aggregators/BasicChartsTrait.php';
require_once __DIR__ . '/Aggregators/TemporalChartsTrait.php';
require_once __DIR__ . '/Aggregators/NetworkChartsTrait.php';
require_once __DIR__ . '/Aggregators/GeoChartsTrait.php';
require_once __DIR__ . '/Aggregators/SpatialTrait.php';
require_once __DIR__ . '/Aggregators/HierarchyChartsTrait.php';
require_once __DIR__ . '/Aggregators/EntityGraphTrait.php';
require_once __DIR__ . '/Aggregators/PublicationChartsTrait.php';
require_once __DIR__ . '/Aggregators/OverviewChartsTrait.php';
require_once __DIR__ . '/Aggregators/MediaChartsTrait.php';
// ForceAtlas2 layout helper that EntityGraphTrait uses to bake node positions.
require_once __DIR__ . '/ForceLayout.php';
// Which linked properties credit an agent — shared by every contributor count.
require_once __DIR__ . '/Roles.php';

/**
 * Pure aggregation + chart-data builders for the dashboard precompute.
 *
 * Every builder operates on plain arrays (no Omeka or DB dependencies), so
 * the logic can be unit-tested in isolation. The in-memory
 * shapes are:
 *   - items:        [id => ['title'=>, 'template_id'=>, 'class_term'=>, 'class_label'=>]]
 *   - links:        [id => [[term, label, valueResourceId], ...]]
 *   - reverseLinks: [valueResourceId => [term => [ids]]]
 *   - childrenOf:   [parentId => [childIds]]
 *   - itemYear:     [id => 'YYYY']
 *   - temporal:     [id => [start, end]]
 *   - geo:          [id => ['name'=>, 'lat'=>, 'lon'=>, 'itemId'=>]]
 *
 * Builders return null when there is no data, so callers can skip empty keys
 * exactly as the JS orchestrator expects.
 *
 * The builders themselves live in focused traits under the Aggregators/
 * subdirectory (one concern each); this class composes them. Installation-local
 * rules are configured from the validated AMIRA profile before aggregation.
 * No process-wide mutable configuration is used:
 * builders are instance methods with immutable installation context.
 */
final class Aggregators
{
    use SupportTrait;
    use BasicChartsTrait;
    use TemporalChartsTrait;
    use NetworkChartsTrait;
    use GeoChartsTrait;
    use SpatialTrait;
    use HierarchyChartsTrait;
    use EntityGraphTrait;
    use PublicationChartsTrait;
    use OverviewChartsTrait;
    use MediaChartsTrait;

    public function __construct(
        private readonly ?int $personTemplateId = null,
        private readonly ?int $projectTemplateId = null,
        private readonly array $universityLabels = [],
        private readonly ?string $layoutCacheDir = null,
        private readonly mixed $checkpoint = null,
    ) {
        if (($personTemplateId !== null && $personTemplateId < 1) || ($projectTemplateId !== null && $projectTemplateId < 1)) {
            throw new \InvalidArgumentException('Aggregator template ids must be positive.');
        }
    }

    private function personTemplateId(): int
    {
        return $this->personTemplateId ?? throw new \LogicException('Person template is not configured.');
    }
    private function projectTemplateId(): int
    {
        return $this->projectTemplateId ?? throw new \LogicException('Project template is not configured.');
    }
    private function universityLabel(string $title): string
    {
        return $this->universityLabels[$title] ?? $title;
    }
    private function layoutCacheDirectory(): ?string
    {
        return $this->layoutCacheDir;
    }
    private function checkpointCallback(): ?callable
    {
        return is_callable($this->checkpoint) ? $this->checkpoint : null;
    }

    /**
     * Rows kept in a per-entity ranked list (contributors, co-authors,
     * co-subjects). The bar chart shows twenty to a page, so this is five pages;
     * the archive-wide lists (publications, overviews) are kept whole.
     */
    public const RANKED_LIST_CAP = 100;

    /**
     * Communities a co-occurrence network colours apart: the twelve hues of the
     * cluster palette (ns.COLORS), the last one kept for the merged remainder.
     */
    public const COMMUNITY_COLOURS = 12;

    /**
     * The radar's axes, in drawing order. The snapshot names each axis by this
     * key; the browser shows its translated label (dashboard-charts-radar.js).
     */
    public const RADAR_AXES = ['items', 'languages', 'subjects', 'contributors', 'types', 'span'];

}
