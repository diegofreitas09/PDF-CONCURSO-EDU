import {createServer} from "vite";
import {writeFileSync} from "node:fs";
import assert from "node:assert/strict";
import katex from "katex";
const server=await createServer({server:{middlewareMode:true},appType:"custom"});
try{
 const {REGISTERED_QUESTIONS,QUESTION_QUARANTINE,QUESTION_BANK_STATS}=await server.ssrLoadModule("/src/data/questionRegistry.js");
 const reasons={},disciplines={};
 for(const q of QUESTION_QUARANTINE){for(const reason of q.auditReasons||[])reasons[reason]=(reasons[reason]||0)+1}
 const errors=[];
 for(const q of REGISTERED_QUESTIONS){
  const d=disciplines[q.discipline]??={published:0,issues:0};d.published++;
  for(const value of [q.statement,q.context,...q.options]){
   const v=String(value??"");const re=/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$|\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]/g;
   for(const m of v.matchAll(re)){try{katex.renderToString(m[1]||m[2]||m[3]||m[4],{throwOnError:true,trust:false})}catch(e){errors.push({id:q.id,legacyId:q.legacyId,discipline:q.discipline,reason:"latex-invalid",message:e.message});d.issues++}}
  }
 }
 const report={stats:QUESTION_BANK_STATS,disciplines,reasons,errors,quarantine:QUESTION_QUARANTINE.map(q=>({id:q.id,discipline:q.discipline,source:q.source,sourcePage:q.sourcePage,reasons:q.auditReasons}))};
 writeFileSync("auditoria-editorial.json",JSON.stringify(report,null,2));console.log(JSON.stringify({stats:report.stats,reasons,invalidLatex:errors.length},null,2));
 const {sheetGeometry,readAnswerSheetImage}=await server.ssrLoadModule("/src/utils/answerSheet.js");
 const W=1260,H=1782,scale=6;let current;
 globalThis.document={createElement:()=>({width:W,height:H,getContext:()=>({drawImage(){},getImageData(){return current}}),toDataURL:()=>"synthetic"})};
 globalThis.createImageBitmap=async()=>({width:W,height:H});
 function make(n){
  const data=new Uint8ClampedArray(W*H*4).fill(255),fill=(x,y)=>{if(x<0||x>=W||y<0||y>=H)return;const i=(y*W+x)*4;data[i]=data[i+1]=data[i+2]=0};
  for(const [x,y] of [[7,7],[199,7],[7,286],[199,286]])for(let j=y*scale;j<(y+4)*scale;j++)for(let i=x*scale;i<(x+4)*scale;i++)fill(i,j);
  const {rows,rowH,colX,startY}=sheetGeometry(n);
  for(let q=0;q<n;q++)for(let a=0;a<4;a++){
   const c=Math.floor(q/rows),r=q%rows,x=(colX[c]+15+a*7.1)*scale,y=(startY+r*rowH)*scale,mark=q===1?false:q===2?(a===1||a===2):a===q%4;
   for(let j=Math.floor(y-15);j<=y+15;j++)for(let i=Math.floor(x-15);i<=x+15;i++){const d=Math.hypot(i-x,j-y);if((d>=12.8&&d<=14.2)||(mark&&d<=12.5))fill(i,j)}
  }return {data,width:W,height:H};
 }
 for(const n of [58,80,85,88]){current=make(n);const out=await readAnswerSheetImage({}, {questions:n});assert.equal(out.answers.length,n);for(const [i,a] of out.answers.entries()){if(i===1)assert.equal(a.status,"blank");else if(i===2)assert.equal(a.status,"multiple");else{assert.equal(a.status,"marked");assert.equal(a.selected,i%4)}}console.log("OMR sintético:",n,"questões OK")}
 assert.throws(()=>sheetGeometry(89));
 assert.equal(errors.length,0,"Há fórmulas inválidas; consulte auditoria-editorial.json");
}finally{await server.close()}
