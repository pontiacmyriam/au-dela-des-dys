// Only fixed commercial funnel events; no exercise answers, child profile,
// exercise text, scanner content, account identifiers or subscription IDs.
export const COMMERCIAL_STATE_KEY = 'commercialTrialMetricsV1';
export const ADULT_CONSENT_KEY = 'adultAnalyticsConsentV1';
const DAY_MS = 86400000;
const EVENTS = new Set(['exercise_open','premium_offer_view','parent_offer_view',
  'subscribe_click','begin_checkout','premium_access_verified',
  'free_trial_started','free_trial_resumed','free_trial_milestone_05',
  'free_trial_milestone_10','free_trial_milestone_15','free_trial_milestone_20',
  'free_trial_completed','free_trial_return_7d']);
export const isCommercialEvent = value => EVENTS.has(value);
export const isProductionAnalyticsHost = host => ['audeladesdys.fr','www.audeladesdys.fr'].includes(host);
export function canMeasure({host, consent, adult, qa}) {
  return isProductionAnalyticsHost(host) && adult === 'confirmed' && !qa &&
    ['accepted','analytics-granted'].includes(consent);
}
export function cleanPageLocation(href) {
  try {const url = new URL(href); return url.origin + url.pathname;} catch {return '';}
}
export function cleanReferrer(href) {
  try {const url = new URL(href); return /^https?:$/.test(url.protocol) ? url.origin + '/' : '';} catch {return '';}
}
export function advanceTrialMetrics(previous, { type, index, now, alreadyCompleted = false }) {
  const state = { startedAt: Number(previous?.startedAt)||0,
    sent: Array.isArray(previous?.sent) ? previous.sent.filter(isCommercialEvent) : [] };
  const events = [];
  const emit = name => { if (!state.sent.includes(name)) {state.sent.push(name);events.push(name);} };
  if (type === 'open') {
    if (!state.startedAt) {
      state.startedAt = now;
      emit(index > 0 || alreadyCompleted ? 'free_trial_resumed' : 'free_trial_started');
    } else if (now - state.startedAt >= 7*DAY_MS) emit('free_trial_return_7d');
  }
  if (type === 'complete' && state.startedAt) {
    const done = index+1;
    if ([5,10,15,20].includes(done)) emit('free_trial_milestone_'+String(done).padStart(2,'0'));
    if (done===22) emit('free_trial_completed');
  }
  return {state,events};
}
