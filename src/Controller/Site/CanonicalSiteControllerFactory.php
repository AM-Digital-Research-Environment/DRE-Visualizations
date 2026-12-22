<?php
declare(strict_types=1);

namespace DreVisualizations\Controller\Site;

use DreVisualizations\Service\CanonicalSite;
use Laminas\ServiceManager\Factory\FactoryInterface;
use Psr\Container\ContainerInterface;

/** The site controllers that answer only where CanonicalSite::serves() says so. */
final class CanonicalSiteControllerFactory implements FactoryInterface
{
    public function __invoke(ContainerInterface $services, $requestedName, ?array $options = null): DataController|EmbedController
    {
        return new $requestedName($services->get(CanonicalSite::class));
    }
}
