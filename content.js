/**
 * InstaKontrol - Instagram video kontrol çubuğu
 * Ekranda oynayan videoyu (reels, story, gönderi) bulur ve üstüne tek bir yüzen çubuk koyar:
 * saniye çubuğu, ±N sn sarma, oynat/durdur, ses (%300'e kadar yükseltme), sessiz, hız.
 *
 * Çubuk document.body'ye eklenir (Instagram'ın React ağacının dışında), bu yüzden
 * üzerine tıklamak story'yi geçirmez / reels'i durdurmaz.
 */
(() => {
  if (window.__INSTA_KONTROL__) return;
  window.__INSTA_KONTROL__ = true;

  // --- 1. AYARLAR ---
  const DEFAULTS = {
    enabled: true,
    volume: 1,          // 0..maxBoost (1 = %100)
    muted: false,
    speed: 1,
    rememberVolume: true,
    maxBoost: 3,        // 1 = yükseltme yok, 3 = %300
    seekStep: 5,
    position: 'bottom'  // 'bottom' | 'top'
  };
  let settings = { ...DEFAULTS };
  const store = (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) || null;

  function save(partial) {
    Object.assign(settings, partial);
    try { store && store.set(partial); } catch (e) {}
  }

  if (store) {
    store.get(DEFAULTS, (s) => {
      settings = { ...DEFAULTS, ...s };
      if (active) applyRemembered(active);
      render();
    });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      for (const [k, { newValue }] of Object.entries(changes)) settings[k] = newValue;
      if (active && (changes.maxBoost || changes.volume)) applyVolume(active);
      render();
    });
  }

  // --- 2. SES YÜKSELTME (Web Audio) ---
  // video.volume en fazla 1'dir; %100 üstü için video → GainNode → hoparlör.
  // Yalnızca blob: (MediaSource) videolarda: başka kökenden gelen mp4'te Web Audio sessiz çıkar.
  let audioCtx = null;
  const gains = new WeakMap();

  function canBoost(v) {
    return gains.has(v) || (v.currentSrc || v.src || '').startsWith('blob:');
  }

  function maxVolumeFor(v) {
    return canBoost(v) ? Math.max(1, settings.maxBoost) : 1;
  }

  // Sayfaya en az bir kez tıklandı/tuşa basıldı mı? (Chrome bunsuz sesi açtırmaz, AudioContext başlatmaz)
  function hasActivation() {
    return !navigator.userActivation || navigator.userActivation.hasBeenActive;
  }

  function ensureGain(v) {
    if (gains.has(v)) return gains.get(v);
    // Etkileşimsiz oluşturulan AudioContext askıda kalır ve videoyu tamamen susturur
    if (!canBoost(v) || !hasActivation()) return null;
    try {
      audioCtx = audioCtx || new AudioContext();
      const src = audioCtx.createMediaElementSource(v);
      const gain = audioCtx.createGain();
      src.connect(gain).connect(audioCtx.destination);
      gains.set(v, gain);
      return gain;
    } catch (e) {
      console.warn('[InstaKontrol] Ses yükseltme açılamadı:', e);
      return null;
    }
  }

  // Ayarlardaki ses/sessiz değerini videoya uygula
  function applyVolume(v) {
    const vol = Math.min(Math.max(settings.volume, 0), maxVolumeFor(v));
    const gain = gains.get(v) || (vol > 1 ? ensureGain(v) : null);
    v.__igcExpect = { muted: settings.muted };
    if (gain) {
      v.volume = 1;
      gain.gain.value = vol;
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    } else {
      v.volume = Math.min(vol, 1);
    }
    // Sayfayla hiç etkileşim yokken sesi açmak Chrome'da otomatik oynatmayı durdurur;
    // o durumda ilk tıklamada (aşağıdaki dinleyici) yeniden uygulanır
    if (settings.muted || hasActivation()) v.muted = settings.muted;
    else v.__igcExpect = { muted: v.muted };
  }

  // Tarayıcı yeniden açıldığında: ilk tıklama/tuşta kayıtlı ses ayarını (sesi aç, %100 üstü) uygula
  let appliedAfterActivation = false;
  ['pointerdown', 'keydown'].forEach((type) => {
    window.addEventListener(type, () => {
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      if (appliedAfterActivation || !active || !settings.rememberVolume) return;
      appliedAfterActivation = true;
      // Etkinleşme bu olay sırasında verilir; hemen ardından uygula
      setTimeout(() => {
        if (active) applyVolume(active);
        render();
      }, 0);
    }, true);
  });

  function applyRemembered(v) {
    if (settings.rememberVolume) applyVolume(v);
    if (v.playbackRate !== settings.speed) v.playbackRate = settings.speed;
  }

  // --- 3. ARAYÜZ ---
  const ICONS = {
    play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M12 5V1L7 6l5 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z"/></svg>',
    fwd: '<svg viewBox="0 0 24 24"><path d="M12 5V1l5 5-5 5V7a6 6 0 1 0 6 6h2a8 8 0 1 1-8-8z"/></svg>',
    vol: '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>',
    mute: '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9zm18.6 1.4-1.4-1.4L18 11.2 15.8 9l-1.4 1.4 2.2 2.2-2.2 2.2 1.4 1.4 2.2-2.2 2.2 2.2 1.4-1.4-2.2-2.2z"/></svg>'
  };
  const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

  const bar = document.createElement('div');
  bar.className = 'igc-bar';
  bar.innerHTML = `
    <div class="igc-row igc-seek-row">
      <span class="igc-time" data-ref="cur">0:00</span>
      <input class="igc-range igc-seek" data-ref="seek" type="range" min="0" max="100" step="0.01" value="0" aria-label="Video konumu">
      <span class="igc-time" data-ref="dur">0:00</span>
    </div>
    <div class="igc-row">
      <button class="igc-btn" data-action="back" data-ref="backBtn">${ICONS.back}<span class="igc-step" data-ref="backStep">5</span></button>
      <button class="igc-btn igc-play" data-action="toggle" data-ref="playBtn" aria-label="Oynat/Durdur">${ICONS.pause}</button>
      <button class="igc-btn" data-action="fwd" data-ref="fwdBtn">${ICONS.fwd}<span class="igc-step" data-ref="fwdStep">5</span></button>
      <span class="igc-spacer"></span>
      <button class="igc-btn" data-action="mute" data-ref="muteBtn" aria-label="Sessiz">${ICONS.vol}</button>
      <input class="igc-range igc-vol" data-ref="vol" type="range" min="0" max="300" step="1" value="100" aria-label="Ses seviyesi">
      <span class="igc-pct" data-ref="pct">100%</span>
      <button class="igc-btn igc-speed" data-action="speed" data-ref="speedBtn" aria-label="Hız">1x</button>
    </div>
  `;
  const ui = {};
  bar.querySelectorAll('[data-ref]').forEach((el) => { ui[el.dataset.ref] = el; });
  document.body.appendChild(bar);

  let active = null;
  let seeking = false;

  function fmt(t) {
    if (!isFinite(t) || t < 0) t = 0;
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  // Seçili kısmı dolu gösteren arka plan (range'in sol tarafı)
  function paintRange(input) {
    const pct = ((input.value - input.min) / (input.max - input.min || 1)) * 100;
    input.style.setProperty('--igc-fill', `${pct}%`);
  }

  function render() {
    const v = active;
    bar.classList.toggle('igc-visible', !!v && settings.enabled);
    bar.classList.toggle('igc-top', settings.position === 'top');
    if (!v) return;

    const dur = v.duration;
    const hasDur = isFinite(dur) && dur > 0;
    ui.seek.disabled = !hasDur;
    ui.dur.textContent = hasDur ? fmt(dur) : '--:--';
    if (!seeking) {
      ui.seek.max = hasDur ? dur : 100;
      ui.seek.value = v.currentTime;
      ui.cur.textContent = fmt(v.currentTime);
    }
    paintRange(ui.seek);

    ui.playBtn.innerHTML = v.paused ? ICONS.play : ICONS.pause;
    ui.backStep.textContent = ui.fwdStep.textContent = settings.seekStep;

    const muted = v.muted;
    const maxVol = maxVolumeFor(v);
    const vol = gains.has(v) ? gains.get(v).gain.value : v.volume;
    ui.vol.max = Math.round(maxVol * 100);
    ui.vol.value = muted ? 0 : Math.round(vol * 100);
    ui.pct.textContent = muted ? 'Sessiz' : `${Math.round(vol * 100)}%`;
    ui.pct.classList.toggle('igc-boost', !muted && vol > 1);
    ui.muteBtn.innerHTML = muted || vol === 0 ? ICONS.mute : ICONS.vol;
    paintRange(ui.vol);

    ui.speedBtn.textContent = `${v.playbackRate}x`;
  }

  // --- 4. AKTİF VİDEOYU BUL VE ÇUBUĞU ÜSTÜNE YERLEŞTİR ---
  function visibleArea(r) {
    const w = Math.min(r.right, innerWidth) - Math.max(r.left, 0);
    const h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    return w > 0 && h > 0 ? w * h : 0;
  }

  function pickActive() {
    let best = null;
    let bestScore = 0;
    for (const v of document.querySelectorAll('video')) {
      const r = v.getBoundingClientRect();
      if (r.width < 160 || r.height < 120) continue;
      // Oynayan video, sadece görünür olandan önce gelir
      const score = visibleArea(r) * (v.paused ? 1 : 3);
      if (score > bestScore) { best = v; bestScore = score; }
    }
    return best;
  }

  const VIDEO_EVENTS = ['timeupdate', 'durationchange', 'loadedmetadata', 'play', 'pause', 'ratechange', 'volumechange', 'emptied'];

  function onVideoEvent(e) {
    const v = e.currentTarget;
    if (e.type === 'volumechange') {
      // Instagram'ın kendi ses düğmesine basıldıysa bunu kullanıcı tercihi say.
      // Kullanıcı tıklaması olmadan gelen değişiklik (açılışta reels'in sessiz başlaması gibi)
      // kayıtlı ayarı ezmesin.
      const expect = v.__igcExpect;
      v.__igcExpect = null;
      const byUser = !navigator.userActivation || navigator.userActivation.isActive;
      if (byUser && (!expect || expect.muted !== v.muted)) save({ muted: v.muted });
    }
    if (e.type === 'play' || e.type === 'loadedmetadata') applyRemembered(v);
    render();
  }

  function setActive(v) {
    if (v === active) return;
    if (active) VIDEO_EVENTS.forEach((t) => active.removeEventListener(t, onVideoEvent));
    active = v;
    if (v) {
      VIDEO_EVENTS.forEach((t) => v.addEventListener(t, onVideoEvent));
      applyRemembered(v);
    }
    render();
  }

  function place() {
    if (active && !active.isConnected) setActive(null);
    if (active && settings.enabled) {
      const r = active.getBoundingClientRect();
      const left = Math.max(r.left, 0) + 8;
      const right = Math.min(r.right, innerWidth) - 8;
      const h = bar.offsetHeight || 64;
      let top = settings.position === 'top' ? Math.max(r.top, 0) + 8 : Math.min(r.bottom, innerHeight) - h - 8;
      top = Math.min(Math.max(top, 4), innerHeight - h - 4);
      bar.style.left = `${left}px`;
      bar.style.width = `${Math.max(right - left, 200)}px`;
      bar.style.top = `${top}px`;
    }
    requestAnimationFrame(place);
  }
  requestAnimationFrame(place);
  setInterval(() => setActive(pickActive()), 400);

  // --- 5. KONTROLLER ---
  function seekBy(sec) {
    if (!active) return;
    const dur = isFinite(active.duration) ? active.duration : Infinity;
    active.currentTime = Math.min(Math.max(active.currentTime + sec, 0), Math.max(dur - 0.1, 0));
  }

  function setVolume(vol) {
    if (!active) return;
    vol = Math.min(Math.max(vol, 0), maxVolumeFor(active));
    save({ volume: vol, muted: vol === 0 });
    applyVolume(active);
    render();
  }

  function toggleMute() {
    if (!active) return;
    const muted = !active.muted;
    // Ses 0'dayken sesi açınca %100'e dön
    save({ muted, ...(!muted && settings.volume === 0 ? { volume: 1 } : {}) });
    applyVolume(active);
    render();
  }

  function cycleSpeed() {
    if (!active) return;
    const i = SPEEDS.indexOf(active.playbackRate);
    const next = SPEEDS[(i + 1) % SPEEDS.length];
    save({ speed: next });
    active.playbackRate = next;
  }

  const ACTIONS = {
    back: () => seekBy(-settings.seekStep),
    fwd: () => seekBy(settings.seekStep),
    toggle: () => active && (active.paused ? active.play().catch(() => {}) : active.pause()),
    mute: toggleMute,
    speed: cycleSpeed
  };

  ui.seek.addEventListener('pointerdown', () => { seeking = true; });
  ui.seek.addEventListener('input', () => {
    seeking = true;
    ui.cur.textContent = fmt(+ui.seek.value);
    paintRange(ui.seek);
    if (active) active.currentTime = +ui.seek.value;
  });
  ui.seek.addEventListener('change', () => { seeking = false; render(); });

  ui.vol.addEventListener('input', () => setVolume(+ui.vol.value / 100));

  // Çubuk üzerinde tekerlek: ses ayarı (sayfa kaymasın)
  bar.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (!active) return;
    const cur = active.muted ? 0 : settings.volume;
    setVolume(Math.round((cur + (e.deltaY < 0 ? 0.05 : -0.05)) * 100) / 100);
  }, { passive: false });

  // Çubuktaki olaylar Instagram'ın belge seviyesindeki dinleyicilerine (story geçişi,
  // basılı tutunca durdurma, ok tuşları) ulaşmasın. Düğme işlemleri de burada yapılır.
  const SHIELD = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick',
    'touchstart', 'touchend', 'contextmenu', 'keydown', 'keyup'];
  SHIELD.forEach((type) => {
    window.addEventListener(type, (e) => {
      if (!bar.contains(e.target)) return;
      e.stopPropagation();
      if (type === 'click') {
        const btn = e.target.closest('[data-action]');
        if (btn) ACTIONS[btn.dataset.action]();
      }
    }, true);
  });

  // --- 6. KLAVYE KISAYOLLARI (Shift + ...) ---
  // Düz oklar Instagram'da story değiştirir; çakışmasın diye Shift ile.
  window.addEventListener('keydown', (e) => {
    if (!settings.enabled || !active || !e.shiftKey || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) && !bar.contains(t)) return;

    const map = {
      ArrowLeft: () => seekBy(-settings.seekStep),
      ArrowRight: () => seekBy(settings.seekStep),
      ArrowUp: () => setVolume(Math.round(((active.muted ? 0 : settings.volume) + 0.1) * 100) / 100),
      ArrowDown: () => setVolume(Math.round(((active.muted ? 0 : settings.volume) - 0.1) * 100) / 100),
      KeyM: toggleMute,
      KeyK: ACTIONS.toggle,
      Period: cycleSpeed
    };
    const fn = map[e.code];
    if (!fn) return;
    e.preventDefault();
    e.stopPropagation();
    fn();
  }, true);
})();
