const stage = document.querySelector('#stage');
const palette = document.querySelector('#palette');
const playButton = document.querySelector('#play');
const scan = document.querySelector('#scan');
const types = [
    { name: 'Square', key: 'A', color: '#f2a8b9', light: '#ffe4eb', shade: '#d985a34d', base: 0 },
    { name: 'Circle', key: 'S', color: '#f5d68f', light: '#fff4c9', shade: '#dbb96555', base: 12 },
    { name: 'Triangle', key: 'D', color: '#a8c7f4', light: '#e3f0ff', shade: '#7fa2db55', base: 12 },
    { name: 'Heart', key: 'F', color: '#a8dec9', light: '#e3fff0', shade: '#72bfa855', base: 0 },
    { name: 'Star', key: 'J', color: '#c3afea', light: '#eee5ff', shade: '#a28bd455', base: 12 },
    { name: 'Moon', key: 'K', color: '#f2bca5', light: '#ffeadb', shade: '#d9988755', base: 12 },
    { name: 'Cloud', key: 'L', color: '#b8d9f2', light: '#f1f9ff', shade: '#8bb9da55', base: 0 },
    { name: 'Flower', key: 'G', color: '#eab3dc', light: '#fff0fa', shade: '#c88bb955', base: 12 }
];
function decorate(el, t) { el.style.setProperty('--c', t.color); el.style.setProperty('--light', t.light); el.style.setProperty('--shade', t.shade); el.style.setProperty('--shadow', t.shade); }
function updateHint() { document.querySelector('#hint').hidden = shapes.length > 0; }
let shapes = [], selected = null, audio, master, muted = false;
let timer = null, step = 0, drag = null, lastMix = 0;
const scale = [0, 2, 4, 7, 9, 12, 14, 16];
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
function initAudio() {
    if (!audio) {
        audio = new (window.AudioContext || window.webkitAudioContext)();
        master = audio.createGain();
        master.gain.value = muted ? 0 : .55;
        const limiter = audio.createDynamicsCompressor();
        master.connect(limiter);
        limiter.connect(audio.destination);
    }
    if (audio.state === 'suspended')
        audio.resume();
}
function tone(hz, duration, wave = 'sine', volume = .15, delay = 0, endHz = null) {
    if (!audio || muted)
        return;
    const t = audio.currentTime + delay, osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(hz, t);
    if (endHz)
        osc.frequency.exponentialRampToValueAtTime(endHz, t + duration);
    gain.gain.setValueAtTime(.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + duration + .02);
}
function pitch(s) { const n = scale[clamp(Math.floor((1 - s.y) * 8), 0, 7)] + types[s.type].base; return 130.8128 * Math.pow(2, n / 12); }
function soft(hz, dur, vol, delay = 0, attack = .035, wave = 'sine') {
    if (!audio || muted)
        return;
    const t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
    o.type = wave;
    o.frequency.value = hz;
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + .02);
}
function sound(s) {
    const f = pitch(s);
    switch (s.type) {
        case 0:
            tone(f / 2, .28, 'sine', .19, 0, f / 3);
            soft(f * 2, .13, .035);
            break;
        case 1:
            soft(f, 3.5, .10, 0, .05);
            soft(f * 2, 2.3, .035);
            soft(f * 3, 1.2, .018);
            soft(f * 2, 1.8, .025, .38);
            break;
        case 2:
            soft(f, .65, .11, 0, .012, 'triangle');
            soft(f * 2, .32, .035);
            soft(f * 3, .18, .018);
            break;
        case 3:
            soft(f, 3.8, .085, 0, .42);
            soft(f * 2, 3.2, .027, .1, .48);
            soft(f * 1.003, 3.7, .045, 0, .55);
            break;
        case 4:
            [0, .13, .29].forEach((d, i) => soft(f * [1, 1.5, 2][i], .24, .065, d, .012));
            break;
        case 6:
            soft(f, 3.6, .075, 0, .55);
            soft(f * 1.5, 3.2, .035, .12, .65);
            soft(f * 2, 2.8, .018, .25, .6);
            break;
        case 7:
            [0, .12, .27, .46].forEach((d, i) => { soft(f * [1, 1.25, 1.5, 2][i], .65, .065, d, .02); });
            break;
        case 5:
            [0, .24, .52, .91, 1.36].forEach((d, i) => { soft(f, 1.65, .095 * Math.pow(.62, i), d); soft(f * 2, .9, .022 * Math.pow(.62, i), d); });
            break;
    }
}
const motions = [
    ['translateY(0)', 'translateY(-13px) scale(.94,1.08)', 'translateY(0)'],
    ['scale(1)', 'scale(1.24)', 'scale(1)'],
    ['rotate(0deg)', 'rotate(120deg)', 'rotate(0deg)'],
    ['scale(1)', 'scale(.78,1.28)', 'scale(1)'],
    ['translateX(0)', 'translateX(-8px) skewX(10deg)', 'translateX(7px) skewX(-8deg)', 'translateX(0)'],
    ['rotate(0deg)', 'rotate(-24deg) scale(1.12)', 'rotate(15deg)', 'rotate(0deg)'],
    ['translateY(0)', 'translateY(-15px) scale(1.08)', 'translateY(0)'],
    ['rotate(0deg) scale(1)', 'rotate(65deg) scale(1.24)', 'rotate(120deg) scale(1)']
];
function animate(s) { const art = s.el.querySelector('.art'); art.getAnimations().forEach(a => a.cancel()); art.animate(motions[s.type].map(transform => ({ transform })), { duration: 420, easing: 'ease-out' }); if (s.type === 1 || s.type === 5 || s.type === 7)
    burst(s.x, s.y, types[s.type].color); }
