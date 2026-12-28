import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync,statSync,readdirSync} from 'node:fs';
import {createQuiz,makeDeck,clipURL,clipKey,TOTAL} from '../mobile/quiz.js';
import {cells,captions,edge} from '../mobile/covers.js';
import {names,takes,waves} from '../mobile/songs.js';
import {createPlayer} from '../mobile/player.js';

function seed(x) {
  return ()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296};
}

test('模拟连续 5000 局，任意相邻 20 题不重歌名，下次出现的同一首歌会换段，159 个片段都可达',()=>{
  const g=createQuiz(seed(22)), seen=new Set(), last=[], takesBySong=new Map(), freq=names.map(()=>0);
  for(let n=0;n<5000;n++){
    const deck=g.deck;
    assert.equal(deck.length,TOTAL);
    assert.deepEqual(deck.map(q=>q.seconds),[6,6,6,4,4,4,4,2,2,2]);
    assert.equal(new Set(deck.map(q=>q.song)).size,TOTAL);
    let slots=[0,0,0,0], counts=names.map(()=>0), backing=0;
    for(let i=0;i<TOTAL;i++) {
      const q=g.current;
      assert.equal(q,deck[i]);
      assert.ok(!last.slice(-19).includes(q.song));
      last.push(q.song);
      if(last.length===21 && n===2)assert.equal(new Set(last).size,21);
      if(last.length>=24)assert.equal(new Set(last.slice(-24)).size,21);
      if(last.length>24)last.shift();
      assert.ok(takes[q.song-1].includes(q.take));
      assert.notEqual(takesBySong.get(q.song),q.take);
      if(q.take===takes[q.song-1][2]){
        backing++;
        assert.ok(takesBySong.has(q.song));
      }
      freq[q.song-1]++;
      takesBySong.set(q.song,q.take);
      assert.equal(q.choices.length,4);
      assert.equal(new Set(q.choices).size,4);
      assert.ok(q.choices.every(id=>!!names[id-1]));
      assert.ok(q.choices.includes(q.song));
      for(const id of q.choices){
        counts[id-1]++;
        assert.ok(!deck[i-1]?.choices.includes(id));
        assert.ok(!deck[i-2]?.choices.includes(id));
      }
      slots[q.choices.indexOf(q.song)]++;
      seen.add(clipKey(q));
      answer(g,i%3!==0);
    }
    assert.ok(counts.every(c=>c===1||c===2));
    assert.ok(backing<=2);
    assert.deepEqual(slots.sort(),[2,2,3,3]);
    assert.ok(g.rotation().length<=42);
    g.reset();
  }
  assert.equal(seen.size,159);
  assert.ok(Math.min(...freq)>2200 && Math.max(...freq)<2550);
});

test('21 个歌名、39 个录音、159 段音频全部有对应波形、封面、版本和时长',()=>{
  const data=JSON.parse(readFileSync(new URL('./clips.json',import.meta.url)));
  const covers=JSON.parse(readFileSync(new URL('./library/covers.json',import.meta.url)));
  assert.equal(names.length,21);
  assert.equal(new Set(names).size,names.length);
  assert.equal(data.length,159);
  assert.equal(new Set(data.map(r=>r.album+'/'+r.source)).size,39);
  assert.equal(new Set(data.map(r=>r.sha256)).size,159);
  assert.equal(readdirSync(new URL('../mobile/assets/clips/',import.meta.url)).length,159);
  assert.equal(takes.flat().length,53);
  assert.equal(cells.length,53);
  assert.equal(new Set(cells).size,13);
  assert.equal(edge,320);
  assert.notEqual(cells[16],cells[37]);
  for(let song=1;song<=names.length;song++){
    for(const take of takes[song-1])for(const seconds of [6,4,2]){
      const q={song,take,seconds};
      const name=clipKey(q);
      const cue=data.find(r=>r.file===name+'.mp3');
      const file=new URL('../mobile/'+clipURL(q),import.meta.url);
      assert.equal(statSync(file).size,cue.bytes);
      assert.equal(cue.song,song);
      assert.equal(cue.take,take);
      assert.equal(cue.seconds,seconds);
      const link=covers[take-1];
      assert.equal(link.take,take);
      assert.equal(link.album,cue.album);assert.equal(link.source,cue.source);
      assert.equal(link.cell,cells[take-1]);
      assert.ok(captions[take-1].endsWith(cue.kind));
      assert.ok(cue.album.includes(captions[take-1].slice(0,4)));
      assert.equal(cue.samples,seconds*8000);
      assert.ok(cue.lufs>=-16&&cue.lufs<=-14&&cue.peak_dbtp<-1&&cue.first_db>=-27&&cue.min_db>=-34);
      assert.equal(waves[name].length,41);
      assert.ok(waves[name].every(n=>n>0&&n<=32));
      for(const alt of data)if(alt.file!==cue.file && alt.album===cue.album && alt.source===cue.source)
        assert.ok(cue.start+seconds<=alt.start+.001||alt.start+alt.seconds<=cue.start+.001);
    }
  }
});

