<?php
declare(strict_types=1);

/**
 * The Africa Re:Membered block as its own render() writes it, without Omeka, on
 * a snapshot made up here around the committed ILAM map: what each choice of
 * parts puts on the page, and the page the browser suite and the Lighthouse
 * budgets open (tests/browser/africa-remembered.html), which is this output.
 *
 * settings() is tested against Omeka's core in tests/integration/CoreContractsTest.php,
 * the atlas data in tests/ResonanceAtlasTest.php.
 */

namespace Laminas\View\Renderer {
    require_once __DIR__ . '/lib/template-view.php';

    class PhpRenderer extends \TemplateView
    {
        public bool $served = true;

        public function dreServesSite(object $site): bool
        {
            return $this->served;
        }

        /** Without the ?v= of the real helper, which would date the fixture at every release. */
        public function assetUrl(string $path, string $module): string
        {
            return '/asset/' . $path;
        }

        public function dreFileUrl(string $type, string $storageId): string
        {
            return "/files/$type/$storageId.jpg";
        }
    }
}

namespace Laminas\View\Helper {
    abstract class AbstractHelper
    {
    }
}

namespace Omeka\Site\BlockLayout {
    abstract class AbstractBlockLayout
    {
    }
}

namespace Omeka\Api\Representation {
    final class SitePageBlockRepresentation
    {
        public function __construct(private array $data)
        {
        }

        public function data(): array
        {
            return $this->data;
        }
    }
}

namespace {
    require_once __DIR__ . '/bootstrap.php';

    use DreVisualizations\FeaturedCollections\ContentMap;
    use DreVisualizations\Precompute\JsonArtifactWriter;
    use DreVisualizations\Precompute\SnapshotPublisher;
    use DreVisualizations\Precompute\SnapshotStore;
    use DreVisualizations\Site\BlockLayout\AfricaRemembered;
    use Laminas\View\Renderer\PhpRenderer;
    use Omeka\Api\Representation\SitePageBlockRepresentation;

    const ILAM = 'international-library-of-african-music-ilam';
    const BAHIA = 'memorias-perifericas-capoeira-angola-salvador';
    /** Each part of the block, and the section it renders. */
    const SECTIONS = ['atlas' => 'atlas', 'bow' => 'bow', 'listening' => 'listening', 'paths' => 'start'];

    // Every record of the committed map, under a made-up title: the words the
    // block's questions look for, an accented one, one with markup in it, and
    // some records without a year.
    $subjects = [
        'Bow songs heard at a harvest',
        'The tuning of xylophones in two neighbouring villages',
        'An interview with a maker of drums',
        'Singing in parts after the service',
        'Overtones on a reed and on a string',
        'Dance steps and their names',
        'Teaching the guitar by ear in a port city, with a note on the records that travelled along the coast',
        'Chansons à réponse du Haut-Ogooué',
        'Rhythms of pounding and threshing',
        'Sound archives and the people they name',
        'A catalogue entry with </script> & <b>markup</b>',
    ];
    $articles = [];
    foreach (ContentMap::load(ILAM)['items'] as $n => [$id]) {
        $articles[] = [
            'id' => $id,
            'title' => $subjects[$n % count($subjects)] . ', no. ' . ($n + 1),
            'year' => $n % 50 === 49 ? null : 1954 + $n * 7 % 70,
        ];
    }
    $photographs = [
        ['id' => 10207, 'title' => 'A photograph', 'ident' => 'APMESTRENO-1', 'storage' => 'photograph'],
        ['id' => 10190, 'title' => 'A letter', 'ident' => 'APMESTRENO-2', 'storage' => 'letter'],
        ['id' => 10193, 'title' => 'A list', 'ident' => 'ANOTHER-3', 'storage' => 'list'],
        ['id' => 10208, 'title' => 'Another photograph', 'ident' => 'APMESTRENO-4', 'storage' => 'other'],
    ];

    $directory = temporaryDirectory('dre-remembered-');
    putenv('DRE_VISUALIZATIONS_DATA_DIR=' . $directory);
    $generation = '20261005T000000Z-aaaaaaaaaaaa';
    $writer = new JsonArtifactWriter();
    foreach ([ILAM => $articles, BAHIA => $photographs] as $slug => $photos) {
        $writer->write("$directory/generations/$generation/photo-galleries/collection-$slug.json",
            ['total' => count($photos), 'photos' => $photos]);
    }
    $writer->write($directory . '/current.json', ['schemaVersion' => SnapshotPublisher::SCHEMA_VERSION,
        'generationId' => $generation, 'revision' => (new SnapshotStore($directory))->revision()]);