function hit(s) { sound(s); animate(s); }
function burst(x, y, color) { const b = document.createElement('i'); b.className = 'burst'; b.style.left = x * 100 + '%'; b.style.top = y * 100 + '%'; b.style.setProperty('--mix', color); document.querySelector('#effects').append(b); b.addEventListener('animationend', () => b.remove()); }
function position(s) { s.el.style.left = s.x * 100 + '%'; s.el.style.top = s.y * 100 + '%'; }
function select(s) { if (selected)
    selected.el.classList.remove('selected'); selected = s; if (s)
    s.el.classList.add('selected'); }
function makeShape(type, x, y, preview = false) {
    const t = types[type], el = document.createElement('button');
    el.className = 'shape ' + t.name.toLowerCase();
    decorate(el, t);
    el.innerHTML = '<span class="art"></span>';
    el.setAttribute('aria-label', t.name + ' sound shape');
    const s = { type, x, y, el };
    shapes.push(s);
    stage.append(el);
    position(s);
    updateHint();
    el.addEventListener('pointerdown', e => { if (e.button !== 0)
        return; e.preventDefault(); initAudio(); select(s); hit(s); const r = stage.getBoundingClientRect(); drag = { s, id: e.pointerId, x: e.clientX, y: e.clientY, dx: s.x - (e.clientX - r.left) / r.width, dy: s.y - (e.clientY - r.top) / r.height, moved: false }; el.setPointerCapture(e.pointerId); el.classList.add('dragging'); });
    el.addEventListener('pointermove', e => { if (!drag || drag.s !== s || drag.id !== e.pointerId)
        return; if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4)
        drag.moved = true; if (!drag.moved)
        return; const r = stage.getBoundingClientRect(); const mx = el.offsetWidth / 2 / r.width, my = el.offsetHeight / 2 / r.height; s.x = clamp((e.clientX - r.left) / r.width + drag.dx, mx, 1 - mx); s.y = clamp((e.clientY - r.top) / r.height + drag.dy, my, 1 - my); position(s); if (Date.now() - lastMix > 450) {
        const other = shapes.find(o => o !== s && overlap(s, o));
        if (other) {
            lastMix = Date.now();
            mix(s, other);
        }
    } });
    function end(e) { if (drag && drag.s === s) {
        if (drag.moved) {
            const other = shapes.find(o => o !== s && overlap(s, o));
            if (other && Date.now() - lastMix > 180)
                mix(s, other);
        }
        drag = null;
    } el.classList.remove('dragging'); }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('dblclick', () => remove(s));
    el.addEventListener('click', e => { if (e.detail === 0) {
        initAudio();
        select(s);
        hit(s);
    } });
    if (preview) {
        select(s);
        hit(s);
    }
    return s;
}
function overlap(a, b) { const r = stage.getBoundingClientRect(); return Math.hypot((a.x - b.x) * r.width, (a.y - b.y) * r.height) < a.el.offsetWidth * .68; }
function mix(a, b) { const f = pitch(a); const pair = [a.type, b.type].sort().join(','); if (a.type === b.type) {
    [0, .12, .24].forEach(d => tone(f, .12, 'triangle', .1, d));
}
else if (pair === '0,2') {
    tone(85, .22, 'sine', .24, 0, 40);
    tone(pitch(b), .15, 'triangle', .08);
}
else if (pair === '1,5') {
    [0, .17, .34].forEach((d, i) => tone(f, .5, 'sine', .13 / (i + 1), d));
}
else {
    tone(f, .42, 'sine', .12);
    tone(pitch(b), .42, 'triangle', .08);
} animate(a); animate(b); burst((a.x + b.x) / 2, (a.y + b.y) / 2, types[b.type].color); }
function remove(s) { s.el.remove(); shapes = shapes.filter(o => o !== s); if (selected === s)
    selected = null; updateHint(); }
