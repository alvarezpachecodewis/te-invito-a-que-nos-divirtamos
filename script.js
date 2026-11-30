const CONFIG = Object.freeze({
  sender: 'Dewis',
  recipient: 'Helen',
  eventISO: '2026-12-20T18:30:00-05:00',
  whatsappNumber: '573007797592',
  whatsappMessage: '¡Hola Dewis! 💚 Ya corté mi boleto y confirmo que SÍ quiero ir contigo a ver Avengers: Doomsday el 20 de diciembre a las 6:30 PM en Royal Films (Sala 2, Asientos H9 y H8) 🍿🎬',
  message: 'Hola, Helen. Estuve analizando millones de escenarios posibles… y en todos pasa exactamente lo mismo: voy al cine contigo. Ya tengo todo listo: palomitas grandes, los mejores asientos en el medio y cero excusas aceptadas. Solo falta confirmar una cosa… ¿vienes conmigo a ver Avengers: Doomsday?',
  noLines: [
    '¿No? Interesante… voy a fingir que no escuché eso, Helen.',
    '¿Sabes cuántas personas me dicen que no? Ninguna. Inténtalo de nuevo.',
    'Opción eliminada por el sistema. Solo queda una respuesta correcta.'
  ]
});

const EVENT_DATE = new Date(CONFIG.eventISO);
const get = (id) => document.getElementById(id);

const el = {
  app: get('app'),
  screens: Array.from(document.querySelectorAll('.screen')),
  startBtn: get('startBtn'),
  audioToggle: get('audioToggle'),
  audioIcon: get('audioIcon'),
  audioLabel: get('audioLabel'),
  reactorLevel: get('reactorLevel'),
  typedText: get('typedText'),
  typeCursor: get('typeCursor'),
  continueBtn: get('continueBtn'),
  cinematicOverlay: get('cinematicOverlay'),
  portalSparks: get('portalSparks'),
  daysCount: get('daysCount'),
  yesBtn: get('yesBtn'),
  noBtn: get('noBtn'),
  noParticles: get('noParticles'),
  decisionHint: get('decisionHint'),
  screenTicket: get('screen-ticket'),
  ticketCard: get('ticketCard'),
  ticketFaceFront: document.querySelector('.ticket-face--front'),
  flipBtn: get('flipBtn'),
  flipBackBtn: get('flipBackBtn'),
  rulesBtn: get('rulesBtn'),
  confirmStamp: get('confirmStamp'),
  ticketStub: get('ticketStub'),
  stubParticles: get('stubParticles'),
  whatsappBtn: get('whatsappBtn'),
  countDays: get('countDays'),
  countHours: get('countHours'),
  countMinutes: get('countMinutes'),
  countSeconds: get('countSeconds'),
  downloadBtn: get('downloadBtn'),
  calendarBtn: get('calendarBtn'),
  liveRegion: get('liveRegion')
};

const Screens = (() => {
  let current = 'screen-intro';

  function show(id) {
    if (current === id) return;
    el.screens.forEach((screen) => {
      const active = screen.id === id;
      screen.classList.toggle('active', active);
      screen.setAttribute('aria-hidden', String(!active));
      if (active) screen.removeAttribute('inert');
      else screen.setAttribute('inert', '');
    });
    current = id;
  }

  return { show };
})();

