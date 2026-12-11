p='hatopi-base-ui-prototype.html'
s=open(p,encoding='utf-8').read()
a=s.index("""        + '<div class="badge-grid" id="achGrid">' + shown.map(function(a){""")
b=s.index("""      wrap.querySelectorAll("[data-ach]").forEach(function(b){ b.addEventListener("click", function(){ openAch(Number(b.getAttribute("data-ach"))); }); });""")
b=s.index("\n",b)+1
new='''        // 本サイト achievements.html と同じカード：右上の★で達成済みを記録、カードタップで詳細。
        // 未達成は、未達成専用画像（imgLocked・隠し実績の共通画像）があればそれを、無ければ実物をグレースケールで表示
        + '<div class="tile-grid" id="achGrid">' + shown.map(function(a){
            var isGot = !!got[a.id];
            var lockedStyle = !isGot && !!(a.hidden || a.imgLocked);
            var src = imgSrc((a.hidden && !isGot) ? "images/achievements/hidden.png" : (!isGot && a.imgLocked ? a.imgLocked : a.img));
            var label = (a.hidden && !isGot) ? "???" : a.name;
            return '<div class="titem ach-item">'
              + '<button class="hit" data-ach="'+a.id+'" aria-label="'+escHTML(label)+'の詳細を見る"></button>'
              + '<div class="img-wrap">'
              +   '<button class="check-btn'+(isGot?" checked":"")+'" data-ach-check="'+a.id+'" aria-pressed="'+isGot+'" aria-label="'+escHTML(label)+'を達成済みにする">'+starIcon(isGot)+'</button>'
              +   '<div class="ach-icon-wrap'+(isGot?"":" ach-icon-locked")+'">'+(src ? '<img src="'+src+'" alt=""'+(!isGot && !lockedStyle ? ' class="ach-icon-fallback-gray"' : '')+'>' : '<span class="lock">🔒</span>')+'</div>'
              + '</div>'
              + '<div class="item-name">'+escHTML(label)+'</div>'
            + '</div>';
          }).join("") + '</div>';
      wrap.querySelectorAll("[data-ach-f]").forEach(function(b){ b.addEventListener("click", function(){ achFilter = b.getAttribute("data-ach-f"); draw(); }); });
      wrap.querySelectorAll("[data-ach]").forEach(function(b){ b.addEventListener("click", function(){ openAch(Number(b.getAttribute("data-ach"))); }); });
      wrap.querySelectorAll("[data-ach-check]").forEach(function(b){ b.addEventListener("click", function(e){
        e.stopPropagation();
        var id = Number(b.getAttribute("data-ach-check")), g = lsGet(ACH_KEY, {});
        if(g[id]) delete g[id]; else g[id] = true; lsSet(ACH_KEY, g);
        draw(); toast(g[id] ? "達成済みにしました" : "未達成に戻しました");
      }); });
'''
s=s[:a]+new+s[b:]
s=s.replace("""'<h3 class="cm-name">'+escHTML((a.hidden && !isGot) ? "？？？" : a.name)+'</h3>'""","""'<h3 class="cm-name">'+escHTML((a.hidden && !isGot) ? "???" : a.name)+'</h3>'""",1)
s=s.replace("""'<div class="pet-progress"><span>達成 '+done+' / '+list.length+'</span>""","""'<div class="pet-progress"><span>達成数：<b>'+done+'</b> / '+list.length+'</span>""",1)
css='''.ach-item .ach-icon-wrap{ width:100%; height:100%; background:var(--paper2); border-radius:12px; padding:12%; box-sizing:border-box; display:flex; align-items:center; justify-content:center; }
.ach-item .ach-icon-wrap img{ width:100%; height:100%; object-fit:contain; background:none; padding:0; border-radius:0; }
.ach-item .ach-icon-locked{ opacity:.55; }
.ach-item .ach-icon-fallback-gray{ filter:grayscale(1); }
'''
s=s.replace(".titem .item-name{",css+".titem .item-name{",1)
open(p,'w',encoding='utf-8').write(s)
