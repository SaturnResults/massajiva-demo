/* Massajiva campaign funnel: lead form, ad-click capture and conversion tracking.
   Used by laser-hair-removal.html, hydrafacial.html and thank-you.html. */
(function () {
  'use strict';

  /* ---- Settings to fill in before the ads go live ------------------------------------------
     endpoint   Where leads are sent. Works with Web3Forms (https://api.web3forms.com/submit),
                Formspree (https://formspree.io/f/xxxx) or any URL that accepts a JSON POST.
                While this is empty the form runs in demo mode: nothing is sent anywhere.
     accessKey  Web3Forms access key, if that is the service used. Leave empty otherwise.
     gadsId     Google Ads tag ID, e.g. "AW-123456789".
     gadsLabel  Conversion label for each campaign, fired once on the thank-you page.        */
  var CONFIG = {
    endpoint: '',
    accessKey: '',
    gadsId: '',
    gadsLabel: { laser: '', hydrafacial: '' }
  };

  var KEY = 'mj_lead';
  var AD_KEYS = ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];

  function store(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function read(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } }

  // Keep the ad click details from the landing URL so each lead can be traced to its keyword.
  var qs = new URLSearchParams(location.search);
  var ad = read('mj_ad') || {};
  AD_KEYS.forEach(function (k) { if (qs.get(k)) ad[k] = qs.get(k); });
  store('mj_ad', ad);

  // Header hides on the way down the page and comes back as soon as the visitor scrolls up.
  var hdr = document.querySelector('.hdr');
  if (hdr) {
    var lastY = Math.max(0, window.scrollY), queued = false;
    window.addEventListener('scroll', function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        var y = Math.max(0, window.scrollY), d = y - lastY;
        if (Math.abs(d) < 6) return; // ignore jitter
        hdr.classList.toggle('away', d > 0 && y > hdr.offsetHeight);
        lastY = y;
      });
    }, { passive: true });
  }

  var yr = document.getElementById('yr');
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---- Landing pages ---------------------------------------------------------------------- */
  var form = document.getElementById('leadForm');
  if (form) {
    var campaign = form.getAttribute('data-campaign');
    var step1 = form.querySelector('[data-step="1"]');
    var step2 = form.querySelector('[data-step="2"]');
    var bar = form.querySelector('.prog .bar i');
    var label = form.querySelector('.prog span');
    var err1 = form.querySelector('#err1');
    var err2 = form.querySelector('#err2');

    function picked(name) {
      return [].map.call(form.querySelectorAll('input[name="' + name + '"]:checked'), function (i) { return i.value; });
    }
    function go(n) {
      step1.hidden = n !== 1;
      step2.hidden = n !== 2;
      bar.style.width = n === 1 ? '50%' : '100%';
      label.textContent = 'Step ' + n + ' of 2';
      if (n === 2) form.querySelector('#f-name').focus();
    }

    form.querySelector('#next').addEventListener('click', function () {
      if (!picked('interest').length) { err1.textContent = 'Please choose at least one option to continue.'; return; }
      err1.textContent = '';
      go(2);
    });
    form.querySelector('#back').addEventListener('click', function () { go(1); });
    step1.addEventListener('change', function () { err1.textContent = ''; });
    // A field stops showing as wrong as soon as the visitor starts correcting it.
    step2.addEventListener('input', function (e) {
      if (e.target.getAttribute('aria-invalid')) { e.target.removeAttribute('aria-invalid'); err2.textContent = ''; }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.querySelector('#f-name');
      var phone = form.querySelector('#f-phone');
      var email = form.querySelector('#f-email');
      var digits = phone.value.replace(/\D/g, '');
      [name, phone, email].forEach(function (i) { i.removeAttribute('aria-invalid'); });

      if (name.value.trim().length < 2) { return fail(name, 'Please tell us your name.'); }
      if (digits.length < 10 || digits.length > 13) { return fail(phone, 'Please enter a phone number we can reach you on.'); }
      if (email.value.trim() && !/^\S+@\S+\.\S+$/.test(email.value.trim())) { return fail(email, 'That email address doesn’t look right.'); }
      if (form.querySelector('#f-company').value) { return; } // filled only by bots

      var lead = {
        campaign: campaign,
        treatment: form.getAttribute('data-treatment'),
        name: name.value.trim(),
        phone: phone.value.trim(),
        email: email.value.trim(),
        interest: picked('interest').join(', '),
        best_time: picked('when').join(', ') || 'No preference',
        page: location.pathname
      };
      AD_KEYS.forEach(function (k) { if (ad[k]) lead[k] = ad[k]; });

      var btn = form.querySelector('#send');
      var old = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Sending…';
      err2.textContent = '';

      function done(demo) {
        store(KEY, { first: lead.name.split(' ')[0], campaign: campaign, demo: demo, tracked: false });
        location.href = 'thank-you.html?t=' + encodeURIComponent(campaign);
      }
      if (!CONFIG.endpoint) { done(true); return; }

      var body = Object.assign({ subject: 'New ' + lead.treatment + ' consultation request: ' + lead.name }, lead);
      if (CONFIG.accessKey) body.access_key = CONFIG.accessKey;
      fetch(CONFIG.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(body)
      }).then(function (r) {
        if (!r.ok) throw new Error('Request failed: ' + r.status);
        done(false);
      }).catch(function () {
        btn.disabled = false;
        btn.textContent = old;
        err2.textContent = 'Sorry, that didn’t send. Please try again, or call us on 020 3793 5251.';
      });

      function fail(input, msg) {
        input.setAttribute('aria-invalid', 'true');
        err2.textContent = msg;
        input.focus();
      }
    });

    // Every "Book free consultation" button returns to the form rather than leaving the page.
    document.querySelectorAll('[data-to-form]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        document.getElementById('book').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    // Phone bar appears once the form has scrolled out of view, and hides again when it is back.
    var mbar = document.getElementById('mbar');
    if (mbar && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        mbar.classList.toggle('show', !es[0].isIntersecting);
      }, { threshold: 0.15 }).observe(form);
    }
  }

  /* ---- Thank-you page --------------------------------------------------------------------- */
  var ty = document.getElementById('ty');
  if (ty) {
    var lead = read(KEY);
    var t = qs.get('t') === 'hydrafacial' ? 'hydrafacial' : 'laser';
    document.querySelectorAll('[data-for]').forEach(function (el) { el.hidden = el.getAttribute('data-for') !== t; });
    if (lead && lead.first) document.getElementById('ty-name').textContent = ', ' + lead.first;
    if (!lead || lead.demo) document.getElementById('demo-note').hidden = false;

    // Count the conversion once per real enquiry: not in demo mode, not on refresh, not on a direct visit.
    if (lead && !lead.demo && !lead.tracked && CONFIG.gadsId && CONFIG.gadsLabel[t]) {
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + CONFIG.gadsId;
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', CONFIG.gadsId);
      window.gtag('event', 'conversion', { send_to: CONFIG.gadsId + '/' + CONFIG.gadsLabel[t] });
      lead.tracked = true;
      store(KEY, lead);
    }
  }
})();
