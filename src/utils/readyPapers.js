// Cadernos autorais determinísticos, selecionados exclusivamente do acervo auditado.
export const READY_PAPERS=[
{id:"pensadores",title:"Pensadores da Educação — Caderno 01",description:"Autores, conceitos e teorias pedagógicas",total:30,blocks:[{lots:[9,10],label:"Pensadores da Educação",count:30}]},
{id:"bncc",title:"BNCC — Caderno 01",description:"Competências, etapas e organização curricular",total:30,blocks:[{lots:[11],label:"BNCC",count:30}]},
{id:"legislacao",title:"Legislação Educacional — Caderno 01",description:"LDB, ECA, PNE, Constituição e inclusão",total:30,blocks:[{lots:[12],label:"Legislação Educacional",count:30}]},
{id:"pedagogico",title:"Conhecimentos Pedagógicos — Caderno 01",description:"Pensadores, BNCC e legislação em três blocos",total:60,blocks:[{lots:[9,10],label:"Pensadores da Educação",count:20},{lots:[11],label:"BNCC",count:20},{lots:[12],label:"Legislação Educacional",count:20}]}
];
const normalized=v=>String(v||"").normalize("NFC").trim().toLowerCase();
export function buildReadyPaper(bank,preset){
 const seen=new Set(),result=[];
 for(const b of preset.blocks){
  const pool=bank.filter(q=>q.ownedAcervo&&b.lots.includes(q.lote)&&q.options?.length===4).sort((a,b)=>String(a.legacyId||a.id).localeCompare(String(b.legacyId||b.id),"pt-BR"));
  const groups=new Map();for(const q of pool){const topic=q.topic||q.discipline;const list=groups.get(topic)||[];list.push(q);groups.set(topic,list)}
  const lists=[...groups.values()];let selected=[],progress=true;
  while(selected.length<b.count&&progress){progress=false;for(const list of lists){while(list.length){const q=list.shift(),key=normalized(q.topic)+"|"+normalized(q.concept||q.originalStatement||q.statement);if(seen.has(key))continue;seen.add(key);selected.push({...q,readyLabel:b.label});progress=true;break;}if(selected.length===b.count)break;}}
  if(selected.length!==b.count)throw Error(b.label+": "+selected.length+"/"+b.count+" questões aptas. Consulte a revisão editorial.");
  result.push(...selected);
 }
 return result;
}
