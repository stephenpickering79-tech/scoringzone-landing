/* Homepage hero: the app film on the phone, then the tappable tour of the app.
   film   -> plays muted once the page has loaded
   invite -> the film ends on the app's home screen; the same screen is now live, with "Take the tour"
   auto   -> nobody taps for a few seconds: the tour plays on its own
   live   -> the visitor taps: on a phone it opens full screen, on a larger screen the phone grows
   "Take the tour" beside the phone goes straight to live, before or during the film.
   Open in the tour: Practice and Stats. Everything else, and starting a drill or test, is locked.
   Every screen is a capture of the real app (app-screens/tour/, tour.json = what is tappable and where it leads). */
(function () {
    var v = document.getElementById('hc-film');
    if (!v) return;
    var $ = function (id) { return document.getElementById(id); };
    var phone = $('hc-phone'), stage = phone.closest('.hc-stage'), tr = $('tr'), cap = $('tr-cap');
    var playBtn = $('hc-film-play'), soundBtn = $('hc-film-sound'), startBtn = $('tr-start');
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var small = window.matchMedia('(max-width: 640px)');
    var BASE = 'app-screens/tour/';
    var mode = 'film', wanted = !calm, ready = false, inView = false;

    /* ---------------- the film ---------------- */
    function loadFilm() { if (!v.getAttribute('src')) v.src = v.getAttribute('data-src'); }
    function sync() {
        if (mode !== 'film') { v.pause(); return; }
        if (!(ready && wanted && inView && !document.hidden)) { v.pause(); return; }
        loadFilm();
        var p = v.play();
        if (p && p.catch) p.catch(paint);      // refused (low power mode): the poster and play button stay
    }
    function paint() {
        var playing = mode === 'film' ? !v.paused : mode === 'auto' && !auto.held;
        var again = mode === 'live' || mode === 'invite';
        phone.classList.toggle('is-playing', playing);
        phone.classList.toggle('is-again', again);
        phone.classList.toggle('has-sound', !v.muted);
        stage.setAttribute('data-mode', mode); tr.setAttribute('data-mode', mode);      // the tour leaves the stage when it opens full screen
        playBtn.setAttribute('aria-label', again ? 'Watch the film again' : playing ? 'Pause' : 'Play');
        soundBtn.setAttribute('aria-label', v.muted ? 'Play with sound' : 'Turn sound off');
    }
    playBtn.addEventListener('click', function () {
        ready = inView = true;
        if (mode === 'film') { wanted = v.paused; sync(); }
        else if (mode === 'auto') { auto.held = !auto.held; paint(); }
        else { setMode('film'); v.currentTime = 0; wanted = true; sync(); }
    });
    soundBtn.addEventListener('click', function () {
        ready = inView = true;
        if (v.muted) { loadFilm(); v.muted = false; v.currentTime = 0; wanted = true; } else { v.muted = true; }
        sync(); paint();
    });
    v.addEventListener('timeupdate', function () { if (v.currentTime > 14) loadTour(); });
    v.addEventListener('ended', function () { v.muted = true; loadTour().then(function () { if (mode === 'film') setMode('invite'); }); });
    ['play', 'pause', 'volumechange'].forEach(function (e) { v.addEventListener(e, paint); });
    document.addEventListener('visibilitychange', sync);
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) { inView = e[e.length - 1].isIntersecting; sync(); }, { threshold: 0.25 }).observe(phone);
    } else { inView = true; }
    function begin() { ready = true; sync(); }
    if (document.readyState === 'complete') begin(); else window.addEventListener('load', begin);

    /* ---------------- the tour: loading ---------------- */
    var T = null, loading = null, imgs = {};
    function img(name) {
        if (!imgs[name]) {
            var i = new Image(); i.decoding = 'async'; i.src = BASE + name + '.webp'; i.alt = '';
            imgs[name] = (i.decode ? i.decode() : Promise.resolve()).then(function () { return i; }, function () { return i; });
        }
        return imgs[name];
    }
    function loadTour() {
        if (!loading) {
            loading = fetch(BASE + 'tour.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
                T = j; build(); return go('home', 'cut');
            }).then(function () { ['drills', 'list-putting', 'stats', 'tests'].forEach(img); });
            loading.catch(function () { loading = null; });
        }
        return loading;
    }

    /* ---------------- the tour: the little app ---------------- */
    var W = 430, app, layers, bar, dot, sheet, veil, sliding = null, out, outAt = null, cur = null, page = null, trail = [], k = 1, high = 935;
    function el(tag, cls, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
    function build() {
        app = el('div', 'tr-app', tr); out = hot(app, [0, 0, 48, 48, '<', 0, 'Close'], 0); out.className += ' tr-out'; layers = el('div', 'tr-layers', app); bar = el('div', 'tr-bar', app);
        var st = el('img', 'tr-status', app); st.src = BASE + 'status.webp'; st.alt = '';
        dot = el('div', 'tr-dot', app);
        sheet = $('tr-sheet'); veil = $('tr-veil'); $('tr-sheet-close').addEventListener('click', closeSheet);
        veil.addEventListener('click', function (e) { e.stopPropagation(); closeSheet(); });      // a tap above the panel puts it away
        if ('ResizeObserver' in window) new ResizeObserver(fit).observe(tr); else window.addEventListener('resize', fit);
        fit();
    }
    function fit() {
        var w = tr.clientWidth, h = tr.clientHeight; if (!w || !app) return;
        k = w / W; high = h / k;
        app.style.height = high + 'px'; app.style.transform = 'scale(' + k + ')';
        if (cur) place();
    }
    function place() {      // anything pinned to the bottom of the 935 px capture stays at the bottom of this screen
        bar.style.top = (T[cur].bar ? high - (935 - T[cur].barTop) : 0) + 'px';
        if (page) page.firstChild.style.minHeight = high + 'px';
        guide();
    }
    function hot(parent, h, dy) {
        var b = el('button', 'tr-hot', parent); b.type = 'button'; b._to = h[4];
        b.style.cssText = 'left:' + h[0] + 'px;top:' + (h[1] - dy) + 'px;width:' + h[2] + 'px;height:' + h[3] + 'px';
        var shut = h[4].charAt(0) === '!';
        b.setAttribute('aria-label', (h[6] || 'Open') + (shut ? ', locked in the tour' : ''));
        if (shut) b.classList.add('is-shut');                                 // Rounds and Settings look normal; they just don't open
        if (shut && h[5] && h[2] > 200) b.classList.add('is-locked');         // padlock on the Start buttons only
        b.addEventListener('click', function (e) { if (mode === 'live') { e.stopPropagation(); follow(h[4]); } });
        return b;
    }
    var TABS = ['home', 'stats', 'stats-rounds', 'stats-tests', 'drills', 'tests', 'sim', 'assist'];
    var turn = 0;
    function go(id, how) {
        var s = T[id]; if (!s) return Promise.resolve();
        var my = ++turn;
        return Promise.all([img(id), s.bar ? img(s.bar) : null]).then(function (r) {
            if (my !== turn) return;
            how = how || (s.sheet ? 'fade' : TABS.indexOf(id) >= 0 ? 'fade' : 'push');
            var old = page, pg = el('div', 'tr-page', layers), inner = el('div', 'tr-inner', pg), pic = r[0].cloneNode();
            pic.className = 'tr-pic'; pic.style.height = s.h + 'px'; inner.style.height = s.h + 'px'; inner.appendChild(pic);
            pg.tabIndex = -1; page = pg; cur = id;
            pg.addEventListener('scroll', function () { if (pg === page) { app.classList.toggle('is-scrolled', pg.scrollTop > 8 && !s.sheet); exit(); } }, { passive: true }); app.classList.remove('is-scrolled');
            s.hot.forEach(function (h) { if (!h[5]) hot(inner, h, 0); });
            bar.textContent = '';
            if (s.bar) { var b = r[1].cloneNode(); b.style.height = (935 - s.barTop) + 'px'; bar.appendChild(b); s.hot.forEach(function (h) { if (h[5]) hot(bar, h, s.barTop); }); }
            bar.hidden = !s.bar; place();
            if (s.sheet) pg.scrollTop = s.hot[0][1] - 72;      // a short screen starts at the sheet's own heading
            pg.classList.toggle('is-still', id === 'home');      // Home does not scroll
            /* The drill's own animations, each over its still picture; they play while they are in view */
            (s.vid || []).forEach(function (c) {
                var m = el('video', 'tr-vid', inner); m.muted = true; m.defaultMuted = true; m.loop = !c[5]; m.playsInline = true; m.setAttribute('playsinline', ''); m.preload = 'auto'; m.tabIndex = -1; m.setAttribute('aria-hidden', 'true');
                m.style.cssText = 'left:' + c[0] + 'px;top:' + c[1] + 'px;width:' + c[2] + 'px;height:' + c[3] + 'px';
                m.addEventListener('playing', function () { m.classList.add('is-on'); }, { once: true });
                m.src = BASE + 'clips/' + c[4] + '.mp4';
                watch(m, pg);
            });
            /* The green way out, over the screen's own top-right button */
            var x = s.hot.filter(function (h) { return s.sheet && h[4] === '<'; })[0];
            outAt = /^(d|test)-|^stats-(short|.*full)$/.test(id) ? (x ? [x[0] + x[2] / 2, x[1] + x[3] / 2] : [394, 100]) : null; exit();
            sawScreen(id); guide(); if (mode === 'live') say(LINE[id] || LINE[id.replace(/-.*/, '')] || LINE.home);
            if (!old) return;
            var gone = function () { old.remove(); };
            if (how === 'cut' || calm || !pg.animate) return gone();
            var o = { duration: how === 'fade' ? 170 : 300, easing: 'cubic-bezier(.22,.8,.3,1)' };
            if (how === 'fade') pg.animate([{ opacity: 0 }, { opacity: 1 }], o).onfinish = gone;
            else {
                var d = how === 'back' ? -1 : 1;
                old.animate([{ transform: 'none' }, { transform: 'translateX(' + (-28 * d) + '%)' }], o);
                pg.animate([{ transform: 'translateX(' + (100 * d) + '%)' }, { transform: 'none' }], o).onfinish = gone;
            }
        });
    }
    function watch(m, root) {
        function run(on) { if (on && !(calm && !m.controls)) { var q = m.play(); if (q && q.catch) q.catch(function () {}); } else m.pause(); }
        if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { if (!m.ended) run(e[e.length - 1].isIntersecting); }, { root: root, threshold: 0.35 }).observe(m); else run(true);
    }
    function exit() {      // stays in sight when the screen under it scrolls
        out.hidden = !outAt; if (!outAt) return;
        out.style.left = (outAt[0] - 24) + 'px'; out.style.top = Math.max(60, outAt[1] - 24 - page.scrollTop) + 'px';
    }
    /* A drill opens with its animation running: straight into How to play, or down to it on a short screen */
    var opening = null;
    function showHow(id) {
        clearTimeout(opening);
        opening = setTimeout(function () {
            if (cur !== id || mode !== 'live' || !sheet.hidden) return;
            if (T[id + '-how']) return follow(id + '-how');
            var c = T[id].vid && T[id].vid[0];
            if (c && c[1] + c[3] > high - 235) page.scrollTo({ top: c[1] - 215, behavior: calm ? 'auto' : 'smooth' });
        }, 650);
    }
    function follow(to) {
        if (to === '<') return back();
        if (to.charAt(0) === '!') return openSheet(to);
        trail.push([cur, page.scrollTop]); if (trail.length > 40) trail.shift();
        return go(to).then(function () { if (/^d-(?!.*-how$)/.test(to)) showHow(to); });
    }
    function back() {
        clearTimeout(opening);
        var p = trail.pop() || ['home', 0], shut = T[cur].sheet;
        return go(p[0], shut ? 'fade' : 'back').then(function () { page.scrollTop = p[1]; });
    }
    tr.addEventListener('click', function (e) {
        if (mode === 'invite' || mode === 'auto') { takeOver(); return; }
        if (mode !== 'live' || !app || !app.contains(e.target)) return;
        app.classList.remove('is-hint'); void app.offsetWidth; app.classList.add('is-hint');      // tapped nothing: show what can be tapped
    });

    /* First steps: light up Practice on Home, then the four skills. Gone once a skill is picked. */
    var LINE = {
        home: 'Tap Practice to start', drills: 'Pick a skill', list: 'Open any drill to see how it works', d: 'Every step is shown. The green button takes you back',
        tests: 'Five tests to find your handicap', test: 'Look around. Tests start in the app', sim: 'Tests for simulators and launch monitors', assist: 'Practice tools',
        stats: 'Your short game, rounds and tests'
    };
    var spot = null, guided = false;
    function guide() {
        if (spot) { spot.remove(); spot = null; }
        if (/^(list|d)-/.test(cur)) guided = true;
        if (mode !== 'live' || guided || (cur !== 'home' && cur !== 'drills')) return;
        var home = cur === 'home', b = home && [].filter.call(bar.querySelectorAll('.tr-hot'), function (x) { return x._to === 'drills'; })[0];
        if (home && !b) return;
        spot = el('div', 'tr-spot' + (home ? ' is-round' : ''), home ? app : page.firstChild);
        var q = home ? [184, b.offsetTop + bar.offsetTop + 5, 62, 62] : [10, 250, 410, Math.min(419, high - 380)];      // never over the tab bar
        spot.style.cssText = 'left:' + q[0] + 'px;top:' + q[1] + 'px;width:' + q[2] + 'px;height:' + q[3] + 'px';
        el('span', '', spot).textContent = home ? 'Tap Practice' : 'Pick a skill';
    }

    /* "This part is in the app" */
    var SAY = {
        '!get': ['Get Scoring Zone', 'Start with a 7-day free trial.'],
        '!drill': ['Drills start in the app', 'Look around here, then play it for real and keep your score.'],
        '!test': ['Tests start in the app', 'Your result sets your short game handicap.']
    };
    function openSheet(key) {
        var t = SAY[key] || [key.replace(/^!lock:/, '') + ' is locked in the tour', 'It opens in the app. Start with a 7-day free trial.'];
        if (key !== '!get') track('tour_locked', { what: key === '!drill' ? 'Start drill' : key === '!test' ? 'Start test' : key.replace(/^!lock:/, ''), screen: T[cur].n });
        $('tr-sheet-title').textContent = t[0]; $('tr-sheet-text').textContent = t[1];
        if (sliding) { sliding.cancel(); sliding = null; }
        sheet.hidden = veil.hidden = false; $('tr-sheet-close').focus({ preventScroll: true });
    }
    function closeSheet() {
        veil.hidden = true; if (page) page.focus({ preventScroll: true });
        if (calm || !sheet.animate) { sheet.hidden = true; return; }
        var a = sliding = sheet.animate([{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: 220, easing: 'cubic-bezier(.4,0,1,1)' });
        a.onfinish = function () { if (sliding === a) { sheet.hidden = true; sliding = null; } };
    }

    /* ---------------- the tour on its own ---------------- */
    var STEPS = [
        ['', 'Your short game handicap, front and centre', 2600],
        ['drills', 'Four skills, each with its own handicap', 2300],
        ['list-putting', 'Every drill keeps your score', 500], ['v430', '', 1500],
        ['v0', '', 200], ['d-pu-3', 'Every drill opens with its animation', 700], ['>d-pu-3-how', '', 6200],
        ['<', '', 300], ['<', '', 300], ['<', '', 400],
        ['tests', 'Five tests to find your handicap', 1300], ['v590', '', 1900],
        ['stats', 'See where you stand', 2200],
        ['stats-short', 'Your weakest area stands out', 2700], ['<', '', 400],
        ['stats-rounds', 'Strokes gained from your rounds', 1500], ['stats-rounds-full', '', 1600], ['v300', '', 1700], ['<', '', 400],
        ['stats-tests', 'And every test you take', 2400],
        ['home', '', 600]
    ];
    var auto = { held: false, run: 0 };
    function wait(ms, my) {      // counts only while the tour is on screen and not paused
        return new Promise(function (ok, no) {
            var left = ms, last = performance.now();
            (function tick() {
                if (my !== auto.run) return no();
                var n = performance.now(), d = Math.min(120, n - last); last = n;
                if (!auto.held && inView && !document.hidden) left -= d;
                if (left <= 0) ok(); else setTimeout(tick, 40);
            })();
        });
    }
    function scrollTo(y, my, ms) {
        var a = page.scrollTop, t0 = performance.now(), pg = page; y = Math.max(0, Math.min(y, pg.scrollHeight - pg.clientHeight));
        return new Promise(function (ok, no) {
            (function f(n) {
                if (my !== auto.run) return no();
                var q = Math.min(1, Math.max(0, (n - t0) / ms)); pg.scrollTop = a + (y - a) * (q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2);
                if (q < 1) requestAnimationFrame(f); else ok();
            })(t0);
        });
    }
    function tap(to, my) {
        var all = [].slice.call(app.querySelectorAll('.tr-hot')).filter(function (b) { return b._to === to && !b.closest('.tr-page:not(:last-child)'); });
        var b = all.filter(function (b) { return b.closest('.tr-bar'); })[0] || (to === '<' && !out.hidden ? out : 0) || all.filter(function (b) { return b !== out; })[0];
        if (!b) return Promise.resolve();
        var inPage = !!b.closest('.tr-page'), y = b.offsetTop + b.offsetHeight / 2, go1 = Promise.resolve();
        if (inPage && (y - page.scrollTop < 90 || y - page.scrollTop > high - 170)) go1 = scrollTo(y - high * .45, my, 600);
        return go1.then(function () {
            var top = inPage ? b.offsetTop - page.scrollTop : b.offsetTop + (b === out ? 0 : bar.offsetTop);
            dot.style.transform = 'translate(' + (b.offsetLeft + Math.min(b.offsetWidth / 2, 215)) + 'px,' + (top + b.offsetHeight / 2) + 'px)';
            dot.classList.add('is-on'); return wait(560, my);
        }).then(function () { dot.classList.add('is-down'); return wait(170, my); }).then(function () { dot.classList.remove('is-down'); });
    }
    function play() {
        var my = ++auto.run; auto.held = false; trail = [];
        go('home', cur === 'home' ? 'cut' : 'fade');
        STEPS.reduce(function (p, s) {
            return p.then(function () {
                var to = s[0], move = Promise.resolve();
                if (to.charAt(0) === 'v') move = scrollTo(+to.slice(1), my, 900);
                else if (to.charAt(0) === '=') move = go(to.slice(1), 'fade');
                else if (to.charAt(0) === '>') move = follow(to.slice(1));
                else if (to) move = tap(to, my).then(function () { if (my === auto.run) return follow(to); });
                return move.then(function () { if (my !== auto.run) return Promise.reject(); if (s[1]) say(s[1]); return wait(s[2], my); });
            });
        }, wait(300, my)).then(function () { if (my === auto.run) setMode('invite', true); }, function () {});
    }
    function say(t) { cap.classList.remove('is-in'); void cap.offsetWidth; cap.textContent = t; cap.classList.add('is-in'); }

    /* ---------------- moving between the four states ---------------- */
    var idle = null, box = $('tr-full');
    function setMode(m, stay) {
        clearTimeout(idle); auto.run++; if (m !== 'live') endRun(); mode = m; if (dot) dot.classList.remove('is-on');
        tr.hidden = m === 'film'; if (m !== 'film') { v.pause(); fit(); }
        if (sheet) sheet.hidden = veil.hidden = true;
        if (m === 'film') { cap.textContent = ''; }
        if (m === 'invite') {
            trail = []; if (cur !== 'home') go('home', 'fade'); else if (page) page.scrollTop = 0;
            say('This is the app. Tap to try it'); newPhoto(); if (!stay) track('tour_offered');
            if (!stay && !calm) idle = setTimeout(function next() { if (mode !== 'invite') return; if (inView && !document.hidden) setMode('auto'); else idle = setTimeout(next, 1000); }, 4500);
        }
        if (m === 'auto') { track('tour_selfplay'); play(); }
        if (m === 'live') { trail = []; guided = false; if (cur !== 'home') go('home', 'fade'); else page.scrollTop = 0; say(LINE.home); newPhoto(); if (cur === 'home') sawScreen(cur); }
        paint(); if (app && cur) guide();
    }
    function takeOver() {
        var from = mode === 'auto' ? 'during_selfplay' : mode === 'invite' ? 'after_film' : 'beside_phone';
        loadTour().then(function () {
            startRun(from); setMode('live');
            if (small.matches && box.showModal) {
                box.insertBefore(tr, $('tr-full-top').nextSibling); box.showModal(); if (page) page.focus({ preventScroll: true });      // else Safari rings the first button
                document.documentElement.classList.add('tr-lock'); fit();
                history.pushState({ szTour: 1 }, '');
            }
        }, function () { startBtn.firstElementChild.textContent = 'Try again'; });
    }
    function leaveFull(fromHistory) {
        if (!box.open) return;
        box.close(); document.documentElement.classList.remove('tr-lock'); phone.querySelector('.hc-film').appendChild(tr);
        if (!fromHistory && history.state && history.state.szTour) history.back();
        setMode('invite', true);
    }
    startBtn.addEventListener('click', takeOver);
    $('tr-get').addEventListener('click', function () { openSheet('!get'); });
    $('tr-exit').addEventListener('click', function () { leaveFull(); });
    box.addEventListener('cancel', function (e) { e.preventDefault(); if (!sheet.hidden) closeSheet(); else leaveFull(); });
    window.addEventListener('popstate', function () { leaveFull(true); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheet && !sheet.hidden && !box.open) closeSheet(); });

    function newPhoto() {      // a new course behind the phone when the film gives way to the tour
        var b = document.querySelector('.hc-bg'); if (b.querySelector('.hc-bg-tour')) return;
        var i = new Image(); i.alt = ''; i.className = 'hc-bg-tour'; i.src = b.getAttribute('data-tour-photo');
        i.onload = function () { b.insertBefore(i, b.querySelector('.hc-scrim')); void i.offsetWidth; i.classList.add('is-in'); };
    }
    /* ---------------- what gets measured ----------------
       tour_offered   the film finished and "Take the tour" came up
       tour_selfplay  nobody tapped, so the tour started playing on its own
       tour_started   someone took the tour (from: beside_phone | after_film | during_selfplay)
       tour_screen    each new screen they open (screen, is_drill, step)
       tour_locked    they tapped something locked (what)
       tour_download  they pressed a download button inside the tour (store, screen)
       tour_ended     how it went: seconds, screens, drills, downloaded, last_screen
       Sent to PostHog and Google Analytics, like the site's other events. Nothing personal is sent. */
    var LOCAL = /^(localhost|127\.|\[?::1)/.test(location.hostname), run = null;
    function track(name, props) {
        props = props || {}; props.full_screen = small.matches;
        if (LOCAL) { (window.szTourLog = window.szTourLog || []).push([name, props]); return; }      // never count our own testing
        try { if (window.gtag) window.gtag('event', name, props); } catch (e) {}
        try { if (window.posthog && window.posthog.capture) window.posthog.capture(name, props, name === 'tour_ended' ? { transport: 'sendBeacon' } : undefined); } catch (e) {}
    }
    function startRun(from) { endRun(); run = { t: Date.now(), seen: {}, drills: {}, n: 0, last: '', got: false }; track('tour_started', { from: from }); }
    function sawScreen(id) {
        if (!run || mode !== 'live' || run.last === T[id].n) return;
        var drill = /^d-/.test(id); run.last = T[id].n; run.n++; run.seen[T[id].n] = 1; if (drill) run.drills[T[id].n] = 1;
        track('tour_screen', { screen: T[id].n, is_drill: drill, step: run.n });
    }
    function endRun() {
        if (!run) return; var q = run; run = null;
        track('tour_ended', { seconds: Math.round((Date.now() - q.t) / 1000), screens: Object.keys(q.seen).length, drills: Object.keys(q.drills).length, downloaded: q.got, last_screen: q.last });
    }
    window.addEventListener('pagehide', endRun);
    tr.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[data-cta]'); if (!a) return;
        if (run) run.got = true;
        track('tour_download', { store: a.getAttribute('data-cta') === 'tour_ios' ? 'iphone' : 'android', screen: cur ? T[cur].n : '' });
    }, true);
    paint();
})();
