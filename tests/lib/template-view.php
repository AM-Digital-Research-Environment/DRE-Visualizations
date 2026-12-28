<?php
declare(strict_types=1);

/**
 * A stand-in for Omeka's PhpRenderer that renders the module's own templates
 * without Omeka: text goes through untranslated and escaped as Laminas escapes
 * it, the base path and the site are the test's, and the asset plans a template
 * asks for are recorded instead of emitted.
 *
 * tests/AsyncSurfaceTest.php and tests/AfricaRememberedTest.php write the
 * browser suite's fixtures from what it renders.
 */
class TemplateView
{
    public array $assets = [];

    public function __construct(private string $base = '/omeka', private string $siteSlug = 'amira')
    {
    }

    public function translate(string $text): string
    {
        return $text;
    }

    public function escapeHtml(string $text): string
    {
        return htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }

    public function escapeHtmlAttr(string $text): string
    {
        return htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }

    public function basePath(): string
    {
        return $this->base;
    }

    /** As Omeka's router answers without DRE Site URLs: '<base path>/s/<slug>'. */
    public function currentSite(): object
    {
        return new class ($this->base, $this->siteSlug) {
            public function __construct(private string $base, private string $slug)
            {
            }

            public function slug(): string
            {
                return $this->slug;
            }

            public function siteUrl(): string
            {
                return $this->base . '/s/' . $this->slug;
            }
        };
    }

    public function dashboardAssets(array $options): void
    {
        $this->assets[] = $options;
    }

    public function partial(string $name, array $vars): string
    {
        return $this->render(dirname(__DIR__, 2) . '/view/' . $name . '.phtml', $vars);
    }

    /** Include a template with `$this` bound to this view, as PhpRenderer does. */
    public function render(string $template, array $vars): string
    {
        return (function (string $__template, array $__vars): string {
            extract($__vars);
            ob_start();
            include $__template;
            return (string) ob_get_clean();
        })($template, $vars);
    }
}

/**
 * Hold a browser fixture to what was just rendered: the file is PHP's output,
 * kept so that the browser suite needs no PHP. UPDATE_FIXTURES=1 rewrites it.
 */
function checkFixture(string $name, string $rendered): void
{
    $file = dirname(__DIR__) . '/browser/' . $name;
    if (getenv('UPDATE_FIXTURES') === '1') file_put_contents($file, $rendered);
    check(is_file($file) && str_replace("\r\n", "\n", (string) file_get_contents($file)) === $rendered,
        "tests/browser/$name is what the templates render (UPDATE_FIXTURES=1 rewrites it)");
}
