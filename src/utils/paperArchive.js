
const DB="pdfedu-paper-pdfs-v1",STORE="files";
function connect(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function transact(mode,operation){const db=await connect();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,mode),req=operation(tx.objectStore(STORE));tx.oncomplete=()=>{db.close();resolve(req.result)};tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||req.error||Error("Falha no arquivo local"))}})}
export function storePdf(code,type,blob){return transact("readwrite",s=>s.put(blob,code+"-"+type))}
export async function redownloadPdf(code,type){const blob=await transact("readonly",s=>s.get(code+"-"+type));if(!blob)return false;const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="Prova_"+code+"_Tipo_"+type+".pdf";document.body.append(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(url)},30000);return true}
