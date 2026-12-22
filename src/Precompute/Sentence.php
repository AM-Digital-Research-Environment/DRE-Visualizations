<?php
declare(strict_types=1);

namespace DreVisualizations\Precompute;

/**
 * Chart descriptions composed from data: a count, an institution's name, the
 * list of sources a chart covers.
 *
 * A snapshot is written once, in English, and read in every language. A fixed
 * sentence needs nothing more: the browser looks its English up in the
 * catalogue. A composed one could never be found there, so the snapshot holds
 * its parts beside the English: each part is a catalogue string with
 * `{placeholders}` and the values that fill them, and the browser
 * (ns.snapshotSentence) rebuilds the sentence from the translated parts.
 *
 * A value is a number, a name shown as it is recorded, or a list of catalogue
 * strings, joined with commas and "and".
 *
 * @phpstan-type Part array{text: string, params?: array<string, int|string|list<string>>}
 */
final class Sentence
{
    /**
     * The parts in English, one after the other, each starting with a capital.
     *
     * @param list<Part> $parts
     */
    public static function english(array $parts): string
    {
        return implode(' ', array_map(static function (array $part): string {
            $values = [];
            foreach ($part['params'] ?? [] as $name => $value) {
                $values['{' . $name . '}'] = is_array($value) ? self::join($value) : (string) $value;
            }
            return ucfirst(strtr($part['text'], $values));
        }, $parts));
    }

    /**
     * Sets one description on a dashboard: its English, and its parts when a
     * value makes the English impossible to look up.
     *
     * @param array<string, mixed> $dashboard
     * @param list<Part> $parts
     */
    public static function describe(array &$dashboard, string $chart, array $parts): void
    {
        $dashboard['descriptions'][$chart] = self::english($parts);
        if (count($parts) > 1 || !empty($parts[0]['params'])) {
            $dashboard['descriptionParts'][$chart] = $parts;
        }
    }

    /** @param list<string> $names */
    private static function join(array $names): string
    {
        $last = (string) array_pop($names);
        return $names ? implode(', ', $names) . ' and ' . $last : $last;
    }
}
