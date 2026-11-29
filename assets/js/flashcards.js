/* ============================================================
   Seed the Word — Flashcard deck controller v2 (Premium)

   New in v2:
   - Ghost cards create a physical deck-stack illusion
   - Navigation throws the current card forward and rises
     the next one from the deck
   - Mouse-move tilt (gyroscope feel) on the active card
   - Flip button pulses on first card to invite interaction
   - Card entry stagger on page load
   ============================================================ */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

    // Ghost cards (deck-stack illusion)
    var ghost1 = document.createElement('div');
    ghost1.className = 'fc-deck-ghost fc-deck-ghost--1';
    var ghost2 = document.createElement('div');
    ghost2.className = 'fc-deck-ghost fc-deck-ghost--2';
    stage.appendChild(ghost2);
    stage.appendChild(ghost1);
    cards.forEach(function (c) { stage.appendChild(c); });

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

    var progressEl   = head.querySelector('[data-fc-progress]');
    var flipBtn      = nav.querySelector('[data-fc-flip]');
    var prevBtn      = nav.querySelector('[data-fc-prev]');
    var nextBtn      = nav.querySelector('[data-fc-next]');

    function currentCard() { return cards[order[pos]]; }
    function hasBack(card) { return !!card.querySelector('.fc-face--back'); }

    // ── Show ghosts based on how many cards remain ──
    function updateGhosts() {
      var remaining = cards.length - pos - 1;
      ghost1.style.opacity = remaining >= 1 ? '' : '0';
      ghost2.style.opacity = remaining >= 2 ? '' : '0';
    }

    function render(incoming) {
      cards.forEach(function (c) {
        c.style.display = 'none';
        c.classList.remove('is-flipped', 'is-anim-out', 'is-anim-in');
        c.style.transform = '';
      });
      var card = currentCard();
      card.style.display = '';

      if (incoming && !reduceMotion) {
        // Force a reflow so the animation fires fresh
        void card.offsetWidth;
        card.classList.add('is-anim-in');
        card.addEventListener('animationend', function h() {
          card.classList.remove('is-anim-in');
          card.removeEventListener('animationend', h);
        });
      }

      progressEl.textContent = (pos + 1) + ' / ' + cards.length;
      prevBtn.disabled = pos === 0;
      nextBtn.disabled = pos === cards.length - 1;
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

    function goTo(newPos, dir) {
      if (newPos < 0 || newPos >= cards.length || newPos === pos) return;
      if (isAnimating) return;
      isAnimating = true;

      var outgoing = currentCard();
      clearTilt(outgoing);

      if (reduceMotion) {
        pos = newPos; render(false); isAnimating = false; return;
      }

      outgoing.classList.add('is-anim-out');
      var delay = 200;
      setTimeout(function () {
        outgoing.classList.remove('is-anim-out');
        outgoing.style.display = 'none';
        pos = newPos;
        render(true);
        isAnimating = false;
      }, delay);
    }

    function goToCardIndex(cardIdx) {
      var p = order.indexOf(cardIdx);
      if (p >= 0 && p !== pos) goTo(p, p > pos ? 1 : -1);
    }
    function next() { goTo(pos + 1, 1); }
    function prev() { goTo(pos - 1, -1); }

    function flip() {
      var card = currentCard();
      if (!hasBack(card)) return;
      var flipped = card.classList.toggle('is-flipped');
      dots.children[order[pos]].classList.toggle('is-flipped', flipped);
      flipBtn.textContent = flipped ? 'Flip back' : 'Flip';
    }

    // ── Mouse tilt (gyroscope feel) ──
    function applyTilt(card, e) {
      if (reduceMotion) return;
      // Don't tilt a flipped card — the CSS transform handles that
      if (card.classList.contains('is-flipped')) return;
      var rect = card.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var dx = (e.clientX - cx) / (rect.width / 2);
      var dy = (e.clientY - cy) / (rect.height / 2);
      var tiltX = -dy * 5;
      var tiltY =  dx * 7;
      card.style.transform = 'rotateX(' + tiltX + 'deg) rotateY(' + tiltY + 'deg)';
    }

    function clearTilt(card) {
      // Only clear the inline tilt — CSS handles the flip rotation
      if (!card.classList.contains('is-flipped')) {
        card.style.transform = '';
      }
    }

    stage.addEventListener('mousemove', function (e) {
      var card = currentCard();
      if (card && !isAnimating) applyTilt(card, e);
    });
    stage.addEventListener('mouseleave', function () {
      var card = currentCard();
      if (card) {
        card.style.transition = 'transform 0.4s cubic-bezier(0.25,0.46,0.45,0.94)';
        clearTilt(card);
        setTimeout(function () { card.style.transition = ''; }, 420);
      }
    });

    // ── Wire controls ──
    flipBtn.addEventListener('click', flip);
    nextBtn.addEventListener('click', next);
    prevBtn.addEventListener('click', prev);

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
      order = cards.map(function (_, i) { return i; }); pos = 0; render(false);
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
      if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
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
        if (dx < 0) next(); else prev();
      }
    }, { passive: true });

    render(false);
  }

  function boot() {
    document.querySelectorAll('[data-fc-deck]').forEach(function (deck, di) {
      // Stagger deck init slightly if multiple decks on the page
      setTimeout(function () { initDeck(deck); }, di * 80);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
