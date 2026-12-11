p='hatopi-base-ui-prototype.html'
s=open(p,encoding='utf-8').read()
old_start=s.index("function codesListHTML(){")
old_end=s.index("function renderCodes(){")
new=r'''// 受け取り済みチェック（実サイト codes.html の receivedCodes と同じ仕組み。試作用の別キーに保存）
var RECEIVED_KEY = "protoUiDemo_receivedCodes";
function receivedCodes(){ try{ return JSON.parse(localStorage.getItem(RECEIVED_KEY) || "{}") || {}; }catch(e){ return {}; } }
function codesListHTML(){
  var now = Date.now(), rec = receivedCodes();
  var active = [], ended = [];
  REAL_CODES.slice().reverse().forEach(function(c){
    var exp = parseJstStr(c.expiry);
    var expired = exp && exp.getTime() <= now;
    if(c.active === false || expired) ended.push(c); else active.push(c);
  });
  // 未受取を上に（実サイトと同じ並び）
  active.sort(function(a, b){ return (rec[a.code]?1:0) - (rec[b.code]?1:0); });
  function row(c, isActive){
    var exp = parseJstStr(c.expiry);
    var dl = exp ? Math.ceil((exp.getTime() - now)/86400000) : null;
    var got = !!rec[c.code];
    return '<div class="list-row code-row'+(isActive?"":" ended")+(got?" received":"")+'">'
      + '<span class="ico code-ico">'+giftIcon(22)+'</span>'
      + '<span class="main">'
      +   '<div class="code-top"><span class="t1">'+escHTML(c.code)+'</span>'
      +     (isActive ? '<span class="ev-left'+(dl!=null&&dl<=7?" warn":"")+'">'+(dl!=null?'あと'+dl+'日':'有効')+'</span>' : '<span class="ev-left">期限切れ</span>')
      +   '</div>'
      +   '<div class="t2 code-reward">'+codeReward(c.reward)+'</div>'
      +   '<div class="t2">期限：'+(c.expiry ? fmtJstShort(c.expiry) : 'なし')+'</div>'
      +   '<div class="code-actions">'
      +     '<button type="button" class="recv-btn'+(got?" on":"")+'" data-recv="'+escHTML(c.code)+'" aria-pressed="'+got+'">'+(got?'✓ 受取済':'○ 未受取')+'</button>'
      +     (isActive ? '<button type="button" class="copy-btn" data-code="'+escHTML(c.code)+'">'+copyIcon()+'<span>コピー</span></button>' : '')
      +   '</div>'
      + '</span>'
    + '</div>';
  }
  return '<div class="tsec-title"><span>有効なコード <b class="tsec-count">'+active.length+'</b></span><span class="tsec-right">未受取が上</span></div>'
    + '<div class="list-stack">'+(active.length ? active.map(function(c){ return row(c, true); }).join("") : '<p class="badge-note">現在有効なコードはありません。</p>')+'</div>'
    + '<details class="ended-box"><summary>配布終了したコード（'+ended.length+'件）</summary><div class="list-stack">'+ended.map(function(c){ return row(c, false); }).join("")+'</div></details>';
}
function bindCopyButtons(root){
  root.querySelectorAll(".copy-btn").forEach(function(btn){
    btn.addEventListener("click", function(){
      var code = btn.getAttribute("data-code");
      try{ if(navigator.clipboard) navigator.clipboard.writeText(code); }catch(e){}
      btn.classList.add("done"); toast('"'+code+'" をコピーしました');
      setTimeout(function(){ btn.classList.remove("done"); }, 1200);
    });
  });
  root.querySelectorAll(".recv-btn").forEach(function(btn){
    btn.addEventListener("click", function(){
      var code = btn.getAttribute("data-recv"), rec = receivedCodes();
      if(rec[code]) delete rec[code]; else rec[code] = true;
      try{ localStorage.setItem(RECEIVED_KEY, JSON.stringify(rec)); }catch(e){}
      var on = !!rec[code];
      btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", on);
      btn.textContent = on ? "✓ 受取済" : "○ 未受取";
      var rowEl = btn.closest(".code-row"); if(rowEl) rowEl.classList.toggle("received", on);
      toast(on ? "受け取り済みにしました" : "未受取に戻しました");
    });
  });
}
'''
s=s[:old_start]+new+s[old_end:]
s=s.replace(".copy-btn{ flex-shrink:0; border:1.5px solid var(--acc); background:var(--paper); color:var(--acc); border-radius:999px; padding:8px 14px;",
 ".copy-btn{ flex-shrink:0; display:inline-flex; align-items:center; gap:5px; border:1.5px solid var(--acc); background:var(--paper); color:var(--acc); border-radius:999px; padding:7px 14px;",1)
css='''.copy-btn svg{ width:15px; height:15px; display:block; }
.code-row{ align-items:flex-start; }
.code-row .code-ico{ margin-top:2px; }
.code-top{ display:flex; align-items:center; justify-content:space-between; gap:8px; }
.code-top .t1{ font-size:16px; letter-spacing:.04em; }
.code-reward{ font-size:13.5px; color:var(--ink); margin-top:3px; }
.code-actions{ display:flex; gap:8px; margin-top:9px; justify-content:flex-end; }
.recv-btn{ border:1.5px solid var(--card-b); background:var(--paper2); color:var(--ink2); border-radius:999px; padding:7px 13px; font-weight:700; font-size:12.5px; cursor:pointer; font-family:inherit; }
.recv-btn.on{ border-color:var(--acc); background:color-mix(in srgb, var(--acc) 14%, var(--paper)); color:var(--acc); }
.code-row.received{ opacity:.6; }
'''
s=s.replace(".copy-btn.done{",css+".copy-btn.done{",1)
open(p,'w',encoding='utf-8').write(s)
