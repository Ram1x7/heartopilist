import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const src = p => fs.readFileSync(new URL(p, root), 'utf8');
const plain = x => JSON.parse(JSON.stringify(x));

// ドレミ譜の読み取り部分だけを、ブラウザなしで動かす
function load() {
  const c = vm.createContext({ DEFAULT_BPM: 100, Math, String, Map, JSON });
  vm.runInContext(src('js/music-doremi-import.js'), c);
  return c;
}
const { parseDoremiText, doremiItemsToNoteEvents } = load();
const midisOf = text => plain(parseDoremiText(text).items.filter(i => i.kind === 'note').map(i => i.midis));

test('ドレミの基本の音を読む（ひらがな・カタカナ・ファ）', () => {
  assert.deepEqual(midisOf('ド レ ミ ファ ソ ラ シ'), [[60], [62], [64], [65], [67], [69], [71]]);
  assert.deepEqual(midisOf('どれみふぁそらし'), [[60], [62], [64], [65], [67], [69], [71]]);
  assert.deepEqual(midisOf('ﾄﾞﾚﾐ'), [[60], [62], [64]]); // 半角カタカナ
});

test('高い音・低い音の書き方', () => {
  assert.deepEqual(midisOf('高ド 高いド 上ド ↑ド ド↑'), [[72], [72], [72], [72], [72]]);
  assert.deepEqual(midisOf('低ド 低いド 下ド ↓ド ド↓'), [[48], [48], [48], [48], [48]]);
  assert.deepEqual(midisOf('↑↑ド 高高ド'), [[84], [84]]);
});

test('半音', () => {
  assert.deepEqual(midisOf('ド# ド♯ レ♭ ファ＃'), [[61], [61], [61], [66]]);
});

test('のばす・休み', () => {
  const r = plain(parseDoremiText('ドー ミーー 休 ソ 休ー'));
  assert.deepEqual(r.items.map(i => [i.kind, i.beats]), [['note', 2], ['note', 3], ['rest', 1], ['note', 1], ['rest', 2]]);
  // 区切りのあとの「ー」も直前の音をのばす
  assert.deepEqual(plain(parseDoremiText('ド ー')).items.map(i => i.beats), [2]);
});

test('同時に押す音', () => {
  assert.deepEqual(midisOf('（ドミソ） [レファラ] ド+ミ+ソ'), [[60, 64, 67], [62, 65, 69], [60, 64, 67]]);
  const r = plain(parseDoremiText('(ドミソ)ー'));
  assert.equal(r.items[0].beats, 2);
  assert.equal(r.noteCount, 3);
});

test('メモと知らない文字', () => {
  const r = plain(parseDoremiText('【サビ】ド レ x ミ！'));
  assert.deepEqual(r.items.map(i => i.midis), [[60], [62], [64]]);
  assert.deepEqual(r.unknownChars.sort(), ['!', 'x'].sort());
});

test('音の並びを時間に直す（1拍＝60/bpm秒）', () => {
  const { items } = parseDoremiText('ドー 休 (ミソ)');
  const ev = plain(doremiItemsToNoteEvents(items, 120));
  assert.equal(ev.length, 3);
  assert.equal(ev[0].pitchMidi, 60);
  assert.equal(ev[0].startTimeSeconds, 0);
  assert.ok(ev[0].durationSeconds > 0.9 && ev[0].durationSeconds <= 1);
  // 2拍のド＋1拍の休みのあと、3拍目の頭で和音
  assert.equal(ev[1].startTimeSeconds, 1.5);
  assert.equal(ev[2].startTimeSeconds, 1.5);
  assert.deepEqual([ev[1].pitchMidi, ev[2].pitchMidi], [64, 67]);
});

test('音が1つもないとき', () => {
  const r = plain(parseDoremiText('abc 123'));
  assert.equal(r.noteCount, 0);
  assert.deepEqual(r.items, []);
});
