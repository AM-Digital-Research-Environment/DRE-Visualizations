<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

use DreVisualizations\Precompute\Sentence;

$dashboard = [];
Sentence::describe($dashboard, 'timeline', [['text' => 'Counted by year.']]);
checkSame(['descriptions' => ['timeline' => 'Counted by year.']], $dashboard, 'a fixed description needs no parts');

$parts = [
    ['text' => 'The mix of types.'],
    ['text' => '{sources} count as one type.', 'params' => ['sources' => ['publications', 'videos', 'episodes']]],
    ['text' => '{open} of them near {hub}.', 'params' => ['open' => 12, 'hub' => '{open}']],
];
Sentence::describe($dashboard, 'types', $parts);
checkSame('The mix of types. Publications, videos and episodes count as one type. 12 of them near {open}.',
    $dashboard['descriptions']['types'], 'each sentence is filled once and starts with a capital');
checkSame($parts, $dashboard['descriptionParts']['types'], 'the parts travel beside the English');
checkSame('Videos count.', Sentence::english([['text' => '{s} count.', 'params' => ['s' => ['videos']]]]), 'a single name stands alone');

finish('Sentence passed.');
