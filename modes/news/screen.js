// News mode. ES5. The "rss" source turns feeds into a short list of headlines.
// One headline at a time, its words rising in; each news source tints the screen with its own color.
(function () {
  function ago(t) {
    var mins = Math.round((new Date().getTime() - t) / 60000);
    if (!(mins >= 0)) return '';
    if (mins < 2) return 'just now';
    if (mins < 60) return mins + ' minutes ago';
    var h = Math.round(mins / 60);
    if (h < 48) return h === 1 ? '1 hour ago' : h + ' hours ago';
    return Math.round(h / 24) + ' days ago';
  }

  // A stable hue per source name, so BBC always looks the same.
  function hue(name) {
    var h = 0, s = String(name || '');
    for (var k = 0; k < s.length; k++) h = (h * 31 + s.charCodeAt(k)) % 360;
    return h;
  }

  function words(title) {
    var list = title.split(/\s+/), out = '';
    for (var k = 0; k < list.length; k++) {
      var d = (0.25 + Math.min(k, 30) * 0.07).toFixed(2);
      out += '<span class="m-news-w" style="-webkit-animation-delay:' + d + 's;animation-delay:' + d + 's">' + OD.esc(list[k]) + '</span> ';
    }
    return out;
  }

  function render(root, options, data) {
    var i = 0, timer = null;
    function items() { return (data && data.items) || []; }

    function draw() {
      var list = items();
      if (!options.preset && !(options.feeds && options.feeds.length)) { root.innerHTML = '<p class="msg">Choose a news source in the dashboard.</p>'; return; }
      if (!data) { root.innerHTML = '<p class="msg">Loading headlines…</p>'; return; }
      if (!list.length) { root.innerHTML = '<p class="msg">No headlines right now.</p>'; return; }
      var n = i % list.length, it = list[n], next = list[(n + 1) % list.length];
      var title = String(it.title || '');
      var size = title.length > 110 ? ' m-news-long' : title.length < 50 ? ' m-news-short' : '';
      var h = hue(it.source);
      root.innerHTML = '<div class="m-news" style="background:hsl(' + h + ',42%,11%);background-image:-webkit-linear-gradient(-30deg,hsl(' + h + ',48%,17%),hsl(' + ((h + 40) % 360) + ',40%,7%));' +
          'background-image:linear-gradient(120deg,hsl(' + h + ',48%,17%),hsl(' + ((h + 40) % 360) + ',40%,7%))">' +
        '<div class="m-news-glow" style="background-image:-webkit-radial-gradient(center,circle,hsla(' + h + ',85%,58%,0.42),hsla(' + h + ',85%,58%,0) 65%);' +
          'background-image:radial-gradient(circle at center,hsla(' + h + ',85%,58%,0.42),hsla(' + h + ',85%,58%,0) 65%)"></div>' +
        '<div class="m-news-body">' +
          '<div class="m-news-meta"><span class="m-news-source" style="color:hsl(' + h + ',90%,72%)">' + OD.esc(it.source) + '</span><span class="m-news-time">' + ago(it.time) + '</span></div>' +
          '<h1 class="m-news-title' + size + '" aria-label="' + OD.esc(title) + '">' + words(title) + '</h1>' +
        '</div>' +
        (list.length > 1 ? '<div class="m-news-foot">' +
          '<div class="m-news-next"><span>Next</span>' + OD.esc(next.title) + '</div>' +
          '<div class="m-news-count">' + (n + 1) + ' of ' + list.length + '</div>' +
          '<div class="m-news-bar"><div style="background:hsl(' + h + ',90%,68%);-webkit-animation-duration:' + options.seconds + 's;animation-duration:' + options.seconds + 's"></div></div>' +
        '</div>' : '') +
        '</div>';
    }

    draw();
    timer = setInterval(function () { if (items().length > 1) { i++; draw(); } }, options.seconds * 1000);
    return {
      stop: function () { clearInterval(timer); },
      update: function (d) { var had = data; data = d; if (!had) { i = 0; draw(); } }
    };
  }

  OD.registerMode('news', { render: render });
})();
