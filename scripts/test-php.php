<?php
declare(strict_types=1);
// Discover every harness in both CI and releases. Separate processes avoid fixture globals leaking,
// and let the harnesses run side by side; output is printed per harness, in order.
$root = dirname(__DIR__);
$cores = (int) (getenv('NUMBER_OF_PROCESSORS') ?: @shell_exec('nproc 2>/dev/null'));
$slots = max(2, min(8, $cores));
$waiting = glob($root . '/tests/*Test.php');
$running = [];
$outputs = array_fill_keys($waiting, null);
$failed = [];
while ($waiting || $running) {
    while ($waiting && count($running) < $slots) {
        $test = array_shift($waiting);
        // A file, not a pipe: a harness that fills a pipe nobody reads would hang.
        $log = tmpfile();
        $process = proc_open(
            [PHP_BINARY, '-d', 'auto_prepend_file=' . $root . '/tests/bootstrap.php', $test],
            [1 => $log, 2 => $log],
            $pipes
        );
        if (!is_resource($process)) {
            fwrite(STDERR, "Cannot start $test\n");
            exit(1);
        }
        $running[$test] = [$process, $log];
    }
    foreach ($running as $test => [$process, $log]) {
        $status = proc_get_status($process);
        if ($status['running']) continue;
        if ($status['exitcode'] !== 0) $failed[] = basename($test);
        rewind($log);
        $outputs[$test] = stream_get_contents($log);
        fclose($log);
        proc_close($process);
        unset($running[$test]);
    }
    usleep(10_000);
}
echo implode('', $outputs);
if ($failed) fwrite(STDERR, 'Failed: ' . implode(', ', $failed) . "\n");
exit($failed ? 1 : 0);
