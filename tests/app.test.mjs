import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { QUESTIONS,THEMES,pool,localize,dialogueFor,searchQuestions,sanitizeState } from "../js/engine.js";
import { DIALOGUES,DIALOGUES_KO } from "../js/dialogues.js";
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("36 questions, themes, swipe cards data",()=>{
 assert.equal(QUESTIONS.length,36); assert.equal(THEMES.length,6);
 for(const q of QUESTIONS){assert.ok(q.question&&q.sayIt&&q.context.length===3&&q.followupCritique&&q.followupAnswer&&q.verses.length===2,q.id);
  const ko=localize(q,"ko"); assert.ok(ko.question&&ko.sayIt&&ko.context.length===3&&ko.verses.every(v=>/[가-힣]/.test(v.phrase)),q.id);}
});
test("dialogue all questions 7 bubbles EN KO",()=>{
 assert.equal(DIALOGUES.length,36); assert.equal(Object.keys(DIALOGUES_KO).length,36);
 for(const q of QUESTIONS){const d=dialogueFor(q.id),ko=dialogueFor(q.id,"ko");
  assert.equal(d.messages.length,6,q.id); assert.ok(d.scripture.ref&&d.scripture.phrase);
  assert.equal(ko.messages.length,6,q.id); assert.ok(/[가-힣]/.test(ko.title+ko.messages.join("")+ko.phrase),q.id);}
});
test("pool bookmark hidden search state",()=>{
 assert.equal(pool("All").length,36); assert.equal(pool("Bookmark",{evil:true}).length,1);
 assert.equal(pool("All",{},{evil:true}).length,35);
 assert.ok(searchQuestions("evidence").some(q=>q.id==="evidence"));
 assert.ok(searchQuestions("증거","ko").some(q=>q.id==="evidence"));
 assert.equal(sanitizeState({lang:"ko",questionId:"bad"}).lang,"ko");
});
test("ui swipe dialogue search settings no guideline popup",()=>{
 const html=read("index.html"),main=read("js/main.js"),css=read("styles.css"),manifest=read("manifest.webmanifest");
 assert.match(html,/v0\.2\.1/); assert.match(main,/pointerup/); assert.match(main,/Go to Dialogue|goDialogue/);
 assert.match(main,/data-filter/); assert.match(main,/renderSearch/); assert.match(main,/renderSettings/);
 assert.doesNotMatch(main,/purpose|Guideline popup|daily/i);
 assert.match(css,/safe-area-inset-bottom/); assert.match(css,/orientation:landscape/);
 assert.match(manifest,/"orientation": "any"/);
});

