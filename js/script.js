/* ============================================================
   InfyCortex Solution — script.js
   Mobile menu, scroll effects, reveal animations, back-to-top,
   hero neural-network canvas, footer year and the contact form
   (Supabase insert with mailto fallback).
   ============================================================ */
(function () {
  'use strict';

  var header = document.querySelector('.site-header');
  var navToggle = document.querySelector('.nav-toggle');
  var mainNav = document.querySelector('.main-nav');
  var backToTop = document.querySelector('.back-to-top');
  var whatsappFloat = document.querySelector('.whatsapp-float');
  var mobileMq = window.matchMedia('(max-width: 768px)');
  var dropdownItem = mainNav ? mainNav.querySelector('.has-dropdown') : null;
  var dropdownTrigger = dropdownItem ? dropdownItem.querySelector(':scope > a') : null;

  /* ---------- Services dropdown ---------- */
  var dropdownOpening = true;

  function setDropdown(open) {
    if (!dropdownItem || !dropdownTrigger) return;
    dropdownItem.classList.toggle('open', open);
    dropdownTrigger.setAttribute('aria-expanded', String(open));
  }

  if (dropdownItem && dropdownTrigger) {
    // The trigger opens the submenu; the "All Services" item inside it is the page link.
    dropdownTrigger.addEventListener('click', function (event) {
      event.preventDefault();
      setDropdown(!dropdownItem.classList.contains('open'));
    });

    dropdownTrigger.addEventListener('keydown', function (event) {
      if (event.key === ' ' || event.key === 'Spacebar') {
        event.preventDefault();
        setDropdown(!dropdownItem.classList.contains('open'));
      }
    });

    dropdownItem.addEventListener('focusin', function () {
      if (dropdownOpening) setDropdown(true);
    });

    dropdownItem.addEventListener('focusout', function (event) {
      if (!dropdownItem.contains(event.relatedTarget)) setDropdown(false);
    });

    document.addEventListener('click', function (event) {
      if (!dropdownItem.contains(event.target)) setDropdown(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' || !dropdownItem.classList.contains('open')) return;
      // Returning focus to the trigger must not re-open the submenu.
      dropdownOpening = document.activeElement === dropdownTrigger;
      setDropdown(false);
      dropdownTrigger.focus();
      dropdownOpening = true;
    });
  }

  /* ---------- Mobile menu ---------- */
  function closeMenu() {
    if (!mainNav || !navToggle) return;
    mainNav.classList.remove('open');
    navToggle.classList.remove('active');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open menu');
  }

  if (navToggle && mainNav) {
    navToggle.addEventListener('click', function () {
      var isOpen = mainNav.classList.toggle('open');
      navToggle.classList.toggle('active', isOpen);
      navToggle.setAttribute('aria-expanded', String(isOpen));
      navToggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
      if (!isOpen) setDropdown(false);
    });

    // Close the menu when a navigation link is clicked
    mainNav.addEventListener('click', function (event) {
      var link = event.target.closest('a');
      if (!link || link === dropdownTrigger) return;
      closeMenu();
      setDropdown(false);
    });

    // Close on escape / resize to desktop
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeMenu();
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 992) closeMenu();
    });
  }

  /* ---------- Header shadow + back-to-top visibility ---------- */
  function onScroll() {
    if (header) header.classList.toggle('scrolled', window.scrollY > 8);
    if (backToTop) backToTop.classList.toggle('visible', window.scrollY > 500);
    // On small screens the WhatsApp button waits until the hero is scrolled past,
    // so it never sits on top of the hero buttons.
    if (whatsappFloat) whatsappFloat.classList.toggle('visible', !mobileMq.matches || window.scrollY > 240);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  if (mobileMq.addEventListener) mobileMq.addEventListener('change', onScroll);
  else if (mobileMq.addListener) mobileMq.addListener(onScroll);
  onScroll();

  if (backToTop) {
    backToTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------- Scroll reveal animations ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (revealEls.length && 'IntersectionObserver' in window && !prefersReduced) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) {
      // Anything already on screen at load shows immediately (tall sections included).
      if (el.getBoundingClientRect().top < window.innerHeight - 40) el.classList.add('visible');
      else observer.observe(el);
    });
  } else {
    revealEls.forEach(function (el) { el.classList.add('visible'); });
  }

  /* ---------- Footer year ---------- */
  document.querySelectorAll('.js-year').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- Hero neural-network canvas (home) ---------- */
  var heroVisual = document.querySelector('.hero-visual');

  if (heroVisual) {
    var canvas = heroVisual.querySelector('canvas');
    var ctx = canvas ? canvas.getContext('2d') : null;

    if (ctx) {
      var NODE_COLORS = ['#2563EB', '#00B8D9', '#5B8CFF'];
      var LINK_DIST = 130;
      var nodes = [];
      var animId = null;
      var running = false;
      var inView = true;
      var pageVisible = !document.hidden;
      var reduceMotionHero = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      function rgbaFromHex(hex, alpha) {
        return 'rgba(' + parseInt(hex.slice(1, 3), 16) + ','
          + parseInt(hex.slice(3, 5), 16) + ','
          + parseInt(hex.slice(5, 7), 16) + ',' + alpha + ')';
      }

      function buildNodes(w, h) {
        nodes = [];
        var count = Math.max(26, Math.min(52, Math.round((w * h) / 5200)));
        for (var i = 0; i < count; i++) {
          nodes.push({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: (Math.random() - 0.5) * 0.35,
            vy: (Math.random() - 0.5) * 0.35,
            r: 1.6 + Math.random() * 2.2,
            color: NODE_COLORS[i % NODE_COLORS.length]
          });
        }
      }

      function drawFrame() {
        var w = canvas.clientWidth;
        var h = canvas.clientHeight;
        if (!w || !h) return;
        ctx.clearRect(0, 0, w, h);

        for (var i = 0; i < nodes.length; i++) {
          var a = nodes[i];
          for (var j = i + 1; j < nodes.length; j++) {
            var b = nodes[j];
            var dx = a.x - b.x;
            var dy = a.y - b.y;
            var dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < LINK_DIST) {
              ctx.strokeStyle = 'rgba(91, 140, 255, ' + ((1 - dist / LINK_DIST) * 0.5).toFixed(3) + ')';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
        }

        for (var k = 0; k < nodes.length; k++) {
          var n = nodes[k];
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r * 3.4, 0, Math.PI * 2);
          ctx.fillStyle = rgbaFromHex(n.color, 0.12);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
          ctx.fillStyle = n.color;
          ctx.fill();
        }
      }

      function step() {
        var w = canvas.clientWidth;
        var h = canvas.clientHeight;
        for (var i = 0; i < nodes.length; i++) {
          var n = nodes[i];
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < -20) n.x = w + 20; else if (n.x > w + 20) n.x = -20;
          if (n.y < -20) n.y = h + 20; else if (n.y > h + 20) n.y = -20;
        }
        drawFrame();
        animId = requestAnimationFrame(step);
      }

      function setRunning() {
        var should = !reduceMotionHero && inView && pageVisible;
        if (should && !running) {
          running = true;
          animId = requestAnimationFrame(step);
        } else if (!should && running) {
          running = false;
          cancelAnimationFrame(animId);
        }
      }

      function resizeCanvas() {
        var w = heroVisual.clientWidth;
        var h = heroVisual.clientHeight;
        if (!w || !h) return;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        buildNodes(w, h);
        if (reduceMotionHero) drawFrame();
      }

      heroVisual.classList.remove('no-js');
      resizeCanvas();
      if (!reduceMotionHero) setRunning();

      window.addEventListener('resize', resizeCanvas);
      document.addEventListener('visibilitychange', function () {
        pageVisible = !document.hidden;
        setRunning();
      });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          inView = entries[0].isIntersecting;
          setRunning();
        }, { threshold: 0 }).observe(heroVisual);
      }
    }
  }

  /* ---------- Contact form ---------- */
  // Enquiries are saved to Supabase (site_enquiries). If the backend is not
  // configured or unreachable, the form falls back to a pre-filled email.

  // Maps ?service= query values to the dropdown options.
  var SERVICE_ALIASES = {
    'college': 'College Project Development',
    'college-project': 'College Project Development',
    'college-projects': 'College Project Development',
    'website': 'Website Development',
    'website-development': 'Website Development',
    'websites': 'Website Development',
    'software': 'Software Development',
    'software-development': 'Software Development',
    'internship': 'Internship'
  };

  var form = document.querySelector('#enquiryForm');
  if (!form) return;

  var statusBox = form.querySelector('.form-status');
  var submitBtn = form.querySelector('#formSubmit');
  var submitLabel = submitBtn ? submitBtn.querySelector('.btn-label') : null;

  (function preselectService() {
    var service = form.querySelector('#service');
    if (!service) return;
    var params = new URLSearchParams(window.location.search);
    var requested = (params.get('service') || '').trim().toLowerCase();
    if (!requested) return;
    var match = SERVICE_ALIASES[requested] || '';
    if (!match) {
      Array.prototype.forEach.call(service.options, function (option) {
        if (option.value.toLowerCase() === requested) match = option.value;
      });
    }
    if (match) service.value = match;
  })();

  function setError(field, message) {
    var errorEl = form.querySelector('[data-error-for="' + field.id + '"]');
    if (message) {
      field.classList.add('error');
      field.setAttribute('aria-invalid', 'true');
      if (errorEl) errorEl.textContent = message;
      return false;
    }
    field.classList.remove('error');
    field.removeAttribute('aria-invalid');
    if (errorEl) errorEl.textContent = '';
    return true;
  }

  function validate() {
    var ok = true;
    var name = form.querySelector('#name');
    var email = form.querySelector('#email');
    var phone = form.querySelector('#phone');
    var service = form.querySelector('#service');
    var message = form.querySelector('#message');

    if (name) ok = setError(name, name.value.trim().length >= 2 ? '' : 'Please enter your full name.') && ok;
    if (email) ok = setError(email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? '' : 'Please enter a valid email address.') && ok;
    if (phone) {
      var digits = phone.value.replace(/\D/g, '');
      ok = setError(phone, digits.length >= 10 && digits.length <= 15 ? '' : 'Please enter a valid phone number.') && ok;
    }
    if (service) ok = setError(service, service.value ? '' : 'Please select a service.') && ok;
    if (message) ok = setError(message, message.value.trim().length >= 10 ? '' : 'Please write a short message (at least 10 characters).') && ok;
    var consent = form.querySelector('#consent');
    if (consent) ok = setError(consent, consent.checked ? '' : 'Please tick the consent box to send your enquiry.') && ok;
    return ok;
  }

  ['input', 'change'].forEach(function (evt) {
    form.addEventListener(evt, function (event) {
      if (event.target.classList && event.target.classList.contains('error')) validate();
    });
  });

  function setStatus(message, type) {
    if (!statusBox) return;
    statusBox.textContent = message;
    statusBox.className = 'form-status ' + type;
    statusBox.setAttribute('role', type === 'error' ? 'alert' : 'status');
  }

  function setSending(sending) {
    if (!submitBtn) return;
    submitBtn.disabled = sending;
    submitBtn.setAttribute('aria-busy', String(sending));
    if (submitLabel) submitLabel.textContent = sending ? 'Sending…' : 'Send Enquiry';
  }

  function openMailto() {
    var field = function (selector) {
      var el = form.querySelector(selector);
      return el ? el.value.trim() : '';
    };
    var name = field('#name');
    var subject = 'Website Enquiry — ' + (field('#service') || 'General') + ' (' + name + ')';
    var body = 'Name: ' + name + '\n'
      + 'Email: ' + field('#email') + '\n'
      + 'Phone: ' + field('#phone') + '\n'
      + 'Service Required: ' + field('#service') + '\n\n'
      + 'Message:\n' + field('#message') + '\n\n'
      + '— Sent from the InfyCortex Solution website';

    window.location.href = 'mailto:infycortex@gmail.com'
      + '?subject=' + encodeURIComponent(subject)
      + '&body=' + encodeURIComponent(body);
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!validate()) {
      var firstError = form.querySelector('.error');
      if (firstError) firstError.focus();
      return;
    }

    var honeypot = form.querySelector('[name="_gotcha"]');
    if (honeypot && honeypot.value.trim()) return;

    var backend = window.ICX_SUPABASE;
    if (!backend) {
      openMailto();
      setStatus('Your email app is opening with the enquiry filled in. If nothing happens, email infycortex@gmail.com or message us on WhatsApp at +91 90214 96257.', 'pending');
      return;
    }

    setSending(true);
    setStatus('Sending your enquiry…', 'pending');

    fetch(backend.url + '/rest/v1/site_enquiries', {
      method: 'POST',
      headers: {
        'apikey': backend.key,
        'Authorization': 'Bearer ' + backend.key,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({
        full_name: form.querySelector('#name').value.trim(),
        email: form.querySelector('#email').value.trim(),
        phone: form.querySelector('#phone').value.trim(),
        service: form.querySelector('#service').value,
        message: form.querySelector('#message').value.trim()
      })
    }).then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      form.reset();
      setStatus('Thank you. We have received your enquiry and will reply within 24 hours.', 'success');
    }).catch(function () {
      setStatus('Sorry — your enquiry could not be sent. Please email infycortex@gmail.com or message us on WhatsApp at +91 90214 96257.', 'error');
    }).then(function () {
      setSending(false);
    });
  });
})();