    /** The block with these settings on the browser suite's test site (base path '', site 'test'). */
    function remembered(array $data = [], ?PhpRenderer $view = null): string
    {
        return (new AfricaRemembered())->render($view ?? new PhpRenderer('', 'test'), new SitePageBlockRepresentation($data));
    }

    function rememberedDocument(string $html): \Dom\HTMLDocument
    {
        return \Dom\HTMLDocument::createFromString('<!doctype html><html><body>' . $html . '</body></html>', LIBXML_NOERROR);
    }

    /** What the block hands its scripts. */
    function rememberedConfig(string $html): array
    {
        return json_decode((string) rememberedDocument($html)->querySelector('.rv-remembered-data')?->textContent, true);
    }

    /** The sections on the page, in order, as `data-ar` names. */
    function rememberedSections(string $html): array
    {
        return array_map(static fn (\Dom\Element $section): ?string => $section->getAttribute('data-ar'),
            iterator_to_array(rememberedDocument($html)->querySelectorAll('.rv-ar > section[data-ar]'), false));
    }

    // A block added and saved as it comes: all four parts, on the ILAM articles.
    $view = new PhpRenderer('', 'test');
    $html = remembered([], $view);
    $config = rememberedConfig($html);
    checkSame([['plan' => 'remembered']], $view->assets, 'the block asks DashboardAssets for its plan, once');
    checkSame(array_values(SECTIONS), rememberedSections($html), 'a new block shows its four parts');
    checkSame(['fulltext', count($articles)], [$config['atlas']['kind'], count($config['atlas']['articles'])],
        'the atlas holds every article of the full-text map that is in the public gallery');
    checkSame(['flight', 29532, 32036, true], [$config['view'], $config['first'], $config['destination'], $config['ilam']],
        'it opens in flight on Kubik’s article, with a destination to fly to');
    checkSame([], $config['readings'], 'the bow reads the atlas’s own list, which is not sent twice');
    checkSame([10207 => '/files/large/photograph.jpg', 10190 => '/files/large/letter.jpg'], $config['images'],
        'the paths get the pictures of their records, those of Mestre Nô’s archive alone');
    checkSame('/asset/data/fulltext/' . ILAM . '-words.json', $config['words'], 'the listening desk gets the word counts');
    check(!str_contains($html, '</script> &') && in_array($articles[10]['title'], array_column($config['atlas']['articles'], 'title'), true),
        'a title with markup in it reaches the scripts whole and cannot end their data');

    $ids = array_map(static fn (\Dom\Element $node): ?string => $node->getAttribute('id'),
        iterator_to_array(rememberedDocument(remembered() . remembered())->querySelectorAll('[id]'), false));
    check(count($ids) > 10 && $ids === array_unique($ids), 'two blocks on one page share no id');

    // One part alone: its section, and the data of no other.
    $data = [];
    foreach (SECTIONS as $part => $section) {
        $alone = remembered([$part => '1'] + array_fill_keys(array_keys(SECTIONS), '0'));
        checkSame([$section], rememberedSections($alone), "$part alone renders its section alone");
        $data[$part] = array_filter(array_intersect_key(rememberedConfig($alone), ['atlas' => 1, 'readings' => 1, 'images' => 1, 'words' => 1]));
    }
    checkSame([['atlas'], ['readings'], ['words'], ['images']], array_values(array_map('array_keys', $data)),
        'and brings its own data alone');
    checkSame(count($articles), count($data['bow']['readings']), 'the bow without the atlas brings the articles it searches');

    $unmapped = remembered(['collection' => BAHIA]);
    checkSame(['bow', 'listening', 'start'], rememberedSections($unmapped), 'a collection without a map keeps the other parts');
    checkSame('The atlas has no published map for this collection.', rememberedDocument($unmapped)->querySelector('.rv-ar > .rv-no-data')?->textContent,
        'and says why the atlas is missing');

    checkSame('', remembered(array_fill_keys(array_keys(SECTIONS), '0')), 'a block with no part renders nothing');
    $view->served = false;
    checkSame('', remembered([], $view), 'nor does one on a site the data is not published for');

    // The fixture: ids are random in the page, fixed in the file.
    checkFixture('africa-remembered.html', preg_replace('/rv-ar-[0-9a-f]{12}-/', 'rv-ar-fixture-', $html));

    finish('Africa Re:Membered passed.');
}
