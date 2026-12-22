<?php
declare(strict_types=1);

namespace DreVisualizations\Precompute;

/**
 * The chart keys each dashboard layout renders, from the build-generated
 * config/dashboard-layouts.json (source: asset/js/dashboard-layouts.js).
 */
final class DashboardLayouts
{
    /** @return list<string> */
    public static function charts(string $layout): array
    {
        static $layouts = null;
        if ($layouts === null) {
            $data = json_decode((string) @file_get_contents(dirname(__DIR__, 2) . '/config/dashboard-layouts.json'), true);
            $layouts = is_array($data['layouts'] ?? null) ? $data['layouts'] : [];
        }
        $charts = $layouts[$layout] ?? [];
        return is_array($charts) ? array_values(array_filter($charts, 'is_string')) : [];
    }
}
