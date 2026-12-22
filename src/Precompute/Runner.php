<?php
declare(strict_types=1);
namespace DreVisualizations\Precompute;


use Doctrine\DBAL\Connection;

/** Loads once, then coordinates independent corpus-to-artifact generators. */
final class Runner
{
    private $checkpoint;
    private $logFn;
    private JsonArtifactWriter $artifacts;

    public function __construct(
        private readonly Connection $connection,
        private readonly int $siteId,
        private readonly AmiraProfile $profile,
        // Where the generation's artifacts go and its inputs come from
        // (GeneratorPaths::forGeneration()). A null layout cache defaults to
        // the store root, three levels above <store>/generations/<id>/item-dashboards;
        // the embeddings directory is the installed semantic-input build, which
        // run() resolves against the source scope (SemanticCarry) before any
        // generator reads it.
        private readonly GeneratorPaths $paths,
        ?callable $logFn = null,
        private readonly ?array $corpusStats = null,
        ?callable $checkpoint = null,
        private readonly array $sourceScope = [],
        // Runs once every database read is done (SnapshotPublisher's check
        // that no Omeka write landed mid-read); nothing below queries again.
        private readonly ?\Closure $loaded = null,
        // SnapshotStore::hiddenSince(): lets a build for an earlier revision be
        // served without what was hidden since (SemanticCarry). Null: never.
        private readonly ?\Closure $hiddenSince = null,
    ) {
        $this->checkpoint = $checkpoint ?? static function (): void {};
        $this->logFn = $logFn;
        $this->artifacts = new JsonArtifactWriter();
    }

    public function run(): array
    {
        $this->artifacts->ensureDirectory($this->paths->outputDir);
        $data = (new DataLoader($this->connection, $this->siteId, $this->checkpoint))->load($this->logFn);
        if ($this->loaded) ($this->loaded)();
        $installed = $this->paths->embeddingsDir;
        $semantic = $installed === null
            ? ['dir' => null, 'state' => 'none']
            : SemanticCarry::resolve($installed, dirname($installed) . '/carried', $this->sourceScope,
                $this->hiddenSince ?? static fn (): ?array => null, static fn (int $id): bool => isset($data->items[$id]));
        if ($semantic['state'] === 'carried' && $this->logFn) {
            ($this->logFn)('Semantic map kept from an earlier build, without the records made private since');
        } elseif ($semantic['state'] === 'current' && $semantic['dir'] !== $installed && $this->logFn) {
            ($this->logFn)('Semantic map served without the records deleted or taken off the site since its build');
        }
        $paths = $this->paths
            ->withLayoutCacheDir($this->paths->layoutCacheDir ?? dirname($this->paths->outputDir, 3) . '/layout-cache')
            ->withEmbeddingsDir($semantic['dir']);
        $similar = null;
        foreach (['map', 'similar', 'report'] as $name) {
            $input = ScopedInput::read($paths->embeddingsInputDir() . '/' . $name . '.php', $this->sourceScope);
            if ($input === null) continue;
            $this->artifacts->write($paths->generationDir() . '/embeddings/' . $name . '.json', $input);
            if ($name === 'similar') $similar = $input;
        }
        $aggregators = new Aggregators();
        $countries = $aggregators->buildCountryIndex($data->geo, $aggregators->loadCountryFeatures($paths->countriesGeojson),
            $data->links, $data->items, $aggregators->loadCountryNames($paths->countriesGeojson));
        $count = 0;
        // Order matters: each generator receives the stat counts gathered so far
        // (OverviewDashboardGenerator reads EntityDashboardGenerator's).
        $stats = [];
        foreach ([EntityDashboardGenerator::class, OverviewDashboardGenerator::class, MediaDashboardGenerator::class, CollectionGalleryGenerator::class] as $class) {
            ($this->checkpoint)();
            $generator = new $class($data, $this->profile, $paths, $this->logFn, $this->corpusStats, $this->checkpoint, $this->sourceScope, $stats, $countries);
            $count += $generator->generate();
            $stats = $generator->counts();
        }
        // After the generators: a parent's timeline is read from the project
        // dashboard they just wrote, once per project.
        $timelines = [];
        foreach ($data->items as $id => $item) {
            ($this->checkpoint)();
            $parents = [];
            foreach ($data->links[$id] ?? [] as [$term, , $target]) {
                if ($term !== Terms::IS_PART_OF || ($data->items[$target]['template_id'] ?? null) !== $this->profile->template('projects')) continue;
                if (!array_key_exists($target, $timelines)) {
                    $file = $paths->outputDir . '/' . $target . '.json';
                    $dashboard = is_file($file) ? json_decode((string) file_get_contents($file), true) : null;
                    $timelines[$target] = ItemContexts::timeline(is_array($dashboard) ? $dashboard : null);
                }
                $parents[] = ['id' => $target, 'name' => $data->items[$target]['title'], 'timeline' => $timelines[$target]];
            }
            $context = [
                'itemId' => $id, 'year' => $data->itemYear[$id] ?? null, 'parents' => $parents,
                // Publications keep their abstract in bibo:abstract; everything else in dcterms:abstract.
                'abstract' => $data->literals[$id]['dcterms:abstract'][0] ?? $data->literals[$id]['bibo:abstract'][0] ?? '',
            ];
            if ($similar !== null) $context['similar'] = ItemContexts::similar($similar, $id);
            // Most records (people, places, subjects) have nothing an item page
            // would show; writing their empty context only cost a file each
            // and a fetch on every one of their pages.
            if (!ItemContexts::hasContent($context)) continue;
            $this->artifacts->write($paths->generationDir() . '/item-contexts/' . $id . '.json', $context);
            $count++;
        }
        $log = function (string $message): void {
            ($this->checkpoint)();
            if ($this->logFn) ($this->logFn)($message);
        };
        $projectSetIds = ProjectCollections::setIds(ProjectCollections::resolve($data->items, $data->literals,
            $data->itemSets, $data->itemSetRecords, $this->profile->template('projects')));
        $count += (new ItemSetDashboardGenerator($this->artifacts, $paths->itemSetDashboardsDir, $log, $projectSetIds))->generate($data);
        $count += (new KnowledgeGraphGenerator($this->artifacts, $paths->knowledgeGraphsDir, $log))->generate($data);
        return ['files' => $count, 'sourceCounts' => $data->sourceCounts(), 'warnings' => [], 'semantic' => $semantic['state']];
    }
}
