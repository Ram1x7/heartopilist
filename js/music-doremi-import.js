// js/music-doremi-import.js
// 「ドレミ譜から作る」：ドレミで書かれた楽譜の文字を貼り付けると、
// 音の並び（noteEvents）に読み替え、MIDI読み込みと同じ「変換結果のプレビュー」へ渡す。
// オクターブは最後にプレビュー側で、選んだ楽器・配置の音域へ自動で合わせる
// （＝表示はいつもどおりゲームの楽器の段に合わせた数字譜になる）。
//
// 書き方（どれも省略できる）：
//   ド レ ミ ファ ソ ラ シ（ひらがな・全角/半角どちらでもよい）
//   高い音：「高ド」「高いド」「上ド」「↑ド」「ド↑」（重ねると2オクターブ）
//   低い音：「低ド」「低いド」「下ド」「↓ド」「ド↓」
//   半音：「ド#」「ド♯」「レ♭」
//   のばす：「ー」「-」「〜」1つで1拍ぶん長くなる
//   休み：「休」で1拍休み（「ー」でのばせる）
//   同時に押す：「（ドミソ）」「[ドミソ]」「ド+ミ+ソ」
//   【】の中はメモとして読み飛ばす。スペース・改行・句読点などの区切りは無視する

const DOREMI_BASE_MIDI = 60; // 何も付いていない「ド」= C4
const DOREMI_SEMITONES = { "ド": 0, "レ": 2, "ミ": 4, "ファ": 5, "ソ": 7, "ラ": 9, "シ": 11 };
const DOREMI_UP_PREFIX = ["高イ", "高", "上", "↑"]; // 「い」はカタカナにそろえた後の形
const DOREMI_DOWN_PREFIX = ["低イ", "低", "下", "↓"];
const DOREMI_HOLD_CHARS = "ー-〜~―‐−";
const DOREMI_SEPARATOR_CHARS = " \t\r\n、。,.・･|｜/／";
const DOREMI_OPEN_CHORD = "(（[［{｛「";
const DOREMI_CLOSE_CHORD = ")）]］}｝」";

// ひらがな→カタカナ、全角英数・記号→半角（NFKC）。♯・♭・↑・↓などはそのまま残る
function normalizeDoremiText(text) {
  const nfkc = String(text || "").normalize("NFKC");
  return nfkc.replace(/[\u3041-\u3096]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 0x60));
}

// 文字列を読み取り、{ items, noteCount, unknownChars } を返す。
// items は [{ kind:"note", midis:[...], beats }] または [{ kind:"rest", beats }]
function parseDoremiText(text) {
  const src = normalizeDoremiText(text).replace(/【[^】]*】/g, " ");
  const items = [];
  const unknown = new Map();
  let noteCount = 0;
  let i = 0;

  const startsWithAt = (s, pos) => src.startsWith(s, pos);
  const addUnknown = (ch) => unknown.set(ch, (unknown.get(ch) || 0) + 1);

  // 1つの音（オクターブ記号・音名・半音記号・後ろの↑↓まで）を読む。読めなければnull
  function readNote(pos) {
    let p = pos;
    let octave = 0;
    let consumed = true;
    while (consumed) {
      consumed = false;
      for (const pre of DOREMI_UP_PREFIX) {
        if (startsWithAt(pre, p)) { octave += 1; p += pre.length; consumed = true; break; }
      }
      if (consumed) continue;
      for (const pre of DOREMI_DOWN_PREFIX) {
        if (startsWithAt(pre, p)) { octave -= 1; p += pre.length; consumed = true; break; }
      }
    }
    let name = null;
    if (startsWithAt("ファ", p)) name = "ファ";
    else if ("ドレミソラシ".includes(src[p])) name = src[p];
    if (!name) return null;
    p += name.length;
    let semitone = DOREMI_SEMITONES[name];
    while (p < src.length) {
      const ch = src[p];
      if (ch === "#" || ch === "♯") { semitone += 1; p++; continue; }
      if (ch === "♭") { semitone -= 1; p++; continue; }
      if (ch === "↑") { octave += 1; p++; continue; }
      if (ch === "↓") { octave -= 1; p++; continue; }
      break;
    }
    return { midi: DOREMI_BASE_MIDI + octave * 12 + semitone, end: p };
  }

  function readHolds(pos) {
    let p = pos;
    let extra = 0;
    while (p < src.length && DOREMI_HOLD_CHARS.includes(src[p])) { extra++; p++; }
    return { extra, end: p };
  }

  while (i < src.length) {
    const ch = src[i];
    if (DOREMI_SEPARATOR_CHARS.includes(ch)) { i++; continue; }

    if (ch === "休") {
      const holds = readHolds(i + 1);
      items.push({ kind: "rest", beats: 1 + holds.extra });
      i = holds.end;
      continue;
    }

    // かっこでくくった和音
    if (DOREMI_OPEN_CHORD.includes(ch)) {
      const midis = [];
      let p = i + 1;
      while (p < src.length && !DOREMI_CLOSE_CHORD.includes(src[p])) {
        if (DOREMI_SEPARATOR_CHARS.includes(src[p]) || src[p] === "+") { p++; continue; }
        const n = readNote(p);
        if (n) { midis.push(n.midi); p = n.end; continue; }
        addUnknown(src[p]);
        p++;
      }
      if (p < src.length) p++; // 閉じかっこ
      const holds = readHolds(p);
      if (midis.length) {
        items.push({ kind: "note", midis, beats: 1 + holds.extra });
        noteCount += midis.length;
      }
      i = holds.end;
      continue;
    }

    const first = readNote(i);
    if (first) {
      const midis = [first.midi];
      let p = first.end;
      // ド+ミ+ソ の形の和音
      while (src[p] === "+") {
        const n = readNote(p + 1);
        if (!n) break;
        midis.push(n.midi);
        p = n.end;
      }
      const holds = readHolds(p);
      items.push({ kind: "note", midis, beats: 1 + holds.extra });
      noteCount += midis.length;
      i = holds.end;
      continue;
    }

    // 単独の「ー」は直前の音（休み）をのばす
    if (DOREMI_HOLD_CHARS.includes(ch)) {
      const holds = readHolds(i);
      const last = items[items.length - 1];
      if (last) last.beats += holds.extra;
      i = holds.end;
      continue;
    }

    addUnknown(ch);
    i++;
  }

  return { items, noteCount, unknownChars: [...unknown.keys()] };
}