const Sound = (() => {
  let ctx = null;
  let master = null;
  let ambient = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    ctx = new AudioContextClass();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(ctx.destination);
    return ctx;
  }

  function startAmbient() {
    const audio = ensure();
    if (!audio || ambient || muted) return;

    const gain = audio.createGain();
    gain.gain.value = 0.0001;
    gain.connect(master);
    gain.gain.exponentialRampToValueAtTime(0.05, audio.currentTime + 1.4);

    const low = audio.createOscillator();
    low.type = 'sawtooth';
    low.frequency.value = 56;

    const high = audio.createOscillator();
    high.type = 'sine';
    high.frequency.value = 112;

    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    filter.Q.value = 5;

    const lfo = audio.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.18;

    const lfoDepth = audio.createGain();
    lfoDepth.gain.value = 170;

    lfo.connect(lfoDepth);
    lfoDepth.connect(filter.frequency);
    low.connect(filter);
    high.connect(filter);
    filter.connect(gain);
    low.start();
    high.start();
    lfo.start();

    ambient = { gain, low, high, lfo };
  }

  async function unlock() {
    let audio = null;
    try {
      audio = ensure();
    } catch (error) {
      return;
    }
    if (!audio) return;
    if (audio.state === 'suspended') {
      try {
        await audio.resume();
      } catch (error) {
        return;
      }
    }
    startAmbient();
  }

  function setMuted(next) {
    muted = Boolean(next);
    let audio = null;
    try {
      audio = ensure();
    } catch (error) {
      return;
    }
    if (!audio) return;
    const now = audio.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(muted ? 0.0001 : 0.9, now, 0.08);
    if (!muted) startAmbient();
  }

  function toggle() {
    setMuted(!muted);
    return muted;
  }

  function tone(frequency, duration, volume, type, endFrequency, delay) {
    const audio = ensure();
    if (!audio || muted) return;
    const startAt = audio.currentTime + (delay || 0);
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type || 'sine';
    oscillator.frequency.setValueAtTime(frequency, startAt);
    if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, startAt + duration);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration + 0.03);
  }

  function noise(duration, frequency, volume) {
    const audio = ensure();
    if (!audio || muted) return;
    const length = Math.max(1, Math.floor(audio.sampleRate * duration));
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) {
      const fade = 1 - index / length;
      data[index] = (Math.random() * 2 - 1) * fade;
    }
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(frequency, audio.currentTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(160, frequency * 0.32), audio.currentTime + duration);
    gain.gain.setValueAtTime(volume, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
  }

  return {
    unlock,
    toggle,
    setMuted,
    click() {
      tone(880, 0.07, 0.045, 'square', 1240, 0);
      tone(420, 0.11, 0.035, 'sine', 260, 0.04);
    },
    portal() {
      noise(0.62, 2400, 0.075);
      tone(180, 0.5, 0.05, 'sawtooth', 720, 0.05);
      tone(660, 0.4, 0.03, 'sine', 1320, 0.18);
    },
    cut() {
      noise(0.14, 4200, 0.13);
      noise(0.1, 1400, 0.08);
      tone(1200, 0.08, 0.05, 'square', 240, 0.02);
    },
    confirm() {
      tone(523.25, 0.18, 0.055, 'sine', 523.25, 0);
      tone(659.25, 0.18, 0.055, 'sine', 659.25, 0.12);
      tone(783.99, 0.3, 0.06, 'sine', 783.99, 0.24);
      tone(1046.5, 0.42, 0.045, 'sine', 1046.5, 0.38);
    }
  };
})();

