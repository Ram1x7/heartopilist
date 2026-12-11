/* ---------- アプデ履歴（js/data-updates.js：過去のアップデート後ポップアップの記録。新しい順） ---------- */
function renderUpdates(){
  document.getElementById("page").innerHTML =
    phBand("Updates", "アップデート履歴", "サイトの更新履歴です。")
    + '<div class="wrap"><div class="timeline" id="tl"></div></div>';
  document.getElementById("tl").innerHTML = UPDATES_DATA.slice().reverse().map(function(u){
    return '<div class="tl-item">'
      + '<div class="tl-date num">'+escHTML(u.date)+(u.version ? '　ver.'+escHTML(u.version) : '')+'</div>'
      + '<div class="tl-title">'+escHTML(u.title)+'</div>'
      + '<div class="tl-body">'+String(u.body||"").replace(/<br>\s*/g,"\n").replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]; }).replace(/\n\s*/g,"<br>")+'</div>'
    + '</div>';
  }).join("");
}
