// Interactive tax-incidence figure. Drawn from the model and equilibria that R
// computes in tax_incidence.R (tax_incidence_widget() injects them as DATA).
(function () {
  var root = document.getElementById(ROOT_ID);
  if (!root) return;
  var M = DATA.model, QMAX = 60, PMAX = M.a;
  var L = 80, R = 520, T = 104, BOT = 392, W = R - L, H = BOT - T;
  var RED = '#F8766D', MAG = '#E76BF3', OLV = '#A3A500', BLU = '#00B0F6', GRN = '#00BF7D';
  var P0 = M.a - M.b * M.q_land;
  var CYCLE = 7, UP = 3.5, HOLD = 1, DOWN = 2; // seconds: ramp up, hold at max, ramp down, rest at 0
  var MAXPCT = DATA.pct[DATA.pct.length - 1];
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var state = { pct: 0, mode: 'land', playing: false, clock: 0 };

  function q(sel) { return root.querySelector(sel); }
  function px(x) { return L + x / QMAX * W; }
  function py(p) { return BOT - p / PMAX * H; }
  function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  function signed(n) { return (n < 0 ? '\u2212' : '+') + '$' + Math.abs(Math.round(n)).toLocaleString('en-US'); }
  function r1(n) { return Math.round(n * 10) / 10; }
  function smooth(x) { return x * x * (3 - 2 * x); }
  function unsmooth(y) { return 0.5 - Math.sin(Math.asin(1 - 2 * y) / 3); }

  // static grid and axes (ggplot theme_bw look)
  (function () {
    var g = '', ax = '', v;
    for (v = 125; v < PMAX; v += 250) g += '<line x1="' + L + '" x2="' + R + '" y1="' + py(v) + '" y2="' + py(v) + '" stroke="#f2f2f2"/>';
    for (v = 10; v < QMAX; v += 20) g += '<line y1="' + T + '" y2="' + BOT + '" x1="' + px(v) + '" x2="' + px(v) + '" stroke="#f2f2f2"/>';
    for (v = 0; v <= PMAX; v += 250) {
      g += '<line x1="' + L + '" x2="' + R + '" y1="' + py(v) + '" y2="' + py(v) + '" stroke="#ebebeb" stroke-width="1.4"/>';
      ax += '<line x1="' + (L - 5) + '" x2="' + L + '" y1="' + py(v) + '" y2="' + py(v) + '" stroke="#333"/>' +
            '<text x="' + (L - 9) + '" y="' + (py(v) + 5) + '" text-anchor="end" font-size="14" fill="#4d4d4d">' + money(v) + '</text>';
    }
    for (v = 0; v <= QMAX; v += 20) {
      g += '<line y1="' + T + '" y2="' + BOT + '" x1="' + px(v) + '" x2="' + px(v) + '" stroke="#ebebeb" stroke-width="1.4"/>';
      ax += '<line y1="' + BOT + '" y2="' + (BOT + 5) + '" x1="' + px(v) + '" x2="' + px(v) + '" stroke="#333"/>' +
            '<text x="' + px(v) + '" y="' + (BOT + 22) + '" text-anchor="middle" font-size="14" fill="#4d4d4d">' + v + '</text>';
    }
    ax += '<text x="' + (L + W / 2) + '" y="' + (BOT + 48) + '" text-anchor="middle" font-size="18" fill="#1a1a1a">Quantity</text>';
    ax += '<text transform="translate(22 ' + (T + H / 2) + ') rotate(-90)" text-anchor="middle" font-size="18" fill="#1a1a1a">Price</text>';
    q('[data-role=grid]').innerHTML = g;
    q('[data-role=axes]').innerHTML = ax;
  })();

  function line(x1, y1, x2, y2, col, w, dash) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + col + '" stroke-width="' + w + '"' +
           (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' stroke-linecap="round"/>';
  }
  function rect(x, y, w, h, col) {
    return '<rect x="' + x + '" y="' + y + '" width="' + Math.max(w, 0) + '" height="' + Math.max(h, 0) + '" fill="' + col + '" fill-opacity="0.38"/>';
  }

  function render() {
    var i = Math.min(Math.max(state.pct, 0), MAXPCT), t = i / 100, land = state.mode === 'land';
    var e = DATA[state.mode];
    var Q = e.q[i], Pb = e.p_buyer[i], Ps = e.p_seller[i], tax = Pb - Ps;
    var buyPart = Math.max(Pb - P0, 0);
    q('[data-role=title]').textContent = land ? 'Land Supply' : 'Normal Good Supply';
    q('[data-role=sub]').textContent = 'Tax Rate: ' + i + '%';

    var g = '<g clip-path="url(#' + ROOT_ID + '-clip)">';
    if (t > 0) {
      g += rect(px(0), py(P0), px(Q) - px(0), py(Ps) - py(P0), BLU);
      g += rect(px(0), py(Pb), px(Q) - px(0), py(P0) - py(Pb), GRN);
    }
    if (!land) {
      g += line(px(0), py(M.c / (1 - t)), px(QMAX), py((M.c + M.d * QMAX) / (1 - t)), OLV, 2.6);
      g += line(px(0), py(M.c), px(QMAX), py(M.c + M.d * QMAX), MAG, 2.6);
      g += line(px(0), py(P0), px(QMAX), py(P0), '#9a9a9a', 1.2, '2 4');
    } else {
      g += line(px(M.q_land), py(0), px(M.q_land), py(PMAX), MAG, 2.6);
    }
    g += line(px(0), py(M.a), px(QMAX), py(M.a - M.b * QMAX), RED, 2.6);
    if (t > 0) {
      g += line(px(0), py(Pb), px(Q), py(Pb), '#333', 1.3, '6 4');
      g += line(px(0), py(Ps), px(Q), py(Ps), '#333', 1.3, '6 4');
      if (!land) g += line(px(Q), py(Ps), px(Q), py(0), '#333', 1.1, '2 4');
    }
    g += '</g>';
    g += '<circle cx="' + px(M.q_land) + '" cy="' + py(P0) + '" r="5" fill="#fff" stroke="#777" stroke-width="1.6"/>';
    if (t > 0) {
      g += '<circle cx="' + px(Q) + '" cy="' + py(Pb) + '" r="4.6" fill="#1a1a1a"/>';
      g += '<circle cx="' + px(Q) + '" cy="' + py(Ps) + '" r="4.6" fill="#1a1a1a"/>';
    }
    var buyTxt = t > 0 ? 'Buyers pay ' + money(Pb) + (land ? ' (unchanged)' : '') : 'Price ' + money(Pb) + ' (no tax)';
    g += '<text x="' + px(1.5) + '" y="' + (py(Pb) - 8) + '" font-size="14.5" font-weight="600" fill="#1a1a1a">' + buyTxt + '</text>';
    if (t > 0) g += '<text x="' + px(1.5) + '" y="' + (py(Ps) + 19) + '" font-size="14.5" font-weight="600" fill="#1a1a1a">' +
                    (land ? 'Owner' : 'Sellers') + ' keeps ' + money(Ps) + '</text>';
    if (t > 0 && (py(Ps) - py(Pb)) > 26)
      g += '<text x="' + px(Q / 2) + '" y="' + ((py(Pb) + py(Ps)) / 2 + 5) + '" text-anchor="middle" font-size="14" fill="#1a1a1a">Tax collected ' + money(tax * Q) + '</text>';
    q('[data-role=dyn]').innerHTML = g;

    var items = [[RED, 'Demand', 'line'], [MAG, land ? 'Supply (fixed)' : 'Supply', 'line']];
    if (!land) items.push([OLV, 'Supply + tax', 'line']);
    items.push([BLU, land ? 'Tax paid by owner' : 'Tax paid by sellers', 'box'], [GRN, 'Tax paid by buyers', 'box']);
    var lg = '';
    items.forEach(function (it, k) {
      var y = 150 + k * 30;
      lg += it[2] === 'line'
        ? '<line x1="546" x2="574" y1="' + y + '" y2="' + y + '" stroke="' + it[0] + '" stroke-width="2.6"/>'
        : '<rect x="546" y="' + (y - 8) + '" width="28" height="16" fill="' + it[0] + '" fill-opacity="0.38"/>';
      lg += '<text x="584" y="' + (y + 5) + '" font-size="15" fill="#1a1a1a">' + it[1] + '</text>';
    });
    q('[data-role=legend]').innerHTML = lg;

    q('[data-role=kSell]').textContent = land ? 'Owner keeps' : 'Sellers keep';
    q('[data-role=vBuy]').textContent = money(Pb);
    q('[data-role=dBuy]').textContent = t === 0 ? 'before any tax' : (Math.abs(Pb - P0) < 0.5 ? 'unchanged' : signed(Pb - P0) + ' vs. no tax');
    q('[data-role=vSell]').textContent = money(Ps);
    q('[data-role=dSell]').textContent = t === 0 ? 'before any tax' : signed(Ps - P0) + ' vs. no tax';
    q('[data-role=vTax]').textContent = money(tax * Q);
    q('[data-role=dTax]').textContent = t === 0 ? 'no tax yet' : money(tax) + ' per unit \u00d7 ' + r1(Q) + ' units';
    if (t === 0) { q('[data-role=vWho]').textContent = '\u2014'; q('[data-role=dWho]').textContent = 'add a tax to see'; }
    else {
      var b = Math.round(buyPart / tax * 100);
      q('[data-role=vWho]').textContent = land ? 'Owner 100%' : 'Buyers ' + b + '%';
      q('[data-role=dWho]').textContent = land ? 'buyers 0%' : 'sellers ' + (100 - b) + '%';
    }

    var st;
    if (t === 0) st = land
      ? 'No tax yet. The fixed supply of ' + M.q_land + ' units meets demand at ' + money(P0) + '. Press play or drag the slider to add a tax.'
      : 'No tax yet. Supply slopes upward and meets demand at ' + M.q_land + ' units and ' + money(P0) + '. Add a tax to see who pays.';
    else if (land) st = 'The supply of land cannot shrink to dodge the tax, so the most buyers will pay stays at ' + money(Pb) +
      '. The owner keeps ' + money(Ps) + ' and bears the whole ' + money(tax) + ' tax on each unit.';
    else { var b2 = Math.round(buyPart / tax * 100);
      st = 'Sellers can respond by supplying less: quantity falls from ' + M.q_land + ' to ' + r1(Q) + ' and buyers pay ' + money(Pb) +
           ' (' + signed(Pb - P0) + '). Buyers bear ' + b2 + '% of the tax and sellers ' + (100 - b2) + '%.'; }
    q('[data-role=story]').textContent = st;

    q('[data-role=rate]').value = i;
    q('[data-role=rateOut]').textContent = i + '%';
    q('[data-role=play]').textContent = state.playing ? 'Pause' : 'Play';
    q('[data-role=play]').setAttribute('aria-pressed', state.playing ? 'true' : 'false');
  }

  // animation: ramp up, hold, ramp down, rest
  var last = null;
  function pctAt(c) {
    var u = c % CYCLE;
    if (u < UP) return MAXPCT * smooth(u / UP);
    if (u < UP + HOLD) return MAXPCT;
    if (u < UP + HOLD + DOWN) return MAXPCT * (1 - smooth((u - UP - HOLD) / DOWN));
    return 0;
  }
  function tick(ts) {
    if (!state.playing) { last = null; return; }
    if (last === null) last = ts;
    state.clock += (ts - last) / 1000; last = ts;
    var p = Math.round(pctAt(state.clock));
    if (p !== state.pct) { state.pct = p; render(); }
    requestAnimationFrame(tick);
  }
  function setPlaying(on) {
    if (on === state.playing) return;
    state.playing = on;
    if (on) { state.clock = unsmooth(Math.min(Math.max(state.pct / MAXPCT, 0), 1)) * UP; last = null; requestAnimationFrame(tick); }
    render();
  }

  q('[data-role=play]').addEventListener('click', function () { setPlaying(!state.playing); });
  q('[data-role=rate]').addEventListener('input', function (ev) {
    state.playing = false; last = null; state.pct = parseInt(ev.target.value, 10) || 0; render();
  });
  Array.prototype.forEach.call(root.querySelectorAll('input[name=' + ROOT_ID + '-mode]'), function (r) {
    r.addEventListener('change', function (ev) { if (ev.target.checked) { state.mode = ev.target.value; render(); } });
  });

  render();
  // Autoplay only while the figure is on screen, and never for reduced-motion readers.
  if (!reduce) {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { if (!state.userStopped) setPlaying(true); } else setPlaying(false); });
      }, { threshold: 0.4 }).observe(root);
      q('[data-role=play]').addEventListener('click', function () { state.userStopped = !state.playing; });
      q('[data-role=rate]').addEventListener('input', function () { state.userStopped = true; });
    } else setPlaying(true);
  }
})();
