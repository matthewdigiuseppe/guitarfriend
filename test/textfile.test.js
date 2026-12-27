import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_FILE, readTextFile } from '../public/js/music/textfile.js';
import { detectKind, extractChords, guessTitle, readTab } from '../public/js/music/tabparse.js';
import { parseCommand } from '../public/js/voice/commands.js';

const utf8 = (s) => new TextEncoder().encode(s); const bytes = (...x) => Uint8Array.from(x.flatMap((p) => (typeof p === 'string' ? [...p].map((c) => c.charCodeAt(0)) : [p])));
const TAB = 'G|-----------|\r\nD|-----------|\r\nA|---0-2-3---|\r\nE|-3---------|\r\n';

test('a text file opens whatever wrote it', () => {
  const plain = readTextFile(utf8(TAB), 'My_bass  line.txt'); assert.equal(plain.title, 'My bass line'); assert.ok(!plain.text.includes('\r')); assert.equal(readTab(plain.text).inst, 'bass');
  assert.equal(readTextFile(utf8('\ufeffhello there'), 'a.tab').text, 'hello there', 'the byte order mark goes');
  assert.equal(readTextFile(bytes('Se', 0xf1, 'orita'), 'x.crd').text, 'Señorita', 'files from before UTF-8');
  assert.equal(readTextFile(bytes(0xff, 0xfe, 'G', 0, '|', 0, '-', 0), 'x.txt').text, 'G|-', 'Notepad’s “Unicode”');
  assert.equal(readTextFile(utf8(TAB), 'noextension').title, 'noextension'); assert.equal(readTextFile(utf8(TAB)).title, '');
});

test('a file that is not text says what it is and what to do', () => {
  const says = (b, name, want) => { const got = readTextFile(b, name); assert.match(got.problem, want, name); assert.equal(got.text, undefined); };
  says(bytes('%PDF-1.7 ...'), 'song.pdf', /PDF.*paste/); says(bytes(0x89, 'PNG', 13, 10), 'photo.png', /picture/); says(bytes(0xff, 0xd8, 0xff, 0xe0), 'photo.jpg', /picture/); says(bytes(0, 0, 0, 24, 'ftypheic'), 'IMG_1.heic', /picture/);
  says(bytes(24, 'FICHIER GUITAR PRO v4.06'), 'old', /notation program/); says(bytes('PK', 3, 4, 0), 'song.gp', /notation program/); says(bytes('PK', 3, 4, 0), 'song.docx', /word processor/); says(bytes('MThd', 0, 0), 'x', /notation program/);
  says(bytes('{\\rtf1 hello}'), 'a.rtf', /word processor/); says(utf8('<!DOCTYPE html><p>x'), 'a.html', /web page/); says(bytes(1, 0, 2, 0, 3), 'a.bin', /not a text file/); says(new Uint8Array(), 'a.txt', /empty/); says(utf8(' \n'), 'a.txt', /empty/);
  says(new Uint8Array(MAX_FILE + 1).fill(45), 'a.txt', /too big/); assert.ok(readTextFile(new Uint8Array(MAX_FILE).fill(45), 'a.txt').text);
});

test('a ChordPro file brings its own title', () => {
  const song = '{comment: slowly}\n{title: Down in the Valley}\n{key: G}\nDown in the [G]valley, valley so [D7]low\n';
  assert.equal(guessTitle(song), 'Down in the Valley'); assert.equal(guessTitle('{t:Old Song}\n[G]la'), 'Old Song'); assert.equal(guessTitle('{key: G}\nDown in the [G]valley, valley so [D7]low'), '');
  assert.equal(detectKind(song), 'chords'); assert.deepEqual(extractChords(song), ['G', 'D7']);
});

test('the paste box can be asked for by voice', () => {
  for (const s of ['paste a tab', 'open a file', 'upload a tab', 'upload my tabs', 'add a tab', 'open a text file', 'import a chord sheet', 'bring my own']) assert.deepEqual(parseCommand(s), { type: 'paste' }, s);
  assert.deepEqual(parseCommand('open Old Joe Clark'), { type: 'open', query: 'old joe clark' }); assert.deepEqual(parseCommand('songs'), { type: 'view', view: 'songs' });
});