function reset() { stop(); shapes.slice().forEach(remove); updateHint(); }
function tick() { const current = step % 16; scan.style.left = (current + .5) / 16 * 100 + '%'; const active = shapes.filter(s => Math.min(15, Math.floor(s.x * 16)) === current); active.forEach(hit); for (let i = 0; i < active.length; i++) {
    const other = shapes.find(o => o !== active[i] && overlap(active[i], o) && (!active.includes(o) || active.indexOf(o) > i));
    if (other) {
        mix(active[i], other);
        break;
    }
} step++; }
function start() { initAudio(); step = 0; scan.hidden = false; playButton.textContent = 'Ⅱ'; playButton.setAttribute('aria-label', 'Pause'); tick(); timer = setInterval(tick, 60000 / Number(document.querySelector('#tempo').value) / 4); }
function stop() { clearInterval(timer); timer = null; scan.hidden = true; playButton.textContent = '▶'; playButton.setAttribute('aria-label', 'Play arrangement'); }
function toggle() { timer === null ? start() : stop(); }
playButton.addEventListener('click', () => { if (shapes.length)
    toggle(); });
document.querySelector('#clear').addEventListener('click', reset);
document.querySelector('#mute').addEventListener('click', e => { muted = !muted; if (master)
    master.gain.setTargetAtTime(muted ? 0 : .55, audio.currentTime, .03); e.currentTarget.textContent = muted ? '♪̸' : '♫'; e.currentTarget.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound'); });
document.querySelector('#tempo').addEventListener('input', e => { if (timer !== null) {
    clearInterval(timer);
    timer = setInterval(tick, 60000 / Number(e.target.value) / 4);
} });
const guide = document.querySelector('#guide'), help = document.querySelector('#help');
function showHelp(open) { guide.hidden = !open; help.setAttribute('aria-expanded', open); }
help.onclick = () => showHelp(guide.hidden);
document.querySelector('#close').onclick = () => showHelp(false);
function addAt(i, x, y) { initAudio(); const s = makeShape(i, x, y, true); const other = shapes.find(o => o !== s && overlap(s, o)); if (other)
    mix(s, other); return s; }
types.forEach((t, i) => {
    const b = document.createElement('button');
    b.className = 'tile ' + t.name.toLowerCase();
    decorate(b, t);
    b.innerHTML = '<span class="art"></span>';
    b.title = t.name + ' · ' + t.key;
    b.setAttribute('aria-label', 'Add ' + t.name);
    palette.append(b);
    b.addEventListener('pointerdown', e => { if (e.button !== 0)
        return; e.preventDefault(); initAudio(); b.setPointerCapture(e.pointerId); const ghost = document.createElement('div'); ghost.className = 'ghost ' + t.name.toLowerCase(); decorate(ghost, t); ghost.innerHTML = '<span class="art"></span>'; document.body.append(ghost); let moved = false; const sx = e.clientX, sy = e.clientY; function move(ev) { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 7)
        moved = true; } move(e); function end(ev) { b.removeEventListener('pointermove', move); b.removeEventListener('pointerup', end); b.removeEventListener('pointercancel', end); ghost.remove(); if (ev.type === 'pointercancel')
        return; const r = stage.getBoundingClientRect(); if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) {
        const mx = Math.min(.45, 55 / r.width), my = Math.min(.45, 55 / r.height);
        addAt(i, clamp((ev.clientX - r.left) / r.width, mx, 1 - mx), clamp((ev.clientY - r.top) / r.height, my, 1 - my));
    }
    else if (!moved)
        addAt(i, .15 + Math.random() * .7, .18 + Math.random() * .64); } b.addEventListener('pointermove', move); b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); });
    b.addEventListener('click', e => { if (e.detail === 0)
        addAt(i, .15 + Math.random() * .7, .18 + Math.random() * .64); });
});
window.addEventListener('keydown', e => { if (e.repeat || e.target.tagName === 'INPUT')
    return; if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
    e.preventDefault();
    if (shapes.length)
        toggle();
}
else if (e.key === 'Escape') {
    showHelp(false);
    stop();
}
else if ((e.key === 'Delete' || e.key === 'Backspace') && selected) {
    e.preventDefault();
    remove(selected);
}
else {
    const i = types.findIndex(t => t.key === e.key.toUpperCase());
    if (i >= 0) {
        initAudio();
        const s = shapes.find(s => s.type === i);
        if (s)
            hit(s);
        else
            addAt(i, .5, .5);
    }
} });
updateHint();