test("v0.1.1 desktop click drag, color themes, dark dialogue contrast",()=>{
 const main=read("js/main.js"),css=read("styles.css"),engine=read("js/engine.js");
 assert.match(main,/pointerdown/); assert.match(main,/moveCard\(1\)/);
 for(const theme of ["ocean","forest","sunset","royal"]){assert.match(css,new RegExp("data-read-theme="+theme));assert.match(engine,new RegExp(theme));}
 assert.match(css,/data-read-theme=dark\] \.bubble\{background:#44403c;color:#fff7ed/);
 assert.match(css,/data-read-theme=dark\] \.right \.bubble\{background:#065f46;color:#ecfdf5/);
 assert.match(css,/data-read-theme=high-contrast\] \.bubble/);
});

test("v0.1.2 scripture centered, dialogue wraps, filters visible",()=>{
 const main=read("js/main.js"),css=read("styles.css");
 assert.match(main,/scriptureCenter/); assert.doesNotMatch(main,/scriptureBubble/);
 assert.match(main,/\(idx\+1\)%p\.length/);
 assert.match(css,/\.filters\{flex-wrap:wrap;overflow:visible\}/);
 assert.match(css,/\.chatRow\.scriptureCenter\{justify-content:center/);
});

test("v0.1.3 Questions Index fuzzy synonyms Korean limited",()=>{
 const main=read("js/main.js"),css=read("styles.css");
 assert.match(main,/swipe:"Questions"/); assert.match(main,/search:"Index"/);
 assert.match(css,/\.card\{min-height:0;max-height:none;overflow:visible\}/);
 assert.ok(searchQuestions("evidense").some(q=>q.id==="evidence"));
 assert.ok(searchQuestions("proof of creator").length<=12);
 assert.ok(searchQuestions("증명").some(q=>q.id==="evidence"));
 assert.ok(searchQuestions("하나님").length<=12);
 assert.equal(searchQuestions("zzzzqqqq").length,0);
});

test("v0.1.4 copy text, evil clarity",()=>{
 const main=read("js/main.js"),css=read("styles.css"),content=read("js/content.js");
 assert.match(css,/user-select:text/); assert.match(main,/getSelection/);
 assert.doesNotMatch(content,/Evil is real because God is holy/);
 assert.match(content,/Suffering is real, and it does not mean God is absent/);
});

test("v0.1.5 plain why sin",()=>{
 const main=read("js/main.js"),content=read("js/content.js"),ko=read("js/content-ko.js");
 assert.match(main,/Why this answer works/); assert.match(main,/whyCenter/); assert.match(main,/dialogueStep<8/);
 assert.match(content,/perfect motivation, intention, words, action, and results, all the time/);
 assert.match(content,/not doing what God requires/);
 assert.match(ko,/완전한 동기, 의도, 말, 행동, 결과/);
 assert.doesNotMatch(content,/Evil is real because God is holy|cannot ground true|flattening either/);
});

test("v0.1.6 dialogue why distinct simple",async()=>{
 const {DIALOGUE_WHY,DIALOGUE_WHY_KO}=await import("../js/dialogue-why.js");
 const {QUESTIONS}=await import("../js/engine.js");
 assert.equal(Object.keys(DIALOGUE_WHY).length,36);
 assert.equal(Object.keys(DIALOGUE_WHY_KO).length,36);
 for(const q of QUESTIONS){assert.ok(DIALOGUE_WHY[q.id]);assert.notEqual(DIALOGUE_WHY[q.id],q.context.join(" "));assert.ok(DIALOGUE_WHY[q.id].split(" ").length<=34);}
 const main=read("js/main.js"); assert.match(main,/text:d\.why/); assert.doesNotMatch(main,/l\.context\.join/);
});

test("v0.1.7 dialogue why wrap context",async()=>{
 const {DIALOGUE_WHY,DIALOGUE_WHY_KO}=await import("../js/dialogue-why.js");
 for(const v of Object.values(DIALOGUE_WHY)) assert.ok((v.match(/\./g)||[]).length>=2);
 for(const v of Object.values(DIALOGUE_WHY_KO)) assert.ok(v.length>35);
});

test("v0.1.8 why synthesis scripture theme",async()=>{
 const {DIALOGUE_WHY}=await import("../js/dialogue-why.js");
 assert.match(DIALOGUE_WHY.evil,/Suffering is real.*Jesus entered suffering/);
 for(const v of Object.values(DIALOGUE_WHY)) assert.doesNotMatch(v,/^This /);
 const css=read("styles.css");
 for(const theme of ["warm","ocean","forest","sunset","royal","dark","contrast"]) assert.match(css,new RegExp(`data-read-theme="${theme}"[^}]*scriptureCenter`));
});

test("v0.1.9 display name",()=>{
 assert.match(read("index.html"),/<title>Apologetic Dialogue<\/title>/);
 assert.match(read("index.html"),/<h1>Apologetic Dialogue<\/h1>/);
 assert.match(read("manifest.webmanifest"),/"name": "Apologetic Dialogue"/);
 assert.match(read("package.json"),/"name": "polished_kestrel"/);
});

test("v0.2.0 audit fix",()=>{
 const main=read("js/main.js");
 assert.match(main,/dialogueStarted/); assert.match(main,/startDialogue\(true\)/);
 assert.match(main,/emptyBookmark/); assert.match(main,/lastFocus/);
 assert.match(main,/INPUT\|TEXTAREA\|SELECT/);
 assert.match(read("index.html"),/v0\.2\.1/);
});

test("v0.2.1 update refresh",()=>{
 const main=read("js/main.js"),sw=read("service-worker.js");
 assert.match(main,/updateViaCache:"none"/); assert.match(main,/reg\.update/);
 assert.match(main,/visibilitychange/); assert.match(main,/Update available|updateBar/);
 assert.match(main,/controllerchange/); assert.match(sw,/SKIP_WAITING/);
});
