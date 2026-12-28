<?php
declare(strict_types=1);

namespace DreVisualizations\Form;

use DreVisualizations\Module;
use Laminas\Form\Element;
use Laminas\Form\Form;

/**
 * The module's configuration form: the canonical public site, the optional
 * basemap / glyph endpoints and the GitHub token that starts embedding builds. Omeka's module page wraps it and checks its own
 * CSRF token before Module::handleConfigForm() runs; validation of the posted
 * values lives in ConfigValues.
 */
final class ConfigForm extends Form
{
    /**
     * @param array<int,string> $siteOptions public sites, id => label
     * @param array<string,string> $values current settings, keyed by setting name
     * @param bool $hasToken whether a GitHub token is saved (its value is never sent back)
     */
    public function __construct(array $siteOptions, array $values, bool $hasToken = false)
    {
        parent::__construct('dre-visualizations-config');
        $this->add([
            'name' => Module::SETTING_SITE_ID,
            'type' => Element\Select::class,
            'options' => [
                'label' => 'Canonical public site', // @translate
                'info' => 'Only public items assigned to this public site enter generated JSON. Regeneration fails closed until a site is selected.', // @translate
                'empty_option' => 'Select a public site', // @translate
                'value_options' => $siteOptions,
            ],
            'attributes' => [
                'id' => Module::SETTING_SITE_ID,
                'value' => $values[Module::SETTING_SITE_ID] ?? '',
                'required' => true,
            ],
        ]);
        $this->text($values, Module::SETTING_BASEMAP_LIGHT,
            'Light basemap style URL', // @translate
            'Optional HTTPS or same-origin MapLibre style JSON. Leave blank to use the bundled Natural Earth basemap.' // @translate
        );
        $this->text($values, Module::SETTING_BASEMAP_DARK,
            'Dark basemap style URL', // @translate
            'Optional HTTPS or same-origin MapLibre style JSON. The light style is used as a fallback when blank.' // @translate
        );
        $this->text($values, Module::SETTING_MAP_GLYPHS,
            'Map glyph URL template', // @translate
            'Optional HTTPS or same-origin MapLibre glyph template containing “{fontstack}” and “{range}”. Leave blank to use the bundled Noto Sans glyphs.' // @translate
        );
        $this->text($values, Module::SETTING_BASEMAP_ATTRIBUTION,
            'Basemap attribution', // @translate
            'Required when a basemap URL is configured, but shown only when that style does not already credit its own sources. Most providers (CARTO included) do credit themselves, so this is normally an unused fallback rather than the text on the map.' // @translate
        );
        $tokenAttributes = ['id' => Module::SETTING_GITHUB_TOKEN, 'autocomplete' => 'off', 'spellcheck' => 'false'];
        // The field always comes back empty; say so in it, or a saved token looks lost.
        if ($hasToken) $tokenAttributes['placeholder'] = 'Saved (hidden)'; // @translate
        $this->add([
            'name' => Module::SETTING_GITHUB_TOKEN,
            'type' => Element\Password::class,
            'options' => [
                'label' => 'GitHub token for embedding builds', // @translate
                'info' => $hasToken
                    ? 'A token is saved. Leave blank to keep it, or paste a new one to replace it.' // @translate
                    : 'Optional. Lets the button below start a build on GitHub. Create a fine-grained token for the AM-Digital-Research-Environment/DRE-Visualizations repository only, with “Actions: Read and write”.', // @translate
            ],
            'attributes' => $tokenAttributes,
        ]);
        if ($hasToken) {
            $this->add([
                'name' => ConfigValues::FORGET_TOKEN,
                'type' => Element\Checkbox::class,
                'options' => [
                    'label' => 'Forget the saved GitHub token', // @translate
                ],
                'attributes' => ['id' => ConfigValues::FORGET_TOKEN],
            ]);
        }
    }

    private function text(array $values, string $name, string $label, string $info): void
    {
        $this->add([
            'name' => $name,
            'type' => Element\Text::class,
            'options' => ['label' => $label, 'info' => $info],
            'attributes' => ['id' => $name, 'value' => $values[$name] ?? ''],
        ]);
    }
}
