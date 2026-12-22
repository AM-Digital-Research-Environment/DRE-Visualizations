<?php
declare(strict_types=1);
namespace DreVisualizations\Site\BlockLayout;

/**
 * The full collection dashboard — every aggregate visualization across the
 * entire collection (timelines, gantt, heatmaps, sunburst, chord, networks,
 * maps, …). This is the exhaustive view; for the curated home-page version see
 * the "Collection Overview" block. The precompute writes both from one pass:
 * collection-dashboard.json for the complete `section` layout used here, and
 * collection-overview.json with only what the `collectionOverview` layout draws.
 *
 * Label, admin text and template come from
 * `DreVisualizations\Site\BlockRegistry::BLOCKS['collection-dashboard']`.
 */
class CollectionDashboard extends AbstractDreBlockLayout
{
    const SLUG = 'collection-dashboard';
}
