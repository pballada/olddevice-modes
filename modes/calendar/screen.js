// Calendar mode. ES5. The "calendar" source turns an .ics link into events for today through 7 days ahead.
// Today's date large on the left with what's on now or next; the coming days as columns on the right.
(function () {
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var LONG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var COLORS = ['#F2B134', '#6FC3F0', '#F07E6E', '#A595F5', '#6FD6A6', '#F28FC4'];
  var MAX = 6; // events per day before "+ N more"

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function time(d, hour12) {
    var h = d.getHours();
    return hour12 ? ((h % 12) || 12) + ':' + pad(d.getMinutes()) + (h < 12 ? 'am' : 'pm') : pad(h) + ':' + pad(d.getMinutes());
  }
  // The same event title always gets the same color.
  function color(title) {
    var h = 0, s = String(title || '');
    for (var k = 0; k < s.length; k++) h = (h * 31 + s.charCodeAt(k)) % 997;
    return COLORS[h % COLORS.length];
  }

  function eventsOn(events, key) {
    var list = [];
    for (var k = 0; k < events.length; k++) {
      var e = events[k];
      if (e.allDay ? e.date === key : ymd(new Date(e.start)) === key) list.push(e);
    }
    list.sort(function (a, b) { return (a.allDay ? -1 : a.start) - (b.allDay ? -1 : b.start); });
    return list;
  }

  // What's happening now, or the next timed event today.
  function hero(today, now, hour12) {
    var t = now.getTime();
    for (var k = 0; k < today.length; k++) {
      var e = today[k];
      if (e.allDay || e.end <= t) continue;
      var when, label;
      if (e.start <= t) { label = 'Now'; when = 'Until ' + time(new Date(e.end), hour12); }
      else {
        var mins = Math.round((e.start - t) / 60000);
        label = mins < 60 ? 'In ' + mins + ' min' : mins < 120 ? 'In 1 hour' : 'Next';
        when = time(new Date(e.start), hour12) + ' to ' + time(new Date(e.end), hour12);
      }
      return '<div class="m-calendar-next' + (label === 'Now' ? ' m-calendar-now' : '') + '" style="border-color:' + color(e.title) + '">' +
        '<div class="m-calendar-label">' + label + '</div><div class="m-calendar-what">' + OD.esc(e.title) + '</div>' +
        '<div class="m-calendar-when">' + when + '</div></div>';
    }
    return '<div class="m-calendar-next m-calendar-free"><div class="m-calendar-what">Nothing else today</div></div>';
  }

  function draw(root, options, data) {
    if (!options.ics) { root.innerHTML = '<p class="msg">Add a calendar link in the dashboard.</p>'; return; }
    if (!data) { root.innerHTML = '<p class="msg">Loading your calendar…</p>'; return; }
    var now = new Date(), cols = '', events = data.events || [], todayList = null;
    for (var n = 0; n < options.days; n++) {
      var day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + n);
      var list = eventsOn(events, ymd(day));
      if (n === 0) todayList = list;
      var rows = '';
      for (var j = 0; j < list.length && j < MAX; j++) {
        var ev = list[j], past = !ev.allDay && ev.end < now.getTime();
        rows += '<li class="m-calendar-event' + (past ? ' m-calendar-past' : '') + '"><i style="background:' + color(ev.title) + '"></i><span class="m-calendar-time">' +
          (ev.allDay ? 'All day' : time(new Date(ev.start), options.hour12)) + '</span>' + OD.esc(ev.title) + '</li>';
      }
      if (list.length > MAX) rows += '<li class="m-calendar-more">+ ' + (list.length - MAX) + ' more</li>';
      if (!list.length) rows = '<li class="m-calendar-none">Nothing planned</li>';
      var name = n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : DAYS[day.getDay()];
      cols += '<section class="m-calendar-day' + (n === 0 ? ' m-calendar-today' : '') + '"><h2>' + name +
        '<span>' + MONTHS[day.getMonth()] + ' ' + day.getDate() + '</span></h2><ul>' + rows + '</ul></section>';
    }
    root.innerHTML = '<div class="m-calendar">' +
      '<div class="m-calendar-hero"><div class="m-calendar-dow">Today, ' + DAYS[now.getDay()] + '</div>' +
        '<div class="m-calendar-num">' + now.getDate() + '</div><div class="m-calendar-month">' + LONG_MONTHS[now.getMonth()] + '</div>' +
        hero(todayList, now, options.hour12) + '</div>' +
      '<div class="m-calendar-days">' + cols + '</div></div>';
  }

  function render(root, options, data) {
    draw(root, options, data);
    var timer = setInterval(function () { draw(root, options, data); }, 60000); // keeps "Today", the countdown and past events right
    return {
      stop: function () { clearInterval(timer); },
      update: function (d) { data = d; draw(root, options, d); }
    };
  }

  OD.registerMode('calendar', { render: render });
})();
