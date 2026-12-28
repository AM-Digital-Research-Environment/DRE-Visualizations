<?php
declare(strict_types=1);

namespace DreVisualizations\Site\BlockLayout;

use DreVisualizations\FeaturedCollections\ContentMap;
use DreVisualizations\FeaturedCollections\Registry;
use DreVisualizations\FeaturedCollections\ResonanceAtlas;
use DreVisualizations\Site\BlockRegistry;
use DreVisualizations\Site\PublishedData;
use Laminas\View\Renderer\PhpRenderer;
use Omeka\Api\Representation\SitePageBlockRepresentation;
use Omeka\Api\Representation\SitePageRepresentation;
use Omeka\Api\Representation\SiteRepresentation;

class AfricaRemembered extends AbstractDreBlockLayout
{
    const SLUG = 'africa-remembered';
    private const ILAM = 'international-library-of-african-music-ilam';
    private const BAHIA = 'memorias-perifericas-capoeira-angola-salvador';
    private const PARTS = ['atlas', 'bow', 'listening', 'paths'];

    public static function settings(array $data): array
    {
        $parts = [];
        foreach (self::PARTS as $part) {
            $parts[$part] = in_array($data[$part] ?? 1, [1, '1', true], true);
        }
        $collection = is_string($data['collection'] ?? null) ? $data['collection'] : self::ILAM;
        $set = filter_var($data['set'] ?? '', FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        $first = filter_var($data['first'] ?? '', FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        return $parts + [
            'collection' => $collection,
            'set' => $set ?: '',
            'first' => $first ?: '',
            'view' => in_array($data['view'] ?? '', ['flight', 'relief', 'year', 'flat'], true) ? $data['view'] : 'flight',
        ];
    }

    public function form(PhpRenderer $view, SiteRepresentation $site,
        ?SitePageRepresentation $page = null, ?SitePageBlockRepresentation $block = null)
    {
        $settings = self::settings($block ? $block->data() : []);
        $base = 'o:block[__blockIndex__][o:data]';
        $html = '<p>' . $view->escapeHtml($view->translate('Keep all four for the complete experience, or select any combination. The collection settings apply only to the atlas.')) . '</p>';
        foreach ([
            'atlas' => $view->translate('Resonance atlas'),
            'bow' => $view->translate('Musical instrument — Chapinga’s bow'),
            'listening' => $view->translate('Listening desk — ILAM'),
            'paths' => $view->translate('Guided narratives — Salvador and ILAM'),
        ] as $key => $label) {
            $name = $base . '[' . $key . ']';
            $html .= '<label><input type="hidden" name="' . $name . '" value="0">'
                . '<input type="checkbox" name="' . $name . '" value="1"' . ($settings[$key] ? ' checked' : '')
                . '> ' . $view->escapeHtml($label) . '</label><br>';
        }
        $collections = [];
        foreach (Registry::all() as $entry) {
            if (!$entry['externalUrl']) $collections[$entry['slug']] = $entry['title'];
        }
        $sets = $view->api()->search('item_sets', ['is_public' => true], ['returnScalar' => 'title'])->getContent();
        natcasesort($sets);
        $sets = ['' => $view->translate('Use the featured collection')] + $sets;
        $views = [
            'flight' => $view->translate('Flight'),
            'relief' => $view->translate('Relief'),
            'year' => $view->translate('Year'),
            'flat' => $view->translate('Flat'),
        ];
        foreach ([
            'collection' => $view->translate('Featured collection for the atlas'),
            'set' => $view->translate('Public item set (optional, overrides featured collection)'),
            'first' => $view->translate('Opening item ID (optional)'),
            'view' => $view->translate('Opening atlas view'),
        ] as $key => $label) {
            $html .= '<div class="field"><label>' . $view->escapeHtml($label);
            $name = $base . '[' . $key . ']';
            if ($key === 'first') {
                $html .= '<input type="number" min="1" name="' . $name . '" value="' . $settings[$key] . '">';
            } else {
                $html .= '<select name="' . $name . '">';
                foreach (['collection' => $collections, 'set' => $sets, 'view' => $views][$key] as $value => $title) {
                    $html .= '<option value="' . $view->escapeHtmlAttr((string) $value) . '"'
                        . ($value === $settings[$key] ? ' selected' : '') . '>' . $view->escapeHtml((string) $title) . '</option>';
                }
                $html .= '</select>';
            }
            $html .= '</label></div>';
        }
        return $html . '<p>' . $view->escapeHtml($view->translate('Featured collections use the published gallery. Other item sets use public records assigned to this site, including those without images. Only records with map coordinates appear.')) . '</p>';
    }

    public function render(PhpRenderer $view, SitePageBlockRepresentation $block, $templateViewScript = null)
    {
        if (!PublishedData::onServedSite($view)) return '';
        $options = self::settings($block->data());
        if (!array_filter(array_intersect_key($options, array_flip(self::PARTS)))) return '';
        $key = (string) ($options['set'] ?: $options['collection']);
        $members = null;
        $title = Registry::bySlug($key)['title'] ?? '';
        if ($options['atlas'] && $options['set']) {
            $id = $options['set'];
            $sets = $view->api()->search('item_sets', ['id' => $id, 'is_public' => true],
                ['returnScalar' => 'title'])->getContent();
            if (isset($sets[$id])) {
                $title = $sets[$id];
                $members = $view->api()->search('items', [
                    'item_set_id' => $id, 'site_id' => $view->currentSite()->id(), 'is_public' => true,
                ], ['returnScalar' => 'title'])->getContent();
            }
        }
        $atlas = $options['atlas'] ? ResonanceAtlas::load($key, null, $members) : null;
        $ilam = $atlas !== null && ($key === self::ILAM
            || ($options['set'] && $options['set'] === (Registry::bySlug(self::ILAM)['itemSetId'] ?? null)));
        $readings = [];
        if ($options['bow']) {
            // The instrument's editorial readings remain with their original journal.
            $readings = $ilam ? $atlas['articles'] : array_values(ResonanceAtlas::records(
                ContentMap::gallery('collection-' . self::ILAM)['photos'] ?? []
            ));
        }
        $images = [];
        if ($options['paths']) {
            foreach (ContentMap::gallery('collection-' . self::BAHIA)['photos'] ?? [] as $photo) {
                if (in_array($photo['id'], [10207, 10190, 10193], true) && !empty($photo['storage'])
                    && str_starts_with($photo['ident'] ?? '', 'APMESTRENO')) {
                    $images[$photo['id']] = $view->dreFileUrl('large', $photo['storage']);
                }
            }
        }
        $words = $options['listening'] ? ContentMap::wordsAsset(self::ILAM) : null;
        $config = [
            'atlas' => $atlas,
            'view' => $options['view'],
            'first' => $options['first'] ?: ($ilam ? 29532 : null),
            'destination' => $ilam ? 32036 : null,
            'ilam' => $ilam,
            'readings' => $ilam ? [] : $readings,
            'images' => $images,
            'words' => $words ? $view->assetUrl($words, 'DreVisualizations') : null,
        ];
        return $view->partial($templateViewScript ?? BlockRegistry::template(self::SLUG),
            compact('options', 'config', 'title') + BlockRegistry::viewVars(self::SLUG));
    }
}
