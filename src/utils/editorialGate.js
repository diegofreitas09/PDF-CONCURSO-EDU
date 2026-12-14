import {validatePrivateQuestion} from "../data/privateQuestionImport";
import snapshot from "../data/generated/simulationReviewIndex.json";
export const editorialAudit=snapshot;
export function editorialRecord(q){if(q.privateImport)return {status:validatePrivateQuestion(q)&&q.auditStatus==="ok"?"apta-estruturalmente":"bloqueada",issues:[{code:"acervo-privado",detail:"Validação local de estrutura e gabarito informado; não auditado pelo build."}]};return snapshot.index[q.bankId||q.id]||null}
export function safeForPaper(q){return editorialRecord(q)?.status==="apta-estruturalmente"}