test('存档恢复后接续轮换，慢读档保留当前试听、已作答题与计分',()=>{
  const g=createQuiz(seed(404));
  for(let i=0;i<10;i++)answer(g,true);
  const seq=g.rotation();
  for(let i=0;i<100;i++){
    const next=createQuiz(seed(i));
    next.restoreRotation(seq);
    assert.equal(new Set(seq.map(a=>a[0]).concat(next.deck.map(x=>x.song))).size,20);
    const late=createQuiz(seed(818+i));
    for(let j=0;j<i%9;j++)answer(late,true);
    const first=late.current, score=late.score, answered=late.history.slice();
    late.restoreRotation(seq,true);
    assert.equal(late.current,first);assert.equal(late.score,score);
    assert.deepEqual(late.history,answered);
    assert.equal(new Set(late.deck.map(q=>q.song)).size,10);
    assert.ok(late.deck.slice(late.index+1).every(q=>!seq.some(row=>row[0]===q.song)));
    assert.throws(()=>late.restoreRotation([[1000,10,6]]));
    assert.throws(()=>late.restoreRotation([[1,1,9]]));
    assert.throws(()=>late.restoreRotation([null]));
    assert.throws(()=>late.restoreRotation([[1,2,4]]));
  }
});

function answer(g,win) {
  const index=g.current.choices.indexOf(g.current.song);
  assert.ok(g.choose(win?index:(index+1)%4));
  assert.equal(g.phase,'reveal');
  assert.equal(g.choose(index),false);
  assert.equal(g.step(g.wait-.1),null);
  g.step(.11);
}

test('全对、全错、答错中断、拒绝重复判题、结算后重开',()=>{
  const g=createQuiz(seed(1));
  for(const x of [-1,4,99,NaN,1.5,null])assert.equal(g.choose(x),false);
  for(let i=0;i<10;i++)answer(g,true);
  assert.equal(g.score,1350);
  assert.equal(g.correct,10);
  assert.equal(g.longest,10);
  assert.equal(g.phase,'result');
  assert.equal(g.choose(1),false);
  assert.equal(g.step(10),null);
  g.reset();
  assert.equal(g.score,0);assert.equal(g.history.length,0);
  assert.equal(g.phase,'guess');assert.equal(g.index,0);
  for(let i=0;i<10;i++)answer(g,false);
  assert.equal(g.score,0);assert.equal(g.correct,0);
  assert.equal(g.longest,0);assert.equal(g.phase,'result');
  g.reset();
  for(const bit of [1,1,1,0,1,1,0,0,0,1])answer(g,!!bit);
  assert.equal(g.score,640);assert.equal(g.correct,6);assert.equal(g.longest,3);
  assert.equal(g.history.length,TOTAL);
  assert.deepEqual(g.history.map(r=>r.points),[100,110,120,0,100,110,0,0,0,100]);
});

test('纯播放器状态测试，暂停/恢复、听完再听、换歌释放、中断嵌套、失败可重试',()=>{
  const opened=[];
  function transport(){
    const a={currentTime:0,starts:0,stops:0,destroyed:false,
       onPlay(fn){this.start=fn},onEnded(fn){this.end=fn},onError(fn){this.err=fn},
       play(){this.starts++;this.start()},pause(){this.stops++},seek(s){this.currentTime=s},
       stop(){this.stops++},destroy(){this.destroyed=true}};
    opened.push(a);return a;
  }
  const player=createPlayer(()=>{},transport),q={song:9,seconds:4};
  player.play(q);
  const first=opened[0];first.currentTime=2;player.tick(.02);
  assert.equal(player.progress,.5);
  player.setHidden(true);player.setInterrupted(true);
  assert.equal(player.status,'paused');
  player.setHidden(false);assert.equal(player.status,'paused');
  player.setInterrupted(false);assert.equal(player.status,'playing');assert.equal(first.starts,2);
  player.pause();player.setHidden(true);player.setHidden(false);
  assert.equal(player.status,'paused');
  player.toggle(q);first.end();assert.equal(player.status,'ended');
  player.toggle(q);assert.equal(opened.length,1);assert.equal(player.progress,0);assert.equal(first.starts,4);
  player.play({song:4,seconds:6});assert.ok(first.destroyed);first.end();first.err();
  assert.equal(player.status,'playing');
  opened[1].err();assert.equal(player.status,'error');assert.ok(opened[1].destroyed);
  player.play(q);assert.equal(player.status,'playing');player.reset();
  assert.equal(player.status,'idle');assert.ok(opened.every(s=>s.destroyed));
});
