// Bounded local activity history; never store typed answers or scan text.
export const HISTORY_KEY = 'learningHistoryV1';
export const HISTORY_LIMIT = 500;
const KINDS = ['phonology','spelling','reading','listening','advice','other'];
export function appendOutcome(previous, outcome) {
  const { folder, index, route, kind, aided, errors, rereads, day } = outcome;
  if (!folder || !Number.isInteger(index) || index < 0 || !KINDS.includes(kind) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(day)) return previous;
  const next = { folder, index, route: route || 'foundations', kind,
    aided: Boolean(aided), errors: Math.max(0, Math.min(99, Number(errors)||0)),
    rereads: Math.max(0, Math.min(99, Number(rereads)||0)), day };
  return [...previous, next].slice(-HISTORY_LIMIT);
}
export function localDay(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
}
export function loadHistory() {
  try {
    const data = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    if (!Array.isArray(data)) return [];
    return data.reduce((list, entry) => entry && typeof entry === 'object' ? appendOutcome(list,entry) : list, []);
  } catch { return []; }
}
export function summarizeHistory(history) {
  const key = x => [x.route,x.folder,x.index].join(':');
  const unique = new Set(history.map(key)).size;
  const corrected = history.filter(x => x.kind==='spelling' || x.kind==='phonology');
  const independent = corrected.filter(x => !x.aided).length;
  const withHelp = corrected.filter(x => x.aided).length;
  const counts = Object.fromEntries(KINDS.map(kind => [kind, history.filter(x=>x.kind===kind).length]));
  const recurring = KINDS.filter(k=>k!=='advice' && k!=='other').map(kind => {
    const entries = history.filter(x => x.kind===kind && x.errors+x.rereads>0);
    return { kind, count: entries.length, activities: new Set(entries.map(key)).size,
      retries: entries.reduce((n,x)=>n+x.errors+x.rereads,0) };
  }).filter(x => x.count>=2).sort((a,b)=>b.retries-a.retries);
  const days = [...new Set(history.map(x=>x.day))].sort().slice(-2).map(day=>{
    const entries=history.filter(x=>x.day===day);
    return { day, completed:entries.length, independent:entries.filter(x=>
      (x.kind==='spelling'||x.kind==='phonology')&&!x.aided).length };
  });
  return { total:history.length, unique, independent, withHelp, counts, recurring, days };
}
