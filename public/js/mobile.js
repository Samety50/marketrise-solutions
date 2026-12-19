(() => {
    const mobile = matchMedia('(max-width:690px)'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const $ = (s, root = document) => root.querySelector(s);
    const button = (cls, html) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'mobile-only ' + cls; b.innerHTML = html; return b; };
    const founder = $('.founder-copy'), paragraphs = [...founder.querySelectorAll('p')];
    const extra = document.createElement('div');
    extra.id = 'founder-extra';
    extra.className = 'founder-extra';
    const extraInner = document.createElement('div');
    extraInner.className = 'founder-extra-inner';
    extra.append(extraInner);
    paragraphs.slice(1).forEach(p => extraInner.append(p));
    founder.append(extra);
    const read = button('founder-toggle', 'Read more <span aria-hidden="true">+</span>');
    read.setAttribute('aria-controls', extra.id);
    founder.after(read);
    let expanded = false;
    function setAbout() { extra.classList.toggle('expanded', expanded); read.setAttribute('aria-expanded', String(expanded)); read.innerHTML = expanded ? 'Read less <span aria-hidden="true">−</span>' : 'Read more <span aria-hidden="true">+</span>'; extra.inert = mobile.matches && !expanded; if (mobile.matches && !expanded)
        extra.setAttribute('aria-hidden', 'true');
    else
        extra.removeAttribute('aria-hidden'); }
    read.addEventListener('click', () => { expanded = !expanded; setAbout(); });
    const footer = [...document.querySelectorAll('.footer-grid>div')].slice(1, 3).map((div, i) => { const h = $('h3', div), b = button('footer-toggle', h.textContent + ' <span aria-hidden="true">+</span>'); h.id = 'footer-heading-' + i; div.classList.add('footer-collapsible'); h.after(b); div.querySelectorAll('a').forEach((a, j) => a.id = 'footer-link-' + i + '-' + j); b.setAttribute('aria-controls', [...div.querySelectorAll('a')].map(a => a.id).join(' ')); b.setAttribute('aria-expanded', 'false'); b.addEventListener('click', () => { const open = div.classList.toggle('mobile-expanded'); b.setAttribute('aria-expanded', String(open)); b.querySelector('span').textContent = open ? '−' : '+'; }); return { div, b }; });
    const carouselList = [];
    function carousel(selector, label) {
        const rail = $(selector);
        rail.id = rail.id || ('mobile-' + label.toLowerCase().replaceAll(' ', '-'));
        const tools = document.createElement('div');
        tools.className = 'mobile-only carousel-tools';
        tools.innerHTML = '<div class="carousel-status"><span class="carousel-counter" aria-live="polite"></span><span class="carousel-dots" aria-hidden="true"></span></div><div class="carousel-actions"><button type="button" aria-label="Previous ' + label + '">←</button><button type="button" aria-label="Next ' + label + '">→</button></div>';
        rail.after(tools);
        const [prev, next] = tools.querySelectorAll('button'), counter = $('.carousel-counter', tools), dots = $('.carousel-dots', tools);
        [prev, next].forEach(b => b.setAttribute('aria-controls', rail.id));
        let pending = false;
        let index = 0;
        let lastStatus = "";
        const items = () => [...rail.children].filter(x => !x.hidden);
        function update() { pending = false; if (!mobile.matches)
            return; const cs = items(), left = rail.getBoundingClientRect().left; index = 0; let best = Infinity; cs.forEach((c, i) => { const d = Math.abs(c.getBoundingClientRect().left - left); if (d < best) {
            best = d;
            index = i;
        } }); if (rail.scrollLeft >= rail.scrollWidth - rail.clientWidth - 3 && cs.length > 1)
            index = cs.length - 1; const status = (index + 1) + ' / ' + cs.length + ' · Swipe'; if (status === lastStatus)
            return; lastStatus = status; counter.textContent = status; dots.innerHTML = cs.map((_, i) => '<i class="' + (i === index ? 'active' : '') + '"></i>').join(''); prev.disabled = index === 0; next.disabled = index >= cs.length - 1; }
        function queue() { if (!pending) {
            pending = true;
            requestAnimationFrame(update);
        } }
        function go(n) { const cs = items(), c = cs[Math.max(0, Math.min(cs.length - 1, n))]; if (!c)
            return; const offset = c.getBoundingClientRect().left - rail.getBoundingClientRect().left + rail.scrollLeft; rail.scrollTo({ left: offset, behavior: reduced.matches ? 'auto' : 'smooth' }); }
        prev.addEventListener('click', () => go(index - 1));
        next.addEventListener('click', () => go(index + 1));
        rail.addEventListener('scroll', queue, { passive: true });
        rail.addEventListener('keydown', e => { if (!mobile.matches || e.target !== rail)
            return; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            go(index + (e.key === 'ArrowRight' ? 1 : -1));
        } });
        if (selector === '.portfolio-grid')
            document.querySelectorAll('[data-filter]').forEach(b => b.addEventListener('click', () => { if (mobile.matches) {
                rail.scrollTo({ left: 0, behavior: 'instant' });
                queue();
            } }));
        function mode() { if (mobile.matches) {
            rail.tabIndex = 0;
            rail.setAttribute('aria-label', label + ' — swipe or use arrow keys');
            rail.setAttribute('role', 'region');
            queue();
        }
        else {
            rail.removeAttribute('tabindex');
            rail.removeAttribute('aria-label');
            rail.removeAttribute('role');
            rail.scrollLeft = 0;
        } }
        carouselList.push(mode);
        mode();
        return queue;
    }
    const valueUpdate = carousel('#values .cards', 'Values'), portfolioUpdate = carousel('.portfolio-grid', 'Projects');
    const icons = { phone: '<path d="M6 3h4l2 5-3 2a14 14 0 0 0 5 5l2-3 5 2v4c0 2-1 3-3 3C10 20 4 14 3 6c0-2 1-3 3-3z"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>', chat: '<path d="M21 11.5a9 9 0 0 1-9 9H4l2-4a9 9 0 1 1 15-5z"/><path d="M8 8c0 4 3 7 7 7l1-2-3-1-1 1-2-2 1-1-1-3z"/>' };
    const svg = name => '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[name] + '</svg>';
    const quick = document.createElement('div');
    quick.className = 'mobile-only quick-contact';
    quick.innerHTML = '<a href="tel:+919873660525">' + svg('phone') + 'Call us</a><a href="mailto:marketrisesolution@gmail.com">' + svg('mail') + 'Email</a><a href="https://wa.me/919873660525" target="_blank" rel="noopener noreferrer">' + svg('chat') + 'WhatsApp</a>';
    $('#contact .cta-card').after(quick);
    const floating = document.createElement('a');
    floating.className = 'mobile-only floating-whatsapp';
    floating.href = 'https://wa.me/919873660525';
    floating.target = '_blank';
    floating.rel = 'noopener noreferrer';
    floating.setAttribute('aria-label', 'Start a conversation on WhatsApp');
    floating.innerHTML = svg('chat');
    document.body.append(floating);
    const floatingUpdate = () => { if (!mobile.matches)
        return; const start = $('#home').getBoundingClientRect().bottom; const contact = $('#contact').getBoundingClientRect().top; floating.classList.toggle('ready', start < innerHeight * .6 && contact > innerHeight * .65); };
    let floatingPending = false;
    window.addEventListener('scroll', () => { if (!floatingPending) {
        floatingPending = true;
        requestAnimationFrame(() => { floatingPending = false; floatingUpdate(); });
    } }, { passive: true });
    const mode = () => { setAbout(); carouselList.forEach(fn => fn()); floatingUpdate(); };
    mobile.addEventListener('change', mode);
    window.addEventListener('resize', () => { valueUpdate(); portfolioUpdate(); floatingUpdate(); });
    mode();
})();
