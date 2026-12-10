// 本サイトの js/data-*.js にある「○○I18n」（多言語の名前・説明など）を集めて、言語ごとの表にする。
// 新UIは TD(種類, id, 日本語) でこの表を引く。日本語のときは使わない。
// 使い方: node new-ui/i18n/build_data_i18n.mjs 出力フォルダ
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const root = new URL('../../', import.meta.url);
const outDir = process.argv[2] || '.';
const LANGS = ['en', 'zh-CN', 'zh-TW', 'ko', 'th'];
// ペットのエサだけは名前が { jp, en, zh_cn, zh_tw, ko, th } の形
const PET_LANG = { en: 'en', 'zh-CN': 'zh_cn', 'zh-TW': 'zh_tw', ko: 'ko', th: 'th' };

const files = fs.readdirSync(new URL('js/', root)).filter(f => /^data-.*\.js$/.test(f) && f !== 'data-sync.js');
const ctx = vm.createContext({ console, window: {}, document: { getElementById() { return null; } } });
const names = [];
for (const f of files) {
  const src = fs.readFileSync(new URL('js/' + f, root), 'utf8');
  for (const m of src.matchAll(/^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/gm)) names.push(m[1]);
  try { vm.runInContext(src, ctx, { filename: f }); } catch (e) { console.warn('skip', f, e.message); }
}
vm.runInContext('globalThis.__all = {' + [...new Set(names)].map(n => `${JSON.stringify(n)}: (typeof ${n} !== "undefined" ? ${n} : undefined)`).join(',') + '};', ctx);
const all = JSON.parse(JSON.stringify(ctx.__all));

const out = Object.fromEntries(LANGS.map(l => [l, {}]));
function put(lang, kind, key, val) {
  if (val == null || val === '' || key == null) return;
  (out[lang][kind] = out[lang][kind] || {})[String(key)] = val;
}
function walk(varName, node) {
  if (Array.isArray(node)) { node.forEach(x => walk(varName, x)); return; }
  if (!node || typeof node !== 'object') return;
  const id = node.id ?? node.code ?? node.key;
  for (const [k, v] of Object.entries(node)) {
    if (/I18n$/.test(k) && v && typeof v === 'object') {
      const base = k.slice(0, -4);
      const ja = node[base];
      for (const l of LANGS) {
        // id があれば id で、無ければ日本語そのもので引けるようにする
        if (id != null) put(l, `${varName}.${base}`, id, v[l]);
        if (typeof ja === 'string') put(l, `ja.${base}`, ja, v[l]);
      }
    } else if (k === 'name' && v && typeof v === 'object' && 'jp' in v) {
      for (const l of LANGS) put(l, `${varName}.name`, id, v[PET_LANG[l]]);
    } else if (v && typeof v === 'object') {
      walk(varName, v);
    }
  }
}
for (const [n, v] of Object.entries(all)) if (v && typeof v === 'object') walk(n, v);

fs.mkdirSync(outDir, { recursive: true });
for (const l of LANGS) {
  fs.writeFileSync(path.join(outDir, `data-i18n-${l}.json`), JSON.stringify(out[l]));
  console.log(l, Object.entries(out[l]).map(([k, v]) => `${k}:${Object.keys(v).length}`).join(' '));
}
