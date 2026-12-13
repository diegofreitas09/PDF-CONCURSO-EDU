import assert from "node:assert/strict";
import {paperOrder,paperCompatible,sheetLayout} from "../src/utils/paperPolicy.js";
import {sanitizeQuestionOCR} from "../src/utils/ocrSanitizer.js";
const q={statement:"Selecione a opção correta.",options:["a","b","c","d","e"],answer:4,context:"01 Texto original. 18 Pessoas. 23 Alunos."};
assert.equal(sanitizeQuestionOCR(q).context,q.context);
assert.equal(paperCompatible(q,5),true);
assert.equal(paperCompatible(q,4),false);
assert.deepEqual(paperOrder({...q,preserveOptionOrder:true},4),[0,1,2,3,4]);
assert.deepEqual(paperOrder({...q,options:q.options.slice(0,4)},2),[1,2,3,0]);
for(const n of [1,60,80,85,100])for(const choices of [4,5]){
 const l=sheetLayout(n,choices);
 assert.ok(l.rows*l.cols>=n);
 assert.ok(l.colX.at(-1)+l.offset+(choices-1)*l.step+2.3<=205);
 assert.ok(l.startY+(l.rows-1)*l.rowH<262);
}
assert.throws(()=>sheetLayout(101,4));
console.log("OK: preservação de texto, formatos A–D/A–E, ordem e geometria 1–100 questões");
