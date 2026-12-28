import { names, takes } from './songs.js';

const repertoire=names.map((_,i)=>i+1);
export const TOTAL = 10;
export const format2 = n => String(n).padStart(2,'0');
export const clipKey = q => format2(q.take || q.song) + '-' + q.seconds;
export const clipURL = q => 'assets/clips/' + clipKey(q) + '.mp3';
export const titleOf = n => names[n-1];

function shuffle(list, random) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const old = a[i];
    a[i] = a[j];
    a[j] = old;
  }
  return a;
}

// 保留最近两轮曲库的简短记录。每次出题避开前 19 个歌名，优先补齐还没听过的歌。
const WINDOW=TOTAL*2-1;
const LIMIT=2*repertoire.length;
function nextSong(played,random){
  const recent=played.slice(-WINDOW);
  const eligible=repertoire.filter(s=>!recent.includes(s));
  const overdue=eligible.filter(s=>!played.slice(-23).includes(s));
  const pool=overdue.length?overdue:eligible;
  return pool[Math.floor(random()*pool.length)];
}

// 同一歌名重新出现时至少换一个录音或时段。第一次听都有歌声，之后每局最多两道伴奏题。
function chooseTake(song,previous,allowBacking,random){
  const options=takes[song-1];
  const prior=previous.filter(q=>q.song===song);
  if(!prior.length)return options[random()<.24?1:0];
  const last=prior[prior.length-1].take;
  if(allowBacking && options[2] && last!==options[2] && random()<.43)return options[2];
  if(last===options[2] && prior.length>1)return prior[prior.length-2].take===options[0]?options[1]:options[0];
  return last===options[0]?options[1]:options[0];
}

// 把十个正解各分配为另一个题目的干扰项，间隔至少三题。
// 其余 11 首分配到 20 个位置，每个歌名一局最多显示两次。
function alternatives(order,random){
  const offset=3+Math.floor(random()*5);
  const peers=order.map((_,i)=>(i+offset)%TOTAL);
  for(let i=0;i<TOTAL;i++){
    const j=Math.floor(random()*TOTAL);
    if(Math.abs(peers[j]-i)>=3 && Math.abs(peers[i]-j)>=3)
      [peers[i],peers[j]]=[peers[j],peers[i]];
  }
  const others=shuffle(repertoire.filter(id=>!order.includes(id)),random);
  const rest=shuffle(others,random);
  while(others.length<2*TOTAL){
    const avoid=others.slice(-5);
    const j=rest.findIndex(id=>!avoid.includes(id));
    others.push(rest.splice(j,1)[0]);
  }
  return peers.map((n,i)=>shuffle([order[n],others[2*i],others[2*i+1]],random));
}

export function makeDeck(random=Math.random, previous=[], locked=[], existing=[]) {
  const order=locked.map(q=>q.song);
  const played=previous.map(q=>q.song).concat(order);
  while(order.length<TOTAL){
    const song=nextSong(played,random);
    played.push(song);
    order.push(song);
  }
  const slots=existing.length===TOTAL?existing.map(q=>q.choices.indexOf(q.song)):
    shuffle([0,1,2,3,0,1,2,3,...shuffle([0,1,2,3],random).slice(0,2)],random);
  const extras=alternatives(order,random);
  const deck=locked.slice();
  let backing=deck.filter(q=>q.take===takes[q.song-1][2]).length;
  for(let i=deck.length;i<TOTAL;i++) {
    const song=order[i];
    const take=chooseTake(song,previous,backing<2,random);
    if(take===takes[song-1][2])backing++;
    const choices=extras[i];
    choices.splice(slots[i],0,song);
    deck.push({song,take,choices,seconds:i<3?6:i<7?4:2});
  }
  return deck;
}

function decodeRotation(rows) {
  if(!Array.isArray(rows) || rows.length>LIMIT)throw Error('无效的曲目存档');
  return rows.map(entry=>{
    if(!Array.isArray(entry)||entry.length!==3)throw Error('无效的曲目记录');
    const [song,take,seconds]=entry;
    if(!Number.isInteger(song)||!takes[song-1]?.includes(take)||![2,4,6].includes(seconds))
      throw Error('曲目记录超出曲库');
    return {song,take,seconds};
  });
}

export function createQuiz(random = Math.random) {
  let previous=[];
  const game = {
    round: 0, phase: 'guess', deck: [], index: 0, history: [], score: 0, correct: 0,
    streak: 0, longest: 0, wait: 0, elapsed: 0, newBest: false,
    get current() { return this.deck[this.index]; },
    get last() { return this.history[this.history.length-1]; },
    rotation() {
      return previous.concat(this.history).slice(-LIMIT).map(q=>[q.song,q.take,q.seconds]);
    },
    restoreRotation(rows,started=false) {
      const restored=decodeRotation(rows);
      previous=restored.concat(previous).slice(-LIMIT);
      // 慢读档不能切掉正在播放或已经揭晓的题。余下题目沿用原来的正确答案位置。
      const fixed=started||this.index>0||this.phase!=='guess'?this.index+1:0;
      if(fixed<TOTAL)this.deck=makeDeck(random,previous,this.deck.slice(0,fixed),this.deck);
    },
    reset() {
      previous=previous.concat(this.history).slice(-LIMIT);
      this.deck=makeDeck(random,previous);
      this.round += 1;
      this.history = [];
      this.index = this.correct = this.streak = this.longest = this.score = 0;
      this.wait = this.elapsed = 0;
      this.newBest = false;
      this.phase = 'guess';
    },
    choose(slot) {
      if (this.phase !== 'guess' || !Number.isInteger(slot) || slot<0 || slot>=4) return false;
      const pick = this.current.choices[slot];
      const hit = pick === this.current.song;
      this.streak = hit ? this.streak + 1 : 0;
      this.longest = Math.max(this.longest, this.streak);
      const points = hit ? 100 + Math.min(5,this.streak-1)*10 : 0;
      this.score += points;
      if (hit) this.correct++;
      this.wait = hit ? 1.4 : 2.05;
      this.elapsed = 0;
      this.phase = 'reveal';
      this.history.push({ ...this.current, pick, hit, points });
      return true;
    },
    step(seconds) {
      if (this.phase !== 'reveal') return null;
      this.elapsed += seconds;
      if (this.elapsed < this.wait) return null;
      if (this.index === TOTAL-1) {
        this.phase = 'result';
      } else {
        this.index++;
        this.phase = 'guess';
      }
      return this.phase;
    },
  };
  game.reset();
  return game;
}
