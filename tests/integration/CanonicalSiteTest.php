<?php
declare(strict_types=1);
/**
 * Which sites the one snapshot is served on (Service\CanonicalSite::serves):
 * the canonical site and the sites the Internationalisation module groups with
 * it, all public; and what a translated page is sent: the French catalogue as
 * Omeka's translator loads it, and the snapshot's texts through it.
 *
 *   php tests/integration/CanonicalSiteTest.php /path/to/omeka-s
 */
require rtrim($argv[1], '/\\') . '/vendor/autoload.php';
require dirname(__DIR__) . '/bootstrap.php';
require dirname(__DIR__, 2) . '/Module.php';

use DreVisualizations\Module;
use DreVisualizations\Service\CanonicalSite;
use Laminas\I18n\Translator\Translator;

$db = Doctrine\DBAL\DriverManager::getConnection(['driver' => 'pdo_sqlite', 'memory' => true]);
$db->executeStatement('CREATE TABLE site (id INTEGER, title TEXT, slug TEXT, is_public INTEGER)');
$db->executeStatement("INSERT INTO site VALUES (1, 'A', 'collection', 1), (2, 'B', 'sammlung', 1), (3, 'C', 'elsewhere', 1), (4, 'D', 'draft', 0)");

$settings = new class implements Omeka\Settings\SettingsInterface {
    public array $values = [];
    public function set($id, $value) { $this->values[$id] = $value; }
    public function get($id, $default = null) { return $this->values[$id] ?? $default; }
    public function delete($id) { unset($this->values[$id]); }
};
$canonical = new CanonicalSite($db, $settings);
$site = static fn (int $id): object => new class($db->fetchAssociative('SELECT * FROM site WHERE id = ?', [$id])) {
    public function __construct(private array $row) {}
    public function id() { return (int) $this->row['id']; }
    public function slug() { return $this->row['slug']; }
    public function isPublic() { return (bool) $this->row['is_public']; }
};
$served = static fn (): array => array_values(array_filter([1, 2, 3, 4], static fn (int $id): bool => $canonical->serves($site($id))));
$servedIds = static fn (): array => array_column($canonical->servedPublicSites(), 'id');

checkSame([], $served(), 'without a canonical site, none is served');
checkSame([], $servedIds(), 'servedPublicSites is empty without a canonical site');
$settings->set(Module::SETTING_SITE_ID, 1);
checkSame([1], $served(), 'without the Internationalisation module, the canonical site alone is served');
checkSame([1], $servedIds(), 'servedPublicSites returns the canonical site alone without groups');
check(!$canonical->serves(null), 'a page outside any site is not served');

$group = ['collection', 'sammlung', 'draft'];
$settings->set('internationalisation_site_groups', array_fill_keys($group, $group) + ['elsewhere' => ['elsewhere']]);
checkSame([1, 2], $served(), 'a public site grouped with the canonical one is served, an ungrouped or private one is not');
checkSame([1, 2], $servedIds(), 'servedPublicSites lists the canonical site followed by grouped public translations');
$keyed = array_fill_keys($group, ['locale' => 'xx']);
$settings->set('internationalisation_site_groups', array_fill_keys($group, $keyed));
checkSame([1, 2], $served(), 'a group keyed by slug reads the same');
checkSame([1, 2], $servedIds(), 'servedPublicSites reads slug-keyed groups the same');
$settings->set('internationalisation_site_groups', ['sammlung' => ['sammlung', 'elsewhere'], 'elsewhere' => ['sammlung', 'elsewhere']]);
checkSame([1], $served(), 'a group without the canonical site is not served');
checkSame([1], $servedIds(), 'servedPublicSites skips groups without the canonical site');

$settings->set('internationalisation_site_groups', array_fill_keys($group, $group));
$db->executeStatement('UPDATE site SET is_public = 0 WHERE id = 1');
checkSame([], $served(), 'a private canonical site takes its translations with it');
checkSame([], $servedIds(), 'servedPublicSites is empty when the canonical site is private');

// Omeka merges core's catalogue and every module's into one text domain, and
// Laminas throws when their plural rules differ: every French page would fail.
$translator = new Translator();
$translator->setLocale('fr');
$translator->addTranslationFilePattern('gettext', rtrim($argv[1], '/\\') . '/application/language', '%s.mo');
$translator->addTranslationFilePattern('gettext', dirname(__DIR__, 2) . '/language', '%s.mo');
checkSame('Aucun type', $translator->translate('No type'), 'the French catalogue loads beside Omeka core’s');
checkSame('Est une partie de', $translator->translate('Is Part Of'), 'core’s own translations are still there');
checkSame('%s image', $translator->translatePlural('%s image', '%s images', 1), 'the French singular');
checkSame('%s images', $translator->translatePlural('%s image', '%s images', 5), 'the French plural');

// The texts the snapshot carries in English go out translated, and only where
// the translation differs: an English page is sent nothing.
$dictionary = new class {
    public array $french = ['No type' => 'Aucun type', 'Publications' => 'Publications', 'Is Part Of' => 'Est une partie de', 'Journals' => 'Revues'];
    public bool $on = true;
    public function translate(string $text): string { return $this->on ? $this->french[$text] ?? $text : $text; }
};
$snapshotText = Module::snapshotTranslations($dictionary);
ksort($snapshotText);
check($snapshotText === ['Is Part Of' => 'Est une partie de', 'Journals' => 'Revues', 'No type' => 'Aucun type'],
    'the snapshot texts are translated, the unchanged ones left out');
check(Module::chartTitle($dictionary, 'topJournals', 'Top journals') === 'Revues',
    'a single-chart embed is titled in the page language');
$dictionary->on = false;
check(Module::snapshotTranslations($dictionary) === [], 'an English page is sent no snapshot translations');
check(Module::clientTranslations($dictionary) === [], 'nor interface strings, whose English the scripts hold');
check(Module::chartTitle($dictionary, 'topJournals', 'Top journals') === 'Top journals',
    'an English embed keeps the title it had');

finish('Canonical site passed.');
