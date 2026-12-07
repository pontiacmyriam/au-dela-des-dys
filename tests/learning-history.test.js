const test=require('node:test');
const assert=require('node:assert/strict');
test('history is minimal and distinguishes objective and declared evidence',async()=>{
 const {appendOutcome,summarizeHistory}=await import('../src/learningHistory.js');
 let log=[],day='2026-12-07';
 log=appendOutcome(log,{folder:'premiers_sons',index:0,route:'spelling',kind:'spelling',errors:1,rereads:0,aided:true,day,answer:'private'});
 log=appendOutcome(log,{folder:'premiers_sons',index:1,route:'spelling',kind:'spelling',errors:1,rereads:0,aided:false,day});
 log=appendOutcome(log,{folder:'premiers_sons',index:2,route:'spelling',kind:'reading',errors:0,rereads:1,aided:false,day});
 assert.equal(log[0].answer,undefined);
 const s=summarizeHistory(log);assert.equal(s.total,3);assert.equal(s.unique,3);
 assert.equal(s.independent,1);assert.equal(s.withHelp,1);assert.equal(s.counts.reading,1);
 assert.equal(s.recurring[0].kind,'spelling');assert.equal(s.days[0].completed,3);
});
test('history is bounded and labels replays separately from unique activities',async()=>{
 const {appendOutcome,summarizeHistory,HISTORY_LIMIT}=await import('../src/learningHistory.js');
 let log=[];for(let i=0;i<600;i++)log=appendOutcome(log,{folder:'premiers_sons',index:0,route:'foundations',kind:'phonology',errors:0,rereads:0,aided:false,day:'2026-12-07'});
 assert.equal(log.length,HISTORY_LIMIT);assert.equal(summarizeHistory(log).unique,1);
});
