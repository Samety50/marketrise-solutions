(() => {
  'use strict';
  const modal = document.getElementById('contactModal');
  const form = document.getElementById('enquiryForm');
  const closeButton = document.getElementById('modalClose');
  const submit = form.querySelector('[type=submit]');
  const status = document.getElementById('formStatus');
  let trigger, busy = false, savedInert = [];
  const uuid = () => globalThis.crypto?.randomUUID?.() || [...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
  function message(text, error = false) {
    status.textContent = text;
    status.classList.toggle('error', error);
    status.focus({preventScroll: true});
    status.scrollIntoView({block:'nearest', behavior:'auto'});
  }
  function open(link) {
    trigger = link;
    if (!form.elements.message.value && !busy) form.elements.service.value = link.dataset.service || 'Not sure yet';
    savedInert = [...document.body.children].filter(el => el !== modal && !['SCRIPT','STYLE','NOSCRIPT','DIALOG'].includes(el.tagName)).map(el => [el, el.inert]);
    savedInert.forEach(([el]) => el.inert = true);
    modal.inert = false;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden','false');
    document.body.style.overflow = 'hidden';
    const touch = matchMedia('(max-width:690px), (pointer:coarse)').matches;
    (touch ? closeButton : form.elements.name).focus({preventScroll:true});
  }
  function close() {
    if (!modal.classList.contains('open')) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden','true');
    modal.inert = true;
    savedInert.forEach(([el, inert]) => el.inert = inert);
    document.body.style.overflow = '';
    trigger?.focus({preventScroll:true});
  }
  document.querySelectorAll('[data-open-dialog]').forEach(link => link.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); open(link);
  }));
  closeButton.addEventListener('click', close);
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  document.addEventListener('keydown', e => {
    if (!modal.classList.contains('open')) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    if (e.key !== 'Tab') return;
    const focusable = [...modal.querySelectorAll('a[href],button,input,select,textarea')].filter(el => !el.disabled && el.tabIndex >= 0 && el.type !== 'hidden' && el.getClientRects().length);
    const first = focusable[0], last = focusable.at(-1);
    if (e.shiftKey && (document.activeElement === first || !focusable.includes(document.activeElement))) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && (document.activeElement === last || !focusable.includes(document.activeElement))) { e.preventDefault(); first?.focus(); }
  });
  form.addEventListener('input', e => {
    // A retry of an unchanged form uses the same request ID; an edit represents a new request.
    if (!busy && !['requestId','website'].includes(e.target.name)) form.elements.requestId.value = '';
  });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (busy || !form.reportValidity()) return;
    const key = form.elements.requestId;
    if (!key.value) key.value = uuid();
    const payload = Object.fromEntries(new FormData(form));
    busy = true; submit.disabled = true;
    const oldLabel = submit.innerHTML;
    submit.textContent = 'SENDING…';
    form.setAttribute('aria-busy','true');
    status.textContent = '';
    const fields = [...form.querySelectorAll('input:not([type=hidden]), select, textarea')];
    fields.forEach(el => el.disabled = true);
    try {
      const response = await fetch('/api/contact', {method:'POST', headers:{'Content-Type':'application/json','Accept':'application/json'}, body:JSON.stringify(payload), signal:AbortSignal.timeout(15000)});
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.message || 'Unable to submit your enquiry. Please try again.');
      form.reset();
      key.value = '';
      message(data.demo ? 'Preview only: your test enquiry was saved locally. No email was sent.' : 'Thank you! Your enquiry has been received. Reference: ' + data.reference + '.');
    } catch (error) {
      message(error.name === 'TimeoutError' || error instanceof TypeError ? 'Connection interrupted. Your details are still here; please retry or contact us on WhatsApp.' : error.message, true);
    } finally {
      fields.forEach(el => el.disabled = false);
      busy = false; submit.disabled = false; submit.innerHTML = oldLabel; form.removeAttribute('aria-busy');
    }
  });
})();
