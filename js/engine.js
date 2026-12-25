import { CONTENT } from "./content.js";
import { KO } from "./content-ko.js";
import { DIALOGUES, DIALOGUES_KO } from "./dialogues.js";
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
  if(lang!=="ko") return d;
  const k=DIALOGUES_KO[d.id]||{};
  return {...d,title:k.title||d.title,messages:k.messages||d.messages,scripture:{...d.scripture,phrase:k.phrase||d.scripture.phrase}};
}
export function searchQuestions(term,lang="en"){
  const t=term.trim().toLowerCase(); if(!t) return QUESTIONS;
  return QUESTIONS.map(q=>{const l=localize(q,lang);const hay=[q.question,q.sayIt,q.followupCritique,q.followupAnswer,...q.context,...q.verses.flatMap(v=>[v.ref,v.phrase]),l.question,l.sayIt,l.followupCritique,l.followupAnswer,...(l.context||[])].join(" ").toLowerCase();
    let score=0; for(const w of t.split(/\s+/)){ if(hay.includes(w)) score+=w.length; } return {q,score};})
    .filter(x=>x.score>0).sort((a,b)=>b.score-a.score).map(x=>x.q);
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