/* ---------- Internship application form ---------- */
(function () {
  'use strict';

  // Defaults; the live values are loaded from site_settings (admin panel).
  var PAYMENT_LINK = '';
  var FEE_LABEL = '₹199';
  var FEE_AMOUNT = 199;
  var WHATSAPP_NUMBER = '919021496257';
  var INTERNSHIP_OPEN = true;

  Array.prototype.forEach.call(document.querySelectorAll('[data-intern-fee]'), function (el) {
    el.textContent = FEE_LABEL;
  });

  var form = document.getElementById('internForm');
  if (!form) return;

  function field(id) { return document.getElementById(id); }
  function trimValue(id) {
    var el = field(id);
    return el ? el.value.trim() : '';
  }
  function choiceValue(name) {
    var checked = form.querySelector('input[type="radio"][name="' + name + '"]:checked');
    return checked ? checked.value : '';
  }
  function setGroupError(id, message) {
    var wrap = field(id + 'Group');
    var errorEl = form.querySelector('[data-error-for="' + id + '"]');
    if (message) {
      if (wrap) wrap.classList.add('error');
      if (errorEl) errorEl.textContent = message;
      return false;
    }
    if (wrap) wrap.classList.remove('error');
    if (errorEl) errorEl.textContent = '';
    return true;
  }
  function syncOptionCards() {
    Array.prototype.forEach.call(form.querySelectorAll('.option-card, .option-pill'), function (card) {
      var input = card.querySelector('input[type="radio"]');
      if (input) card.classList.toggle('is-selected', input.checked);
    });
  }

  var whyInput = field('why');
  var whyCount = field('whyCount');
  function updateWhyCount() {
    if (!whyInput || !whyCount) return;
    var n = whyInput.value.trim().length;
    whyCount.textContent = n >= 20 ? '✓ ' + n + ' characters' : n + ' / 20 min';
    whyCount.classList.toggle('ok', n >= 20);
  }
  if (whyInput) whyInput.addEventListener('input', updateWhyCount);
  updateWhyCount();

  var statusBox = form.querySelector('.form-status');
  var payWrap = form.querySelector('#internPayWrap');
  var payBtn = form.querySelector('#internPayBtn');
  var payNote = form.querySelector('#internPayNote');
  var appIdWrap = form.querySelector('#internAppId');
  var appIdValue = form.querySelector('#internAppIdValue');
  var submitBtn = form.querySelector('#internSubmit');
  var submitLabel = submitBtn ? submitBtn.querySelector('.btn-label') : null;

  (function fillStartMonths() {
    var select = field('startMonth');
    if (!select) return;
    var now = new Date();
    for (var i = 0; i < 6; i++) {
      var d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      var label = d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
      var opt = document.createElement('option');
      opt.value = label;
      opt.textContent = label;
      select.appendChild(opt);
    }
  })();

  function setError(input, message) {
    var errorEl = form.querySelector('[data-error-for="' + input.id + '"]');
    if (message) {
      input.classList.add('error');
      input.setAttribute('aria-invalid', 'true');
      if (errorEl) errorEl.textContent = message;
      return false;
    }
    input.classList.remove('error');
    input.removeAttribute('aria-invalid');
    if (errorEl) errorEl.textContent = '';
    return true;
  }

  function validate() {
    var ok = true;
    var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    ok = setError(field('fullName'), trimValue('fullName').length >= 2 ? '' : 'Please enter your full name.') && ok;
    ok = setError(field('internEmail'), emailRe.test(trimValue('internEmail')) ? '' : 'Please enter a valid email address.') && ok;

    var digits = trimValue('internPhone').replace(/\D/g, '');
    ok = setError(field('internPhone'), digits.length >= 10 && digits.length <= 15 ? '' : 'Please enter a valid WhatsApp number.') && ok;

    ok = setError(field('city'), trimValue('city').length >= 2 ? '' : 'Please enter your city.') && ok;
    ok = setError(field('college'), trimValue('college').length >= 2 ? '' : 'Please enter your college or institute.') && ok;
    ok = setError(field('course'), trimValue('course').length >= 2 ? '' : 'Please enter your course and year.') && ok;
    ok = setGroupError('domain', choiceValue('domain') ? '' : 'Please select a domain.') && ok;
    ok = setError(field('startMonth'), trimValue('startMonth') ? '' : 'Please select a start month.') && ok;
    ok = setGroupError('commitment', choiceValue('commitment') ? '' : 'Please select your daily commitment.') && ok;
    ok = setError(field('skills'), trimValue('skills').length >= 2 ? '' : 'Please list your skills, or write "none yet".') && ok;
    ok = setError(field('why'), trimValue('why').length >= 20 ? '' : 'Please write at least a couple of sentences (20+ characters).') && ok;

    var link = trimValue('portfolio');
    ok = setError(field('portfolio'), !link || /^https?:\/\/[^\s]+\.[^\s]+$/i.test(link) ? '' : 'Enter a full link starting with https://') && ok;

    var declare = field('declare');
    ok = setError(declare, declare.checked ? '' : 'Please confirm the declaration to continue.') && ok;

    var consent = field('consent');
    ok = setError(consent, consent.checked ? '' : 'Please agree to your details being used to process this application.') && ok;

    var guardian = field('guardian');
    ok = setError(guardian, guardian.checked ? '' : 'Please confirm the age or parent/guardian consent to continue.') && ok;

    return ok;
  }

  var attempted = false;
  function onFieldEdit(event) {
    if (event.target.type === 'radio') syncOptionCards();
    var optionGroup = event.target.closest ? event.target.closest('.option-group') : null;
    if (attempted || event.target.classList.contains('error') || (optionGroup && optionGroup.classList.contains('error'))) {
      if (attempted && validate() && statusBox && statusBox.classList.contains('error')) setStatus('', '');
    }
  }
  form.addEventListener('input', onFieldEdit);
  form.addEventListener('change', onFieldEdit);

  function setStatus(message, type) {
    if (!statusBox) return;
    statusBox.textContent = message;
    statusBox.className = 'form-status ' + type;
    statusBox.setAttribute('role', type === 'error' ? 'alert' : 'status');
  }

  function collectPayload() {
    var honeypot = form.querySelector('[name="_gotcha"]');
    return {
      name: trimValue('fullName'),
      email: trimValue('internEmail'),
      phone: trimValue('internPhone'),
      city: trimValue('city'),
      college: trimValue('college'),
      course: trimValue('course'),
      domain: choiceValue('domain'),
      start: trimValue('startMonth'),
      commitment: choiceValue('commitment'),
      skills: trimValue('skills'),
      why: trimValue('why'),
      portfolio: trimValue('portfolio'),
      declare: field('declare').checked,
      _gotcha: honeypot ? honeypot.value : ''
    };
  }

  function buildMessage(applicationId) {
    var lines = ['Internship Application — InfyCortex Solution', ''];
    if (applicationId) lines.push('Application No: ' + applicationId);
    lines.push(
      'Name: ' + trimValue('fullName'),
      'Email: ' + trimValue('internEmail'),
      'WhatsApp: ' + trimValue('internPhone'),
      'City: ' + trimValue('city'),
      'College / Institute: ' + trimValue('college'),
      'Course & Year: ' + trimValue('course'),
      'Domain: ' + choiceValue('domain'),
      'Preferred Start: ' + trimValue('startMonth'),
      'Daily Commitment: ' + choiceValue('commitment'),
      'Skills / Tools: ' + trimValue('skills'),
      'Portfolio / GitHub / LinkedIn: ' + (trimValue('portfolio') || 'Not provided'),
      'Fee: ' + FEE_LABEL + ' (payment link after confirmation)',
      '',
      'Why this domain:',
      trimValue('why'),
      '',
      'Sent from the InfyCortex Solution website'
    );
    return lines.join('\n');
  }

  function openWhatsApp(url) {
    var opened = window.open(url, '_blank', 'noopener');
    if (!opened) window.location.href = url;
  }

  function whatsAppUrl(message) {
    return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(message);
  }

  function setSending(sending) {
    if (!submitBtn) return;
    submitBtn.disabled = sending;
    submitBtn.setAttribute('aria-busy', String(sending));
    if (submitLabel) submitLabel.textContent = sending ? 'Submitting…' : 'Send Application on WhatsApp';
  }

  function showApplicationId(id) {
    if (!appIdWrap || !appIdValue) return;
    appIdValue.textContent = id;
    appIdWrap.hidden = false;
  }

  function showPaymentStep(payment) {
    if (!payWrap) return;
    payment = payment || { configured: !!PAYMENT_LINK, link: PAYMENT_LINK };
    payWrap.hidden = false;
    if (payment.configured && (payment.link || PAYMENT_LINK)) {
      payBtn.href = payment.link || PAYMENT_LINK;
      payBtn.hidden = false;
      payNote.textContent = 'Complete the secure online payment to confirm your seat. Use only this link.';
    } else {
      payBtn.hidden = true;
      payNote.textContent = 'Payment link will be shared on WhatsApp after we confirm your application.';
    }
  }

  function applyFee(amount) {
    var value = parseInt(amount, 10);
    FEE_AMOUNT = isNaN(value) || value < 0 ? 199 : value;
    FEE_LABEL = '₹' + FEE_AMOUNT;
    Array.prototype.forEach.call(document.querySelectorAll('[data-intern-fee]'), function (el) {
      el.textContent = FEE_LABEL;
    });
  }

  function randomAppId() {
    var alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var out = [];
    if (window.crypto && window.crypto.getRandomValues) {
      var buf = new Uint8Array(6);
      window.crypto.getRandomValues(buf);
      for (var i = 0; i < 6; i++) out.push(alphabet[buf[i] % alphabet.length]);
    } else {
      for (var j = 0; j < 6; j++) out.push(alphabet[Math.floor(Math.random() * alphabet.length)]);
    }
    return 'ICX-' + out.join('');
  }

  function toRow(payload, applicationId) {
    return {
      public_id: applicationId,
      full_name: payload.name,
      email: payload.email,
      phone: payload.phone,
      city: payload.city,
      college: payload.college,
      course: payload.course,
      domain: payload.domain,
      start_month: payload.start,
      commitment: payload.commitment,
      skills: payload.skills,
      why_text: payload.why,
      portfolio: payload.portfolio || null,
      fee_amount: FEE_AMOUNT
    };
  }

  function loadSettings() {
    var backend = window.ICX_SUPABASE;
    if (!backend) return;
    fetch(backend.url + '/rest/v1/site_settings?id=eq.1&select=fee_amount,payment_link,whatsapp,internship_open,notice', {
      headers: { 'apikey': backend.key, 'Authorization': 'Bearer ' + backend.key }
    }).then(function (response) {
      return response.ok ? response.json() : null;
    }).then(function (rows) {
      var s = Array.isArray(rows) ? rows[0] : null;
      if (!s) return;
      if (s.fee_amount != null) applyFee(s.fee_amount);
      PAYMENT_LINK = String(s.payment_link || '').trim();
      var wa = String(s.whatsapp || '').replace(/\D/g, '');
      if (wa) WHATSAPP_NUMBER = wa;
      INTERNSHIP_OPEN = s.internship_open !== false;
      if (!INTERNSHIP_OPEN) {
        if (submitBtn) submitBtn.disabled = true;
        setStatus(s.notice ? String(s.notice) : 'Applications are closed right now. Message us on WhatsApp for the next batch.', 'pending');
      } else if (s.notice) {
        setStatus(String(s.notice), 'pending');
      }
    }).catch(function () {
      // Offline or backend not set up yet: keep the defaults.
    });
  }

  loadSettings();

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    attempted = true;

    if (!INTERNSHIP_OPEN) {
      setStatus('Applications are closed right now. Message us on WhatsApp for the next batch.', 'pending');
      return;
    }

    if (!validate()) {
      var invalidField = form.querySelector('input.error, select.error, textarea.error, .error input');
      if (invalidField) {
        if (invalidField.scrollIntoView) {
          try { invalidField.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
        }
        try { invalidField.focus({ preventScroll: true }); } catch (e2) { invalidField.focus(); }
      }
      setStatus('Please fix the highlighted fields and submit again.', 'error');
      return;
    }

    var payload = collectPayload();
    if (payload._gotcha) return;

    var backend = window.ICX_SUPABASE;
    if (!backend) {
      openWhatsApp(whatsAppUrl(buildMessage('')));
      showPaymentStep(null);
      setStatus('The application could not be stored online right now, so WhatsApp is opening with everything filled in. Press Send there and we will take it from there.', 'pending');
      return;
    }

    var applicationId = randomAppId();
    setSending(true);
    setStatus('Submitting your application…', 'pending');

    fetch(backend.url + '/rest/v1/site_applications', {
      method: 'POST',
      headers: {
        'apikey': backend.key,
        'Authorization': 'Bearer ' + backend.key,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify(toRow(payload, applicationId))
    }).then(function (response) {
      if (response.ok) {
        showApplicationId(applicationId);
        showPaymentStep(null);
        openWhatsApp(whatsAppUrl(buildMessage(applicationId)));
        setStatus('Application ' + applicationId + ' is saved. WhatsApp is opening with your details — press Send there. We will reply within 24 hours.', 'success');
        return;
      }
      throw new Error('server-' + response.status);
    }).catch(function () {
      // Backend unreachable or failing: never lose the application.
      openWhatsApp(whatsAppUrl(buildMessage('')));
      showPaymentStep(null);
      setStatus('The application could not be stored online right now, so WhatsApp is opening with everything filled in. Press Send there and we will take it from there.', 'pending');
    }).then(function () {
      setSending(false);
    });
  });
})();

