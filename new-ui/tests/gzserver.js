// 圧縮して返すテスト用のサーバー（GitHub Pages と同じく gzip）。scratchpad をそのまま出す
const http=require('http'), fs=require('fs'), path=require('path'), zlib=require('zlib');
const ROOT='/tmp/claude-0/-home-user-heartopilist/b927939a-d5e0-588d-a647-a632f540b975/scratchpad';
const TYPES={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.PNG':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain'};
http.createServer((req,res)=>{ let p=decodeURIComponent(new URL(req.url,'http://x').pathname); let f=path.join(ROOT,p); if(p.endsWith('/')) f=path.join(f,'index.html');
 fs.readFile(f,(e,b)=>{ if(e){ res.writeHead(404); return res.end(); } const ext=path.extname(f); const t=TYPES[ext]||'application/octet-stream';
  if(/text|javascript|json|svg/.test(t) && /gzip/.test(req.headers['accept-encoding']||'')){ res.writeHead(200,{'content-type':t,'content-encoding':'gzip','cache-control':'no-cache'}); res.end(zlib.gzipSync(b,{level:6})); }
  else { res.writeHead(200,{'content-type':t,'cache-control':'no-cache'}); res.end(b); } }); }).listen(8991);
