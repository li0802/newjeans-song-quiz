import assert from 'node:assert/strict';
import test from 'node:test';
import {createBestScore} from '../mobile/cloud-progress.js';

const flushed=()=>new Promise(resolve=>setTimeout(resolve,25));
function memory(seed) {
  return {
    text:seed, writes:0,
    async read(){return {ok:true,exist:!!this.text,archive:this.text}},
    async write(text){this.text=text;this.writes++;return {ok:true}}
  };
}

test('无档开始，保存后新会话能恢复，较低成绩不会覆盖原纪录',async()=>{
  const storage=memory(null), score=createBestScore(null,storage);
  await score.start();
  score.record(200);
  score.record(230);
  await flushed();
  assert.equal(storage.writes,1);
  const again=createBestScore(null,storage);await again.start();
  assert.equal(again.best,230);
  again.record(100);await flushed();assert.equal(storage.writes,1);
});

test('慢读档期间已有本局成绩，取两者较大值',async()=>{
  for (const best of [100,680]){
    let resolve;
    const storage=memory(null);
    storage.read=()=>new Promise(r=>{resolve=r;});
    const state=createBestScore(null,storage),loading=state.start();
    state.record(310);
    assert.equal(state.best,310);
    resolve({ok:true,exist:true,archive:JSON.stringify({best})});
    await loading;await flushed();
    assert.equal(state.best,Math.max(310,best));
    assert.equal(storage.writes,best<310?1:0);
  }
});

test('无网或存档损坏时，保留当局得分，不覆写云端',async()=>{
  const warn=console.warn, errors=[];
  try{
    console.warn=(...args)=>errors.push(args[0]);
    for(const result of [{ok:false,message:'offline'},{ok:true,exist:true,archive:'{'},{ok:true,exist:true,archive:'{"best":-1}'}]){
      const storage=memory(null);storage.read=async()=>result;
      const game=createBestScore(null,storage);await game.start();
      game.record(310);await flushed();
      assert.equal(game.best,310);assert.equal(storage.writes,0);
    }
    assert.equal(errors.length,3);
  } finally {console.warn=warn;}
});

import {createQuiz} from '../mobile/quiz.js';

test('旧版最高分兼容。新存档保存近期题目，重开后的十题全换，低分照样更新轮换',async()=>{
  const storage=memory(JSON.stringify({best:900}));
  function session(){
    const game=createQuiz();
    const best=createBestScore(()=>{},storage,{
      snapshot:()=>game.rotation(),
      restore:rows=>game.restoreRotation(rows,false),
    });
    return {game,best};
  }
  const first=session();
  await first.best.start();
  assert.equal(first.best.best,900);
  for(let i=0;i<10;i++){
    first.game.choose(0);
    first.game.step(5);
  }
  first.best.record(first.game.score);
  first.best.changed();
  await flushed();
  assert.equal(storage.writes,1);
  const data=JSON.parse(storage.text);
  assert.equal(data.best,900);assert.equal(data.recent.length,10);
  const next=session();await next.best.start();
  const all=[...first.game.deck,...next.game.deck].map(q=>q.song);
  assert.equal(new Set(all).size,20);
  assert.equal(next.best.best,900);
  next.game.choose(1);next.best.changed();await flushed();
  assert.equal(JSON.parse(storage.text).recent.length,11);
});

test('曲目存档损坏时不写回，保留上一次的原始档案',async()=>{
  const warn=console.warn, seen=[];
  const storage=memory('{"best":123,"recent":[[9,99,2]]}'), game=createQuiz();
  const state=createBestScore(null,storage,{snapshot:()=>game.rotation(),restore:rows=>game.restoreRotation(rows)});
  try{
    console.warn=(...m)=>seen.push(m[0]);
    await state.start();
    state.record(460);
    state.changed();
    await flushed();
    assert.equal(storage.writes,0);assert.equal(state.best,460);
    assert.equal(storage.text,'{"best":123,"recent":[[9,99,2]]}');
    assert.equal(seen.length,1);
  }finally{console.warn=warn}
});
