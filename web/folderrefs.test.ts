import { test } from 'node:test';
import assert from 'node:assert/strict';
import { atTrigger, folderLabel, homePath, insertFolder, matchFolders } from './folderrefs.ts';

test('atTrigger: only an @ at the start of a word', () => {
  assert.equal(atTrigger('@', 1), 0);
  assert.equal(atTrigger('look at @', 9), 8);
  assert.equal(atTrigger('line\n@', 6), 5);
  assert.equal(atTrigger('tim@', 4), -1);
  assert.equal(atTrigger('@x', 2), -1);
  assert.equal(atTrigger('', 0), -1);
});

test('insertFolder: replaces the typed @, adds spaces only where needed', () => {
  assert.deepEqual(insertFolder('see @', 4, 5, '@web/'), { text: 'see @web/ ', caret: 10 });
  assert.deepEqual(insertFolder('see @ now', 4, 5, '@web/'), { text: 'see @web/ now', caret: 9 });
  assert.deepEqual(insertFolder('see', 3, 3, '@web/'), { text: 'see @web/ ', caret: 10 });
  assert.deepEqual(insertFolder('', 0, 0, '@web/'), { text: '@web/ ', caret: 6 });
});

test('folderLabel and homePath', () => {
  assert.equal(folderLabel('web/components'), '@web/components/');
  assert.equal(folderLabel('~/Source/app/'), '@~/Source/app/');
  assert.equal(homePath('/home/td-alice/Source/app'), '~/Source/app');
  assert.equal(homePath('/Users/alice'), '~');
  assert.equal(homePath('/srv/app'), '/srv/app');
});

test('matchFolders: every word, name starts first, then shallow', () => {
  const all = ['docs', 'server', 'web', 'server/routes', 'web/components', 'web/components/routes-old', 'ios/Routes'];
  assert.deepEqual(matchFolders(all, ''), all);
  assert.deepEqual(matchFolders(all, 'rout'), ['server/routes', 'ios/Routes', 'web/components/routes-old']);
  assert.deepEqual(matchFolders(all, 'web comp'), ['web/components', 'web/components/routes-old']);
  assert.deepEqual(matchFolders(all, 'web/comp'), ['web/components', 'web/components/routes-old']);
  assert.deepEqual(matchFolders(all, 'zzz'), []);
});

test('matchFolders: a folder is found by its name typed in plain letters', () => {
  const all = ['Çalışma', 'İşler', 'Documents/Café', 'Belgeler', 'Ärzte/Termine', 'Mañana'];
  assert.deepEqual(matchFolders(all, 'calisma'), ['Çalışma']);
  assert.deepEqual(matchFolders(all, 'isler'), ['İşler']);
  assert.deepEqual(matchFolders(all, 'cafe'), ['Documents/Café']);
  assert.deepEqual(matchFolders(all, 'arzte'), ['Ärzte/Termine']);
  assert.deepEqual(matchFolders(all, 'manana'), ['Mañana']);
  // the name typed as it is written still works, and a name in plain letters is untouched
  assert.deepEqual(matchFolders(all, 'Café'), ['Documents/Café']);
  assert.deepEqual(matchFolders(all, 'Çalışma'), ['Çalışma']);
  assert.deepEqual(matchFolders(all, 'belgeler'), ['Belgeler']);
  assert.deepEqual(matchFolders(all, 'zzz'), []);
});

test('matchFolders: the same name composed or decomposed is the same folder', () => {
  // "Café" as e + combining acute, the way a file system may hand the name over
  const decomposed = 'Documents/Café';
  assert.deepEqual(matchFolders([decomposed], 'cafe'), [decomposed]);
  assert.deepEqual(matchFolders([decomposed], 'Café'), [decomposed]);
  assert.deepEqual(matchFolders(['Documents/Café'], 'Café'), ['Documents/Café']);
});

test('matchFolders: names that NFD takes apart still find themselves', () => {
  // NFD splits Hangul into jamo and leaves CJK alone; both sides fold the same way, so the folder is still found
  assert.deepEqual(matchFolders(['문서/한국'], '한국'), ['문서/한국']);
  assert.deepEqual(matchFolders(['日本語/メモ'], '日本'), ['日本語/メモ']);
});

test('matchFolders: folding leaves the order rules alone', () => {
  const all = ['Café/notes', 'notes/Café', 'Café'];
  // a last part starting with the search comes first (shallowest first), then one that holds it deeper in the path
  assert.deepEqual(matchFolders(all, 'cafe'), ['Café', 'notes/Café', 'Café/notes']);
});

test('matchFolders: a search that folds away to nothing lists everything, like an empty one', () => {
  const all = ['docs', 'web'];
  assert.deepEqual(matchFolders(all, '́'), all);
});
