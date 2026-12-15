// Clock mode. ES5. A sky that follows the time of day: the sun or moon crosses it, stars come out at night.
(function () {
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  // [hour, sky top, sky bottom, hills]. Colors between two stops are blended by the minute.
  var SKY = [
    [0, [8, 13, 30], [24, 34, 66], [6, 10, 22]],
    [5, [22, 26, 60], [70, 56, 98], [16, 16, 36]],
    [6.5, [58, 72, 128], [236, 146, 110], [40, 34, 62]],
    [8, [62, 124, 186], [246, 204, 150], [66, 92, 122]],
    [12, [40, 112, 178], [150, 200, 232], [62, 104, 132]],
    [16, [52, 92, 160], [240, 184, 120], [44, 52, 86]],
    [18, [52, 40, 98], [232, 112, 92], [36, 26, 56]],
    [19.5, [22, 24, 62], [96, 60, 110], [14, 14, 34]],
    [21, [10, 16, 38], [30, 40, 76], [7, 11, 24]],
    [24, [8, 13, 30], [24, 34, 66], [6, 10, 22]]
  ];

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function time(d, hour12) {
    var h = d.getHours();
    if (!hour12) return pad(h) + ':' + pad(d.getMinutes());
    return ((h % 12) || 12) + ':' + pad(d.getMinutes()) + '<small>' + (h < 12 ? 'am' : 'pm') + '</small>';
  }

  // Safari 9 has no Intl and silently ignores toLocaleTimeString options, so check Intl itself.
  function zoneTime(d, tz, hour12) {
    if (typeof Intl !== 'object' || !Intl || !Intl.DateTimeFormat) return null;
    try {
      return new Intl.DateTimeFormat('en-US', hour12
        ? { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true }
        : { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
    } catch (e) { return null; }
  }

  function rgb(c) { return 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')'; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  // Sky colors for an hour of the day (0–24, fractional).
  function sky(hour) {
    for (var i = 0; i < SKY.length - 1; i++) {
      var a = SKY[i], b = SKY[i + 1];
      if (hour >= a[0] && hour <= b[0]) {
        var t = (hour - a[0]) / (b[0] - a[0]);
        return { top: mix(a[1], b[1], t), bottom: mix(a[2], b[2], t), hills: mix(a[3], b[3], t) };
      }
    }
    return { top: SKY[0][1], bottom: SKY[0][2], hills: SKY[0][3] };
  }

  // The sun is up 6–18 and the moon 18–6; each rises at the left, peaks mid-screen and sets at the right.
  function orb(hour) {
    var day = hour >= 6 && hour < 18;
    var t = day ? (hour - 6) / 12 : ((hour + 6) % 24) / 12;
    return { day: day, x: 8 + t * 84, y: 80 - Math.sin(t * Math.PI) * 68 };
  }

  var stars = '';
  (function () {
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 70; i++) {
      var delay = (rnd() * 5).toFixed(1);
      stars += '<b style="left:' + (rnd() * 100).toFixed(1) + '%;top:' + (rnd() * 70).toFixed(1) + '%;' +
        '-webkit-animation-delay:-' + delay + 's;animation-delay:-' + delay + 's;' +
        (rnd() < 0.2 ? 'width:0.5vmin;height:0.5vmin;' : '') + '"></b>';
    }
  })();

  function render(root, options) {
    var zoneName = options.tz2 ? options.tz2.split('/').pop().replace(/_/g, ' ') : '';
    var shown = '';
    function tick() {
      var d = new Date();
      var key = d.getHours() + ':' + d.getMinutes();
      if (key === shown) return; // redraw once a minute; the seconds line moves by itself
      shown = key;
      var hour = d.getHours() + d.getMinutes() / 60;
      var c = sky(hour), o = orb(hour);
      var night = hour < 5.5 || hour > 19.5 ? 1 : hour < 6.5 ? 6.5 - hour : hour > 18.5 ? hour - 18.5 : 0;
      var other = options.tz2 && zoneTime(d, options.tz2, options.hour12);
      var sec = d.getSeconds();
      root.innerHTML = '<div class="m-clock" style="background:' + rgb(c.bottom) + ';background-image:-webkit-linear-gradient(top,' + rgb(c.top) + ',' + rgb(c.bottom) + ');' +
          'background-image:linear-gradient(to bottom,' + rgb(c.top) + ',' + rgb(c.bottom) + ')">' +
        '<div class="m-clock-stars" style="opacity:' + Math.min(1, night).toFixed(2) + '">' + stars + '</div>' +
        '<div class="m-clock-orb ' + (o.day ? 'm-clock-sun' : 'm-clock-moon') + '" style="left:' + o.x.toFixed(2) + '%;top:' + o.y.toFixed(2) + '%"></div>' +
        '<div class="m-clock-hill m-clock-hill1" style="background:' + rgb(mix(c.hills, c.bottom, 0.45)) + '"></div>' +
        '<div class="m-clock-hill m-clock-hill2" style="background:' + rgb(c.hills) + '"></div>' +
        '<div class="m-clock-face">' +
          '<div class="m-clock-time">' + time(d, options.hour12) + '</div>' +
          '<div class="m-clock-sec"><i style="-webkit-animation-delay:-' + sec + 's;animation-delay:-' + sec + 's"></i></div>' +
          '<div class="m-clock-date">' + DAYS[d.getDay()] + ', ' + MONTHS[d.getMonth()] + ' ' + d.getDate() + '</div>' +
          (other ? '<div class="m-clock-zone">' + OD.esc(zoneName + ' ' + other) + '</div>' : '') +
        '</div></div>';
    }
    tick();
    var timer = setInterval(tick, 1000);
    return { stop: function () { clearInterval(timer); } };
  }

  OD.registerMode('clock', { render: render, zoneTime: zoneTime, sky: sky, orb: orb });
})();
