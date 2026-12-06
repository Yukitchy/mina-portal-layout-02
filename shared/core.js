// 5案共通の中身。data.js（tools/snap.py が本物から取った 2026-12-06 時点のスナップショット）を描く。
// 各案は配置だけを持ち、部品はここの P.* を並べ替えて使う。
const D=window.D;
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const F=n=>Number(n).toLocaleString('en-US');
const ev=(s,re)=>(String(s).match(re)||[])[1];
const T=[
 {k:'mail',n:'メール室',en:'MAIL ROOM',who:'番匠マキ',img:'maki',unit:'着手待ち'},
 {k:'rank',n:'順位表',en:'RANK BOARD',who:'早乙女リン',img:'rin',unit:'GO待ちの提案'},
 {k:'articles',n:'記事別人気',en:'ARTICLE POPULARITY',who:'早乙女リン',img:'rin',unit:'未実行の施策'}];
const tab=k=>T.find(t=>t.k==k);
const M=D.mail.items, A=D.articles, R=D.rank;
const C={mail:M.length,rank:R.pending.length,articles:A.pending.length};
const TOTAL=C.mail+C.rank+C.articles;
const hot=M.filter(m=>m.hot), stale=M.filter(m=>m.stale);
const sec1=M.filter(m=>m.sec==M[0].sec), sec2=M.filter(m=>m.sec!=M[0].sec);
const mailTop=hot[0]||M[0];
const ap=A.pending[0];
const ROOT=document.currentScript.src.replace(/shared\/core\.js.*$/,'');