// 読み取った並びを、1拍＝60/bpm秒としてnoteEventsへ並べる（MIDI読み込みと同じ形）
function doremiItemsToNoteEvents(items, bpmValue) {
  const beatSec = 60 / Math.max(1, bpmValue || DEFAULT_BPM);
  const events = [];
  let t = 0;
  items.forEach((it) => {
    const dur = it.beats * beatSec;
    if (it.kind === "note") {
      // 同じ高さの音が続いても別の音として聞こえるよう、ほんの少しだけ短くする
      const playDur = Math.max(beatSec * 0.5, dur - Math.min(0.05, beatSec * 0.1));
      it.midis.forEach((m) => events.push({ pitchMidi: m, startTimeSeconds: t, durationSeconds: playDur }));
    }
    t += dur;
  });
  return events;
}

// ── ここから下はブラウザのDOMに依存する部分 ──

function updateDoremiStatus() {
  const text = document.getElementById("musicDoremiInput").value;
  const statusEl = document.getElementById("musicDoremiStatus");
  const btn = document.getElementById("musicDoremiConvertBtn");
  if (!text.trim()) {
    statusEl.textContent = "";
    btn.disabled = true;
    return;
  }
  const parsed = parseDoremiText(text);
  let msg = T("music_doremi_status_notes", `読み取れた音: ${parsed.noteCount}`, { n: parsed.noteCount });
  if (parsed.unknownChars.length) {
    const shown = parsed.unknownChars.slice(0, 12).join(" ");
    msg += T("music_doremi_status_unknown", ` ／ 読み飛ばした文字: ${shown}`, { chars: shown });
  }
  statusEl.textContent = msg;
  btn.disabled = !parsed.noteCount;
}

function openDoremiModal() {
  document.getElementById("musicDoremiModal").style.display = "block";
  updateDoremiStatus();
  setTimeout(() => document.getElementById("musicDoremiInput").focus(), 50);
}

function closeDoremiModal() {
  document.getElementById("musicDoremiModal").style.display = "none";
}

function convertDoremiInput() {
  const text = document.getElementById("musicDoremiInput").value;
  const parsed = parseDoremiText(text);
  if (!parsed.noteCount) {
    showToast(T("music_doremi_empty", "ドレミの音が見つかりませんでした。書き方を確認してください"));
    return;
  }
  const useBpm = bpm || DEFAULT_BPM;
  const events = doremiItemsToNoteEvents(parsed.items, useBpm);
  const name = document.getElementById("musicDoremiTitle").value.trim() || T("music_doremi_default_name", "ドレミ譜");
  closeDoremiModal();
  openMidiPreviewModal(events, name, useBpm, timeSignatureId || DEFAULT_TIME_SIGNATURE_ID, null);
  midiPreviewState.doneToast = ["music_doremi_done_toast", "ドレミ譜から譜面を作成しました。金色の枠の音は自動変換です。タップして手直しできます"];
  document.getElementById("musicMidiPreviewSourceLabel").textContent = T(
    "music_doremi_preview_source",
    `曲名: ${name} ／ テンポ: ${midiPreviewState.clampedBpm}BPM`,
    { name, bpm: midiPreviewState.clampedBpm }
  );
}

function bindDoremiImportControls() {
  const openBtn = document.getElementById("musicDoremiOpenBtn");
  if (!openBtn) return;
  openBtn.addEventListener("click", openDoremiModal);
  document.getElementById("musicDoremiCloseBtn").addEventListener("click", closeDoremiModal);
  document.getElementById("musicDoremiInput").addEventListener("input", updateDoremiStatus);
  document.getElementById("musicDoremiConvertBtn").addEventListener("click", convertDoremiInput);
}
