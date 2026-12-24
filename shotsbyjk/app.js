(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const root = document.documentElement;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  $('#yr').textContent = new Date().getFullYear();
  const head = $('header'), onScroll = () => head.classList.toggle('on', scrollY > 260);
  addEventListener('scroll', onScroll, {passive: true}); onScroll();

  /* ---------- Intro: the logo comes into focus, then the shutter blades open onto the site ---------- */
  if (root.classList.contains('intro-on')) {
    try { sessionStorage.setItem('jk', '1'); } catch (e) {}
    const el = $('#intro'), cv = el.querySelector('canvas'), g = cv.getContext('2d');
    const dpr = Math.min(devicePixelRatio || 1, 2), W = cv.width = innerWidth * dpr, H = cv.height = innerHeight * dpr;
    const N = 9, far = Math.hypot(W, H) / 2;
    let t0 = 0, over = false;
    const end = () => { if (over) return; over = true; root.classList.remove('intro-on'); };
    const blades = k => { // k: 0 closed, 1 fully open
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#05070b'; g.fillRect(0, 0, W, H);
      if (k <= 0) return;
      const R = far * 1.12 * k, turn = k * 1.1, pt = i => { const a = i * 2 * Math.PI / N + turn; return [W / 2 + Math.cos(a) * R, H / 2 + Math.sin(a) * R]; };
      g.globalCompositeOperation = 'destination-out'; g.beginPath();
      for (let i = 0; i < N; i++) g.lineTo(...pt(i)); g.closePath(); g.fill();
      g.globalCompositeOperation = 'source-over';
      for (let i = 0; i < N; i++) { // each blade's edge runs on past the corner
        const [ax, ay] = pt(i), [bx, by] = pt(i + 1), L = 6;
        const gr = g.createLinearGradient(ax, ay, bx + (bx - ax) * L, by + (by - ay) * L);
        gr.addColorStop(0, 'rgba(120,200,255,.95)'); gr.addColorStop(.35, 'rgba(60,90,125,.5)'); gr.addColorStop(1, 'rgba(60,90,125,0)');
        g.strokeStyle = gr; g.lineWidth = 2 * dpr; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx + (bx - ax) * L, by + (by - ay) * L); g.stroke();
      }
    };
    blades(0);
    const step = now => {
      if (over) return; if (!t0) t0 = now;
      const t = (now - t0) / 1000;
      if (t > 1.45) $('.focus').classList.add('out');
      const k = Math.max(0, Math.min(1, (t - 1.55) / .8));
      if (k > 0) blades(k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
      if (k >= 1) return end();
      requestAnimationFrame(step);
    };
    const logo = $('.focus img'), go = () => requestAnimationFrame(step);
    logo.complete ? go() : (logo.onload = logo.onerror = go);
    ['pointerdown', 'wheel', 'touchmove', 'keydown'].forEach(e => addEventListener(e, end, {passive: true, once: true}));
  }

  /* ---------- The work ---------- */
  const pad2 = n => String(n).padStart(2, '0');
  const play = '<svg viewBox="0 0 42 42" aria-hidden="true"><path d="M21 1a20 20 0 1 0 0 40 20 20 0 0 0 0-40zm-5 11.5 15 9.5-15 9.5z"/></svg>';
  const tag = (id, label) => { const s = JK.services.find(x => x.id === id); return `<button type="button" class="tag" data-book="${id}" aria-label="Book ${esc(s.name)}, £${s.price} ${s.unit}"><span>${label ? esc(label) + '<br>' : ''}<span class="pr">£${s.price}<small>${s.unit}</small></span></span><span class="btn">Book</span></button>`; };
  const photo = (set, i) => `<button type="button" class="ph af" data-i="${i}" aria-label="Open photo ${i + 1} of ${set.count}, ${esc(set.title)}"><img src="img/t/${set.id}-${pad2(i + 1)}.webp" alt="" width="810" height="1080" loading="lazy" decoding="async"></button>`;
  const head3 = (title, tags) => `<div class="sh"><h3>${esc(title)}</h3><div class="tags">${tags}</div></div>`;
  const FIRST = 5;
  $('#sets').innerHTML = JK.work.map((s, k) => `<div class="set" data-k="${k}">${head3(s.title, s.book.map((b, i) => tag(b, s.short && s.short[i])).join(''))}<div class="pg">${Array.from({length: Math.min(FIRST, s.count)}, (_, i) => photo(s, i)).join('')}</div>${s.count > FIRST ? `<button type="button" class="btn ghost all">Show all ${s.count} photos</button>` : ''}</div>`).join('') +
    `<div class="set vids">${head3('Video', tag('video'))}<div class="pg">${JK.videos.map((v, i) => `<button type="button" class="ph" data-v="${i}" aria-label="Play ${esc(v.title)}">${v.loop ? `<video src="${v.loop}" poster="${v.poster}" muted loop playsinline preload="none"></video>` : `<img src="${v.poster}" alt="" loading="lazy">`}<span class="t">${play}<span>${esc(v.title)}</span></span></button>`).join('')}</div></div>`;

  const box = $('#box'), hold = box.querySelector('div'), cap = box.querySelector('.cap'); let cur = null, at = 0;
  const show = i => {
    const n = cur.count || cur.length; at = (i + n) % n; cap.textContent = at + 1 + ' / ' + n;
    if (cur.count) {
      const url = k => `img/w/${cur.id}-${pad2((k + n) % n + 1)}.webp`;
      hold.innerHTML = `<img src="${url(at)}" alt="${esc(cur.title)}, photo ${at + 1}">`; new Image().src = url(at + 1);
    } else {
      const v = cur[at];
      hold.innerHTML = v.tiktok ? `<iframe src="https://www.tiktok.com/player/v1/${v.tiktok}?autoplay=1&rel=0" title="${esc(v.title)}" allow="autoplay; fullscreen; encrypted-media" allowfullscreen></iframe>` : `<video src="${v.src}" poster="${v.poster}" controls autoplay playsinline></video>`;
    }
  };
  const open = (what, i) => { cur = what; show(i); if (box.showModal) box.showModal(); else box.setAttribute('open', ''); };
  const shut = () => { if (box.close) box.close(); else box.removeAttribute('open'); hold.innerHTML = ''; };
  box.addEventListener('close', () => { hold.innerHTML = ''; });
  box.querySelector('.x').onclick = shut; hold.onclick = e => { if (e.target === hold) shut(); };
  box.querySelector('.prev').onclick = () => show(at - 1); box.querySelector('.next').onclick = () => show(at + 1);
  box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
  let sx = null; hold.addEventListener('touchstart', e => { sx = e.touches.length === 1 ? e.touches[0].clientX : null; }, {passive: true});
  hold.addEventListener('touchend', e => { if (sx === null) return; const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 50) show(at + (d < 0 ? 1 : -1)); }, {passive: true});

  $('#sets').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const el = b.closest('.set'), s = JK.work[el.dataset.k];
    if (b.dataset.book) { B.service = b.dataset.book; draw(); toBook(); }
    else if (b.dataset.v) open(JK.videos, +b.dataset.v);
    else if (b.dataset.i) open(s, +b.dataset.i);
    else { const g = el.querySelector('.pg'); g.insertAdjacentHTML('beforeend', Array.from({length: s.count - FIRST}, (_, i) => photo(s, i + FIRST)).join('')); b.remove(); g.children[FIRST].focus({preventScroll: true}); }
  };
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const p = e.target.play(); if (p) p.catch(() => {}); } else e.target.pause(); }), {threshold: .3});
    $$('.ph video').forEach(v => { v.muted = true; io.observe(v); });
  }

  /* ---------- Booking state ---------- */
  const B = {service: '', hours: 1, extraHours: 0, videoHours: 0, reels: 0, express: false, date: '', time: ''};
  const svc = () => JK.services.find(s => s.id === B.service);
  const toBook = () => $('#book').scrollIntoView();

  /* ---------- Prices ---------- */
  const row = (name, price, unit, set) => `<button type="button" class="row af" data-set='${JSON.stringify(set)}'><span>${esc(name)}</span><span class="pr">${price}${unit ? `<small>${unit}</small>` : ''}</span></button>`;
  const list = (title, note, rows) => `<div><h3>${title}</h3><p class="note">${note}</p>${rows.join('')}</div>`;
  const S = t => JK.services.filter(s => s.type === t).map(s => row(s.name, '£' + s.price, s.unit, {service: s.id}));
  $('#lists').innerHTML =
    list('Photography', 'Includes professionally edited photographs and digital delivery.', S('photo')) +
    list('Videography', 'Professional video coverage, selected and trimmed clips. Reel length depends on the event and the style of edit.', S('video').concat([1, 2, 3].map(n => row(n + ' edited reel' + (n > 1 ? 's' : ''), '£' + JK.reels[n], 'add-on', {service: 'video', reels: n})))) +
    '<div class="ext"><h3>Extras</h3><div>' + row('Additional photography hour', '£' + JK.extra.photoHour, '', {extraHours: 1}) + row('Additional edited reel', '£' + JK.extra.reel, '', {reels: 1}) + row('Additional videography hour', '£' + JK.extra.videoHour, '', {videoHours: 1}) + row('Express editing', '£' + JK.extra.express, 'from', {express: true}) + '</div></div>';
  $('#lists').onclick = e => {
    const b = e.target.closest('.row'); if (!b) return;
    const set = JSON.parse(b.dataset.set), s = svc();
    if (set.service) Object.assign(B, set);
    else if (set.express) B.express = true;
    // On an hourly service the extra hour is one more hour of the same service
    else if (set.extraHours) s && s.hourly && s.type === 'photo' ? B.hours++ : B.extraHours++;
    else if (set.videoHours) s && s.type === 'video' ? B.hours++ : B.videoHours++;
    else B.reels++;
    clamp(); draw(); toBook();
  };
  const clamp = () => { B.hours = Math.min(12, Math.max(1, B.hours)); B.extraHours = Math.min(8, B.extraHours); B.videoHours = Math.min(12, B.videoHours); B.reels = Math.min(8, B.reels); };

  /* ---------- Booking form ---------- */
  $('#svc').innerHTML = JK.services.map(s => `<button type="button" class="opt af" data-id="${s.id}" aria-pressed="false">${esc(s.name)}<span>£${s.price} ${s.unit}</span></button>`).join('');
  $('#svc').onclick = e => { const b = e.target.closest('.opt'); if (b) { B.service = b.dataset.id; draw(); } };
  const count = (key, label, note, min, max) => `<div class="ex"><span>${label}<small>${note}</small></span><span class="ct" role="group" aria-label="${label}"><button type="button" data-k="${key}" data-d="-1" aria-label="Fewer" ${B[key] <= min ? 'disabled' : ''}>−</button><b>${B[key]}</b><button type="button" data-k="${key}" data-d="1" aria-label="More" ${B[key] >= max ? 'disabled' : ''}>+</button></span></div>`;
  $('#extras').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('sw')) B.express = !B.express; else B[b.dataset.k] += +b.dataset.d;
    clamp(); const sel = b.dataset.k ? `[data-k="${b.dataset.k}"][data-d="${b.dataset.d}"]` : '.sw';
    draw(); const again = $('#extras ' + sel); if (again && !again.disabled) again.focus({preventScroll: true});
  };
  const pad = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const nice = t => { let [h, m] = t.split(':').map(Number); const p = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return h + (m ? ':' + pad(m) : '') + p; };
  const long = d => new Date(d + 'T12:00').toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'});
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const first = new Date(today); first.setDate(first.getDate() + 1); // earliest day that can be requested: tomorrow
  let month = new Date(first.getFullYear(), first.getMonth(), 1, 12);
  function cal() {
    const y = month.getFullYear(), m = month.getMonth(), lead = (month.getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
    const back = y === first.getFullYear() && m === first.getMonth(), fwd = (y - first.getFullYear()) * 12 + m - first.getMonth() >= 12;
    let h = `<div class="top"><button type="button" class="nav" data-m="-1" aria-label="Previous month" ${back ? 'disabled' : ''}>←</button>${month.toLocaleDateString('en-GB', {month: 'long', year: 'numeric'})}<button type="button" class="nav" data-m="1" aria-label="Next month" ${fwd ? 'disabled' : ''}>→</button></div><div class="days">` + ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => `<span>${d}</span>`).join('');
    for (let i = 1; i <= n; i++) { const d = new Date(y, m, i, 12), v = iso(d); h += `<button type="button" data-day="${v}" ${i === 1 ? `style="grid-column:${lead + 1}"` : ''} ${d < first ? 'disabled' : ''} class="${v === B.date ? 'sel' : ''}" aria-pressed="${v === B.date}" aria-label="${long(v)}">${i}</button>`; }
    $('#cal').innerHTML = h + '</div>';
  }
  $('#cal').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.m) { month = new Date(month.getFullYear(), month.getMonth() + +b.dataset.m, 1, 12); cal(); return; }
    B.date = b.dataset.day; cal(); sum(); $(`[data-day="${B.date}"]`).focus({preventScroll: true});
  };
  const F = $('#form').elements;
  for (let t = 360; t <= 1380; t += 30) { const v = pad(t / 60 | 0) + ':' + pad(t % 60); F.time.add(new Option(nice(v), v)); }
  F.time.onchange = () => { B.time = F.time.value; sum(); };

  const lines = q => q.lines.map(l => `<div><dt>${esc(l[0])}</dt><dd>£${l[1]}</dd></div>`).join('');
  const when = () => B.date ? long(B.date) + (B.time ? ', ' + nice(B.time) : '') : '';
  const total = q => `<div class="tot"><span>${q.from ? 'Total from' : 'Total'}</span><b>£${q.total}</b></div>`;
  function sum() {
    const q = jkQuote(B);
    $('#sum').innerHTML = q.lines.length ? `<h3>Your shoot</h3><dl>${lines(q)}</dl>${B.date ? `<p class="small" style="margin:8px 0 0">${when()}</p>` : ''}${total(q)}` : '<h3>Your shoot</h3><p class="small" style="margin:0 0 20px">Choose a service to see the price.</p>';
  }
  function draw() {
    const s = svc();
    $$('.opt').forEach(o => { const on = o.dataset.id === B.service; o.classList.toggle('sel', on); o.setAttribute('aria-pressed', on); });
    $('#more').hidden = !s;
    if (s) {
      const video = s.type === 'video' || B.videoHours > 0;
      $('#extras').innerHTML = (s.hourly ? count('hours', 'Hours', `£${s.price} each`, 1, 12) : count('extraHours', 'Additional photography hours', `£${JK.extra.photoHour} each`, 0, 8)) +
        (s.type === 'photo' ? count('videoHours', 'Videography hours', `£${JK.extra.videoHour} each`, 0, 12) : '') +
        (video ? count('reels', 'Edited reels', `1 for £${JK.reels[1]}, 2 for £${JK.reels[2]}, 3 for £${JK.reels[3]}`, 0, 8) : '') +
        `<div class="ex"><span id="xl">Express editing<small>From £${JK.extra.express}</small></span><button type="button" class="sw" role="switch" aria-checked="${B.express}" aria-labelledby="xl"></button></div>`;
    }
    sum();
  }
  cal(); draw();

  $('#form').oninput = e => { e.target.removeAttribute('aria-invalid'); $('#err').textContent = ''; };
  $('#form').onsubmit = async e => {
    e.preventDefault();
    const err = $('#err'), bad = (msg, el) => { err.textContent = msg; if (el) { el.setAttribute && el.setAttribute('aria-invalid', 'true'); el.focus({preventScroll: true}); el.scrollIntoView({block: 'center'}); } };
    $$('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid')); err.textContent = '';
    if (!svc()) return bad('Choose a service first.', $('.opt'));
    if (!B.date) return bad('Pick a date for the shoot.', $('#cal .days button:not(:disabled)'));
    if (!F.time.value) return bad('Choose a start time.', F.time);
    if (!F.name.value.trim()) return bad('Add your name.', F.name);
    if (F.phone.value.replace(/\D/g, '').length < 10) return bad('Add a full mobile number.', F.phone);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(F.email.value.trim())) return bad('Check your email address.', F.email);
    if (!F.place.value.trim()) return bad('Add where the shoot is.', F.place);
    const btn = e.submitter || $('#form [type=submit]'), q = jkQuote(B), done = $('#done');
    const finish = (title, text, link) => {
      done.className = 'done'; done.innerHTML = `<h3>${title}</h3><p>${text}</p><dl><div><dt>When</dt><dd>${when()}</dd></div><div><dt>Where</dt><dd>${esc(F.place.value.trim())}</dd></div>${lines(q)}</dl>${total(q)}${link || ''}`;
      $('#form').hidden = true; done.hidden = false; done.focus({preventScroll: true}); toBook(); if (window.jkShutter) window.jkShutter();
    };
    if (!JK.bookingApi) return finish('Bookings open soon', 'Online booking is not switched on yet, so this request has not been sent.', `<a class="btn big" href="${JK.instagram}" target="_blank" rel="noopener">Message on Instagram</a>`);
    btn.disabled = true; btn.textContent = 'Sending';
    try {
      const body = {...B, time: F.time.value}; ['name', 'phone', 'email', 'place', 'notes'].forEach(k => body[k] = F[k].value.trim());
      const j = await (await fetch(JK.bookingApi, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(body)})).json();
      if (j.ok) finish('Request sent', 'JK has your request and will confirm it with you. A copy is on its way to your email.'); else bad(j.error || 'That did not go through. Please try again.');
    } catch (x) { bad('That did not go through. Check your connection and try again.'); }
    btn.disabled = false; btn.textContent = 'Request this booking';
  };
})();