const Voice = (() => {
  let selectedVoice = null;
  let activeUtterance = null;
  let activeCallback = null;
  let fallbackTimer = null;
  let generation = 0;
  let muted = false;

  const supported = () => 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

  function pickVoice() {
    if (!supported()) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    const spanish = voices.filter((voice) => /^es/i.test(voice.lang));
    if (!spanish.length) return null;
    const femalePattern = /helena|elvira|monica|mónica|paulina|lucia|lucía|laura|clara|female|woman|samantha|victoria|zira|sonia|karen|susan/i;
    const malePattern = /jorge|juan|pablo|diego|alberto|carlos|andrés|andres|fernando|rubén|ruben|david|daniel|alex|male|man|google español|google espanol/i;
    const natural = spanish.filter((voice) => /google|microsoft|natural|premium|neural/i.test(voice.name) && !femalePattern.test(voice.name));
    return (
      natural.find((voice) => malePattern.test(voice.name) && /es-ES/i.test(voice.lang)) ||
      natural.find((voice) => malePattern.test(voice.name)) ||
      spanish.find((voice) => malePattern.test(voice.name) && /es-ES/i.test(voice.lang)) ||
      spanish.find((voice) => malePattern.test(voice.name)) ||
      natural.find((voice) => /es-ES/i.test(voice.lang)) ||
      natural[0] ||
      spanish.find((voice) => /es-ES/i.test(voice.lang)) ||
      spanish[0]
    );
  }

  function warmup() {
    if (!supported()) return;
    selectedVoice = pickVoice();
    if (typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        selectedVoice = pickVoice();
      });
    }
  }

  function cancel(notify) {
    const callback = notify ? activeCallback : null;
    generation += 1;
    if (fallbackTimer) clearTimeout(fallbackTimer);
    fallbackTimer = null;
    if (supported() && activeUtterance) window.speechSynthesis.cancel();
    activeUtterance = null;
    activeCallback = null;
    if (callback) callback();
  }

  function speak(text, options) {
    const settings = options || {};
    cancel(false);
    const myGeneration = generation;

    if (muted || !supported()) {
      if (settings.onstart) settings.onstart();
      if (settings.onend) settings.onend();
      return false;
    }

    selectedVoice = selectedVoice && /^es/i.test(selectedVoice.lang) ? selectedVoice : pickVoice();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = selectedVoice ? selectedVoice.lang : 'es-ES';
    if (selectedVoice) utterance.voice = selectedVoice;
    utterance.rate = settings.rate || 0.96;
    utterance.pitch = settings.pitch || 1.04;
    utterance.volume = 1;

    let done = false;
    const finish = (force) => {
      if (done || (!force && myGeneration !== generation)) return;
      done = true;
      if (fallbackTimer) clearTimeout(fallbackTimer);
      fallbackTimer = null;
      activeUtterance = null;
      activeCallback = null;
      if (settings.onend) settings.onend();
    };

    activeCallback = () => finish(true);
    activeUtterance = utterance;
    utterance.onstart = () => {
      if (myGeneration === generation && settings.onstart) settings.onstart();
    };
    utterance.onboundary = (event) => {
      if (myGeneration === generation && settings.onboundary) settings.onboundary(event);
    };
    utterance.onend = () => finish(false);
    utterance.onerror = () => finish(false);

    fallbackTimer = setTimeout(() => finish(false), Math.max(4200, text.length * 85));
    try {
      window.speechSynthesis.speak(utterance);
    } catch (error) {
      finish(false);
    }
    return true;
  }

  function setMuted(next) {
    muted = Boolean(next);
    if (muted) cancel(true);
  }

  return { warmup, speak, cancel, setMuted };
})();

function daysUntilEvent() {
  const diff = EVENT_DATE.getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / 86400000));
}

