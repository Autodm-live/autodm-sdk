<?php

declare(strict_types=1);

// Fails when line coverage in a Clover report is under the floor: php scripts/coverage-check.php clover.xml 90
[$script, $file, $floor] = $argv + [null, 'clover.xml', '90'];
$xml = simplexml_load_file($file);
if ($xml === false) {
    fwrite(STDERR, "cannot read {$file}\n");
    exit(1);
}
$metrics = $xml->project->metrics;
$covered = (int) $metrics['coveredstatements'];
$total = max(1, (int) $metrics['statements']);
$percent = round($covered / $total * 100, 2);
echo "line coverage: {$percent}% (floor {$floor}%)\n";
exit($percent < (float) $floor ? 1 : 0);