const P={
 C,TOTAL,T,tab,
 /* 今日の1手 */
 moveData(k){
  if(k=='mail')return{lb:'今日の1手',kw:mailTop.t,en:false,st:[['区分',mailTop.hot?'要ログイン':'返信忘れ'],['残り',C.mail+'件']]};
  if(k=='rank')return{lb:'今日の1手',kw:'「'+R.move.kw+'」',en:true,st:[['順位',R.move.pos],['表示',R.move.impr]]};
  return ap?{lb:'今日の1手',kw:'「'+ap.query+'」',en:true,st:[['順位',ev(ap.evidence,/順位([\d.]+)/)],['表示',F(ap.impr)]]}
           :{lb:'今日の1手',kw:'施策なし',st:[]};
 },
 move(k,{who=true}={}){const m=P.moveData(k);
  return `<section class="card move"><div><div class="lb">${m.lb}</div><div class="kw ${m.en?'en':''}">${E(m.kw)}</div></div>
   <div class="mst">${m.st.map(([a,b])=>`${a} <b>${E(b)}</b>`).join('<br>')}</div>${who?P.who(k):''}</section>`},
 whoText(k){
  if(k=='mail')return `未返信${sec1.length}件・対応待ち${sec2.length}件。うち${hot.length}件はログインが要ります。先に「${mailTop.t.slice(0,22)}…」から。`;
  if(k=='rank')return `GO待ちの提案は${C.rank}件。着地待ち${R.waiting}件は判定待ちです。今日の1手は「${R.move.kw}」（${R.move.pos}位・${R.move.impr}表示）。`;
  return ap?`未実行の施策は${C.articles}件。「${ap.query}」はあと一歩で10位以内です（${ev(ap.evidence,/順位([\d.]+)/)}位・${F(ap.impr)}表示）。`:'未実行の施策はありません。';
 },
 who(k,text){const t=tab(k);
  return `<div class="who"><div class="ic"><span class="q">?</span><img src="${ROOT}img/${t.img}.webp" alt="${t.who}"></div><p><b>${t.who}</b>${E(text||P.whoText(k))}</p></div>`},
 /* 指標カード */
 kpiData(k){
  if(k=='mail')return[{lb:'未返信・下書き',v:sec1.length,red:1,s:'送信ボタンはユウキだけ'},{lb:'返信・対応待ち',v:sec2.length,s:'古い結果 '+stale.length+'件を含む'},{lb:'要ログイン',v:hot.length,s:'italki・Facebook'},{lb:'最終スイープ',v:D.mail.gen.slice(11,16),s:D.mail.gen.slice(0,10)}];
  if(k=='rank')return R.kpis.map((x,i)=>({lb:x.l,v:x.v,red:i==0,s:`前期 ${x.prev} ／ ${x.d}`}));
  return[{lb:'表示（28日）',v:F(A.impr),s:'1日あたり '+F(Math.round(A.impr/28))},{lb:'クリック（28日）',v:F(A.clk),red:1,s:'CTR '+(A.clk/A.impr*100).toFixed(2)+'%'},{lb:'未実行の施策',v:C.articles,s:ap?ap.type:'なし'},{lb:'記事数',v:A.count,s:'取得 '+A.fetched.slice(5,16).replace('T',' ')}];
 },
 kpi(x){return `<div class="card kpi"><div class="lb">${E(x.lb)}</div><div class="v ${x.red?'red':''}">${E(x.v)}</div><div class="s">${E(x.s)}</div></div>`},
 kpis(k){return `<div class="kpis">${P.kpiData(k).map(P.kpi).join('')}</div>`},
 /* 中身 */
 mailRow(m){const tg=m.tag?`<span class="tag ink">${m.tag}</span>`:m.hot?'<span class="tag red">要ログイン</span>':m.stale?'<span class="tag">古い結果</span>':m.s.startsWith('◎')?'<span class="tag ink">下書きあり</span>':'<span class="tag">対応</span>';
  return `<div class="row">${tg}<div class="main"><div class="ti">${E(m.t)}</div><div class="sub">${E(m.s)}</div></div><button class="mini" data-act>着手</button></div>`},
 mailCards(){return `<section class="card"><h2>未返信・下書き送信待ち <span class="cnt red">${sec1.length}</span><span class="note">送信ボタンはユウキだけが押す</span></h2>${sec1.map(P.mailRow).join('')}</section>
  <section class="card"><h2>返信・対応待ち <span class="cnt">${sec2.length}</span><span class="note">生成 ${E(D.mail.gen)}</span></h2>${sec2.map(P.mailRow).join('')}</section>`},
 goals(){return `<section class="card"><h2>採点<span class="note">期限つきの目標・毎朝の実測で埋まる</span></h2>${R.goals.map(g=>{const ok=g.v>=g.max;
  return `<div class="goal"><div class="gt"><span class="gl">${E(g.l)}</span><span class="gv">${F(g.v)}<small>/${g.max}</small></span></div><div class="bar"><i class="${ok?'red':''}" style="width:${Math.min(100,g.v/g.max*100)}%"></i></div>${ok?'<div class="sub">達成</div>':''}</div>`}).join('')}</section>`},
 cand(){return `<section class="card"><h2>次の候補<span class="note">ブランド以外・2〜20位で表示がある語</span></h2>${R.cand.map(c=>`<div class="row"><span class="rk">${c.pos}</span><div class="main ti">${E(c.kw)}</div><span class="rt">${F(c.impr)}表示 ・ ${c.clk}クリック</span></div>`).join('')}</section>`},
 rankEmpty(){return `<section class="card"><h2>GO待ちの提案 <span class="cnt">${C.rank}</span></h2><div class="empty"><b>GO待ちの提案は0件</b><p>着地待ち ${R.waiting}件・完了 ${R.done}件。新しい提案は明朝のルーチンで届きます。</p></div></section>`},
 rankCards(){return `${P.rankEmpty()}<div class="grid2">${P.goals()}${P.cand()}</div>`},
 pendingCard(){return `<section class="card"><h2>未実行の施策 <span class="cnt red">${C.articles}</span><span class="note">GOすると記事を直しに行く</span></h2>${A.pending.map(p=>`<div class="row"><span class="tag ink">${E(p.rule)}</span><div class="main"><div class="ti">${E(p.type)}「${E(p.query)}」</div><div class="sub">${E(p.evidence)} ／ ${E(p.todo)}</div></div><button class="mini" data-act>GO</button></div>`).join('')}</section>`},
 arts(n=8){return `<div class="arts">${A.top.slice(0,n).map((a,i)=>`<article class="card art"><div class="ph"><img loading="lazy" src="${E(a.thumb)}" alt=""><b class="${i<3?'red':''}">${i+1}</b></div><div class="ttl">${E(a.title)}</div><div class="st"><div><b class="red">${a.ipd}</b>表示/日</div><div><b>${F(a.impr)}</b>表示28日</div><div><b>${a.clk}</b>クリック</div></div></article>`).join('')}</div>`},
 artCards(n){return `${P.pendingCard()}<section><h2 class="h2x">人気記事 TOP${n||8}<span class="note">表示/日の多い順</span></h2>${P.arts(n)}</section>`},
 body(k){return k=='mail'?P.mailCards():k=='rank'?P.rankCards():P.artCards()},
 /* 横断リスト（案4など） */
 all(){return[...M.map(m=>({k:'mail',t:m.t,s:m.s,hot:m.hot,stale:m.stale})),...A.pending.map(p=>({k:'articles',tag:p.rule+' 施策',t:`${p.type}「${p.query}」`,s:p.evidence}))]},
 /* 全部GO */
 go(k,label){const n=k?C[k]:TOTAL;return `<button class="gobtn" data-go="${k||''}" ${n?'':'disabled'}>${label||'全部GO'}（${n}件）</button>`},
 tabs(cur){return `<div class="seg" role="tablist">${T.map(t=>`<button data-tab="${t.k}" aria-pressed="${t.k==cur}">${t.n}<span class="c ${C[t.k]?'':'z'}">${C[t.k]}</span></button>`).join('')}</div>`},
 header(title,en,extra=''){return `<header class="top"><div class="t"><h1>${title}</h1><span class="eyebrow">${en}</span></div><div class="meta">${extra||`2026-12-06 ／ メール ${D.mail.gen.slice(5)} ・ 順位表 ${R.updated.slice(5)} ・ 記事 ${A.fetched.slice(5,16).replace('T',' ')} 時点`}</div></header>`},
 /* 切替：[data-tab] を押すと render(k) を呼ぶ。#hash 保持 */
 mount(render,def='mail'){let cur=location.hash.slice(1);if(!(cur in C))cur=def;
  const draw=()=>{render(cur);document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab==cur))};
  document.addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b){cur=b.dataset.tab;history.replaceState(0,'','#'+cur);draw()}});
  draw()}
};
document.addEventListener('click',e=>{
 const g=e.target.closest('[data-go]');
 if(g){const k=g.dataset.go,n=k?C[k]:TOTAL;
  confirm(`${k?tab(k).n+'の'+tab(k).unit:'3画面の判断待ち'} ${n}件をまとめてGOしますか？\n\n※ 着手の指示まで。メール送信・公開・Schedule確定は含みません。\n（このページは見本なので実行はしません）`);return}
 if(e.target.closest('[data-act]'))alert('見本なので実行しません。本番では Claude がこの1件に着手します。');
});
