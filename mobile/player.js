import {clipURL} from './quiz.js';

// 每次播放只留一个播放器。旧片段晚到的事件不能停止下一首。
export function createPlayer(notify, factory = () => dy.createInnerAudioContext()) {
  let audio = null;
  let resumeAfterPause = false;
  let waiting = 0;
  let hidden = false;
  let interrupted = false;

  function release() {
    const old = audio;
    audio = null;
    if (!old) return;
    try { old.stop(); } catch (_) {}
    try { old.destroy(); } catch (_) {}
  }
  function failed() {
    release();
    player.status = 'error';
    resumeAfterPause = false;
    notify();
  }
  function readPosition() {
    let t = 0;
    try { t = audio?.currentTime; } catch (_) {}
    if (player.live && Number.isFinite(t) && t>0) {
      player.heard = true;
      player.position = Math.min(player.seconds, t);
      if (player.status === 'loading') player.status = 'playing';
    }
  }
  function begin() {
    if (!audio) return;
    waiting = 0;
    player.status = 'loading';
    const source = audio;
    try {
      const p = source.play();
      if (p?.catch) p.catch(()=>{ if (audio === source) failed(); });
    } catch (_) { failed(); }
    notify();
  }
  function changeVisibility() {
    if (hidden || interrupted) {
      if (player.live) {
        resumeAfterPause = true;
        player.pause();
      }
    } else if(resumeAfterPause) {
      resumeAfterPause = false;
      if (audio && player.status === 'paused') begin();
    }
  }
  const player = {
    seconds: 1, status: 'idle', position: 0, heard: false, url: '',
    get live() { return this.status === 'playing' || this.status === 'loading'; },
    get progress() { return this.position/this.seconds; },
    reset() {
      release();
      this.heard = false;
      this.position = 0;
      this.status = 'idle';
      this.url = '';
      resumeAfterPause = false;
    },
    play(question) {
      if (hidden || interrupted) return;
      const url = clipURL(question);
      if (url === this.url && this.status === 'paused' && audio) {
        begin();
        return;
      }
      if (url === this.url && this.status === 'ended' && audio) {
        // 重听同一道题复用已解码的音轨，答题、换歌和卸载时再释放。
        try { audio.seek(0); this.position = 0; begin(); return; } catch (_) {}
      }
      if (url !== this.url) this.heard = false;
      release();
      this.url = url;
      this.position = 0;
      this.seconds = question.seconds;
      resumeAfterPause = false;
      try {
        const source = audio = factory();
        const listen = (fn) => () => { if (audio === source) fn(); };
        source.loop = false;
        source.autoplay = false;
        source.onError(listen(failed));
        source.onPlay(listen(()=>{
          if (hidden || interrupted || this.status === 'paused') {
            source.pause();
            return;
          }
          this.status = 'playing';
          this.heard = true;
          notify();
        }));
        source.onEnded(listen(()=>{
          this.status = 'ended';
          this.heard = true;
          this.position = this.seconds;
          notify();
        }));
        source.onTimeUpdate?.(listen(readPosition));
        source.src = url;
        begin();
      } catch (_) { failed(); }
    },
    pause() {
      if (!audio || !this.live) return;
      readPosition();
      this.status = 'paused';
      try { audio.pause(); } catch (_) { failed(); }
      notify();
    },
    toggle(question) {
      if (this.live && this.url === clipURL(question)) this.pause();
      else this.play(question);
    },
    setHidden(value) { hidden = value; changeVisibility(); },
    setInterrupted(value) { interrupted = value; changeVisibility(); },
    tick(dt) {
      if (!this.live) return;
      const previous = this.position;
      readPosition();
      waiting = this.position > previous ? 0 : waiting + dt;
      // 个别宿主没有发出 ended，最后一个时间点接近结尾时也能重新播放。
      if (waiting>0.6 && this.position >= this.seconds - .16) {
        this.position = this.seconds;
        this.status = 'ended';
        release();
        notify();
      } else if (waiting>5) failed();
    }
  };
  return player;
}
