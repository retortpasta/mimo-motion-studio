const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const assert = require('node:assert/strict');

const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const names = read('src/scripts.txt').split(/\r?\n/).filter(n => n && !n.startsWith('#'));
new vm.Script(names.map(read).join(''));
const bound = (n, a=0, b=1) => Math.min(b,Math.max(a,n));
const ease = n => { const k = bound(n); return k*k*(3-2*k); };
const {cue, track, count, fps} = vm.runInNewContext(read('src/js/aoi-hello.js')+'\nAoiHello',{bound,ease});
assert.equal(count,190);
assert.equal(fps,25);
assert.equal(track.duration, count/fps);
assert.equal(track.phones.length,28);
let end=0;
for (const [a,b] of track.phones) {
  assert.ok(end<=a && a<b && b<=track.duration);
  end=b;
}
const poses=Array.from({length:count},(_,i)=>cue(i/fps));
for (const q of poses) {
  for (const key of ['openHand','blink','mouth','shoulder','bow']) {
    assert.ok(q[key]>=0 && q[key]<=1, key);
  }
  for (const key of ['head','eyes','pitch','roll','sweep','follow']) {
    assert.ok(Math.abs(q[key])<=1,key);
  }
}
assert.ok(poses[7].eyes<0 && poses[7].head>.75);
assert.ok(poses[48].sweep<-.8 && poses[55].sweep>.7);
assert.ok(poses[65].openHand>.95);
assert.equal(poses[90].openHand,0);
assert.ok(poses[150].bow>.94);
assert.equal(poses.at(-1).mouth,0);
assert.equal(poses.at(-1).bow,0);
console.log('OK — script syntax, speech, eye lead, hand, bow and rest');
