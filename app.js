(function(){
  var backdrop = document.getElementById('backdrop');
  var openEl = null, lastFocus = null;
  var background = document.querySelectorAll('.skip, .site-header, main, .site-footer');

  function setBackground(on){
    background.forEach(function(el){ if(on) el.setAttribute('inert',''); else el.removeAttribute('inert'); });
  }
  function openPanel(id){
    var el = document.getElementById(id);
    if(!el) return;
    if(openEl) closePanel();
    lastFocus = document.activeElement;
    el.hidden = false; backdrop.hidden = false; openEl = el;
    document.body.style.overflow = 'hidden';
    setBackground(true);
    var c = el.querySelector('.x-close'); if(c) c.focus();
  }
  function closePanel(){
    if(!openEl) return;
    openEl.hidden = true; backdrop.hidden = true; openEl = null;
    document.body.style.overflow = '';
    setBackground(false);
    if(lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.querySelectorAll('[data-open]').forEach(function(b){
    b.addEventListener('click', function(){ openPanel(b.getAttribute('data-open')); });
  });
  document.querySelectorAll('[data-close]').forEach(function(b){ b.addEventListener('click', closePanel); });
  backdrop.addEventListener('click', closePanel);
  document.addEventListener('keydown', function(e){
    if(!openEl) return;
    if(e.key === 'Escape'){ closePanel(); return; }
    if(e.key === 'Tab'){
      var items = Array.prototype.filter.call(openEl.querySelectorAll('a[href],button:not([disabled]),summary,input,select,textarea'), function(el){
        return el.getClientRects().length > 0 && el.tabIndex >= 0;
      });
      if(!items.length) return;
      var first = items[0], last = items[items.length-1];
      if(e.shiftKey && (document.activeElement === first || !openEl.contains(document.activeElement))){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && (document.activeElement === last || !openEl.contains(document.activeElement))){ e.preventDefault(); first.focus(); }
    }
  });

  var year = document.getElementById('year');
  if(year) year.textContent = String(new Date().getFullYear());

  // Hero headline A/B/C/D test (static HTML fallback = variant 'a' for SEO/no-JS).
  // Override with ?ab=a|b|c|d (or ?ab=reset to re-randomize).
  var HERO_VARIANTS = {
    a: { label: 'Before Move In', html: 'Stop Termites <span class="red">Before They Move Into <em class="your">Your</em> Home.</span>' },
    b: { label: 'Kick Them Out', html: 'Termites Moving In? <span class="red">Kick Them Out.</span>' },
    c: { label: 'Stop Them Cold', html: 'Spot Termites? <span class="red">Stop Them Cold.</span>' },
    d: { label: 'Before Wreck', html: 'Stop Termites <span class="red">Before They Wreck <em class="your">Your</em> Home.</span>' }
  };
  var q = new URLSearchParams(location.search);
  var AB_KEY = 'ee_hero_variant_v1';
  var abKeys = Object.keys(HERO_VARIANTS);
  var h1El = document.getElementById('hero-headline');
  var hvInput = document.getElementById('hero-variant');
  var qAb = (q.get('ab') || '').toLowerCase();
  function validVariant(v){ return abKeys.indexOf(v) !== -1; }
  var activeVariant = 'a';
  if(h1El){
    if(validVariant(qAb)){
      activeVariant = qAb;
    } else {
      var saved = null;
      try {
        if(qAb === 'reset') localStorage.removeItem(AB_KEY);
        saved = localStorage.getItem(AB_KEY);
      } catch(err) {}
      activeVariant = validVariant(saved) ? saved : abKeys[Math.floor(Math.random() * abKeys.length)];
      try { localStorage.setItem(AB_KEY, activeVariant); } catch(err) {}
    }
    h1El.innerHTML = HERO_VARIANTS[activeVariant].html;
    h1El.setAttribute('data-variant', activeVariant);
    if(hvInput) hvInput.value = activeVariant;
  }

  function trackAb(eventName){
    window.__eeAbEvents = window.__eeAbEvents || [];
    window.__eeAbEvents.push({ event:eventName, payload:{ experiment:'hero_headline_v1', variant:activeVariant }, ts:Date.now() });
  }
  if(h1El){
    trackAb('ab_impression');
    document.querySelectorAll('a[href^="tel:"]').forEach(function(a){
      a.addEventListener('click', function(){ trackAb('ab_call_click'); });
    });
    document.querySelectorAll('a[href="#book"]').forEach(function(a){
      a.addEventListener('click', function(){ trackAb('ab_book_cta_click'); });
    });
  }

  // Service mini-drawers
  var panel = document.getElementById('svc-panel');
  var cards = document.querySelectorAll('.svc-card');
  var current = null;
  var serviceNeeds = { sub:'Mud tubes', dry:'Wood pellets', wdiir:'Real Estate WDIIR' };
  panel.setAttribute('aria-live','polite');
  cards.forEach(function(card){
    card.addEventListener('click', function(){
      var key = card.getAttribute('data-svc');
      if(current === key){ panel.hidden = true; current = null; card.setAttribute('aria-expanded','false'); return; }
      cards.forEach(function(c){ c.setAttribute('aria-expanded','false'); });
      var tpl = document.getElementById('tpl-' + key);
      panel.innerHTML = '';
      panel.appendChild(tpl.content.cloneNode(true));
      var book = document.createElement('div');
      book.className = 'sp-book';
      book.innerHTML = '<a class="btn btn-primary" href="#book">Book Free Check</a>';
      book.querySelector('a').addEventListener('click', function(){
        trackAb('ab_book_cta_click');
        if(serviceNeeds[key]) document.getElementById('need').value = serviceNeeds[key];
      });
      panel.appendChild(book);
      panel.hidden = false; current = key; card.setAttribute('aria-expanded','true');
    });
  });

  var form = document.getElementById('book-form');
  var msg = document.getElementById('form-msg');
  var confirmBox = document.getElementById('confirm');
  var submitBtn = form.querySelector('button[type="submit"]');
  var submitLabel = submitBtn.textContent;

  document.querySelectorAll('.city').forEach(function(b){
    b.addEventListener('click', function(){
      if(!confirmBox.hidden){ confirmBox.hidden = true; form.hidden = false; }
      document.getElementById('city').value = b.getAttribute('data-city');
      trackAb('ab_book_cta_click');
      location.hash = 'book';
      document.getElementById('book').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      var name = document.getElementById('name');
      if(name) name.focus({preventScroll:true});
    });
  });

  document.getElementById('edit-request').addEventListener('click', function(){
    confirmBox.hidden = true; form.hidden = false; msg.hidden = true;
    document.getElementById('name').focus();
  });

  var loadedAt = Date.now();
  var hadHumanInput = false;
  ['pointerdown','keydown','touchstart','input','change'].forEach(function(evt){
    form.addEventListener(evt, function(){ hadHumanInput = true; });
  });
  var mathA = 2 + Math.floor(Math.random() * 7);
  var mathB = 1 + Math.floor(Math.random() * 7);
  document.getElementById('spam-label').textContent = 'Quick spam check: What is ' + mathA + ' + ' + mathB + '?';

  var sending = false;
  function val(id){ var el = document.getElementById(id); return el ? String(el.value).trim() : ''; }
  function phoneDigits(v){
    var n = String(v).replace(/\D/g,'');
    return n.length === 11 && n.charAt(0) === '1' ? n.slice(1) : n;
  }
  function showMessage(text, ok){
    msg.hidden = false;
    msg.className = ok ? 'form-msg ok' : 'form-msg';
    msg.textContent = text;
  }
  function setSending(on){
    sending = on;
    submitBtn.disabled = on;
    submitBtn.textContent = on ? 'Sending…' : submitLabel;
    submitBtn.setAttribute('aria-busy', on ? 'true' : 'false');
  }
  function looksLikeSpam(text){
    var urlPattern = /(https?:\/\/|www\.|[a-z0-9-]+\.(ru|xyz|top|click|shop|bid|loan|work|gq|tk|ml|cf)\b)/i;
    var phrasePattern = /\b(seo\s+services|backlinks|rank\s+#?1|google\s+ranking|web\s+design\s+offer|crypto|bitcoin|casino|viagra|cialis|whatsapp\s*\+|telegram\s*@|guest\s+post|link\s+building|marketing\s+proposal)\b/i;
    return urlPattern.test(text) || phrasePattern.test(text);
  }
  function isRateLimited(){
    try {
      var last = parseInt(sessionStorage.getItem('ee_last_submit') || '0',10);
      var count = parseInt(sessionStorage.getItem('ee_submit_count') || '0',10);
      return count >= 2 || !!(last && (Date.now() - last) < 30000);
    } catch(_) { return false; }
  }
  function recordSubmit(){
    try {
      var count = parseInt(sessionStorage.getItem('ee_submit_count') || '0',10);
      sessionStorage.setItem('ee_last_submit',String(Date.now()));
      sessionStorage.setItem('ee_submit_count',String(count + 1));
    } catch(_) {}
  }
  function showSent(){
    form.hidden = true;
    confirmBox.hidden = false;
    document.getElementById('confirm-title').focus();
  }

  form.addEventListener('submit', function(e){
    e.preventDefault();
    if(sending) return;
    var firstBad = null;
    function mark(f, bad){
      f.closest('.field').classList.toggle('is-invalid',bad);
      if(bad){ f.setAttribute('aria-invalid','true'); if(!firstBad) firstBad=f; }
      else f.removeAttribute('aria-invalid');
    }
    var name = val('name').replace(/\s+/g,' ');
    mark(document.getElementById('name'), !(name.length >= 2 && name.length <= 80 && /[a-zA-Z\u00C0-\uFFFF]/.test(name)));
    mark(document.getElementById('phone'), phoneDigits(val('phone')).length !== 10);
    mark(document.getElementById('city'), !val('city'));
    mark(document.getElementById('need'), !val('need'));
    mark(document.getElementById('notes'), val('notes').length > 500);

    var pt = document.getElementById('ptype');
    var picked = form.querySelector('input[name="property_type"]:checked');
    pt.classList.toggle('is-invalid',!picked);
    if(!picked && !firstBad) firstBad = form.querySelector('input[name="property_type"]');

    var spam = document.getElementById('spam-check');
    var spamBad = !/^\d+$/.test(val('spam-check')) || parseInt(val('spam-check'),10) !== mathA + mathB;
    document.getElementById('spam-check-error').textContent = spamBad ? 'Please enter the right answer.' : '';
    mark(spam,spamBad);

    var c = document.getElementById('consent');
    c.closest('.consent').classList.toggle('is-invalid',!c.checked);
    if(!c.checked){ c.setAttribute('aria-invalid','true'); if(!firstBad) firstBad=c; }
    else c.removeAttribute('aria-invalid');

    if(firstBad){
      showMessage('Please check each marked box. Use a 10-digit phone number.',false);
      firstBad.focus();
      return;
    }

    var handler = window.eeFormHandler;
    if(!handler){
      showMessage('The form did not send. Please call or text (602) 722-2477.',false);
      return;
    }

    var host = location.hostname.toLowerCase();
    var isLive = host === 'expertexterminatingaz.com' || host === 'www.expertexterminatingaz.com';
    if(!isLive){
      trackAb('ab_form_submit_preview');
      showMessage('Test only. Nothing was sent. The form sends on the live site.',true);
      return;
    }

    if(val('_honey')){ showSent(); return; }
    if(looksLikeSpam(name + ' ' + val('notes'))){
      showMessage('Please remove web links or other text we cannot accept. You can also call or text (602) 722-2477.',false);
      return;
    }
    if((Date.now() - loadedAt) < 3000 || !hadHumanInput){
      showMessage('Please wait a moment, then try again.',false);
      return;
    }
    if(isRateLimited()){
      showMessage('We already got your request. If you need more help, call or text (602) 722-2477.',false);
      return;
    }

    setSending(true);
    msg.hidden = true;
    var payload = {
      _subject:'New Termite Inspection Request - Expert Exterminating',
      _template:'table',
      _honey:val('_honey'),
      'Name':name,
      'Phone':val('phone'),
      'City':val('city'),
      'Property type':picked.value === 'commercial' ? 'Commercial' : 'Residential',
      'What they are seeing':val('need'),
      'Preferred callback time':val('callback') || 'Anytime',
      'Preferred time note':'None added',
      'Notes':val('notes') || 'None added',
      'Consent to callback/text':'Yes',
      'Consent given at':new Date().toLocaleString('en-US',{timeZone:'America/Phoenix'}) + ' (Phoenix time)',
      'Page':location.origin + location.pathname,
      'Headline variant':activeVariant.toUpperCase()
    };
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = controller ? setTimeout(function(){ controller.abort(); },15000) : null;
    fetch(handler.endpoint,{
      method:'POST',
      headers:{'Content-Type':'application/json','Accept':'application/json'},
      body:JSON.stringify(payload),
      signal:controller ? controller.signal : undefined
    }).then(function(res){
      return res.json().catch(function(){ return {}; }).then(function(data){
        if(res.ok && (data.success === true || data.success === 'true')){
          recordSubmit();
          trackAb('ab_form_submit');
          showSent();
        } else {
          throw new Error('delivery failed');
        }
      });
    }).catch(function(){
      showMessage('Sorry, your request did not send. Please try again, or call or text (602) 722-2477.',false);
      msg.focus();
    }).then(function(){
      if(timer) clearTimeout(timer);
      setSending(false);
    });
  });

  function legacyHash(){
    if(location.hash === '#faq') openPanel('help');
  }
  window.addEventListener('hashchange',legacyHash);
  legacyHash();
  if(q.get('faq') === '1') openPanel('help');
  if(q.get('privacy') === '1') location.replace('privacy.html');
  var svc = q.get('svc');
  if(svc && ['inspect','sub','dry','wdiir'].indexOf(svc) !== -1){
    var sc = document.querySelector('.svc-card[data-svc="' + svc + '"]');
    if(sc) sc.click();
  }
})();
