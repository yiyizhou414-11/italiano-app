(function(){
  "use strict";
  var C = window.COURSE;
  var app = document.getElementById("app");
  var searchBox = document.getElementById("search");

  /* ---------- 小工具 ---------- */
  function el(html){ var d=document.createElement("div"); d.innerHTML=html.trim(); return d.firstChild; }
  function esc(s){ return (s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
  // 解析 **加粗** 和 ``意语斜体``
  function md(s){
    return esc(s)
      .replace(/``([^`]+)``/g, '<span class="it">$1</span>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }
  function genClass(g){ return g==="m" ? "m" : (g==="f" ? "f" : ""); }
  function genLabel(g){ return g==="m" ? "阳 s.m" : (g==="f" ? "阴 s.f" : (g==="mf" ? "阴阳" : "")); }
  function escA(s){ return (s||"").replace(/&/g,"&amp;").replace(/"/g,"&quot;"); }

  // 朗读（意大利语发音，浏览器原生 TTS）
  var SPK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a9 9 0 0 1 0 12"/></svg>';
  function speak(t){
    if(!("speechSynthesis" in window) || !t) return;
    try{ var u=new SpeechSynthesisUtterance(t); u.lang="it-IT"; u.rate=0.9; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); }catch(e){}
  }
  function spk(text){ return '<button class="spk" data-say="'+escA(text)+'" aria-label="朗读" title="朗读发音">'+SPK_SVG+'</button>'; }

  /* ---------- 路由 / 标签 ---------- */
  var state = { tab:"units", unit:null, vocabTopic:"全部", verb:0, q:"" };
  var TABS = [["units","单元"],["vocab","单词"],["collo","搭配"],["flash","闪卡"],["verbs","时态对照"]];

  function renderTabs(){
    var nav = document.getElementById("tabs");
    nav.innerHTML = "";
    TABS.forEach(function(t){
      var b = el('<button class="tab'+(state.tab===t[0]?' active':'')+'">'+t[1]+'</button>');
      b.onclick = function(){ state.tab=t[0]; state.unit=null; render(); };
      nav.appendChild(b);
    });
  }

  /* ---------- 单元 ---------- */
  function renderUnitList(){
    var wrap = el('<div class="unit-grid"></div>');
    C.units.forEach(function(u){
      var c = el(
        '<div class="unit-card">'+
          '<div class="no">'+esc(u.no)+'</div>'+
          '<h3>'+esc(u.title)+'</h3>'+
          '<p>'+esc(u.subtitle||"")+'</p>'+
        '</div>');
      c.onclick = function(){ state.unit=u.id; window.scrollTo(0,0); render(); };
      wrap.appendChild(c);
    });
    app.appendChild(wrap);
  }

  function renderBlock(b){
    if(b.t==="h")  return '<h4>'+esc(b.text)+'</h4>';
    if(b.t==="p")  return '<p>'+md(b.text)+'</p>';
    if(b.t==="tip")return '<div class="tip">'+md(b.text)+'</div>';
    if(b.t==="ex") return '<div class="ex"><div class="ex-it">'+esc(b.it)+spk(b.it)+'</div><div class="ex-zh">'+esc(b.zh)+'</div></div>';
    if(b.t==="list"){
      return '<ul>'+b.items.map(function(i){return '<li>'+md(i)+'</li>';}).join("")+'</ul>';
    }
    if(b.t==="table"){
      var th = b.head.map(function(h){return '<th>'+md(h)+'</th>';}).join("");
      var tr = b.rows.map(function(r){
        return '<tr>'+r.map(function(c){return '<td>'+md(c)+'</td>';}).join("")+'</tr>';
      }).join("");
      return '<div class="tbl-wrap"><table class="t"><thead><tr>'+th+'</tr></thead><tbody>'+tr+'</tbody></table></div>';
    }
    return "";
  }

  function renderUnitDetail(u){
    var back = el('<button class="back">‹ 返回单元列表</button>');
    back.onclick = function(){ state.unit=null; render(); };
    app.appendChild(back);
    app.appendChild(el(
      '<div class="u-head"><div class="no" style="color:var(--accent);font-weight:600;font-size:12px">'+esc(u.no)+
      '</div><h2>'+esc(u.title)+'</h2><div class="sub">'+esc(u.subtitle||"")+'</div></div>'));
    u.blocks.forEach(function(b){ app.appendChild(el('<div class="block">'+renderBlock(b)+'</div>')); });

    // 关联单词
    var related = C.vocab.filter(function(v){ return (u.topics||[]).indexOf(v.topic)>=0; });
    if(related.length){
      app.appendChild(el('<h4 class="block" style="margin-top:28px">本单元相关单词 <span class="count" style="margin:0">'+related.length+' 个</span></h4>'));
      app.appendChild(vocabGrid(related));
      var go = el('<div style="text-align:center;margin-top:16px"><button class="tab">用这些词去闪卡练习 ›</button></div>');
      go.firstChild.onclick = function(){ state.tab="flash"; state.flashTopic=u.topics[0]; render(); };
      app.appendChild(go);
    }
  }

  /* ---------- 单词 ---------- */
  function vcard(v){
    var g = genClass(v.g);
    return '<div class="vcard '+g+'">'+
      '<div class="w '+g+'">'+esc(v.it)+(v.art?'<span class="art">'+esc(v.art)+'</span>':'')+spk(v.it)+'</div>'+
      '<div class="zh">'+esc(v.zh)+(v.g?'<span class="pill '+g+'">'+genLabel(v.g)+'</span>':'<span class="pill">'+esc(v.pos)+'</span>')+'</div>'+
      (v.note?'<div class="note">'+esc(v.note)+'</div>':'')+
      '</div>';
  }
  function vocabGrid(list){
    var w = el('<div class="vocab-grid"></div>');
    list.forEach(function(v){ w.appendChild(el(vcard(v))); });
    return w;
  }
  function topics(){
    var s = {}; C.vocab.forEach(function(v){ s[v.topic]=1; });
    return ["全部"].concat(Object.keys(s));
  }
  function renderVocab(){
    var bar = el('<div class="filterbar"><label>主题</label></div>');
    var sel = el('<select></select>');
    topics().forEach(function(t){
      var o=document.createElement("option"); o.value=t; o.textContent=t;
      if(t===state.vocabTopic) o.selected=true; sel.appendChild(o);
    });
    sel.onchange = function(){ state.vocabTopic=sel.value; render(); };
    bar.appendChild(sel);
    var list = C.vocab.filter(function(v){ return state.vocabTopic==="全部" || v.topic===state.vocabTopic; });
    bar.appendChild(el('<span class="count">'+list.length+' 个词</span>'));
    app.appendChild(bar);
    app.appendChild(vocabGrid(list));
  }

  /* ---------- 闪卡 (SM-2 间隔重复) ---------- */
  var SKEY = "italiano_srs_v1";
  function loadSrs(){ try{ return JSON.parse(localStorage.getItem(SKEY))||{}; }catch(e){ return {}; } }
  function saveSrs(s){ try{ localStorage.setItem(SKEY, JSON.stringify(s)); }catch(e){} }
  function cardId(v){ return v.it+"|"+v.zh; }
  function due(rec, now){ return !rec || !rec.next || rec.next<=now; }
  // grade: 0=不会, 1=模糊, 2=会了
  function schedule(rec, grade){
    var now = Date.now(), DAY=86400000;
    rec = rec || { ef:2.5, reps:0, interval:0 };
    if(grade===0){ rec.reps=0; rec.interval=0; rec.next=now+1*60000; } // 1 分钟后再来
    else {
      rec.ef = Math.max(1.3, rec.ef + (grade===2 ? 0.1 : -0.15));
      rec.reps += 1;
      if(rec.reps===1) rec.interval = (grade===2?1:0.5);
      else if(rec.reps===2) rec.interval = (grade===2?3:1);
      else rec.interval = Math.round(rec.interval*rec.ef);
      rec.next = now + rec.interval*DAY;
    }
    return rec;
  }
  var flash = { queue:[], idx:0, shown:false, done:0 };
  function buildQueue(){
    var srs = loadSrs(), now=Date.now();
    var pool = C.vocab.filter(function(v){
      return !state.flashTopic || state.flashTopic==="全部" || v.topic===state.flashTopic;
    });
    // 先到期的，再新词
    var dueList = pool.filter(function(v){ return due(srs[cardId(v)], now); });
    flash.queue = dueList.length ? dueList : pool.slice(); // 都不到期就整组复习
    flash.idx=0; flash.shown=false; flash.done=0;
  }
  function renderFlash(){
    // 主题选择
    var bar = el('<div class="filterbar"><label>练习主题</label></div>');
    var sel = el('<select></select>');
    topics().forEach(function(t){
      var o=document.createElement("option"); o.value=t; o.textContent=t;
      if((state.flashTopic||"全部")===t) o.selected=true; sel.appendChild(o);
    });
    sel.onchange = function(){ state.flashTopic=sel.value; buildQueue(); render(); };
    bar.appendChild(sel);
    var srs=loadSrs(), now=Date.now();
    var dueCount = C.vocab.filter(function(v){
      var ok = !state.flashTopic || state.flashTopic==="全部" || v.topic===state.flashTopic;
      return ok && due(srs[cardId(v)], now);
    }).length;
    bar.appendChild(el('<span class="count">待复习 '+dueCount+'</span>'));
    app.appendChild(bar);

    if(!flash.queue.length) buildQueue();
    var wrap = el('<div class="flash-wrap"></div>');
    app.appendChild(wrap);

    if(flash.idx>=flash.queue.length){
      wrap.appendChild(el('<div class="empty">这一组练完啦 🎉<br>本轮复习了 '+flash.done+' 个词。</div>'));
      var again = el('<div style="text-align:center"><button class="tab">再来一组</button></div>');
      again.firstChild.onclick=function(){ buildQueue(); render(); };
      wrap.appendChild(again);
      return;
    }

    var v = flash.queue[flash.idx];
    var g = genClass(v.g);
    var card = el(
      '<div class="flash">'+
        '<div class="big '+g+'">'+esc(v.it)+spk(v.it)+'</div>'+
        (flash.shown
          ? '<div class="ans">'+(v.art?'<span class="meta">'+esc(v.art)+(v.g?' · '+genLabel(v.g):'')+'</span><br>':'')+esc(v.zh)+
            (v.note?'<span class="note">'+esc(v.note)+'</span>':'')+'</div>'
          : '<div class="hint">点一下看答案</div>')+
      '</div>');
    card.onclick = function(){ if(!flash.shown){ flash.shown=true; render(); } };
    wrap.appendChild(card);

    if(flash.shown){
      var grades = el('<div class="grades">'+
        '<button class="g-no">不会</button>'+
        '<button>模糊</button>'+
        '<button class="g-ok">会了</button>'+
      '</div>');
      var gb = grades.querySelectorAll("button");
      [0,1,2].forEach(function(grade,k){
        gb[k].onclick = function(){
          var srs=loadSrs(); srs[cardId(v)] = schedule(srs[cardId(v)], grade); saveSrs(srs);
          flash.done++; flash.idx++; flash.shown=false; render();
        };
      });
      wrap.appendChild(grades);
    }
    wrap.appendChild(el('<div class="flash-foot">'+(flash.idx+1)+' / '+flash.queue.length+'　·　间隔重复，越熟的词出现越少</div>'));
  }

  /* ---------- 时态对照 ---------- */
  function renderVerbs(){
    var v = C.verbs[state.verb];
    var head = el('<div class="verb-head"><label>动词</label></div>');
    var sel = el('<select></select>');
    C.verbs.forEach(function(vb,i){
      var o=document.createElement("option"); o.value=i; o.textContent=vb.it+"  "+vb.zh;
      if(i===state.verb) o.selected=true; sel.appendChild(o);
    });
    sel.onchange = function(){ state.verb=+sel.value; render(); };
    head.appendChild(sel);
    head.appendChild(el('<span class="verb-zh">'+esc(v.zh)+'</span>'));
    head.appendChild(el(spk(v.it)));
    head.appendChild(el('<span class="verb-type">'+esc(v.type)+'</span>'));
    app.appendChild(head);

    // 动词详情：助动词 + 例句
    var detail = '<div class="vd-row"><b>助动词</b><span class="it">'+esc(v.aux||"—")+'</span></div>';
    if(v.ex) detail += '<div class="vd-row"><b>例句</b><span><span class="it">'+esc(v.ex.it)+'</span>'+spk(v.ex.it)+'<br><span style="font-size:13px">'+esc(v.ex.zh)+'</span></span></div>';
    app.appendChild(el('<div class="verb-detail">'+detail+'</div>'));

    var th = '<th>人称</th>'+C.tenseOrder.map(function(t){return '<th>'+t[1]+'</th>';}).join("");
    var rows = C.persons.map(function(p,r){
      return '<tr><td style="color:var(--faint)">'+esc(p)+'</td>'+
        C.tenseOrder.map(function(t){ return '<td class="it" style="font-style:italic">'+esc(v[t[0]][r])+'</td>'; }).join("")+
      '</tr>';
    }).join("");
    app.appendChild(el('<div class="tbl-wrap"><table class="t"><thead><tr>'+th+'</tr></thead><tbody>'+rows+'</tbody></table></div>'));
    app.appendChild(el('<p style="color:var(--muted);font-size:13px;margin-top:14px">同一个动词横着读：四个时态一眼对比。<span class="it">Maria studia / ha studiato / studiava / studierà l\'italiano.</span></p>'));
  }

  /* ---------- 搭配 collocations ---------- */
  function renderCollo(){
    app.appendChild(el('<p style="color:var(--muted);margin:0 0 14px">名词、动词跟前置词怎么搭配用 —— 按 andare / essere / in+状态 等分组。点 🔊 听发音。</p>'));
    var wrap = el('<div class="collo-groups"></div>');
    C.collocations.forEach(function(grp){
      var rows = grp.items.map(function(it){
        return '<div class="row"><span class="ci">'+esc(it.it)+'</span>'+spk(it.it)+'<span class="cz">'+esc(it.zh)+'</span></div>';
      }).join("");
      wrap.appendChild(el('<div class="collo"><h4>'+esc(grp.head)+'</h4>'+
        (grp.note?'<div class="gnote">'+esc(grp.note)+'</div>':'')+rows+'</div>'));
    });
    app.appendChild(wrap);
  }

  /* ---------- 搜索 ---------- */
  function renderSearch(q){
    q = q.toLowerCase();
    var vres = C.vocab.filter(function(v){
      return v.it.toLowerCase().indexOf(q)>=0 || v.zh.indexOf(q)>=0 || (v.note||"").indexOf(q)>=0;
    });
    var ures = C.units.filter(function(u){
      return u.title.indexOf(q)>=0 || (u.subtitle||"").indexOf(q)>=0;
    });
    app.appendChild(el('<p style="color:var(--muted)">“'+esc(q)+'”：单词 '+vres.length+' · 单元 '+ures.length+'</p>'));
    if(ures.length){
      app.appendChild(el('<h4 class="block">单元</h4>'));
      ures.forEach(function(u){
        var c = el('<div class="unit-card" style="margin-bottom:8px"><div class="no">'+esc(u.no)+'</div><h3>'+esc(u.title)+'</h3></div>');
        c.onclick=function(){ searchBox.value=""; state.q=""; state.tab="units"; state.unit=u.id; render(); };
        app.appendChild(c);
      });
    }
    if(vres.length){
      app.appendChild(el('<h4 class="block">单词</h4>'));
      app.appendChild(vocabGrid(vres));
    }
    if(!vres.length && !ures.length) app.appendChild(el('<div class="empty">没找到。换个词试试？</div>'));
  }

  /* ---------- 主渲染 ---------- */
  function render(){
    renderTabs();
    app.innerHTML = "";
    if(state.q){ renderSearch(state.q); return; }
    if(state.tab==="units"){
      if(state.unit){ renderUnitDetail(C.units.filter(function(u){return u.id===state.unit;})[0]); }
      else renderUnitList();
    } else if(state.tab==="vocab"){ renderVocab(); }
    else if(state.tab==="collo"){ renderCollo(); }
    else if(state.tab==="flash"){ renderFlash(); }
    else if(state.tab==="verbs"){ renderVerbs(); }
  }

  searchBox.addEventListener("input", function(){
    state.q = searchBox.value.trim();
    render();
  });

  // 朗读按钮（捕获阶段拦截，避免触发卡片翻面）
  app.addEventListener("click", function(e){
    var t = e.target;
    var b = t.closest ? t.closest(".spk") : null;
    if(b){ e.stopPropagation(); e.preventDefault(); speak(b.getAttribute("data-say")); }
  }, true);

  render();
})();
