// 新しい画面の app.js・app.css を小さくする（make_site.py から呼ぶ）。
// 使いかた: node new-ui/build/minify.js js <入力> <出力>  /  node new-ui/build/minify.js css <入力> <出力>
// ・JS：コメント・空白を消し、関数の中の名前を短くする。古い iPhone（iOS 12 以降の Safari）でも読める書きかたのまま
// ・CSS：コメント・空白だけを消す（並べかえ・まとめはしない。古い Safari 用に前に書いた代わりの行を消さないため）
const fs = require("fs");
const [kind, input, output] = process.argv.slice(2);
const src = fs.readFileSync(input, "utf8");
(async () => {
  if (kind === "js") {
    const { minify } = require("terser");
    const r = await minify(src, {
      ecma: 2015,
      safari10: true,
      compress: { passes: 1 },
      mangle: true,
      format: { comments: /^!|@license/, ascii_only: false }
    });
    fs.writeFileSync(output, r.code + "\n");
  } else if (kind === "css") {
    const csso = require("csso");
    fs.writeFileSync(output, csso.minify(src, { restructure: false, comments: false }).css + "\n");
  } else {
    throw new Error("js か css を指定してください");
  }
})().catch(e => { console.error(e); process.exit(1); });
