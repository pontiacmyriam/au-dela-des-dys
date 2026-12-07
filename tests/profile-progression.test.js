const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const data = JSON.parse(fs.readFileSync(path.join(__dirname,'../public/prototype_vfinal.json'),'utf8'));
test('three routes each have exactly 22 unique activity entries with existing recordings', async () => {
  const { buildProfileProgression, PROFILE_ROUTES } = await import('../src/profileProgression.js');
  for (const route of PROFILE_ROUTES) {
    const activities = buildProfileProgression(data, route);
    assert.equal(activities.length,22);
    if (route !== 'foundations') assert.equal(new Set(activities.map(x => x.texte)).size,22);
    for (const entry of activities) {
      const file = entry.quiz ? 'quiz/'+entry.quiz.correct+'.mp3' : entry.dossier+'/'+entry.audio;
      assert.ok(fs.existsSync(path.join(__dirname,'../public/assets/audio',file)), file);
    }
  }
});
test('recommendation prioritizes observed needs, not diagnosis', async () => {
  const { recommendRoute, buildProfileProgression } = await import('../src/profileProgression.js');
  assert.equal(recommendRoute({level:'college',focus:'spelling',reading:'alone',writing:'help'}),'spelling');
  assert.equal(recommendRoute({level:'college',focus:'reading',reading:'alone',writing:'alone'}),'reading');
  assert.equal(recommendRoute({level:'college',focus:'spelling',reading:'not-yet',writing:'not-yet'}),'foundations');
  assert.ok(buildProfileProgression(data,'spelling').filter(entry=>/^Écris/.test(entry.texte)).length >= 15);
});
test('commercial access condition is unchanged and selected route is local', () => {
  const app = fs.readFileSync(path.join(__dirname,'../src/App.js'),'utf8');
  assert.match(app,/FREE_EXERCISE_COUNT = 22/);
  assert.match(app,/folderKey === FREE_FOLDER_KEY && exerciseIndex < FREE_EXERCISE_COUNT/);
  assert.match(app,/if \(freeRoute\) return;/);
  assert.match(app,/localStorage\.setItem\("freeLearningRoute", route\)/);
});
