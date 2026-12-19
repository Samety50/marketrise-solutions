(() => {
    'use strict';
    const projectDialog = document.getElementById('projectDialog');
    const projects = { pahnawa: { name: 'Pahnawa Trend', handle: 'pahnawatrend' }, annviora: { name: 'Annviora India', handle: 'annviora_india' }, koskool: { name: 'KOSKOOL', url: 'https://www.koskool.com/' }, machnest: { name: 'MachNest', url: 'https://www.machnest.in/' } };
    let projectTrigger = null;
    const modalArt = projectDialog.querySelector('.project-modal-art');
    let currentProject = null;
    function displayProject(b) { const info = projects[b.dataset.project]; currentProject = b.dataset.project; document.getElementById('projectTitle').textContent = info.name; const isWeb = Boolean(info.url); const action = document.getElementById('projectInstagram'); action.href = isWeb ? info.url : 'https://www.instagram.com/' + info.handle + '/'; action.firstChild.nodeValue = isWeb ? 'VISIT WEBSITE ' : 'VIEW ON INSTAGRAM '; document.getElementById('projectType').textContent = isWeb ? 'Portfolio / Website Development' : 'Portfolio / Social Media'; document.getElementById('projectDescription').textContent = isWeb ? 'MarketRise Solutions developed this client website.' : "MarketRise Solutions currently manages this brand's social media."; document.getElementById('projectDetails').textContent = isWeb ? 'Explore the ' + info.name + ' website using the link below.' : 'Explore the live Instagram profile. See the brand’s current social media presence.'; modalArt.classList.toggle('annviora', b.dataset.project === 'annviora'); modalArt.classList.toggle('website-preview', isWeb); modalArt.querySelector('.thumbnail-note').textContent = isWeb ? 'CLIENT LOGO' : 'ILLUSTRATIVE IMAGE'; const thumb = document.querySelector('.project-preview[data-project="' + b.dataset.project + '"] .project-thumbnail'); const modalImage = document.getElementById('projectModalImage'); modalImage.src = thumb.currentSrc || thumb.src; modalImage.alt = thumb.alt; const visible = [...document.querySelectorAll('.portfolio-card:not([hidden]) .project-preview')]; const pos = visible.findIndex(el => el.dataset.project === currentProject); projectDialog.querySelector('.project-position').textContent = (pos + 1) + ' / ' + visible.length; projectDialog.querySelectorAll('[data-project-direction]').forEach(el => el.disabled = visible.length < 2); if (!projectDialog.open) {
        projectDialog.showModal();
        document.body.style.overflow = 'hidden';
    }
    else if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        projectDialog.querySelector('.project-modal-copy').animate([{ opacity: .3, transform: 'translateY(5px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 230 });
    } }
    document.querySelectorAll('[data-project]').forEach(b => b.addEventListener('click', () => { projectTrigger = b; displayProject(b); }));
    projectDialog.querySelectorAll('[data-project-direction]').forEach(b => b.addEventListener('click', () => { const visible = [...document.querySelectorAll('.portfolio-card:not([hidden]) .project-preview')]; const pos = visible.findIndex(el => el.dataset.project === currentProject); displayProject(visible[(pos + Number(b.dataset.projectDirection) + visible.length) % visible.length]); }));
    projectDialog.querySelector('.project-close').addEventListener('click', () => projectDialog.close());
    projectDialog.addEventListener('click', e => { if (e.target === projectDialog)
        projectDialog.close(); });
    projectDialog.addEventListener('close', () => { document.body.style.overflow = ''; projectTrigger?.focus({ preventScroll: true }); });
    const cards = [...document.querySelectorAll('.portfolio-card')], filters = [...document.querySelectorAll('[data-filter]')], grid = document.querySelector('.portfolio-grid');
    filters.forEach(b => b.addEventListener('click', () => { const c = b.dataset.filter; filters.forEach(f => { f.classList.toggle('active', f === b); f.setAttribute('aria-pressed', String(f === b)); }); grid.classList.toggle('filtered', c !== 'all'); let n = 0; cards.forEach(card => { card.hidden = c !== 'all' && card.dataset.category !== c; if (!card.hidden) {
        n++;
        card.classList.add('show');
        card.classList.remove('filter-enter');
        if (!matchMedia('(max-width:690px)').matches)
            requestAnimationFrame(() => { if (!card.hidden)
                card.classList.add('filter-enter'); });
    } }); document.querySelector('.filter-count').textContent = String(n).padStart(2, '0') + ' ' + (n === 1 ? 'project' : 'projects'); window.dispatchEvent(new Event("resize")); }));
})();
