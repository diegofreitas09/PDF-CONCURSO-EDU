// Acervo importado localmente: jamais enviar arquivos ao servidor ou ao repositório.
export const PRIVATE_KEY="pdfedu-acervo-privado-v1";
export const PRIVATE_MAX_QUESTIONS=3000;
const normalize=s=>String(s??"").normalize("NFC").trim().replace(/\s+/g," ").toLowerCase();
const clean=(s,max)=>typeof s==="string"&&s.length<=max&&!/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\uFFFD]/.test(s)?s.trim():"";
export function validatePrivateQuestion(q){
 if(!q||typeof q!=="object")return null;
 const id=clean(q.id,120),rawDiscipline=clean(q.discipline,160),discipline=rawDiscipline==="Educação Brasileira"?"Educação Brasileira: Temas Educacionais e Pedagógicos":rawDiscipline,topic=clean(q.topic,160),statement=clean(q.statement,12000),source=clean(q.source,400),context=clean(q.context||"",24000),answerEvidence=clean(q.answerEvidence,1000),explanation=clean(q.explanation,6000),options=Array.isArray(q.options)?q.options.map(x=>clean(x,6000)):[];
 if(!id||!discipline||!topic||!statement||!source||!answerEvidence||!explanation||q.reviewStatus!=="conferido-fonte"||!Number.isInteger(q.sourceQuestion)||q.sourceQuestion<1||![4,5].includes(options.length)||options.some(x=>!x)||new Set(options.map(normalize)).size!==options.length||!Number.isInteger(q.answer)||q.answer<0||q.answer>=options.length||q.media)return null;
 if(/\b(?:geografia|geomorfologia)\b/i.test(discipline))return null;
 if(!new RegExp(":"+ " *"+String.fromCharCode(65+q.answer)+"(?:[. ]|$)","i").test(answerEvidence))return null;
 if(/\b(?:linhas?|l\.)\s*\d|\b(?:grifado|sublinhado|destacado|em destaque)\b|\b(?:gráfico|grafico|imagem|figura|tabela|tirinha|charge|mapa)\s+(?:abaixo|acima|a seguir|seguinte)\b/i.test([statement,...options].join(" ")))return null;
 if(/\b(?:no texto|neste texto|com base no texto|segundo o texto|texto anterior|leia o texto|no trecho)\b/i.test(statement)&&!context)return null;
 return {id,discipline,topic,statement,source,context,sourceQuestion:q.sourceQuestion,answerEvidence,options,answer:q.answer,explanation,reviewStatus:"conferido-fonte",editorialNoteStatus:clean(q.editorialNoteStatus||"comentario-inicial",160),referenceSuggested:clean(q.referenceSuggested||"",1000),origin:clean(q.origin||"",250),lote:Number.isInteger(q.lote)?q.lote:null,concept:clean(q.concept||"",500),questionType:clean(q.questionType||"",100),privateImport:true,preserveOptionOrder:true};
}
export function parsePrivatePack(raw){
 const p=typeof raw==="string"?JSON.parse(raw):raw;
 if(p?.schema!=="pdfedu-acervo-v1"||!Array.isArray(p.questions)||!p.questions.length||p.questions.length>PRIVATE_MAX_QUESTIONS)throw Error("Pacote inválido: esperado pdfedu-acervo-v1 com 1 a "+PRIVATE_MAX_QUESTIONS+" questões.");
 const accepted=[],rejected=[];for(const item of p.questions){const q=validatePrivateQuestion(item);q?accepted.push(q):rejected.push(String(item?.id||"Sem ID"));}
 return {accepted,rejected};
}
export function privateSignature(q){return [q.discipline==="Educação Brasileira"?"Educação Brasileira: Temas Educacionais e Pedagógicos":q.discipline,q.statement,q.context||"",...(q.options||[]).map(normalize).sort()].map(normalize).join("::");}
export function readPrivateQuestions(){try{if(typeof window==="undefined")return [];const raw=window.localStorage.getItem(PRIVATE_KEY);return raw?parsePrivatePack(raw).accepted:[];}catch{return [];}}
export function mergePrivateQuestions(items,existing){
 const current=readPrivateQuestions(),seen=new Map([...existing,...current].map(q=>[privateSignature(q),q])),added=[],usedIds=new Map([...existing,...current].map(q=>[q.id,privateSignature(q)]));let duplicate=0,conflicts=0;
 for(const q of items){const signature=privateSignature(q);if(usedIds.has(q.id)&&usedIds.get(q.id)!==signature){conflicts++;continue;}const old=seen.get(signature);if(old){if(normalize(old.options?.[old.answer])!==normalize(q.options[q.answer]))conflicts++;else duplicate++;continue;}seen.set(signature,q);usedIds.set(q.id,signature);added.push(q);}
 const merged=[...current,...added];if(merged.length>PRIVATE_MAX_QUESTIONS)throw Error("Limite de "+PRIVATE_MAX_QUESTIONS+" questões locais por navegador. Exporte um backup antes de ampliar o acervo.");
 try{window.localStorage.setItem(PRIVATE_KEY,JSON.stringify({schema:"pdfedu-acervo-v1",questions:merged}));}catch(error){if(error?.name==="QuotaExceededError"||error?.name==="NS_ERROR_DOM_QUOTA_REACHED")throw Error("O navegador não tem espaço para este lote. Os dados anteriores foram preservados. Exporte o backup local.");throw error;}return{added:added.length,duplicate,conflicts,total:merged.length};
}
