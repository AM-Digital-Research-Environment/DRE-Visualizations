<?php
declare(strict_types=1);

namespace DreVisualizations\View\Helper;

use DreVisualizations\Service\CanonicalSite;
use Laminas\View\Helper\AbstractHelper;

/**
 * CanonicalSite::serves() for templates and block layouts, which have a
 * renderer and no services:
 *
 *   $view->dreServesSite($view->currentSite())
 */
final class ServesSite extends AbstractHelper
{
    public function __construct(private readonly CanonicalSite $canonicalSite) {}

    /** @param \Omeka\Api\Representation\SiteRepresentation|null $site */
    public function __invoke($site): bool
    {
        return $this->canonicalSite->serves($site);
    }
}
