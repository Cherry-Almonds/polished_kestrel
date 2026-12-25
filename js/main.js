import { QUESTIONS,THEMES,pool,localize,themeLabel,dialogueFor,searchQuestions,sanitizeState,escapeHtml as esc } from "./engine.js";
const $=s=>document.querySelector(s);
const STR={
 en:{tag:"Answer with Scripture, a clear mind, and a gentle heart.",swipe:"Questions",dialogue:"Dialogue",search:"Index",all:"All",bookmark:"★",hide:"Hide",previous:"‹ Previous",next:"Next ›",say:"Say it like this",context:"Why this answer works",follow:"Answer follow-up",scripture:"Scripture",done:"All questions done",doneText:"You finished every card in this theme.",goDialogue:"Go to Dialogue",startOver:"Start over",empty:"No questions here.",emptyBookmark:"No bookmarks yet. Tap ☆ on a question.",unhideHint:"Unhide questions in Settings.",searchPh:"Search Index: questions, arguments, verses…",opponent:"Opponent",apologist:"Apologist",replay:"Replay",nextDialogue:"Next dialogue",settings:"Settings",language:"Language",text:"Text size",theme:"Color",spacing:"Line spacing",animation:"Dialogue animation",on:"On",off:"Off",hidden:"Hidden questions",noHidden:"No questions are hidden.",unhide:"Unhide",resetHidden:"Reset hidden",resetBookmarks:"Reset bookmarks",confirm:"Tap again to confirm",normal:"Normal",large:"Large",extra:"Extra large",warm:"Warm Paper",ocean:"Ocean",forest:"Forest",sunset:"Sunset",royal:"Royal",contrast:"High Contrast",dark:"Dark",compact:"Compact",relaxed:"Relaxed",noResults:"No matches. Try fewer words.",update:"Update available",refresh:"Refresh"},
 ko:{tag:"성경으로, 분명한 마음과 온유한 마음으로 대답하십시오.",swipe:"질문",dialogue:"대화",search:"목차",all:"전체",bookmark:"★",hide:"숨기기",previous:"‹ 이전",next:"다음 ›",say:"이렇게 말하십시오",context:"왜 이 답이 맞습니까",follow:"후속 질문에 답하기",scripture:"성경",done:"모든 질문 완료",doneText:"이 주제의 모든 카드를 마쳤습니다.",goDialogue:"대화로 가기",startOver:"처음부터",empty:"여기에 질문이 없습니다.",emptyBookmark:"북마크가 아직 없습니다. 질문에서 ☆를 누르십시오.",unhideHint:"설정에서 질문을 다시 보이십시오.",searchPh:"목차 검색: 질문, 논증, 성경 구절…",opponent:"상대방",apologist:"변증자",replay:"다시 보기",nextDialogue:"다음 대화",settings:"설정",language:"언어",text:"글자 크기",theme:"색상",spacing:"줄 간격",animation:"대화 애니메이션",on:"켜기",off:"끄기",hidden:"숨긴 질문",noHidden:"숨긴 질문이 없습니다.",unhide:"다시 보이기",resetHidden:"숨긴 질문 초기화",resetBookmarks:"북마크 초기화",confirm:"확인하려면 다시 누르십시오",normal:"보통",large:"크게",extra:"아주 크게",warm:"따뜻한 종이",ocean:"바다",forest:"숲",sunset:"노을",royal:"왕실",contrast:"고대비",dark:"어둡게",compact:"좁게",relaxed:"넓게",noResults:"결과가 없습니다. 단어를 줄여 보십시오.",update:"업데이트가 있습니다",refresh:"새로고침"}
};
let state; try{state=sanitizeState(JSON.parse(localStorage.getItem("polished-kestrel-v1")||"{}"));}catch{state=sanitizeState({});}
let tab="swipe", finished=false, dialogueStep=0, dialogueTimer=null, searchTerm="", confirmReset="", dialogueStarted=false, lastFocus=null;
const t=()=>STR[state.lang];
function save(){try{localStorage.setItem("polished-kestrel-v1",JSON.stringify(state));}catch{}}
function applyRead(){document.documentElement.lang=state.lang;document.documentElement.dataset.textSize=state.read.size;document.documentElement.dataset.readTheme=state.read.theme;document.documentElement.dataset.spacing=state.read.spacing;}
function currentPool(){return pool(state.filter,state.bookmarks,state.hidden);}
function currentQuestion(){const p=currentPool();return p.find(q=>q.id===state.questionId)||p[0]||null;}
function filtersHtml(){const items=["All",...THEMES,"Bookmark"];return `<div class="filters">${items.map(f=>{const count=pool(f,state.bookmarks,state.hidden).length;const label=f==="All"?t().all:f==="Bookmark"?t().bookmark:themeLabel(f,state.lang);return `<button data-filter="${esc(f)}" class="${state.filter===f?"active":""}">${esc(label)} <span>${count}</span></button>`;}).join("")}</div>`;}
function cardHtml(q){const l=localize(q,state.lang);const cards=[
 `<section class="card say"><h3>${t().say}</h3><p class="lead">${esc(l.sayIt)}</p></section>`,
 `<section class="card context"><h3>${t().context}</h3><ul>${l.context.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></section>`,
 `<section class="card follow"><h3>${t().follow}</h3><p class="critique">“${esc(l.followupCritique)}”</p><p>${esc(l.followupAnswer)}</p></section>`,
 `<section class="card scripture"><h3>${t().scripture}</h3>${l.verses.map(v=>`<p><strong>${esc(v.ref)}</strong><br>${esc(v.phrase)}</p>`).join("")}</section>`];
 return cards[state.card];}
