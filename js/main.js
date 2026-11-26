/* Boot + screen flow (start, how-to, pause, win). */
(function (ISL) {
  'use strict';
  const A = ISL.assets, UI = ISL.ui, FX = ISL.fx, AU = ISL.audio;
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);

  /* Modals use CSS transitions so they still animate while GSAP's global timeline is paused. */
  function show(id, on) { $(id).classList.toggle('open', on); }
  function setScreen(name) { document.body.dataset.screen = name; }

  /* ---------- screen transitions ----------
     Every screen change runs under the wave wipe: the swap (resets, modals, which screen is
     shown) happens while the wave fully covers the stage, so nothing pops, flashes or visibly
     resets. `busy` swallows extra clicks and blocks pausing until the wave has passed. */
  let busy = false;
  function transition(swap, duration = 1.25) {
    if (busy) return;
    busy = true;
    AU.unlock();
    ISL.voice.stop();
    paused = false; document.body.removeAttribute('data-paused');
    gsap.globalTimeline.resume();                  // the wave itself runs on GSAP
    AU.resume();
    ISL.intro.wipe(() => {
      // screens swap instantly under the wave (no half-faded modal peeking out as it lifts)
      document.body.classList.add('no-fade');
      try { swap(); } catch (e) { console.error(e); }
      requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('no-fade')));
    }, duration).then(() => { busy = false; });
  }

  /* ---------- start screen ---------- */
  /** delay: hold the entrance until a covering wave starts to pass */
  function openStart(delay = 0) {
    setScreen('start');
    gsap.killTweensOf(['#start-logo', '#start-student', '#start-computer', '#start-tagline', '#btn-play']);
    $('screen-start').classList.add('open');
    const tl = gsap.timeline({ delay });
    tl.fromTo('#start-logo', { y: -60, opacity: 0, scale: 0.8 }, { y: 0, opacity: 1, scale: 1, duration: 0.8, ease: 'back.out(1.8)' })
      .fromTo('#start-student', { x: -120, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: 'power3.out' }, 0.3)
      .fromTo('#start-computer', { x: 120, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: 'power3.out' }, 0.4)
      .fromTo('#start-tagline', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4 }, 0.6)
      .fromTo(['#btn-play'], { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, stagger: 0.1, ease: 'back.out(2.2)' }, 0.7);
    AU.music('loop', 3);   // the intro cue hands over to the calm island loop
    gsap.delayedCall(delay + 1.2, () => { if (document.body.dataset.screen === 'start') { ISL.voice.stop(); ISL.voice.say('title'); } });
    UI.hand('btn-play', delay + 3.2);
    gsap.to('#start-student', { y: -10, duration: 1.4, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: delay + 1 });
    gsap.to('#start-computer', { y: -10, duration: 1.6, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: delay + 1.2 });
  }
  /** Swap to the game screen (called under the wave). */
  function enterGame(tutorial) {
    AU.music('loop', 2);
    hideWin();
    show('screen-start', false); show('screen-rules', false); show('screen-pause', false);
    setScreen('game');
    introBoard();
    if (ISL.tutorial.active && !tutorial) ISL.tutorial.finish(false);
    if (tutorial) ISL.tutorial.run(); else ISL.game.start();
  }
  const startGame = () => transition(() => enterGame(true));           // every new game starts with the live tutorial (it has a Skip button)
  const startTutorial = () => transition(() => enterGame(true));
  function introBoard() {
    gsap.fromTo('#board-wrap', { scale: 0.92, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: 'back.out(1.4)' });
    gsap.fromTo(['#topbar', '#card-student', '#card-computer', '#numberline', '#equation', '#tray', '#btn-roll'], { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.04, delay: 0.2 });
  }

  /* ---------- rules of the game ----------
     Mandatory: Play opens the rules first, each slide is read aloud, and only the last Next starts the game.
     The pause menu can reopen them (with a close button); the optional live tutorial is "How to play". */
  const RULE_LINES = ['rules_players', 'rules_roll', 'rules_move', 'rules_win'];
  let slide = 0, rulesMode = null;     // rulesMode: 'start' (before a game) | 'pause' (from the pause menu)
  function setSlide(i) {
    slide = Math.max(0, Math.min(RULE_LINES.length - 1, i));
    document.querySelectorAll('.rules-slide').forEach((s, k) => s.classList.toggle('on', k === slide));
    document.querySelectorAll('#rules-dots i').forEach((d, k) => d.classList.toggle('on', k === slide));
    $('rules-prev').style.visibility = slide === 0 ? 'hidden' : 'visible';
    UI.hand('rules-next', 3);
    ISL.voice.stop(); ISL.voice.say(slide === 0 ? ['rules_intro', RULE_LINES[0]] : RULE_LINES[slide]);
  }
  function openRules(mode) {
    if (busy) return;
    rulesMode = mode;
    const inGame = document.body.dataset.screen === 'game';
    $('rules-close').style.display = inGame ? '' : 'none';   // before a game there is no way past them but through
    if (inGame) {
      show('screen-pause', false);
      if (!paused) pauseGame(true, false);
      ISL.voice.resume();                                              // the pause froze the speech engine; the rules need it
    }
    if (!inGame) gsap.set('#start-logo', { opacity: 0 });   // the title behind the sheet would only add clutter
    show('screen-rules', true);
    setSlide(0);
  }
  function closeRules() { ISL.voice.stop(); show('screen-rules', false); if (paused && document.body.dataset.screen === 'game') show('screen-pause', true); rulesMode = null; }
  function rulesNext() {
    if (slide < RULE_LINES.length - 1) return setSlide(slide + 1);
    if (rulesMode === 'start') { rulesMode = null; show('screen-rules', false); startTutorial(); }
    else if (rulesMode === 'howto') { rulesMode = null; ISL.voice.stop(); show('screen-rules', false); startTutorial(); }   // rules first, then the live walkthrough
    else closeRules();
  }
  const rulesOpen = () => $('screen-rules').classList.contains('open');

  /* ---------- pause ---------- */
  let paused = false;
  function pauseGame(on, showMenu = true) {
    if (document.body.dataset.screen !== 'game' || busy) return;
    paused = on;
    on ? gsap.globalTimeline.pause() : gsap.globalTimeline.resume();
    on ? ISL.voice.pause() : ISL.voice.resume();
    on ? AU.pause() : AU.resume();
    document.body.toggleAttribute('data-paused', on);
    if (showMenu) show('screen-pause', on);
  }

  /* ---------- win ---------- */
  function showWin(who) {
    setScreen('win');
    $('win-art').src = A.url(who === 'student' ? 'ui/screens/student-win' : 'ui/screens/computer-win');
    $('win-title').textContent = who === 'student' ? 'You reached +50!' : 'Computer reached +50!';
    const stars = ISL.game.G.stars;
    $('win-sub').innerHTML = (who === 'student' ? 'Integer champion!' : 'So close!') +
      (stars ? ` <span class="win-stars">You earned <b>${stars} ★</b></span>` : '');
    AU.play(who === 'student' ? 'win' : 'lose');
    $('screen-win').classList.add('open');
    gsap.fromTo('#win-art', { scale: 0.5, opacity: 0, y: 40 }, { scale: 1, opacity: 1, y: 0, duration: 0.7, ease: 'back.out(1.7)' });
    gsap.fromTo(['#win-title', '#win-sub', '#btn-again', '#btn-win-home'], { opacity: 0, y: 20 }, { opacity: 1, y: 0, stagger: 0.1, delay: 0.4, duration: 0.4 });
    gsap.fromTo('#win-rays', { rotation: 0 }, { rotation: 360, duration: 30, ease: 'none', repeat: -1 });
    if (who === 'student') FX.confetti($('confetti'));
  }
  function hideWin() { $('screen-win').classList.remove('open'); $('confetti').innerHTML = ''; gsap.killTweensOf('#win-rays'); }

  /** Back to the start screen (called under the wave). */
  function enterHome() {
    if (ISL.tutorial.active) ISL.tutorial.finish(false, false);   // left early: offer it again next time
    hideWin(); show('screen-pause', false); show('screen-rules', false);
    ISL.game.reset();
    openStart(0.3);
  }
  const goHome = () => transition(enterHome);

  /* ---------- debug overlay (?debug) ---------- */
  function debugOverlay() {
    const o = $('debug-overlay'); o.hidden = false;
    const r = ISL.layout.rect('board-wrap');
    const k = r.h / 1000;
    let html = '';
    for (let n = -50; n <= 50; n++) {
      const a = ISL.board.anchor(n);
      html += `<i class="dbg-dot" style="left:${r.x + a.x * k}px;top:${r.y + a.y * k}px"></i>`;
    }
    Object.values(ISL.layout.rects).forEach(rc => { html += `<b class="dbg-rect" style="left:${rc.x}px;top:${rc.y}px;width:${rc.w}px;height:${rc.h}px"></b>`; });
    o.innerHTML = html;
  }

  /* ---------- tap to start ----------
     Browsers keep audio locked until the first tap or click, and the intro has full sound design,
     so it waits behind a single tap. That tap unlocks audio, then the intro plays. */
  function tapToStart(go) {
    setScreen('tap');
    const scr = $('screen-tap'); scr.classList.add('open');
    ISL.hero.play($('tap-logo'));
    UI.hand('btn-tap', 3.2);
    const bub = $('tap-bubbles');
    for (let i = 0; i < 18; i++) {
      const b = document.createElement('i'), sz = 14 + Math.random() * 40;
      Object.assign(b.style, { left: Math.random() * 100 + '%', width: sz + 'px', height: sz + 'px',
        animationDuration: 5 + Math.random() * 6 + 's', animationDelay: -Math.random() * 10 + 's' });
      bub.appendChild(b);
    }
    let done = false;
    const start = e => {
      if (done) return; done = true;
      if (e) e.preventDefault();
      AU.unlock(); AU.play('click');
      gsap.to(scr, { opacity: 0, duration: 0.35, onComplete: () => { scr.classList.remove('open'); scr.style.opacity = ''; ISL.hero.stop(); bub.innerHTML = ''; } });
      go();
    };
    $('btn-tap').addEventListener('pointerdown', start, { once: true });   // only the button starts it, not a click anywhere
    window.addEventListener('keydown', function k(e) { if (e.code === 'Space' || e.code === 'Enter') { window.removeEventListener('keydown', k); start(e); } });
  }

  /* ---------- boot ---------- */
  async function boot() {
    ISL.layout.init();
    AU.init();
    await A.preloadAll(p => { $('loader-bar').firstElementChild.style.width = Math.round(p * 100) + '%'; });
    if (document.fonts && document.fonts.ready) { try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]); } catch (e) {} }
    ISL.board.build();
    // switching orientation changes the board's aspect: rebuild it and put the tokens back
    ISL.layout.onChange.push(() => { ISL.board.build(); ISL.game.arrange && ISL.game.arrange(0); UI.sizeDice(); if (params.has('debug')) debugOverlay(); });
    ISL.voice.init();
    document.querySelectorAll('.game-title').forEach(el => { if (el.id === 'tap-logo') ISL.hero.build(el); else el.innerHTML = UI.titleHTML(); });
    UI.buildDice();
    ISL.game.init();
    ISL.answer.init();
    ISL.tutorial.init();
    UI.initButtons();
    ISL.game.reset();
    FX.ambient();
    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => FX.ambient(), 300); });

    // flag cloth flutter
    gsap.to('.flag-cloth', { skewY: 6, scaleX: 0.92, duration: 0.6, yoyo: true, repeat: -1, ease: 'sine.inOut', transformOrigin: '0% 50%' });
    gsap.to('.crab', { x: 6, duration: 0.9, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    gsap.to('.weed', { skewX: 8, duration: 1.8, yoyo: true, repeat: -1, ease: 'sine.inOut', transformOrigin: '50% 100%' });

    // wire buttons
    $('btn-play').addEventListener('click', () => openRules('start'));
    $('btn-rules').addEventListener('click', () => openRules('pause'));
    $('btn-help').addEventListener('click', () => openRules('howto'));
    $('rules-close').addEventListener('click', closeRules);
    $('rules-next').addEventListener('click', rulesNext);
    $('rules-prev').addEventListener('click', () => setSlide(slide - 1));
    $('btn-pause').addEventListener('click', () => pauseGame(true));
    $('btn-back').addEventListener('click', () => pauseGame(true));   // Back opens the menu: Resume, Restart or Home
    $('btn-resume').addEventListener('click', () => pauseGame(false));
    $('btn-restart').addEventListener('click', () => transition(() => enterGame(true)));
    $('btn-home').addEventListener('click', goHome);
    $('btn-again').addEventListener('click', () => transition(() => enterGame(true)));
    $('btn-win-home').addEventListener('click', goHome);
    window.addEventListener('keydown', e => {
      if (e.code !== 'Escape' || document.body.dataset.screen !== 'game' || busy) return;
      if (rulesOpen()) { if (document.body.dataset.screen === 'game') closeRules(); }   // Esc closes the rules sheet instead of un-pausing underneath it
      else pauseGame(!paused);
    });

    // minimise / switch tab: a game in progress pauses itself (menu up, music and voice frozen); other screens just go quiet
    const goQuiet = () => {
      if (document.body.dataset.screen === 'game' && !paused && !busy) pauseGame(true);
      else if (!paused) { AU.pause(); ISL.voice.pause(); }
    };
    window.addEventListener('blur', goQuiet);                       // another window took focus
    window.addEventListener('focus', () => { if (!paused && !document.hidden) { AU.resume(); ISL.voice.resume(); } });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (document.body.dataset.screen === 'game' && !paused && !busy) pauseGame(true);
        else if (!paused) { AU.pause(); ISL.voice.pause(); }
      } else if (!paused) { AU.resume(); ISL.voice.resume(); }
    });

    gsap.to('#loader', { opacity: 0, duration: 0.4, onComplete: () => $('loader').remove() });
    if (params.has('fast')) gsap.globalTimeline.timeScale(+params.get('fast') || 4);
    if (params.has('debug')) debugOverlay();
    if (params.has('tutorial')) startTutorial();
    else if (params.has('play')) { setScreen('game'); $('screen-start').classList.remove('open'); ISL.game.start(); }
    else if (params.has('nointro')) openStart();
    else tapToStart(() => { setScreen('intro'); $('screen-intro').classList.add('open'); gsap.delayedCall(0.15, () => ISL.intro.play(() => openStart(0.35))); });
  }

  ISL.main = { showWin, startGame, startTutorial, goHome, debugOverlay, transition, enterGame, get busy() { return busy; } };
  window.addEventListener('DOMContentLoaded', boot);
})(window.ISL);
