(() => {
    'use strict';
    const nav = document.getElementById('navbar');
    const nlinks = document.getElementById('navLinks');
    const menu = document.getElementById('menuToggle');
    const links = [...nlinks.querySelectorAll('a')];
    const sections = links.map(a => document.querySelector(a.getAttribute('href')));
    function highlight(id) { links.forEach(a => { const active = a.getAttribute('href') === '#' + id; a.classList.toggle('active', active); if (active)
        a.setAttribute('aria-current', 'location');
    else
        a.removeAttribute('aria-current'); }); }
    const mobileHeader = matchMedia('(max-width:690px)');
    let lastHeaderY = Math.max(0, window.scrollY), headerTravel = 0;
    function showHeader() { nav.classList.remove('nav-hidden'); headerTravel = 0; }
    function updateHeader() { const y = Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - window.innerHeight)); const dy = y - lastHeaderY; lastHeaderY = y; if (!mobileHeader.matches || y <= 24 || nlinks.classList.contains('open') || nav.querySelector(':focus-visible')) {
        showHeader();
        return;
    } if (!dy)
        return; if (Math.sign(dy) !== Math.sign(headerTravel))
        headerTravel = 0; headerTravel += dy; if (nav.classList.contains('nav-hidden')) {
        if (headerTravel <= -48)
            showHeader();
    }
    else if (headerTravel >= 10) {
        nav.classList.add('nav-hidden');
        headerTravel = 0;
    } }
    mobileHeader.addEventListener('change', () => { lastHeaderY = Math.max(0, window.scrollY); showHeader(); });
    nav.addEventListener('focusin', e => { if (e.target.matches(':focus-visible'))
        showHeader(); });
    let scheduled = false;
    function onScroll() { scheduled = false; const max = document.documentElement.scrollHeight - innerHeight; document.querySelector(".reading-progress span").style.transform = "scaleX(" + Math.max(0, Math.min(1, max > 0 ? scrollY / max : 0)) + ")"; updateHeader(); nav.classList.toggle('scrolled', window.scrollY > 20); const line = nav.offsetHeight + 32; let active = sections[0]; for (const sec of sections) {
        if (sec.getBoundingClientRect().top <= line)
            active = sec;
    } if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3)
        active = sections.at(-1); highlight(active.id); }
    function queueScroll() { if (!scheduled) {
        scheduled = true;
        requestAnimationFrame(onScroll);
    } }
    window.addEventListener('scroll', queueScroll, { passive: true });
    window.addEventListener('resize', queueScroll);
    window.addEventListener('load', queueScroll);
    window.addEventListener('hashchange', queueScroll);
    onScroll();
    menu.addEventListener('click', () => { const x = nlinks.classList.toggle('open'); showHeader(); menu.setAttribute('aria-expanded', String(x)); menu.textContent = x ? '×' : '☰'; });
    nlinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { nlinks.classList.remove('open'); menu.textContent = '☰'; menu.setAttribute('aria-expanded', 'false'); }));
    const options = [...document.querySelectorAll('.service-option')];
    options.forEach(d => d.addEventListener('toggle', () => { if (d.open)
        options.filter(o => o !== d).forEach(o => o.open = false); queueScroll(); }));
    document.querySelectorAll('[data-service-link]').forEach(a => a.addEventListener('click', () => { const d = document.getElementById('service-' + a.dataset.serviceLink); if (d)
        d.open = true; }));
    const openHash = () => { const d = options.find(d => '#' + d.id === location.hash); if (d)
        d.open = true; };
    addEventListener('hashchange', openHash);
    openHash();
    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => entries.forEach(e => { if (e.isIntersecting) {
            e.target.classList.add('show');
            io.unobserve(e.target);
        } }), { threshold: .08 });
        document.querySelectorAll('.reveal').forEach(el => io.observe(el));
    }
    else
        document.querySelectorAll('.reveal').forEach(el => el.classList.add('show'));
    const art = document.querySelector('.hero-art');
    if (art && 'IntersectionObserver' in window)
        new IntersectionObserver(([e]) => art.classList.toggle('motion-paused', !e.isIntersecting)).observe(art);
    menu.addEventListener('keydown', e => { if (e.key === 'Escape' && nlinks.classList.contains('open'))
        menu.click(); });
    nlinks.addEventListener('keydown', e => { if (e.key === 'Escape' && nlinks.classList.contains('open')) {
        menu.click();
        menu.focus();
    } });
    document.documentElement.classList.add('js-ready');
})();
