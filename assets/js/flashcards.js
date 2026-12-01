/* ============================================================
   Seed the Word — Flashcard deck controller v3
   
   Fixed in v3:
   - Cards use position:absolute inside the stage — only the
     active card is ever visible, ghosts sit behind it
   - Flip works via CSS class — no inline transform fighting
   - Tilt uses CSS custom properties so it never touches
     the transform property that CSS flip uses
   - Navigation throw/rise is class-based animation
   ============================================================ */
(function () {
  'use strict';

  var reduceMotion = !!(window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function initDeck(deck) {
    var cards = Array.prototype.slice.call(deck.querySelectorAll('.fc-card'));
    if (!cards.length) return;
    deck.classList.remove('fc-nojs');

    var order = cards.map(function (_, i) { return i; });
    var pos = 0;
    var isAnimating = false;

    // ── Build chrome ──
    var head = document.createElement('div');
    head.className = 'fc-deck__head';
    head.innerHTML =
      '<span class="fc-deck__progress" data-fc-progress>1 / ' + cards.length + '</span>' +
      '<div class="fc-deck__tools">' +
        '<button type="button" class="fc-tool" data-fc-shuffle>🔀 Shuffle</button>' +
        '<button type="button" class="fc-tool" data-fc-restart>↺ Restart</button>' +
        '<button type="button" class="fc-print" data-fc-print>🖨️ Print / Save PDF</button>' +
      '</div>';

    var stage = document.createElement('div');
    stage.className = 'fc-stage';

    // Ghost cards (purely decorative — peek behind active card)
    var ghost2 = document.createElement('div');
    ghost2.className = 'fc-deck-ghost fc-deck-ghost--2';
    ghost2.setAttribute('aria-hidden', 'true');
    var ghost1 = document.createElement('div');
    ghost1.className = 'fc-deck-ghost fc-deck-ghost--1';
    ghost1.setAttribute('aria-hidden', 'true');

    stage.appendChild(ghost2);
    stage.appendChild(ghost1);
    // Cards go in AFTER ghosts so they layer on top
    cards.forEach(function (c) {
      c.style.display = 'none'; // hide all initially
      stage.appendChild(c);
    });

    var nav = document.createElement('div');
    nav.className = 'fc-nav';
    nav.innerHTML =
      '<button type="button" class="fc-arrow" data-fc-prev aria-label="Previous card">‹</button>' +
      '<button type="button" class="fc-nav__flip" data-fc-flip>Flip</button>' +
      '<button type="button" class="fc-arrow" data-fc-next aria-label="Next card">›</button>';

    var dots = document.createElement('div');
    dots.className = 'fc-dots';
    cards.forEach(function (_, i) {
      var d = document.createElement('button');
      d.type = 'button'; d.className = 'fc-dot';
      d.setAttribute('aria-label', 'Go to card ' + (i + 1));
      d.addEventListener('click', function () { goToCardIndex(i); });
      dots.appendChild(d);
    });

    var overview = document.createElement('div');
    overview.className = 'fc-overview';
    cards.forEach(function (c, i) {
      var m = document.createElement('button');
      m.type = 'button'; m.className = 'fc-mini';
      m.textContent = c.getAttribute('data-title') || ('Card ' + (i + 1));
      m.addEventListener('click', function () { goToCardIndex(i); });
      overview.appendChild(m);
    });

    deck.insertBefore(head, deck.firstChild);
    deck.appendChild(stage);
    deck.appendChild(nav);
    deck.appendChild(dots);
    deck.appendChild(overview);

    var progressEl = head.querySelector('[data-fc-progress]');
    var flipBtn    = nav.querySelector('[data-fc-flip]');
    var prevBtn    = nav.querySelector('[data-fc-prev]');
    var nextBtn    = nav.querySelector('[data-fc-next]');

    function currentCard() { return cards[order[pos]]; }
    function hasBack(card) { return !!card.querySelector('.fc-face--back'); }

    function updateGhosts() {
      var remaining = cards.length - pos - 1;
      ghost1.style.visibility = remaining >= 1 ? 'visible' : 'hidden';
      ghost2.style.visibility = remaining >= 2 ? 'visible' : 'hidden';
    }

    function updateStageHeight(card) {
      // Measure after a rAF so the DOM has settled
      requestAnimationFrame(function () {
        // The card is absolute so we measure its scrollHeight via the face
        var face = card.classList.contains('is-flipped')
          ? card.querySelector('.fc-face--back')
          : card.querySelector('.fc-face--front');
        if (!face) return;
        // Temporarily make face auto to measure true height
        var natural = face.scrollHeight + 40; // 40px = ghost card bleed
        if (natural > 100) stage.style.minHeight = natural + 'px';
      });
    }

    function showCard(card, animate) {
      card.style.display = '';
      updateStageHeight(card);
      if (animate && !reduceMotion) {
        // Force reflow so animation restarts
        void card.offsetWidth;
        card.classList.add('is-anim-in');
        card.addEventListener('animationend', function h() {
          card.classList.remove('is-anim-in');
          card.removeEventListener('animationend', h);
        });
      }
    }

    function hideCard(card) {
      card.style.display = 'none';
      card.classList.remove('is-flipped', 'is-anim-in', 'is-anim-out');
      // Clear any inline tilt
      card.style.setProperty('--fc-tilt-x', '0deg');
      card.style.setProperty('--fc-tilt-y', '0deg');
    }

    function render(incoming) {
      // Hide all cards
      cards.forEach(hideCard);

      // Show current
      showCard(currentCard(), incoming);

      progressEl.textContent = (pos + 1) + ' / ' + cards.length;
      prevBtn.disabled = pos === 0;
      nextBtn.disabled = pos === cards.length - 1;

      var card = currentCard();
      flipBtn.style.visibility = hasBack(card) ? 'visible' : 'hidden';
      flipBtn.textContent = 'Flip';

      Array.prototype.forEach.call(dots.children, function (d, i) {
        d.classList.toggle('is-active', i === order[pos]);
        d.classList.remove('is-flipped');
      });
      Array.prototype.forEach.call(overview.children, function (m, i) {
        m.classList.toggle('is-active', i === order[pos]);
      });
      updateGhosts();
    }

    function goTo(newPos) {
      if (newPos < 0 || newPos >= cards.length || newPos === pos) return;
      if (isAnimating) return;

      if (reduceMotion) {
        pos = newPos; render(false); return;
      }

      isAnimating = true;
      var outgoing = currentCard();

      // Throw outgoing card off screen
      outgoing.classList.add('is-anim-out');
      outgoing.addEventListener('animationend', function h() {
        outgoing.removeEventListener('animationend', h);
        hideCard(outgoing);
        pos = newPos;
        render(true);
        isAnimating = false;
      });

      // Safety fallback if animation doesn't fire (e.g. display:none)
      setTimeout(function () {
        if (isAnimating) {
          hideCard(outgoing);
          pos = newPos;
          render(true);
          isAnimating = false;
        }
      }, 400);
    }

    function goToCardIndex(cardIdx) {
      var p = order.indexOf(cardIdx);
      if (p >= 0 && p !== pos) goTo(p);
    }

    function flip() {
      var card = currentCard();
      if (!hasBack(card)) return;
      var flipped = card.classList.toggle('is-flipped');
      dots.children[order[pos]].classList.toggle('is-flipped', flipped);
      flipBtn.textContent = flipped ? 'Flip back' : 'Flip';
      if (flipped && !reduceMotion) {
        card.classList.add('fc-card--flipping');
        setTimeout(function () { card.classList.remove('fc-card--flipping'); }, 550);
      }
      // Update stage height after flip transition (back face may be taller)
      setTimeout(function () { updateStageHeight(card); }, 680);
    }

    // ── Mouse tilt via CSS custom props (never touches transform) ──
    stage.addEventListener('mousemove', function (e) {
      if (reduceMotion || isAnimating) return;
      var card = currentCard();
      if (!card || card.classList.contains('is-flipped')) return;
      var rect = card.getBoundingClientRect();
      var dx = (e.clientX - (rect.left + rect.width  / 2)) / (rect.width  / 2);
      var dy = (e.clientY - (rect.top  + rect.height / 2)) / (rect.height / 2);
      card.style.setProperty('--fc-tilt-x', (-dy * 5) + 'deg');
      card.style.setProperty('--fc-tilt-y', ( dx * 7) + 'deg');
    });
    stage.addEventListener('mouseleave', function () {
      var card = currentCard();
      if (!card) return;
      card.style.setProperty('--fc-tilt-x', '0deg');
      card.style.setProperty('--fc-tilt-y', '0deg');
    });

    // ── Wire controls ──
    flipBtn.addEventListener('click', flip);
    nextBtn.addEventListener('click', function () { goTo(pos + 1); });
    prevBtn.addEventListener('click', function () { goTo(pos - 1); });

    stage.addEventListener('click', function (e) {
      if (e.target.closest('a, button')) return;
      flip();
    });

    head.querySelector('[data-fc-shuffle]').addEventListener('click', function () {
      for (var i = order.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = order[i]; order[i] = order[j]; order[j] = t;
      }
      pos = 0; render(false);
    });
    head.querySelector('[data-fc-restart]').addEventListener('click', function () {
      order = cards.map(function (_, i) { return i; });
      pos = 0; render(false);
    });

    var printBtn = head.querySelector('[data-fc-print]');
    if (printBtn) printBtn.addEventListener('click', buildAndPrint);

    function buildAndPrint() {
      var old = document.getElementById('fc-print-root');
      if (old) old.remove();
      var root = document.createElement('div');
      root.id = 'fc-print-root';
      var docTitle = (document.title || 'Flashcards').replace(/\s*[—–-].*$/, '').trim();
      var html = '<h1 class="fcp-title">' + docTitle + '</h1>' +
        '<p class="fcp-sub">Seed the Word Ministry · take-home flashcards</p>' +
        '<div class="fcp-grid">';
      cards.forEach(function (card) {
        var front = card.querySelector('.fc-face--front');
        var back  = card.querySelector('.fc-face--back');
        var kickerEl = front && front.querySelector('.fc-kicker');
        var titleEl  = front && (front.querySelector('.fc-front-title') || front.querySelector('.fc-scripture-quote'));
        var citeEl   = front && front.querySelector('.fc-scripture-cite');
        var kicker = kickerEl ? kickerEl.innerHTML : '';
        var title  = titleEl  ? titleEl.innerHTML  : '';
        var answer = '';
        if (back) {
          var bodyEl = back.querySelector('.fc-back-body');
          var src = bodyEl ? bodyEl.cloneNode(true) : back.cloneNode(true);
          src.querySelectorAll('.fc-card-btn,.fc-card-qr,.fc-back-title').forEach(function (n) { n.remove(); });
          var btEl = back.querySelector('.fc-back-title');
          answer = (btEl ? '<p><strong>' + btEl.innerHTML + '</strong></p>' : '') + src.innerHTML;
        } else if (citeEl) {
          answer = '<p>' + citeEl.innerHTML + '</p>';
        }
        html += '<section class="fcp-card">' +
          (kicker ? '<div class="fcp-kicker">' + kicker + '</div>' : '') +
          '<div class="fcp-q">' + title + '</div>' +
          (answer ? '<hr class="fcp-divider"><div class="fcp-a">' + answer + '</div>' : '') +
          '</section>';
      });
      html += '</div>';
      root.innerHTML = html;
      document.body.appendChild(root);
      window.print();
      setTimeout(function () { root.remove(); }, 600);
    }

    // ── Keyboard ──
    deck.setAttribute('tabindex', '0');
    deck.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(pos + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(pos - 1); }
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); }
    });

    // ── Touch swipe ──
    var sx = 0, sy = 0;
    stage.addEventListener('touchstart', function (e) {
      var t = e.changedTouches[0]; sx = t.clientX; sy = t.clientY;
    }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      var t = e.changedTouches[0];
      var dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) goTo(pos + 1); else goTo(pos - 1);
      }
    }, { passive: true });

    render(false);
  }

  function boot() {
    document.querySelectorAll('[data-fc-deck]').forEach(initDeck);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
