// firebase-messaging-sw.js
// ルートディレクトリに配置してください
//
// 通知のしくみは service-worker.js にまとめた（同じ範囲 ./ に2つの Service Worker を登録すると、
// ページを開くたびに入れかわって、収穫通知が届かないことがあったため）。
// 以前のページ（garden.html・js/firebase-init.js）がこのファイルを登録しても同じ動きになるよう、
// service-worker.js をそのまま読みこむ。
importScripts("./service-worker.js");
