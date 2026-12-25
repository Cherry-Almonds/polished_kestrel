import { CONTENT } from "./content.js";
import { KO } from "./content-ko.js";
import { DIALOGUES, DIALOGUES_KO } from "./dialogues.js";
import { DIALOGUE_WHY, DIALOGUE_WHY_KO } from "./dialogue-why.js";
export { DIALOGUES };
export const THEMES = CONTENT.themes;
export const QUESTIONS = CONTENT.questions;
export function localize(q, lang="en"){
  if(lang!=="ko") return q;
  const k=KO.questions?.[q.id]||KO[q.id]||{};
  return {...q,...k,theme:KO.themes?.[q.theme]||q.theme,verses:(q.verses||[]).map((v,i)=>({...v,phrase:k.versePhrases?.[i]||k.verses?.[i]?.phrase||v.phrase}))};
}
export function themeLabel(theme,lang="en"){ return lang==="ko"?(KO.themes?.[theme]||theme):theme; }
export function pool(filter,bookmarks={},hidden={}){
  return QUESTIONS.filter(q=>!hidden[q.id]&&(filter==="All"||(filter==="Bookmark"?bookmarks[q.id]:q.theme===filter)));
}
export function dialogueFor(questionId,lang="en"){
  const d=DIALOGUES.find(x=>x.questionId===questionId)||DIALOGUES[0];
  if(lang!=="ko") return {...d,why:DIALOGUE_WHY[d.id]||""};
  const k=DIALOGUES_KO[d.id]||{};
  return {...d,title:k.title||d.title,messages:k.messages||d.messages,why:DIALOGUE_WHY_KO[d.id]||"",scripture:{...d.scripture,phrase:k.phrase||d.scripture.phrase}};
}
const SYNONYMS={
 god:["creator","lord","하나님","창조주"],evidence:["proof","prove","증거","증명"],evil:["suffering","pain","악","고통"],
 morality:["moral","right","wrong","도덕","선악"],bible:["scripture","성경","말씀"],science:["evolution","genesis","과학","진화","창세기"],
 hell:["judgment","지옥","심판"],trinity:["three","persons","삼위일체"],resurrection:["risen","rose","부활"],
 prayer:["pray","기도"],miracles:["miracle","기적"],sin:["죄","타락"],faith:["trust","believe","믿음","신뢰"],
 islam:["muslim","quran","muhammad","이슬람","무슬림","쿠란","무함마드"],jesus:["christ","예수","그리스도"],
 salvation:["saved","grace","구원","은혜"],election:["predestination","선택","예정"],abortion:["unborn","낙태","태아"],
 "하나님":["god","creator","창조주"],"증거":["evidence","proof","증명"],"고통":["evil","suffering","악"],
 "성경":["bible","scripture","말씀"],"과학":["science","evolution","진화"],"지옥":["hell","심판"],
 "삼위일체":["trinity"],"부활":["resurrection"],"기도":["prayer"],"기적":["miracles"],"죄":["sin"],
 "믿음":["faith","trust","신뢰"],"이슬람":["islam","muslim","무슬림"],"예수":["jesus","christ","그리스도"],
 "증명":["evidence","proof","증거"],"창조주":["god","creator","하나님"],"구원":["salvation","grace","은혜"],"선택":["election","예정"],"낙태":["abortion","태아"]
};
function norm(s){return String(s).toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}\s]/gu," ").replace(/\s+/g," ").trim();}
function editDistance(a,b){const dp=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let prev=dp[0];dp[0]=i;for(let j=1;j<=b.length;j++){const tmp=dp[j];dp[j]=Math.min(dp[j]+1,dp[j-1]+1,prev+(a[i-1]===b[j-1]?0:1));prev=tmp;}}return dp[b.length];}
export function searchQuestions(term,lang="en"){
  const query=norm(term); if(!query) return QUESTIONS;
  const words=query.split(" ").filter(w=>w.length>1);
  const expanded=[...new Set(words.flatMap(w=>[w,...(SYNONYMS[w]||[])]))];
  const scored=QUESTIONS.map(q=>{
    const l=localize(q,lang),ko=localize(q,"ko");
    const title=norm([q.question,l.question,q.theme,l.theme].join(" "));
    const body=norm([q.sayIt,q.followupCritique,q.followupAnswer,...q.context,...q.verses.flatMap(v=>[v.ref,v.phrase]),
      l.sayIt,l.followupCritique,l.followupAnswer,...(l.context||[]),ko.question,ko.sayIt,ko.followupCritique,ko.followupAnswer,...(ko.context||[]),...(q.keywords||[]),...(l.keywords||[]),...(ko.keywords||[])].join(" "));
    const tokens=[...new Set((title+" "+body).split(" "))]; let score=0,matched=0;
    if(title.includes(query))score+=80; if(body.includes(query))score+=35;
    for(const w of words){
      let best=0;
      if(title.split(" ").includes(w))best=30; else if(title.includes(w))best=22;
      else if(body.split(" ").includes(w))best=14; else if(body.includes(w))best=8;
      else if(w.length>=4){for(const token of tokens){if(Math.abs(token.length-w.length)>2)continue;const d=editDistance(w,token);
        if(d===1)best=Math.max(best,10);else if(d===2&&w.length>=7)best=Math.max(best,6);}}
      if(best)matched++; score+=best;
    }
    for(const w of expanded){if(!words.includes(w)&&body.includes(norm(w)))score+=3;}
    if(words.length>1&&matched<words.length)score-=18*(words.length-matched);
    return {q,score,matched};
  }).filter(x=>x.score>=10&&x.matched>0).sort((a,b)=>b.score-a.score);
  if(!scored.length)return [];
  const cutoff=Math.max(10,scored[0].score*0.35);
  return scored.filter(x=>x.score>=cutoff).slice(0,12).map(x=>x.q);
}
export function sanitizeState(raw){
  const valid=new Set(QUESTIONS.map(q=>q.id)); const map=v=>Object.fromEntries(Object.entries(v&&typeof v==="object"?v:{}).filter(([k,val])=>valid.has(k)&&val));
  const read=raw?.read||{};
  return {lang:raw?.lang==="ko"?"ko":"en",bookmarks:map(raw?.bookmarks),hidden:map(raw?.hidden),
    read:{size:["normal","large","extra-large"].includes(read.size)?read.size:"normal",theme:["warm","ocean","forest","sunset","royal","high-contrast","dark"].includes(read.theme)?read.theme:"warm",spacing:["compact","normal","relaxed"].includes(read.spacing)?read.spacing:"normal"},
    dialogueAnimation:raw?.dialogueAnimation!==false,filter:["All","Bookmark",...THEMES].includes(raw?.filter)?raw.filter:"All",
    questionId:valid.has(raw?.questionId)?raw.questionId:QUESTIONS[0].id,card:Math.min(3,Math.max(0,raw?.card|0))};
}
export function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