function burst(container, amount, spread) {
  container.textContent = '';
  const radius = spread || 110;
  for (let index = 0; index < amount; index += 1) {
    const particle = document.createElement('i');
    const angle = Math.random() * Math.PI * 2;
    const distance = radius * (0.35 + Math.random() * 0.8);
    particle.style.setProperty('--tx', `${Math.cos(angle) * distance}px`);
    particle.style.setProperty('--ty', `${Math.sin(angle) * distance + 40}px`);
    particle.style.setProperty('--rot', `${Math.floor(Math.random() * 540 - 270)}deg`);
    particle.style.animationDelay = `${Math.random() * 0.12}s`;
    particle.addEventListener('animationend', () => particle.remove(), { once: true });
    container.appendChild(particle);
  }
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function updateAudioUI(isMuted) {
  el.audioToggle.classList.toggle('is-muted', isMuted);
  el.audioToggle.setAttribute('aria-pressed', String(isMuted));
  el.audioToggle.setAttribute('aria-label', isMuted ? 'Activar audio' : 'Silenciar audio');
  el.audioIcon.textContent = isMuted ? '◌' : '◉';
  el.audioLabel.textContent = isMuted ? 'AUDIO OFF' : 'AUDIO ON';
}

const Transmission = (() => {
  let frameId = null;
  let typed = false;
  let speechDone = false;
  let boundaryCount = 0;

  function revealContinue() {
    if (!typed || !speechDone) return;
    el.continueBtn.classList.remove('hidden');
    el.reactorLevel.textContent = '100%';
    el.liveRegion.textContent = 'Mensaje completado. Puedes continuar.';
  }

  function typeMessage() {
    const text = CONFIG.message;
    const total = text.length;
    const duration = Math.max(11000, total * 72);
    const startedAt = performance.now();
    let lastCount = -1;
    el.typedText.textContent = '';
    typed = false;

    const step = (now) => {
      const progress = clamp((now - startedAt) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - progress, 1.35);
      const fallbackCount = Math.floor(total * eased);
      const count = Math.min(total, Math.max(boundaryCount, fallbackCount));
      if (count !== lastCount) {
        lastCount = count;
        el.typedText.textContent = text.slice(0, count);
      }
      if (progress < 1 && !(speechDone && boundaryCount >= total)) {
        frameId = requestAnimationFrame(step);
      } else {
        el.typedText.textContent = text;
        typed = true;
        el.typeCursor.classList.add('is-done');
        revealContinue();
      }
    };

    frameId = requestAnimationFrame(step);
  }

  function start() {
    if (frameId) cancelAnimationFrame(frameId);
    typed = false;
    speechDone = false;
    boundaryCount = 0;
    el.typedText.textContent = '';
    el.typeCursor.classList.remove('is-done');
    el.continueBtn.classList.add('hidden');
    el.reactorLevel.textContent = '100%';
    Screens.show('screen-hud');
    Sound.click();
    Voice.speak(CONFIG.message, {
      rate: 0.88,
      pitch: 0.78,
      onboundary: (event) => {
        const position = (event.charIndex || 0) + (event.charLength || 0);
        boundaryCount = Math.max(boundaryCount, Math.min(CONFIG.message.length, position));
      },
      onend: () => {
        speechDone = true;
        boundaryCount = CONFIG.message.length;
        revealContinue();
      }
    });
    typeMessage();
  }

  function finishNow() {
    if (frameId) cancelAnimationFrame(frameId);
    frameId = null;
    el.typedText.textContent = CONFIG.message;
    typed = true;
    speechDone = true;
    boundaryCount = CONFIG.message.length;
    el.typeCursor.classList.add('is-done');
    Voice.cancel(false);
    el.continueBtn.classList.remove('hidden');
  }

  function advance() {
    if (!typed) {
      finishNow();
      return;
    }
    Voice.cancel(false);
    Sound.click();
    Screens.show('screen-decision');
    Decision.start();
  }

  return { start, advance };
})();

const Decision = (() => {
  let noCount = 0;
  let revealed = false;
  let phraseTimer = null;
  let countFrame = null;

  function fillPortal() {
    if (el.portalSparks.children.length) return;
    const fragment = document.createDocumentFragment();
    for (let index = 0; index < 34; index += 1) {
      const spark = document.createElement('i');
      spark.style.setProperty('--a', `${Math.floor(Math.random() * 360)}deg`);
      spark.style.setProperty('--r', `${70 + Math.random() * 66}px`);
      spark.style.setProperty('--delay', `${(Math.random() * -3).toFixed(2)}s`);
      spark.style.setProperty('--t', `${(0.8 + Math.random() * 1.4).toFixed(2)}s`);
      fragment.appendChild(spark);
    }
    el.portalSparks.appendChild(fragment);
  }

  function animateDays() {
    const target = daysUntilEvent();
    const startedAt = performance.now();
    const duration = 950;
    if (countFrame) cancelAnimationFrame(countFrame);

    const step = (now) => {
      const progress = clamp((now - startedAt) / duration, 0, 1);
      el.daysCount.textContent = String(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) countFrame = requestAnimationFrame(step);
      else el.daysCount.textContent = String(target);
    };
    countFrame = requestAnimationFrame(step);
  }

  function start() {
    noCount = 0;
    revealed = false;
    fillPortal();
    el.noBtn.className = 'btn btn--ghost btn--no';
    el.noBtn.textContent = 'NO';
    el.noBtn.dataset.x = '0';
    el.noBtn.dataset.y = '0';
    el.noBtn.style.setProperty('--no-x', '0px');
    el.noBtn.style.setProperty('--no-y', '0px');
    el.yesBtn.classList.remove('is-solo');
    el.decisionHint.textContent = 'El sistema solo acepta una respuesta correcta.';
    el.noParticles.textContent = '';
    el.cinematicOverlay.classList.remove('is-gone');
    Sound.portal();

    if (phraseTimer) clearTimeout(phraseTimer);
    phraseTimer = setTimeout(() => {
      el.cinematicOverlay.classList.add('is-gone');
      revealed = true;
      animateDays();
      Sound.click();
    }, 1900);
  }

  function moveNo() {
    const button = el.noBtn;
    const bounds = el.app.getBoundingClientRect();
    const rect = button.getBoundingClientRect();
    const currentX = Number(button.dataset.x || 0);
    const currentY = Number(button.dataset.y || 0);
    const minX = bounds.left - rect.left + 12 + currentX;
    const maxX = bounds.right - rect.right - 12 + currentX;
    const minY = bounds.top - rect.top + 12 + currentY;
    const maxY = bounds.bottom - rect.bottom - 12 + currentY;
    const directionX = Math.random() < 0.5 ? -1 : 1;
    const directionY = Math.random() < 0.5 ? -1 : 1;
    const nextX = clamp(currentX + directionX * (24 + Math.random() * 30), minX, maxX);
    const nextY = clamp(currentY + directionY * (12 + Math.random() * 22), minY, maxY);
    button.dataset.x = String(nextX);
    button.dataset.y = String(nextY);
    button.style.setProperty('--no-x', `${nextX}px`);
    button.style.setProperty('--no-y', `${nextY}px`);
  }

  function reject() {
    if (!revealed || noCount >= 3) return;
    noCount += 1;
    Sound.click();

    if (noCount === 1) {
      moveNo();
      el.noBtn.classList.add('is-hit1');
      el.noBtn.textContent = '¿SEGURO? 🤨';
      el.decisionHint.textContent = 'El sistema ha detectado resistencia inesperada.';
      Voice.speak(CONFIG.noLines[0], { rate: 0.9, pitch: 0.8 });
    } else if (noCount === 2) {
      moveNo();
      el.noBtn.classList.remove('is-hit1');
      el.noBtn.classList.add('is-small');
      el.noBtn.textContent = 'PIÉNSALO BIEN...';
      el.decisionHint.textContent = 'Advertencia: probabilidades de acierto críticas.';
      Voice.speak(CONFIG.noLines[1], { rate: 0.92, pitch: 0.8 });
    } else {
      burst(el.noParticles, 26, 90);
      el.noBtn.classList.add('is-gone');
      el.yesBtn.classList.add('is-solo');
      el.decisionHint.textContent = 'Opción eliminada por el sistema.';
      el.noBtn.setAttribute('disabled', '');
      Voice.speak(CONFIG.noLines[2], { rate: 0.88, pitch: 0.76 });
    }
  }

  function accept() {
    if (!revealed) return;
    Voice.cancel(false);
    Sound.portal();
    Screens.show('screen-ticket');
    Ticket.start();
  }

  return { start, reject, accept };
})();

const Ticket = (() => {
  let dragging = false;
  let pointerId = null;
  let startY = 0;
  let startedAt = 0;
  let detached = false;
  let enterTimer = null;

  function flip() {
    if (detached) return;
    Sound.click();
    el.ticketCard.classList.toggle('is-flipped');
  }

  function start() {
    detached = false;
    dragging = false;
    pointerId = null;
    el.ticketCard.classList.remove('is-flipped');
    el.confirmStamp.classList.remove('is-visible');
    el.ticketStub.classList.remove('is-detached', 'is-dragging');
    el.ticketStub.style.transform = '';
    el.ticketStub.removeAttribute('disabled');
    el.stubParticles.textContent = '';
    el.screenTicket.classList.add('is-entering');
    if (enterTimer) clearTimeout(enterTimer);
    enterTimer = setTimeout(() => el.screenTicket.classList.remove('is-entering'), 1400);
  }

  function onPointerDown(event) {
    if (detached) return;
    dragging = true;
    pointerId = event.pointerId;
    startY = event.clientY;
    startedAt = performance.now();
    el.ticketStub.classList.add('is-dragging');
    if (el.ticketStub.setPointerCapture) {
      try {
        el.ticketStub.setPointerCapture(pointerId);
      } catch (error) {
        dragging = false;
      }
    }
  }

  function onPointerMove(event) {
    if (!dragging || event.pointerId !== pointerId) return;
    const distance = Math.max(0, event.clientY - startY);
    el.ticketStub.style.transform = `translateY(${Math.min(distance, 150)}px)`;
    if (event.cancelable) event.preventDefault();
  }

  function onPointerUp(event) {
    if (!dragging || event.pointerId !== pointerId) return;
    dragging = false;
    pointerId = null;
    const distance = Math.max(0, event.clientY - startY);
    const elapsed = performance.now() - startedAt;
    const quickTap = distance < 8 && elapsed < 450;
    if (distance > 60 || quickTap) detach();
    else resetStub();
  }

  function resetStub() {
    el.ticketStub.classList.remove('is-dragging');
    el.ticketStub.style.transform = '';
  }

  function detach() {
    if (detached) return;
    detached = true;
    dragging = false;
    Voice.cancel(false);
    Sound.cut();
    el.ticketStub.classList.remove('is-dragging');
    el.ticketStub.classList.add('is-detached');
    el.ticketStub.style.transform = '';
    el.ticketStub.setAttribute('disabled', '');
    el.confirmStamp.classList.add('is-visible');
    burst(el.stubParticles, 24, 130);
    el.liveRegion.textContent = 'Boleto confirmado.';
    Voice.speak('Confirmado. Helen, ya no hay vuelta atrás.', { rate: 0.9, pitch: 0.8 });
    setTimeout(() => {
      Voice.cancel(false);
      Screens.show('screen-final');
      Final.start();
    }, 1200);
  }

  return { start, flip, detach, onPointerDown, onPointerMove, onPointerUp, resetStub };
})();

const Final = (() => {
  let timer = null;
  let started = false;

  function pad(value, size) {
    return String(value).padStart(size || 2, '0');
  }

  function updateCountdown() {
    const diff = Math.max(0, EVENT_DATE.getTime() - Date.now());
    const total = Math.floor(diff / 1000);
    const days = Math.floor(total / 86400);
    const hours = Math.floor((total % 86400) / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    el.countDays.textContent = pad(days, 3);
    el.countHours.textContent = pad(hours);
    el.countMinutes.textContent = pad(minutes);
    el.countSeconds.textContent = pad(seconds);
  }

  function setWhatsappLink() {
    el.whatsappBtn.href = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(CONFIG.whatsappMessage)}`;
  }

  function waitForHtml2Canvas() {
    return new Promise((resolve, reject) => {
      const startedAt = Date.now();
      const check = () => {
        if (window.html2canvas) {
          resolve(window.html2canvas);
          return;
        }
        if (Date.now() - startedAt > 7000) {
          reject(new Error('No se pudo cargar el generador de imagen.'));
          return;
        }
        setTimeout(check, 120);
      };
      check();
    });
  }

  async function downloadTicket() {
    const original = el.downloadBtn.innerHTML;
    el.downloadBtn.disabled = true;
    el.downloadBtn.textContent = 'GENERANDO BOLETO...';

    try {
      const html2canvas = await waitForHtml2Canvas();
      if (document.fonts && document.fonts.ready) await document.fonts.ready;

      const stage = document.createElement('div');
      stage.className = 'capture-stage';
      const clone = el.ticketFaceFront.cloneNode(true);
      clone.querySelectorAll('.no-capture').forEach((node) => node.remove());
      const foot = clone.querySelector('.ticket-foot');
      if (foot) foot.style.justifyContent = 'center';
      stage.appendChild(clone);
      document.body.appendChild(stage);

      const canvas = await html2canvas(stage, {
        backgroundColor: '#050508',
        scale: 3,
        useCORS: true,
        logging: false,
        windowWidth: 720
      });

      stage.remove();
      const link = document.createElement('a');
      link.download = 'Boleto-Avengers-Doomsday-Helen.png';
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      link.remove();
      el.liveRegion.textContent = 'Boleto descargado correctamente.';
    } catch (error) {
      el.liveRegion.textContent = 'No se pudo descargar el boleto. Revisa tu conexión e inténtalo de nuevo.';
      window.alert('No se pudo generar el boleto. Revisa tu conexión e inténtalo de nuevo.');
    } finally {
      el.downloadBtn.innerHTML = original;
      el.downloadBtn.disabled = false;
    }
  }

  function escapeICS(value) {
    return String(value)
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r?\n/g, '\\n');
  }

  function stampUTC(date) {
    return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  }

  function downloadCalendar() {
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Stark Cinema//Doomsday Invite//ES',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VTIMEZONE',
      'TZID:America/Bogota',
      'BEGIN:STANDARD',
      'DTSTART:19700101T000000',
      'TZOFFSETFROM:-0500',
      'TZOFFSETTO:-0500',
      'TZNAME:COT',
      'END:STANDARD',
      'END:VTIMEZONE',
      'BEGIN:VEVENT',
      'UID:DOOM-2012-HELEN@starkcinema.local',
      `DTSTAMP:${stampUTC(new Date())}`,
      'DTSTART;TZID=America/Bogota:20261220T183000',
      'DTEND;TZID=America/Bogota:20261220T213000',
      `SUMMARY:${escapeICS('Cita en el cine: Avengers: Doomsday con Dewis 🍿')}`,
      `LOCATION:${escapeICS('Royal Films - Sala 2, Asientos H9 y H8')}`,
      `DESCRIPTION:${escapeICS('Invitación especial de Dewis para Helen. ¡No faltes!')}`,
      'END:VEVENT',
      'END:VCALENDAR',
      ''
    ];
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Avengers-Doomsday-Dewis-Helen.ics';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    el.liveRegion.textContent = 'Evento de calendario descargado.';
  }

  function start() {
    setWhatsappLink();
    updateCountdown();
    if (!started) {
      started = true;
      timer = setInterval(updateCountdown, 1000);
    }
    Sound.confirm();
    Voice.speak('Misión completada. Te espero el veinte de diciembre, Helen.', {
      rate: 0.88,
      pitch: 0.78
    });
  }

  window.addEventListener('pagehide', () => {
    if (timer) clearInterval(timer);
  });

  return { start, downloadTicket, downloadCalendar };
})();

function initEvents() {
  el.startBtn.addEventListener('click', () => {
    Sound.unlock();
    Voice.setMuted(false);
    updateAudioUI(false);
    Transmission.start();
  });

  el.audioToggle.addEventListener('click', () => {
    const isMuted = Sound.toggle();
    Voice.setMuted(isMuted);
    updateAudioUI(isMuted);
    if (!isMuted) Sound.click();
  });

  el.continueBtn.addEventListener('click', () => Transmission.advance());
  el.yesBtn.addEventListener('click', () => Decision.accept());
  el.noBtn.addEventListener('click', () => Decision.reject());

  el.ticketCard.addEventListener('click', () => Ticket.flip());
  el.ticketCard.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      Ticket.flip();
    }
  });

  [el.flipBtn, el.flipBackBtn, el.rulesBtn].forEach((button) => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      Ticket.flip();
    });
  });

  el.ticketStub.addEventListener('pointerdown', (event) => Ticket.onPointerDown(event));
  el.ticketStub.addEventListener('pointermove', (event) => Ticket.onPointerMove(event));
  el.ticketStub.addEventListener('pointerup', (event) => Ticket.onPointerUp(event));
  el.ticketStub.addEventListener('pointercancel', () => Ticket.resetStub());
  el.ticketStub.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      Ticket.detach();
    }
  });

  el.downloadBtn.addEventListener('click', () => Final.downloadTicket());
  el.calendarBtn.addEventListener('click', () => Final.downloadCalendar());

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) Voice.cancel(true);
  });
}

Voice.warmup();
updateAudioUI(false);
initEvents();
