// Weather mode. ES5. Data comes from the "weather" source (Open-Meteo).
// The whole screen becomes the sky outside: drifting clouds, falling rain or snow, lightning, stars at night.
(function () {
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  // Sky gradients per scene, [top, bottom], by day and by night.
  var SKIES = {
    sun: [['#2C78C6', '#9CCFF0'], ['#081330', '#21386A']],
    partly: [['#3F7EBF', '#AFCFE6'], ['#0C1630', '#2A3B5E']],
    cloud: [['#56677C', '#A3B1BE'], ['#151C29', '#333D4C']],
    rain: [['#2A394C', '#5B6E84'], ['#0E1622', '#283445']],
    storm: [['#161A28', '#3A3D57'], ['#0B0D16', '#262839']],
    snow: [['#6F86A0', '#C9D5E1'], ['#1B263B', '#46566F']],
    fog: [['#7D8A96', '#BAC2C8'], ['#252B33', '#474F58']]
  };

  // WMO weather codes → [icon, label].
  function kind(code) {
    if (code === 0) return ['sun', 'Clear'];
    if (code === 1) return ['sun', 'Mostly clear'];
    if (code === 2) return ['partly', 'Partly cloudy'];
    if (code === 3) return ['cloud', 'Cloudy'];
    if (code === 45 || code === 48) return ['fog', 'Fog'];
    if (code >= 51 && code <= 57) return ['rain', 'Drizzle'];
    if (code >= 61 && code <= 67) return ['rain', 'Rain'];
    if (code >= 71 && code <= 77) return ['snow', 'Snow'];
    if (code >= 80 && code <= 82) return ['rain', 'Showers'];
    if (code === 85 || code === 86) return ['snow', 'Snow showers'];
    if (code >= 95) return ['storm', 'Thunderstorm'];
    return ['cloud', ''];
  }

  // Icons are drawn with CSS so they look the same on every device (no emoji, no images).
  function icon(name) {
    var cloud = '<i class="m-weather-cloud"></i>';
    var parts = {
      sun: '<i class="m-weather-sun"></i>',
      partly: '<i class="m-weather-sun m-weather-sun-small"></i>' + cloud,
      cloud: cloud,
      rain: cloud + '<i class="m-weather-rain"><b></b><b></b><b></b></i>',
      snow: cloud + '<i class="m-weather-snow"><b></b><b></b><b></b></i>',
      storm: cloud + '<i class="m-weather-bolt"></i>',
      fog: '<i class="m-weather-fog"><b></b><b></b><b></b></i>'
    };
    return '<span class="m-weather-icon">' + parts[name] + '</span>';
  }

  function deg(n) { return Math.round(n) + '°'; }

  // "2026-11-27" as a local day (new Date("YYYY-MM-DD") would read it as UTC).
  function dayName(ymd) {
    var p = String(ymd).split('-');
    return DAYS[new Date(+p[0], +p[1] - 1, +p[2]).getDay()];
  }

  // Same scene every time it's drawn, so a data refresh doesn't make the rain jump.
  function seeded(seed) {
    return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  }
  function anim(dur, delay) {
    return '-webkit-animation-duration:' + dur + 's;animation-duration:' + dur + 's;-webkit-animation-delay:-' + delay + 's;animation-delay:-' + delay + 's;';
  }

  function scene(name, night) {
    var rnd = seeded(11), html = '', i;
    if (night && (name === 'sun' || name === 'partly')) {
      for (i = 0; i < 60; i++) html += '<b class="m-weather-star" style="left:' + (rnd() * 100).toFixed(1) + '%;top:' + (rnd() * 75).toFixed(1) + '%;' + anim(4, (rnd() * 4).toFixed(1)) + '"></b>';
    }
    if (name === 'sun' || name === 'partly') html += '<div class="m-weather-glow' + (night ? ' m-weather-glow-moon' : '') + '"></div>';
    var clouds = { partly: 3, cloud: 6, rain: 6, storm: 7, snow: 5, fog: 2 }[name] || 0;
    for (i = 0; i < clouds; i++) {
      var size = 30 + rnd() * 40, dur = 90 + rnd() * 80;
      html += '<div class="m-weather-puff' + (name === 'rain' || name === 'storm' ? ' m-weather-puff-dark' : '') + '" style="top:' + (-8 + rnd() * 26).toFixed(1) + '%;' +
        'font-size:' + size.toFixed(1) + 'vmin;opacity:' + (0.5 + rnd() * 0.4).toFixed(2) + ';' + anim(dur.toFixed(0), (rnd() * dur).toFixed(0)) + '"></div>';
    }
    if (name === 'rain' || name === 'storm') {
      for (i = 0; i < 70; i++) html += '<b class="m-weather-drop" style="left:' + (rnd() * 104 - 2).toFixed(1) + '%;' + anim((0.6 + rnd() * 0.5).toFixed(2), (rnd() * 2).toFixed(2)) + '"></b>';
    }
    if (name === 'snow') {
      for (i = 0; i < 70; i++) {
        var s = (0.5 + rnd() * 1.1).toFixed(2);
        html += '<b class="m-weather-flake" style="left:' + (rnd() * 100).toFixed(1) + '%;width:' + s + 'vmin;height:' + s + 'vmin;' + anim((7 + rnd() * 8).toFixed(1), (rnd() * 15).toFixed(1)) + '"></b>';
      }
    }
    if (name === 'fog') {
      for (i = 0; i < 5; i++) html += '<div class="m-weather-band" style="top:' + (18 + i * 16) + '%;' + anim(30 + i * 7, i * 9) + '"></div>';
    }
    if (name === 'storm') html += '<div class="m-weather-flash"></div>';
    return '<div class="m-weather-sky">' + html + '</div>';
  }

  function draw(root, options, data) {
    if (!options.place) { root.innerHTML = '<p class="msg">Add a place in the dashboard to see its weather.</p>'; return; }
    if (!data || !data.current) { root.innerHTML = '<p class="msg">Getting the forecast for ' + OD.esc(options.place) + '…</p>'; return; }
    var now = kind(data.current.code);
    var hour = new Date().getHours();
    var night = hour < 7 || hour >= 19; // shortcut: fixed 7–19 daylight; use the source's sunrise/sunset if it ever sends them
    var sky = SKIES[now[0]][night ? 1 : 0];

    var list = (data.days || []).slice(0, 5), lo = Infinity, hi = -Infinity, i;
    for (i = 0; i < list.length; i++) { lo = Math.min(lo, list[i].low); hi = Math.max(hi, list[i].high); }
    var span = Math.max(1, hi - lo), days = '';
    for (i = 0; i < list.length; i++) {
      var d = list[i];
      days += '<div class="m-weather-day"><span class="m-weather-dname">' + dayName(d.date) + '</span>' + icon(kind(d.code)[0]) +
        '<span class="m-weather-lo">' + deg(d.low) + '</span>' +
        '<span class="m-weather-bar"><i style="left:' + ((d.low - lo) / span * 100).toFixed(1) + '%;right:' + ((hi - d.high) / span * 100).toFixed(1) + '%"></i></span>' +
        '<span class="m-weather-hi">' + deg(d.high) + '</span></div>';
    }

    root.innerHTML = '<div class="m-weather m-weather-is-' + now[0] + (night ? ' m-weather-night' : '') + '" style="background:' + sky[1] + ';' +
        'background-image:-webkit-linear-gradient(top,' + sky[0] + ',' + sky[1] + ');background-image:linear-gradient(to bottom,' + sky[0] + ',' + sky[1] + ')">' +
      scene(now[0], night) +
      '<div class="m-weather-main">' +
        '<div class="m-weather-now">' +
          '<div class="m-weather-place">' + OD.esc(data.place || options.place) + '</div>' +
          '<div class="m-weather-temp">' + deg(data.current.temp) + '</div>' +
          '<div class="m-weather-label">' + now[1] + '</div>' +
          (data.today ? '<div class="m-weather-hl">High ' + deg(data.today.high) + '<span>Low ' + deg(data.today.low) + '</span></div>' : '') +
        '</div>' +
        (days ? '<div class="m-weather-days">' + days + '</div>' : '') +
      '</div></div>';
  }

  function render(root, options, data) {
    draw(root, options, data);
    return { update: function (d) { data = d; draw(root, options, d); } };
  }

  OD.registerMode('weather', { render: render, kind: kind });
})();
