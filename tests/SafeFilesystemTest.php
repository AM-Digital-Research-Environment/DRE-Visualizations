<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

/**
 * SafeFilesystem::removeTree() and ConfigValues::isAllowedUrl(): the two
 * guards that keep a path or a URL from reaching further than meant.
 */

use DreVisualizations\Form\ConfigValues;
use DreVisualizations\Precompute\SafeFilesystem;

$root = sys_get_temp_dir() . '/dre-safe-fs-' . bin2hex(random_bytes(4));
$parent = $root . '/generations';
mkdir($parent . '/old/deep', 0777, true);
file_put_contents($parent . '/old/deep/a.json', '{}');
mkdir($root . '/outside');

try {
    $refused = static function (string $path, ?string $prefix = null) use ($parent): bool {
        try {
            SafeFilesystem::removeTree($path, $parent, $prefix);
            return false;
        } catch (RuntimeException) {
            return true;
        }
    };
    check($refused($parent) && is_dir($parent), 'the parent itself is never removed');
    check($refused($root . '/outside') && is_dir($root . '/outside'), 'a directory outside the parent is refused');
    check($refused($parent . '/old', '.staging-') && is_dir($parent . '/old'), 'a name without the required prefix is refused');
    SafeFilesystem::removeTree($parent . '/old', $parent);
    check(!is_dir($parent . '/old') && is_dir($parent), 'a directory inside the parent is removed, and only it');
} finally {
    foreach ([$root . '/outside', $parent . '/old/deep/a.json', $parent . '/old/deep', $parent . '/old', $parent, $root] as $path) {
        if (is_file($path)) unlink($path);
        elseif (is_dir($path)) rmdir($path);
    }
}

foreach (['https://tiles.example/style.json', '/files/style.json', '/'] as $url) {
    check(ConfigValues::isAllowedUrl($url), 'allowed: ' . $url);
}
foreach (['//evil.example/style.json', '/\\evil.example/style.json', 'http://tiles.example/style.json', 'javascript:alert(1)', 'style.json'] as $url) {
    check(!ConfigValues::isAllowedUrl($url), 'refused: ' . $url);
}

finish('Safe filesystem and URL guards passed.');