/* ---------- Internship sample documents lightbox ---------- */
(function () {
  var modal = document.getElementById('docModal');
  if (!modal) return;
  var img = document.getElementById('docModalImg');
  var title = document.getElementById('docModalTitle');
  var sub = document.getElementById('docModalSub');
  var pdf = document.getElementById('docModalPdf');
  var closeBtn = modal.querySelector('.project-close');
  var lastFocus = null;

  function openModal(card) {
    var d = card.dataset;
    if (title) title.textContent = d.docTitle || 'Sample Document';
    if (sub) {
      sub.textContent = d.docSub || '';
      sub.hidden = !d.docSub;
    }
    if (img) {
      img.src = d.docImg || '';
      img.alt = (d.docTitle || 'Sample document') + ' — demo preview with placeholder student details';
    }
    if (pdf) {
      if (d.docPdf) { pdf.href = d.docPdf; pdf.hidden = false; }
      else { pdf.hidden = true; }
    }
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    if (closeBtn) closeBtn.focus();
  }
  function closeModal() {
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (img) img.removeAttribute('src');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.addEventListener('click', function (event) {
    var opener = event.target.closest ? event.target.closest('[data-doc-open]') : null;
    if (opener) {
      var card = opener.closest('[data-doc]');
      if (card) openModal(card);
      return;
    }
    if (!modal.hidden && event.target.closest && event.target.closest('[data-doc-close]')) closeModal();
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !modal.hidden) closeModal();
  });

  /* Live sample documents uploaded from admin -> Settings (site_settings). */
  function safeDocUrl(url) {
    var u = String(url || '').trim();
    return /^https:\/\//i.test(u) ? u : '';
  }
  function applySampleDoc(kind, imgUrl, pdfUrl) {
    var card = document.querySelector('[data-doc][data-doc-kind="' + kind + '"]');
    if (!card) return;
    var img = safeDocUrl(imgUrl);
    var pdf = safeDocUrl(pdfUrl);
    if (!img && !pdf) return;
    if (img) {
      card.dataset.docImg = img;
      var thumb = card.querySelector('.doc-thumb img');
      if (thumb) {
        thumb.removeAttribute('width');
        thumb.removeAttribute('height');
        thumb.src = img;
      }
    }
    if (pdf) {
      card.dataset.docPdf = pdf;
    } else {
      delete card.dataset.docPdf;
    }
    var link = card.querySelector('[data-doc-pdf-link]');
    if (link) {
      if (pdf) {
        link.href = pdf;
        link.hidden = false;
      } else {
        link.hidden = true;
        link.removeAttribute('href');
      }
    }
  }
  function loadSampleDocs() {
    var backend = window.ICX_SUPABASE;
    if (!backend || !window.fetch) return;
    fetch(backend.url + '/rest/v1/site_settings?id=eq.1&select=sample_offer_img,sample_offer_pdf,sample_cert_img,sample_cert_pdf', {
      headers: { 'apikey': backend.key, 'Authorization': 'Bearer ' + backend.key },
      cache: 'no-store'
    }).then(function (response) {
      return response.ok ? response.json() : null;
    }).then(function (rows) {
      var s = Array.isArray(rows) ? rows[0] : null;
      if (!s) return;
      applySampleDoc('offer', s.sample_offer_img, s.sample_offer_pdf);
      applySampleDoc('cert', s.sample_cert_img, s.sample_cert_pdf);
    }).catch(function () {
      // Offline or columns not added yet: keep the bundled sample files.
    });
  }
  loadSampleDocs();
})();
