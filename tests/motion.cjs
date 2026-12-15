require('./tracking.cjs');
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

// Repeating the greeting adds a glance without changing the one-shot ending.
assert.ok(Math.abs(cue(7.56).head)<.001);
assert.ok(cue(7.08,true).eyes>.46 && cue(7.08,true).head<.10);
for(const key of ['head','eyes','lean','pitch','roll','blink','mouth','bow']){
  assert.ok(Math.abs(cue(track.duration,true)[key]-cue(0)[key])<1e-6, key);
}
assert.ok(Math.min(...poses.map(p=>p.fore))>=.59);

// Evaluate both sides of each interior key. Monotone intervals must not
// acquire a stop, and the interpolator may not overshoot either endpoint.
const gestures=vm.runInNewContext(read('src/js/arms.js')+'\n({sheetGesture,sheetGestures})',{ease});
for(const [name,keys] of Object.entries(gestures.sheetGestures)){
  function value(t){return gestures.sheetGesture({side:-1},name,t);}
  const dt=1e-5;
  for(let j=1;j<keys.length;j++){
    const a=keys[j-1],b=keys[j];
    for(let k=0;k<3;k++){
      for(let s=1;s<20;s++){
        const q=value(a[0]+(b[0]-a[0])*s/20)[k];
        assert.ok(q>=Math.min(a[k+1],b[k+1])-1e-10 && q<=Math.max(a[k+1],b[k+1])+1e-10);
      }
      if(j===keys.length-1)continue;
      const v0=(value(b[0])[k]-value(b[0]-dt)[k])/dt;
      const v1=(value(b[0]+dt)[k]-value(b[0])[k])/dt;
      assert.ok(Math.abs(v0-v1)<.005, name+' tangent at '+b[0]);
      if((b[k+1]-a[k+1])*(keys[j+1][k+1]-b[k+1])>0)assert.ok(Math.abs(v0)>.0005);
    }
  }
}
console.log('OK — loop gaze, forearm projection and continuous arm speeds');