function renderSwipe(){
 const p=currentPool(),q=currentQuestion();
 if(finished)return `<div class="done"><h2>${t().done}</h2><p>${t().doneText}</p><button class="primary" id="goDialogue">${t().goDialogue}</button><button id="startOver">${t().startOver}</button></div>`;
 if(!q)return `${filtersHtml()}<div class="done"><h2>${state.filter==="Bookmark"?t().emptyBookmark:t().empty}</h2><p>${t().unhideHint}</p></div>`;
 const l=localize(q,state.lang),idx=p.indexOf(q);
 return `${filtersHtml()}
 <section class="pinned"><div class="pinnedMeta"><span>${esc(state.filter==="All"?t().all:state.filter==="Bookmark"?t().bookmark:themeLabel(state.filter,state.lang))} ${idx+1}/${p.length}</span><span><button id="star" aria-label="Bookmark">${state.bookmarks[q.id]?"★":"☆"}</button><button id="hide">${t().hide}</button></span></div><h2>${esc(l.question)}</h2></section>
 <div id="swipeArea">${cardHtml(q)}</div>
 <div class="dots">${[0,1,2,3].map(i=>`<button data-card="${i}" class="${state.card===i?"active":""}" aria-label="Card ${i+1}"></button>`).join("")}</div>
 <div class="actions"><button id="prevQ">${t().previous}</button><button class="primary" id="nextQ">${t().next}</button></div>`;
}
function stopDialogue(){if(dialogueTimer)clearTimeout(dialogueTimer);dialogueTimer=null;}
function startDialogue(force=false){stopDialogue();if(force||!dialogueStarted){dialogueStep=state.dialogueAnimation&&!matchMedia("(prefers-reduced-motion: reduce)").matches?0:8;dialogueStarted=true;}render();}
function renderDialogue(){
 const q=currentQuestion(); if(!q)return `${filtersHtml()}<div class="done"><h2>${state.filter==="Bookmark"?t().emptyBookmark:t().empty}</h2></div>`;
 const d=dialogueFor(q.id,state.lang);const bubbles=d.messages.map((m,i)=>({who:i%2?t().apologist:t().opponent,text:m,cls:i%2?"right":"left"}));
 const l=localize(q,state.lang);bubbles.push({who:t().context,text:d.why,cls:"whyCenter"});bubbles.push({who:t().scripture,text:`${d.scripture.ref} — ${d.scripture.phrase}`,cls:"scriptureCenter"});
 const shown=bubbles.slice(0,dialogueStep);const typing=dialogueStep<8?`<div class="chatRow ${bubbles[dialogueStep].cls}"><div class="typing"><span></span><span></span><span></span></div></div>`:"";
 return `${filtersHtml()}<section class="chat"><h2>${esc(d.title)}</h2>${shown.map((b,i)=>`<div class="chatRow ${b.cls} ${i===shown.length-1?"new":""}"><div class="bubble"><small>${esc(b.who)}</small><p>${esc(b.text)}</p></div></div>`).join("")}${typing}</section>
 <div class="actions"><button id="replay">${t().replay}</button><button class="primary" id="nextDialogue">${t().nextDialogue}</button></div>`;
}
function renderSearch(){
 const results=searchQuestions(searchTerm,state.lang);
 return `<input id="searchInput" type="search" placeholder="${t().searchPh}" value="${esc(searchTerm)}" autocomplete="off">
 <div class="results">${results.length?results.map(q=>{const l=localize(q,state.lang);return `<button class="result" data-open="${q.id}"><small>${esc(themeLabel(q.theme,state.lang))} ${state.bookmarks[q.id]?"★":""} ${state.hidden[q.id]?"· "+t().hide:""}</small><strong>${esc(l.question)}</strong><span>${esc(l.sayIt)}</span></button>`;}).join(""):`<p class="empty">${t().noResults}</p>`}</div>`;
}
function render(){
 applyRead();$("#tagline").textContent=t().tag;
 $("#tabs").innerHTML=[["swipe",t().swipe],["dialogue",t().dialogue],["search",t().search]].map(([id,label])=>`<button data-tab="${id}" class="${tab===id?"active":""}">${label}</button>`).join("");
 $("#app").innerHTML=tab==="swipe"?renderSwipe():tab==="dialogue"?renderDialogue():renderSearch();
 bind();
 if(tab==="dialogue"&&dialogueStep<8&&state.dialogueAnimation&&!$("#overlay").innerHTML){stopDialogue();dialogueTimer=setTimeout(()=>{dialogueStep++;render();},dialogueStep===0?900:2400);}
}
function moveCard(dir){
 const p=currentPool(),q=currentQuestion();if(!q)return;let idx=p.indexOf(q),card=state.card+dir;
 if(card>3){idx++;card=0;if(idx>=p.length){finished=true;save();render();return;}}
 if(card<0){idx--;card=3;if(idx<0){idx=0;card=0;}}
 state.questionId=p[idx].id;state.card=card;save();render();
}
function moveQuestion(dir){const p=currentPool(),q=currentQuestion();if(!q)return;let idx=p.indexOf(q)+dir;if(idx>=p.length){finished=true;render();return;}idx=Math.max(0,idx);state.questionId=p[idx].id;state.card=0;finished=false;save();render();}
function bind(){
 document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{tab=b.dataset.tab;if(tab==="dialogue")startDialogue();else{stopDialogue();render();}});
 document.querySelectorAll("[data-filter]").forEach(b=>b.onclick=()=>{state.filter=b.dataset.filter;finished=false;const p=currentPool();if(p[0])state.questionId=p[0].id;state.card=0;save();if(tab==="dialogue")startDialogue(true);else render();});
 document.querySelectorAll("[data-card]").forEach(b=>b.onclick=()=>{state.card=+b.dataset.card;save();render();});
 const q=currentQuestion();
 if($("#star"))$("#star").onclick=()=>{state.bookmarks[q.id]=!state.bookmarks[q.id];if(!state.bookmarks[q.id])delete state.bookmarks[q.id];save();render();};
 if($("#hide"))$("#hide").onclick=()=>{state.hidden[q.id]=true;const p=currentPool();if(p[0])state.questionId=p[0].id;state.card=0;save();render();};
 if($("#prevQ"))$("#prevQ").onclick=()=>moveQuestion(-1);
 if($("#nextQ"))$("#nextQ").onclick=()=>moveQuestion(1);
 if($("#goDialogue"))$("#goDialogue").onclick=()=>{tab="dialogue";finished=false;const p=currentPool();if(p[0])state.questionId=p[0].id;startDialogue(true);};
 if($("#startOver"))$("#startOver").onclick=()=>{finished=false;const p=currentPool();if(p[0])state.questionId=p[0].id;state.card=0;save();render();};
 if($("#replay"))$("#replay").onclick=()=>startDialogue(true);
 if($("#nextDialogue"))$("#nextDialogue").onclick=()=>{const p=currentPool(),q=currentQuestion();if(!p.length)return;const idx=p.indexOf(q);state.questionId=p[(idx+1)%p.length].id;state.card=0;finished=false;save();startDialogue(true);};
 const input=$("#searchInput");if(input){input.oninput=()=>{searchTerm=input.value;const pos=input.selectionStart;render();const n=$("#searchInput");n.focus();n.setSelectionRange(pos,pos);};}
 document.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>{state.questionId=b.dataset.open;delete state.hidden[b.dataset.open];state.filter="All";state.card=0;finished=false;tab="swipe";save();render();});
 const area=$("#swipeArea");let startX=null,startY=null,dragged=false;
 if(area){area.title="Click to continue";
  area.addEventListener("pointerdown",e=>{startX=e.clientX;startY=e.clientY;dragged=false;});
  area.addEventListener("pointermove",e=>{if(startX!==null&&(Math.abs(e.clientX-startX)>12||Math.abs(e.clientY-startY)>12))dragged=true;});
  area.addEventListener("pointerup",e=>{if(startX===null)return;const dx=e.clientX-startX,dy=e.clientY-startY;startX=null;startY=null;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy))moveCard(dx<0?1:-1);else if(!dragged&&!String(getSelection()).trim())moveCard(1);});
  area.addEventListener("pointercancel",()=>startX=null);}
}
function optionGroup(label,key,options){return `<div class="setting"><span>${label}</span><div>${options.map(([v,l])=>`<button data-setting="${key}" data-value="${v}" class="${(key==="lang"?state.lang:key==="animation"?String(state.dialogueAnimation):state.read[key])===v?"active":""}">${l}</button>`).join("")}</div></div>`;}
function renderSettings(){
 if(!$("#overlay").innerHTML)lastFocus=document.activeElement;
 const hidden=QUESTIONS.filter(q=>state.hidden[q.id]);
 $("#overlay").innerHTML=`<div class="backdrop" id="backdrop"><section class="settings" role="dialog" aria-modal="true"><div class="settingsHead"><h2>${t().settings}</h2><button id="closeSettings">×</button></div><div class="settingsBody">
 ${optionGroup(t().language,"lang",[["en","English"],["ko","한국어"]])}
 ${optionGroup(t().text,"size",[["normal",t().normal],["large",t().large],["extra-large",t().extra]])}
 ${optionGroup(t().theme,"theme",[["warm",t().warm],["ocean",t().ocean],["forest",t().forest],["sunset",t().sunset],["royal",t().royal],["high-contrast",t().contrast],["dark",t().dark]])}
 ${optionGroup(t().spacing,"spacing",[["compact",t().compact],["normal",t().normal],["relaxed",t().relaxed]])}
 ${optionGroup(t().animation,"animation",[["true",t().on],["false",t().off]])}
 <h3>${t().hidden}</h3>${hidden.length?hidden.map(q=>`<div class="hiddenRow"><span>${esc(localize(q,state.lang).question)}</span><button data-unhide="${q.id}">${t().unhide}</button></div>`).join(""):`<p>${t().noHidden}</p>`}
 <div class="actions"><button data-reset="hidden">${confirmReset==="hidden"?t().confirm:t().resetHidden}</button><button data-reset="bookmarks">${confirmReset==="bookmarks"?t().confirm:t().resetBookmarks}</button></div>
 </div></section></div>`;
 $("#closeSettings").onclick=closeSettings;$("#backdrop").onclick=e=>{if(e.target.id==="backdrop")closeSettings();};
 document.querySelectorAll("[data-setting]").forEach(b=>b.onclick=()=>{const k=b.dataset.setting,v=b.dataset.value;
   if(k==="lang")state.lang=v;else if(k==="animation"){state.dialogueAnimation=v==="true";if(!state.dialogueAnimation){stopDialogue();dialogueStep=8;}}else state.read[k]=v;save();render();renderSettings();});
 document.querySelectorAll("[data-unhide]").forEach(b=>b.onclick=()=>{delete state.hidden[b.dataset.unhide];save();render();renderSettings();});
 $("#closeSettings").focus();document.querySelectorAll("[data-reset]").forEach(b=>b.onclick=()=>{const k=b.dataset.reset;if(confirmReset!==k){confirmReset=k;renderSettings();return;}state[k]={};confirmReset="";save();render();renderSettings();});
}
function closeSettings(){$("#overlay").innerHTML="";confirmReset="";if(lastFocus)lastFocus.focus();render();}
$("#settingsBtn").onclick=renderSettings;
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"&&$("#overlay").innerHTML){closeSettings();return;}
 if(e.key==="Tab"&&$("#overlay").innerHTML){const f=[...document.querySelectorAll("#overlay button")];if(!f.length)return;const i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus();return;}
 if($("#overlay").innerHTML||/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||""))return;
 if(tab==="swipe"&&e.key==="ArrowLeft")moveCard(-1);
 if(tab==="swipe"&&e.key==="ArrowRight")moveCard(1);
});
if("serviceWorker" in navigator){
 let refreshing=false;
 navigator.serviceWorker.addEventListener("controllerchange",()=>{if(refreshing)return;refreshing=true;location.reload();});
 navigator.serviceWorker.register("service-worker.js",{updateViaCache:"none"}).then(reg=>{
  const check=()=>reg.update().catch(()=>{});
  check();
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")check();});
  const showUpdate=worker=>{
   if(!worker||!navigator.serviceWorker.controller)return;
   const bar=document.createElement("div");bar.className="updateBar";
   bar.innerHTML=`<span>${t().update}</span><button id="refreshUpdate">${t().refresh}</button>`;
   document.body.appendChild(bar);
   bar.querySelector("button").onclick=()=>worker.postMessage({type:"SKIP_WAITING"});
  };
  if(reg.waiting)showUpdate(reg.waiting);
  reg.addEventListener("updatefound",()=>{
   const worker=reg.installing;
   worker?.addEventListener("statechange",()=>{if(worker.state==="installed")showUpdate(worker);});
  });
 }).catch(()=>{});
}
render();
