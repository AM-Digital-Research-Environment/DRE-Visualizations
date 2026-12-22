<?php
declare(strict_types=1);

namespace DreVisualizations\View\Helper;

use DreVisualizations\Service\CanonicalSite;
use Laminas\ServiceManager\Factory\FactoryInterface;
use Psr\Container\ContainerInterface;

final class ServesSiteFactory implements FactoryInterface
{
    public function __invoke(ContainerInterface $services, $requestedName, ?array $options = null): ServesSite
    {
        return new ServesSite($services->get(CanonicalSite::class));
    }
}
