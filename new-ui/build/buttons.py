p='hatopi-base-ui-prototype.html'
s=open(p,encoding='utf-8').read()
def rep(a,b,count=1):
    global s
    assert s.count(a)==count,(s.count(a),a[:70]); s=s.replace(a,b)
# icon functions (real js/icons.js: star/starOutline are the same stroke path; medal/medalOutline are master.png/beginner.png)
i=s.index("function starIcon(){")
j=s.index("\n",s.index("function medalIcon(){"))+1
s=s[:i]+'''// 本サイト js/icons.js と同じアイコン：★は線の星（ON/OFFで形は同じ・色だけ変わる）、認証は beginner.png（未認証）／master.png（認証マスター）の画像
function starIcon(on){ return '<svg class="icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4.2 14 9l5.2.5-4 3.4 1.2 5.1L12 15.6l-4.4 2.4 1.2-5.1-4-3.4L9.9 9Z"/></svg>'; }
function medalIcon(on, size){ var sz = size || 16; return '<img class="icon" src="'+CUR_IMG[on ? "master" : "beginner"]+'" width="'+sz+'" height="'+sz+'" style="width:'+sz+'px;height:'+sz+'px;" alt="">'; }
function checkSquareIcon(on){ return '<svg class="icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(on ? '<path d="m5 12.5 4.5 4.5L19 7"/>' : '<rect x="4" y="4" width="16" height="16" rx="3.2"/><path d="m8.2 12.3 2.6 2.6 5-5.4"/>')+'</svg>'; }
'''+s[j:]
rep("""aria-label="'+item.name+'をコンプ済みにする">'+starIcon()+'</button>'""","""aria-label="'+item.name+'をコンプ済みにする">'+starIcon(rec.comp)+'</button>'""")
rep("""aria-label="'+item.name+'を認証マスターにする">'+medalIcon()+'</button>'""","""aria-label="'+item.name+'を認証マスターにする">'+medalIcon(rec.auth)+'</button>'""")
rep("""aria-pressed="'+(!!rec.comp)+'">'+starIcon()+'<span>コンプ</span>""","""aria-pressed="'+(!!rec.comp)+'">'+starIcon(rec.comp)+'<span>コンプ</span>""")
rep("""aria-pressed="'+(!!rec.auth)+'">'+medalIcon()+'<span>認証マスター</span>""","""aria-pressed="'+(!!rec.auth)+'">'+medalIcon(rec.auth, 18)+'<span>認証マスター</span>""")
# toggleRecord: swap icons in place
rep("""    btn.setAttribute("aria-pressed", justSet);
    btn.classList.toggle("checked", justSet);
    var card = btn.closest(".card, .titem");""","""    btn.setAttribute("aria-pressed", justSet);
    btn.classList.toggle("checked", justSet);
    if(btn.classList.contains("auth-btn")) btn.innerHTML = medalIcon(justSet);
    else if(btn.classList.contains("check-btn")) btn.innerHTML = starIcon(justSet);
    else if(btn.classList.contains("rec-auth")) btn.innerHTML = medalIcon(justSet, 18)+'<span>認証マスター</span>';
    var card = btn.closest(".card, .titem");""")
# shop / order trend icons (real: check / checkSquare)
rep("""を購入済みにする">'+checkIcon()+'</button>""","""を購入済みにする">'+checkSquareIcon(on)+'</button>""")
rep("""aria-label="入手済みにする">'+checkIcon()+'</button>""","""aria-label="入手済みにする">'+checkSquareIcon(on)+'</button>""")
# CSS: no card frame color on check; real button look
rep(".titem.is-comp{ border-color:color-mix(in srgb, var(--acc) 55%, var(--card-b)); }\n","")
rep(".titem .check-btn, .titem .auth-btn{ position:absolute; width:24px; height:24px; border-radius:50%; border:1.5px solid var(--card-b); background:var(--paper); display:flex; align-items:center; justify-content:center; z-index:5; cursor:pointer; box-shadow:0 2px 6px rgba(40,30,10,.12); color:var(--ink2); }",
    ".titem .check-btn, .titem .auth-btn{ position:absolute; width:24px; height:24px; padding:0; border-radius:50%; border:1px solid var(--card-b); background:var(--paper); display:flex; align-items:center; justify-content:center; z-index:5; cursor:pointer; color:var(--ink); }\n.titem .check-btn{ box-shadow:0 2px 6px rgba(52,48,43,.1); }")
rep(".titem .check-btn svg, .titem .auth-btn svg{ width:12px; height:12px; }",".titem .check-btn .icon{ width:13px; height:13px; display:block; }\n.titem .auth-btn .icon{ width:16px; height:16px; display:block; object-fit:contain; }")
rep(".titem .check-btn.checked{ background:var(--acc); border-color:var(--acc); color:#fff; }",".titem .check-btn.checked{ background:var(--acc2); border-color:var(--acc2); color:#fdf9ef; }")
rep(".titem .auth-btn.checked{ background:var(--paper); border-color:var(--gold-fill); color:var(--gold-fill); }",".titem .auth-btn.checked{ background:var(--paper); border-color:var(--gold-fill); }")
rep(".titem.ot-owned{ opacity:.6; }",".titem.ot-owned{ opacity:.5; }")
rep(".rec svg{ width:16px; height:16px; filter:grayscale(1); opacity:.42; transition:filter .2s, opacity .2s; }",".rec svg, .rec img.icon{ width:16px; height:16px; filter:grayscale(1); opacity:.42; transition:filter .2s, opacity .2s; }\n.rec[aria-pressed=\"true\"] img.icon{ filter:none; opacity:1; }")
open(p,'w',encoding='utf-8').write(s)
