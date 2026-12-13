import fs from "node:fs";
import path from "node:path";
import {jsPDF} from "jspdf";
import katex from "katex";
import {REGISTERED_QUESTIONS,QUESTION_QUARANTINE,QUESTION_DUPLICATES,QUESTION_BANK_STATS,SOURCE_QUESTIONS} from "../src/data/questionRegistry.js";
import {sanitizeQuestionOCR,sanitizeOCRText} from "../src/utils/ocrSanitizer.js";
import {STARTER_TEXTS,textQuestions} from "../src/data/textBaseBank.js";

const doc=new jsPDF({unit:"mm",format:"a4"}), rows=[], counts={}, examples={}, byDiscipline={}, mediaTypes={}, byStatus={}, publishedIds=new Set();
const text=x=>String(x??"").trim();
const normalized=x=>text(x).normalize("NFC").replace(/\s+/g," ").toLowerCase();
const sourceKey=q=>[q.legacyId||q.id,q.source||"",q.origin||""].join("|");
const originals=new Map();for(const q of SOURCE_QUESTIONS){const k=sourceKey(q);if(!originals.has(k))originals.set(k,[]);originals.get(k).push(q)}
const goodById=new Map(REGISTERED_QUESTIONS.map(q=>[q.bankId||q.id,q]));
const duplicateConflicts=new Set();for(const q of QUESTION_DUPLICATES){const target=goodById.get(q.duplicateOf);if(target&&normalized(q.options?.[q.answer])!==normalized(target.options?.[target.answer]))duplicateConflicts.add(target.bankId||target.id)}
function validFormula(v){try{katex.renderToString(String(v).replace(/^\$\$?|\$\$?$/g,""),{throwOnError:true,strict:"ignore"});return true}catch{return false}}

