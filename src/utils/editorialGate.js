import snapshot from "../data/generated/simulationReviewIndex.json";
export const editorialAudit=snapshot;
export function editorialRecord(q){return snapshot.index[q.bankId||q.id]||null}
export function safeForPaper(q){return editorialRecord(q)?.status==="apta-estruturalmente"}
