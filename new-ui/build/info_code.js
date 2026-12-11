/* ---------- 情報ページ（イベント・ガチャ・コード・Q&Aをまとめて表示。すべて本サイトの実データ） ---------- */
var infoTab = "event";
function renderInfo(){
  var html = phBand("Info", "情報", "イベント・ガチャ・ギフトコード・Q&Aをまとめて確認できます。")
    + '<div class="wrap">'
    +   '<div class="seg" role="tablist" aria-label="情報カテゴリ" style="margin:14px 0;">'
    +     ["event","gacha","codes","faq"].map(function(t){
          var label = {event:"イベント", gacha:"ガチャ", codes:"コード", faq:"Q&A"}[t];
          return '<button role="tab" aria-selected="'+(infoTab===t)+'" data-info-tab="'+t+'">'+label+'</button>';
        }).join("")
    +   '</div>'
    +   '<div id="infoPanel"></div>'
    + '</div>';
  document.getElementById("page").innerHTML = html;
  drawInfoPanel();
  document.querySelectorAll('[data-info-tab]').forEach(function(b){
    b.addEventListener("click", function(){ infoTab = b.getAttribute("data-info-tab"); renderInfo(); });
  });
}
function drawInfoPanel(){
  var panel = document.getElementById("infoPanel");
  if(!panel) return;
  if(infoTab === "event" || infoTab === "gacha"){
    var cat = infoTab;
    panel.innerHTML = loadingHTML();
    needAsset("events", function(events){
      if(!document.getElementById("infoPanel") || infoTab !== cat) return;
      panel.innerHTML = events ? eventListHTML(events, cat) : '<p class="badge-note">データを読み込めませんでした。</p>';
      panel.querySelectorAll("[data-ev-status]").forEach(function(b){ b.addEventListener("click", function(){ eventStatusTab = b.getAttribute("data-ev-status"); drawInfoPanel(); }); });
    });
  } else if(infoTab === "codes"){
    panel.innerHTML = codesListHTML();
    bindCopyButtons(panel);
  } else if(infoTab === "faq"){
    panel.innerHTML = faqListHTML();
    panel.querySelectorAll("[data-faq-cat]").forEach(function(b){ b.addEventListener("click", function(){ faqCat = b.getAttribute("data-faq-cat"); drawInfoPanel(); }); });
    panel.querySelectorAll(".acc-q").forEach(function(btn){
      btn.addEventListener("click", function(){ btn.closest(".acc-item").classList.toggle("open"); });
    });
  }
}
