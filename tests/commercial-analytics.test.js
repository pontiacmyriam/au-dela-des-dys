const test=require('node:test');const assert=require('node:assert/strict');
test('analytics only on official production, adult consent, no QA',async()=>{
 const {canMeasure,cleanPageLocation,cleanReferrer,isCommercialEvent}=await import('../src/commercialAnalytics.js');
 const base={host:'www.audeladesdys.fr',consent:'accepted',adult:'confirmed',qa:false};
 assert.equal(canMeasure(base),true);
 for(const patch of [{host:'preview.vercel.app'},{adult:null},{consent:'refused'},{qa:true}])
  assert.equal(canMeasure({...base,...patch}),false);
 assert.equal(cleanPageLocation('https://www.audeladesdys.fr/?session_id=secret#example'),'https://www.audeladesdys.fr/');
 assert.equal(cleanReferrer('https://example.com/private?email=foo'),'https://example.com/');
 assert.equal(isCommercialEvent('child_answer'),false);
});
test('trial milestones deduplicated, 7 day return and prior progress distinguished',async()=>{
 const {advanceTrialMetrics}=await import('../src/commercialAnalytics.js');
 let now=1000000000;let r=advanceTrialMetrics(null,{type:'open',index:0,now});
 assert.deepEqual(r.events,['free_trial_started']);
 let state=r.state;
 for(let i=0;i<22;i++){
  r=advanceTrialMetrics(state,{type:'complete',index:i,now});state=r.state;
  if(i===4) assert.deepEqual(r.events,['free_trial_milestone_05']);
  if(i===21) assert.deepEqual(r.events,['free_trial_completed']);
 }
 assert.deepEqual(advanceTrialMetrics(state,{type:'complete',index:21,now}).events,[]);
 assert.deepEqual(advanceTrialMetrics(state,{type:'open',index:0,now:now+7*86400000}).events,['free_trial_return_7d']);
 assert.deepEqual(advanceTrialMetrics(null,{type:'open',index:8,now}).events,['free_trial_resumed']);
 assert.deepEqual(advanceTrialMetrics(null,{type:'open',index:0,now,alreadyCompleted:true}).events,['free_trial_resumed']);
});