const lineRef=/\b(?:linhas?|l\.)\s*\d{1,3}(?:\s*(?:a|e|–|-)\s*\d{1,3})?/i;
const textRef=/\b(?:de acordo com o texto|com base no texto|segundo o texto|texto (?:acima|anterior|a seguir|seguinte)|autor do texto|no texto|leia o texto)\b/i;
const mediaRef=/\b(?:observe|analise|considere|veja|examine)\s+(?:a|o)\s+(?:figura|imagem|gráfico|tabela|mapa|charge|tirinha|diagrama|esquema)\b|\b(?:figura|imagem|gráfico|tabela|mapa|charge|tirinha|diagrama|esquema)\s+(?:acima|abaixo|a seguir|seguinte|anterior)\b/i;
const dependentAlt=/\b(?:todas|nenhuma|ambas|as duas)\s+(?:as\s+)?(?:alternativas|opções)(?:\s+(?:acima|anteriores))?|\b(?:alternativas?|opções?)\s+(?:[A-E]\s*(?:e|ou|,|\/)\s*[A-E]|[A-E]\b)|\b(?:as|os) anteriores\b/i;
const rawBad=/[\uFFFD\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]|\[object Object\]/;
const glyph=/[^\u0000-\u00FF\u0152\u0153\u0160\u0161\u0178\u017D\u017E\u0192\u02C6\u02DC\u2013\u2014\u2018-\u201A\u201C-\u201E\u2020-\u2022\u2026\u2030\u2039\u203A\u20AC\u2122]/u;
const glyphAll=/[^\u0000-\u00FF\u0152\u0153\u0160\u0161\u0178\u017D\u017E\u0192\u02C6\u02DC\u2013\u2014\u2018-\u201A\u201C-\u201E\u2020-\u2022\u2026\u2030\u2039\u203A\u20AC\u2122]/gu;
function plain(s=""){let v=sanitizeOCRText(s);for(let i=0;i<4;i++)v=v.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g,"($1/$2)").replace(/\\sqrt\{([^{}]+)\}/g,"√($1)");return v.replace(/\\pi/g,"π").replace(/\\omega/g,"ω").replace(/\\alpha/g,"α").replace(/\\beta/g,"β").replace(/\\gamma/g,"γ").replace(/\\Delta/g,"Δ").replace(/\\Sigma/g,"Σ").replace(/\\times/g,"×").replace(/\\cdot/g,"·").replace(/\\rightarrow/g,"→").replace(/\\leftrightarrow/g,"↔").replace(/\\leq?/g,"≤").replace(/\\geq?/g,"≥").replace(/\\neq/g,"≠").replace(/\^\{([^{}]+)\}/g,"^$1").replace(/_\{([^{}]+)\}/g,"_$1").replace(/\$+/g,"").replace(/[\u0000-\u001F\u007F]/g," ").replace(/\s{2,}/g," ").trim()}
function split(s,size,w){doc.setFont("helvetica","normal");doc.setFontSize(size);return doc.splitTextToSize(plain(s),w)}
function audit(q,origin){
 const issues=[], add=(code,level,detail="")=>{if(!issues.some(i=>i.code===code))issues.push({code,level,detail:text(detail).slice(0,300)})};
 const stem=text(q.originalStatement||q.statement), opts=Array.isArray(q.options)?q.options:[], context=text(q.context||q.passage||q.supportText||q.texto||q.textBase||q.baseText), id=q.bankId||q.id||q.originalId||"SEM-ID", d=q.discipline||"Sem disciplina";
 const s=sanitizeQuestionOCR(q), exp=text(q.explanation||q.commentary||q.resolution);
 if(origin==="published"||origin==="starter"){if(publishedIds.has(id))add("id-repetido","block");publishedIds.add(id)}
 if(origin==="published"){const matches=originals.get(sourceKey(q))||[];if(matches.length===1&&Number.isInteger(matches[0].answer)&&matches[0].answer!==q.answer)add("gabarito-diverge-transcricao","block");if(matches.length>1&&new Set(matches.map(x=>normalized(x.options?.[x.answer]))).size>1)add("origens-com-gabaritos-divergentes","block");if(duplicateConflicts.has(id))add("duplicata-com-gabarito-divergente","block");if(!matches.length)add("origem-transcrita-nao-localizada","review");}
 if(origin==="quarantine")add("quarentena-original","block",(q.auditReasons||q.auditIssues||[]).join(", "));
 if(origin==="duplicate")add("duplicidade-original","exclude",q.duplicateOf);
 if(![4,5].includes(opts.length))add("alternativas-fora-dos-formatos-4-e-5","block",opts.length);else if(opts.length===5)add("requer-modelo-de-cinco-alternativas","info",opts.length);
 if(!stem||!s.structurallyValid||opts.some(x=>!text(x))||new Set(opts.map(normalized)).size!==opts.length||!Number.isInteger(q.answer)||q.answer<0||q.answer>=opts.length)add("estrutura-invalida","block");
 if(!text(q.discipline)||!text(q.topic))add("classificacao-incompleta","block");
 if(rawBad.test([stem,context,...opts].join(" ")))add("caracter-invalido","block");
 if(context&&!s.context)add("texto-base-descartado-no-pdf","block",context.slice(0,180));
 if(textRef.test(stem)&&!context)add("referencia-textual-sem-contexto","review");
 if(lineRef.test(stem)&&!q.textBaseId)add("referencia-linha-revisar-numeracao","review",stem.match(lineRef)?.[0]);
 if(lineRef.test(stem)&&q.textBaseId)add("referencia-linha-conferir-diagramacao","review");
 if(/\bA\)\s+.{3,}?\bB\)\s+.{3,}?\bC\)/is.test(stem))add("alternativas-embutidas-enunciado","review");
 if(opts.some(x=>/^\s*[A-E][).:-]\s+/.test(text(x))))add("rotulo-duplicado-na-alternativa","review");
 if(opts.some(x=>dependentAlt.test(text(x))))add("ordem-original-obrigatoria","info");
 if(/(?:\bcorreta\b|\bgabarito\b)\s*[:=]\s*[A-E]\b/i.test(stem))add("possivel-gabarito-no-enunciado","review");
 const keyMatch=exp.match(/\bgabarito(?: oficial)?(?: da apostila)?\s*:\s*([A-E])\b/i);
 if(keyMatch&&Number.isInteger(q.answer)&&keyMatch[1].toUpperCase()!==String.fromCharCode(65+q.answer))add("gabarito-comentario-divergente","review",keyMatch[1]+" / "+String.fromCharCode(65+q.answer));
 if(!exp)add("sem-comentario","review");
 if(/\b(?:n ão|pa rte|te mperaturas|pos sível|serv iço|mom ento|hu mana|ve getação)\b/i.test([stem,context,...opts].join(" ")))add("ocr-palavra-quebrada","review");
 const glyphText=[stem,context,...opts].map(plain).join(" ");
 if(glyph.test(glyphText))add("simbolos-unicode-conferir-impressao","review",[...new Set(glyphText.match(glyphAll))].join(" "));
 if(/\\(?:frac|sqrt|begin|overline|vec|mathrm|text|left|right|sum|int|lim|binom)\b|\$\$/i.test([stem,context,...opts].join(" ")))add("formula-latex-revisar-renderizacao","review");
 const stLines=split(stem,8.65,74),optLines=opts.map((x,i)=>split(String.fromCharCode(65+i)+") "+text(x),8.2,74));
 const h=stLines.length*4.15+optLines.reduce((a,l)=>a+l.length*3.95+1.25,0)+7;
 if(h>254)add("questao-longa-largura-integral","review",Math.round(h)+" mm em coluna");
 if(mediaRef.test(stem)&&!q.media)add("referencia-visual-sem-midia","review");
 const inspectMedia=m=>{
  if(Array.isArray(m)){m.forEach(inspectMedia);return}
  if(!m||typeof m!=="object"){add("midia-invalida","block");return}
  const t=m.type||"image";mediaTypes[t]=(mediaTypes[t]||0)+1;
  if(t==="table"){if(!Array.isArray(m.headers)||!m.headers.length||!Array.isArray(m.rows)||!m.rows.length||m.rows.some(r=>!Array.isArray(r)||r.length!==m.headers.length))add("tabela-invalida","block");
   else if([m.headers,...m.rows].some(r=>r.some(v=>split(v,6.7,170/m.headers.length-4).length>2)))add("tabela-celula-longa-revisar","review");
  }else if(["bar","bar-chart"].includes(t)){if(!Array.isArray(m.data)||!m.data.length||m.data.some(a=>!Number.isFinite(Number(a.value))))add("grafico-dados-invalidos","block");if(m.data?.some(a=>Number(a.value)<0))add("grafico-negativo-revisar","review")}
  else if(["statements","key"].includes(t)){if(!(m.items||m.statements)?.length)add("assertivas-sem-itens","block");else if((m.items||m.statements).some(x=>typeof x==="object"))add("assertivas-estruturadas-revisar","review")}
  else if(["formula","latex"].includes(t)){if(!text(m.latex||m.value||m.text))add("formula-vazia","block");else if(!validFormula(m.latex||m.value||m.text))add("formula-katex-invalida","block");else add("formula-renderizada-revisar","review")}else if(t==="flow"){if(!Array.isArray(m.nodes)||!m.nodes.length)add("fluxograma-vazio","block");else add("fluxograma-renderizado-revisar","review")}else if(m.src||m.url||["image","source-crop","crop"].includes(t)){
   const src=text(m.src||m.url);
   if(!src)add("imagem-sem-caminho","block");else if(/^https?:/i.test(src))add("imagem-externa-nao-testada","review");else if(!src.startsWith("data:")){
    const local=src.replace(/^\/+/,"").replace(/^PDF-CONCURSO-EDU\//,"");
    if(!fs.existsSync(path.join("public",local)))add("imagem-local-nao-encontrada","block",src);
    else if(src.startsWith("/")&&!src.startsWith("/PDF-CONCURSO-EDU/"))add("imagem-caminho-normalizado-revisar","review",src);
   }
  }else add("midia-nao-renderizada-no-pdf","block",t);
 };
 if(q.media)inspectMedia(q.media);
 const status=origin==="duplicate"?"duplicada":origin==="quarantine"?"quarentena":issues.some(i=>i.level==="block")?"bloqueada":issues.some(i=>i.level==="review")?"revisar":"apta-estruturalmente";
 byStatus[status]=(byStatus[status]||0)+1;byDiscipline[d]??={total:0,publicadas:0,bloqueadas:0,revisar:0,aptas:0,quarentena:0,duplicadas:0};const a=byDiscipline[d];a.total++;if(origin==="published"||origin==="starter")a.publicadas++;a[({bloqueada:"bloqueadas",revisar:"revisar","apta-estruturalmente":"aptas",quarentena:"quarentena",duplicada:"duplicadas"})[status]]++;
 for(const i of issues){counts[i.code]??={level:i.level,total:0,published:0,quarantine:0,duplicate:0,starter:0};counts[i.code].total++;counts[i.code][origin]++;(examples[i.code]??=[]);if(examples[i.code].length<3)examples[i.code].push({id,discipline:d,detail:i.detail,source:q.source||""})}
 rows.push({id,legacyId:q.legacyId||"",discipline:d,topic:q.topic||"",source:q.source||q.origin||"",origin,status,optionCount:opts.length,hasContext:!!context,hasMedia:!!q.media,estimatedColumnMm:Math.round(h),issues});
}
for(const q of REGISTERED_QUESTIONS)audit(q,"published");
for(const q of QUESTION_QUARANTINE)audit(q,"quarantine");
for(const q of QUESTION_DUPLICATES)audit(q,"duplicate");
for(const t of STARTER_TEXTS)for(const q of textQuestions(t))audit(q,"starter");
const summary={generatedAt:new Date().toISOString(),bankStats:QUESTION_BANK_STATS,starterQuestions:STARTER_TEXTS.reduce((n,t)=>n+t.items.length,0),totalAudited:rows.length,byStatus,byDiscipline,issueCounts:counts,mediaTypes,examples,scope:"Validação estrutural e heurísticas de compatibilidade com os modelos A-D e A-E. Não valida mérito do gabarito, fidelidade à fonte original nem comprova renderização visual de cada página. Alertas não equivalem a erro confirmado."};
fs.mkdirSync("audit",{recursive:true});
fs.writeFileSync("audit/simulation-readiness.json",JSON.stringify({summary,rows},null,2));
const csvCell=x=>'"'+String(x??"").replace(/"/g,'""')+'"';
fs.writeFileSync("audit/simulation-readiness.csv","\uFEFF"+["id","legacyId","discipline","topic","source","origin","status","optionCount","hasContext","hasMedia","estimatedColumnMm","issues"].map(csvCell).join(";")+"\n"+rows.map(r=>[r.id,r.legacyId,r.discipline,r.topic,r.source,r.origin,r.status,r.optionCount,r.hasContext,r.hasMedia,r.estimatedColumnMm,r.issues.map(i=>i.code+": "+i.detail).join(" | ")].map(csvCell).join(";")).join("\n"));
let md="# Auditoria de prontidão dos simulados\n\n"+summary.scope+"\n\n## Totais\n\n"+Object.entries(byStatus).map(([k,v])=>"- "+k+": "+v).join("\n")+"\n\n## Disciplinas\n\n|Disciplina|Publicadas + iniciais|Aptas|Revisar|Bloqueadas|Quarentena|Duplicadas|\n|---|---:|---:|---:|---:|---:|---:|\n";
for(const [d,v] of Object.entries(byDiscipline))md+="|"+d.replace(/\|/g,"/")+"|"+[v.publicadas,v.aptas,v.revisar,v.bloqueadas,v.quarentena,v.duplicadas].join("|")+"|\n";
md+="\n## Ocorrências\n\n|Tipo|Nível|Publicadas|Textos novos|Quarentena|Duplicadas|\n|---|---|---:|---:|---:|---:|\n";
for(const [k,v] of Object.entries(counts).sort((a,b)=>b[1].published-a[1].published))md+="|"+k+"|"+[v.level,v.published,v.starter,v.quarantine,v.duplicate].join("|")+"|\n";
fs.writeFileSync("audit/simulation-readiness.md",md);
if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,md);
const index=Object.fromEntries(rows.filter(r=>r.origin==="published"||r.origin==="starter").map(r=>[r.id,{status:r.status,issues:r.issues.filter(i=>i.level!=="info").map(i=>({code:i.code,level:i.level,detail:i.detail}))}]));
fs.mkdirSync("src/data/generated",{recursive:true});
fs.writeFileSync("src/data/generated/simulationReviewIndex.json",JSON.stringify({generatedAt:summary.generatedAt,bankStats:summary.bankStats,byStatus:summary.byStatus,index}));
console.log("SIMULATION_AUDIT_SUMMARY "+JSON.stringify(summary));
