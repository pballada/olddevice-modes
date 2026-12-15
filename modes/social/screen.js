// Follower counters. ES5. The "social" source returns one count per account.
// Numbers roll up like an odometer to each new value, over a glow in the network's color.
(function () {
  var NETWORKS = { youtube: ['YouTube', 'subscribers', '#FF4E45'], bluesky: ['Bluesky', 'followers', '#3F9BFF'], mastodon: ['Mastodon', 'followers', '#8C8DFF'], github: ['GitHub', 'followers', '#C9D1D9'] };
  var STEPS = 30, STEP_MS = 50;
  var STRIP = '0<br>1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9<br>0';

  function format(n) {
    n = Math.round(n);
    if (n >= 1000000) return (Math.floor(n / 10000) / 100) + 'M';
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  // Each digit is a strip of 0–9 shifted into view; the last digit also rolls between values while counting.
  function odometer(n) {
    var text = format(n), frac = n < 1000000 ? n - Math.floor(n) : 0, out = '';
    for (var k = 0; k < text.length; k++) {
      var ch = text.charAt(k);
      if (ch < '0' || ch > '9') { out += '<span class="m-social-sep">' + ch + '</span>'; continue; }
      var pos = +ch + (k === text.length - 1 ? frac : 0);
      var y = 'translate3d(0,' + (-pos).toFixed(3) + 'em,0)';
      out += '<span class="m-social-dg"><span style="-webkit-transform:' + y + ';transform:' + y + '">' + STRIP + '</span></span>';
    }
    return out;
  }

  function render(root, options, data) {
    var shown = {}, from = {}, target = [], step = 0, timer = null;

    function draw() {
      if (!target.length) {
        var any = options.youtube.length || options.bluesky.length || options.mastodon.length || options.github.length;
        root.innerHTML = '<p class="msg">' + (!any ? 'Add accounts in the dashboard to count their followers.' : data ? 'No counts yet.' : 'Counting followers…') + '</p>';
        return;
      }
      var size = target.length === 1 ? ' m-social-one' : target.length <= 3 ? '' : target.length <= 4 ? ' m-social-four' : ' m-social-many';
      var cards = '';
      for (var k = 0; k < target.length; k++) {
        var c = target[k], net = NETWORKS[c.network] || [String(c.network), 'followers', '#8FA3B3'];
        cards += '<div class="m-social-card">' +
          '<div class="m-social-glow" style="background-image:-webkit-radial-gradient(center,circle,' + net[2] + ',rgba(0,0,0,0) 62%);background-image:radial-gradient(circle at center,' + net[2] + ',rgba(0,0,0,0) 62%);' +
            '-webkit-animation-delay:-' + (k * 2.3) + 's;animation-delay:-' + (k * 2.3) + 's"></div>' +
          '<div class="m-social-count" aria-label="' + format(shown[c.key]) + '">' + odometer(shown[c.key]) + '</div>' +
          '<div class="m-social-name">' + OD.esc(c.name) + '</div>' +
          '<div class="m-social-net"><i style="background:' + net[2] + '"></i>' + OD.esc(net[0]) + ' ' + net[1] + '</div></div>';
      }
      root.innerHTML = '<div class="m-social' + size + '">' + cards + '</div>';
    }

    function tick() {
      step++;
      var t = step / STEPS, ease = 1 - Math.pow(1 - t, 3);
      for (var k = 0; k < target.length; k++) {
        var c = target[k];
        shown[c.key] = step >= STEPS ? c.count : from[c.key] + (c.count - from[c.key]) * ease;
      }
      draw();
      if (step >= STEPS) { clearInterval(timer); timer = null; }
    }

    function setData(d) {
      data = d;
      var list = (d && d.counts) || [];
      target = [];
      for (var k = 0; k < list.length; k++) {
        var c = list[k];
        if (!c || typeof c.count !== 'number') continue;
        var key = c.network + ':' + c.name;
        target.push({ key: key, network: c.network, name: c.name, count: c.count });
        from[key] = shown.hasOwnProperty(key) ? shown[key] : 0;
        shown[key] = from[key];
      }
      step = 0;
      if (timer) clearInterval(timer);
      timer = target.length ? setInterval(tick, STEP_MS) : null;
      draw();
    }

    setData(data);
    return {
      stop: function () { if (timer) clearInterval(timer); timer = null; },
      update: setData
    };
  }

  OD.registerMode('social', { render: render, format: format });
})();
