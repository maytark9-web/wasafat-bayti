/* وصفات بيتي — v1.2 — منطق الموقع: تحميل recipes.json، بحث، تصفية، حفظ، صفحة وصفة */
(function () {
  'use strict';

  /* ============================================================
     ثوابت التصنيف — القيم دي بالحرف هي اللي بتيجي في recipes.json
     ============================================================ */
  var CUISINES = ['شامي', 'خليجي ويمني', 'عراقي', 'مصري', 'مغاربي', 'حلويات'];
  var CATS = ['فطار وعشا', 'أطباق رئيسية', 'مقبلات وسلطات', 'مشويات', 'بحري', 'حلويات', 'مشروبات'];

  var AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR[+d]; }); }

  function norm(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      // أرقام عربية (٠١٢) وفارسية (۰۱۲) بتتكتب في البحث زي الأرقام الإنجليزي
      .replace(/[\u0660-\u0669\u06F0-\u06F9]/g, function (d) {
        var c = d.charCodeAt(0);
        return String(c >= 0x06F0 ? c - 0x06F0 : c - 0x0660);
      })
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // نص الوصفة جاي بأرقام إنجليزي، والموقع كله بأرقام عربية — بنوحّدها وقت العرض
  function tx(s) {
    return esc(String(s == null ? '' : s).replace(/[0-9]/g, function (d) { return AR[+d]; }));
  }

  /* ---------- المحفوظات ---------- */
  var KEY = 'wasafat-bayti-saved';
  var memSaved = [];
  function readSaved() {
    try {
      var raw = window.localStorage.getItem(KEY);
      var v = raw ? JSON.parse(raw) : [];
      return Array.isArray(v) ? v : [];
    } catch (e) { return memSaved.slice(); }
  }
  function writeSaved(arr) {
    memSaved = arr.slice();
    try { window.localStorage.setItem(KEY, JSON.stringify(arr)); } catch (e) {}
  }
  var saved = readSaved();

  /* ---------- أيقونات ---------- */
  var I = {
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 1.8"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M2.8 20c0-3.4 2.8-5.6 6.2-5.6s6.2 2.2 6.2 5.6"/><path d="M16.4 5.2a3.2 3.2 0 0 1 0 6"/><path d="M18 14.6c2 .6 3.3 2.2 3.3 4.4"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.6"/><path d="M16 16l4.4 4.4"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7.4-4.5-7.4-9.4A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.4 3C19.4 15.5 12 20 12 20z"/></svg>',
    heartFill: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 20.4s-7.9-4.8-7.9-10A4.6 4.6 0 0 1 12 7.2a4.6 4.6 0 0 1 7.9 3.2c0 5.2-7.9 10-7.9 10z"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v11"/><path d="M8 6.5L12 3l4 3.5"/><path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>',
    print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 8V3h10v5"/><rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/></svg>',
    bulb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.4 10.9c.5.4.8 1 .8 1.6v.5h5.2v-.5c0-.6.3-1.2.8-1.6A6 6 0 0 0 12 3z"/></svg>',
    chef: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 12.5A3.5 3.5 0 1 1 7.7 6a3.6 3.6 0 0 1 8.6 0A3.5 3.5 0 1 1 18 12.5V19a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1z"/><path d="M6 16h12"/></svg>',
    bowl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11h18a9 9 0 0 1-9 9 9 9 0 0 1-9-9z"/><path d="M8 7.5c0-1.4 1.8-1.8 1.8-3.2"/><path d="M13 7.5c0-1.4 1.8-1.8 1.8-3.2"/></svg>',
    leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 4C10 4 4 8.5 4 15a5 5 0 0 0 5 5c6.5 0 11-6 11-16z"/><path d="M9 20c0-4.5 3-8 8-10"/></svg>',
    cup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h11v6a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5z"/><path d="M16 9.5h1.8a2.5 2.5 0 0 1 0 5H16"/><path d="M6 3.5c0 1 1 1.2 1 2.2"/></svg>',
    cake: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h16v-6a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3z"/><path d="M4 16c1.5 1.4 3 1.4 4.5 0s3-1.4 4.5 0 3 1.4 4.5 0"/><path d="M12 8V5"/><circle cx="12" cy="3.6" r="1"/></svg>',
    flame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21c3.6 0 6-2.4 6-5.6 0-3.6-3.2-5-3.2-8.4 0-1-.4-2-1.3-3-1.5 2.4-1.5 4.3-3 5.6C9 10.9 8 12 8 13.6c0 .9.3 1.6.8 2.2-.9-.2-1.7-.9-2-1.9-.5.8-.8 1.7-.8 2.6C6 19 8.4 21 12 21z"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5v10.5"/><path d="M8 10.5l4 3.5 4-3.5"/><path d="M5 16.5v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.8" r="1"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s6.4-5.6 6.4-10.4A6.4 6.4 0 0 0 5.6 10.6C5.6 15.4 12 21 12 21z"/><circle cx="12" cy="10.4" r="2.2"/></svg>'
  };

  /* ============================================================
     الرسوم الاحتياطية (SVG) — بتتولّد من بيانات الوصفة نفسها
     لما الوصفة ملهاش صورة، البطاقة بتعرض رسمة بنفس لغة الموقع
     ============================================================ */
  var PALETTES = [
    { bg: ['#fbe6dc', '#f3c9b6'], food: ['#d4573a', '#b23f26', '#f0a071'] }, // طماطم
    { bg: ['#fdf0d6', '#f6dfae'], food: ['#e0a32e', '#c4861c', '#f7d9a0'] }, // كركم
    { bg: ['#eef2e2', '#dde6c8'], food: ['#7d8f5c', '#63734a', '#c3d0a4'] }, // زيتون
    { bg: ['#f8efe1', '#eddfc9'], food: ['#d9b382', '#bf9560', '#f2e0c6'] }, // طحينة
    { bg: ['#efe6f0', '#e0d2e4'], food: ['#6b4a6f', '#523a57', '#c3a3c7'] }, // باذنجان
    { bg: ['#fdeaf0', '#f7d3de'], food: ['#d9738f', '#bf5875', '#f6c3d2'] }, // ورد
    { bg: ['#e6f2ec', '#cfe6da'], food: ['#4f8a6e', '#3d6f57', '#a9d6c1'] }, // نعناع
    { bg: ['#fdf3e0', '#f6e2bd'], food: ['#c98f3d', '#a9742b', '#f0cf9a'] }  // عسل
  ];

  var MOTIFS = {
    'فطار وعشا': ['pan', 'fritters', 'bowl'],
    'أطباق رئيسية': ['pot', 'bowl', 'tray'],
    'مقبلات وسلطات': ['salad', 'dip', 'bowl'],
    'مشويات': ['tray', 'rolls', 'pan'],
    'بحري': ['bowl', 'pot', 'tray'],
    'حلويات': ['squares', 'bowl', 'tray'],
    'مشروبات': ['glass']
  };

  // كل نوع وجبة ليه ألوان أقرب لطعمه، عشان الرسمة الاحتياطية تبان أكل مش بلوكات
  var PALETTE_BIAS = {
    'حلويات': [7, 5, 1],
    'مشروبات': [6, 3, 2],
    'بحري': [2, 6, 3],
    'مشويات': [0, 1, 4],
    'مقبلات وسلطات': [2, 4, 3],
    'فطار وعشا': [1, 4, 7],
    'أطباق رئيسية': [0, 3, 2]
  };

  function hash(s) {
    var h = 2166136261;
    s = String(s || '');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h;
  }

  var uidSeq = 0;

  function defs(id, c1, c2) {
    return '<defs>' +
      '<linearGradient id="bg' + id + '" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/>' +
      '</linearGradient>' +
      '<linearGradient id="sh' + id + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset="1" stop-color="#ffffff" stop-opacity=".08"/>' +
      '</linearGradient>' +
      '<radialGradient id="gl' + id + '" cx=".5" cy=".2" r=".8">' +
        '<stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>' +
      '</radialGradient>' +
    '</defs>';
  }

  function sparkle(x, y, s, o) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + s + '" fill="#fff" opacity="' + o + '"/>';
  }

  function art(r) {
    var uid = 'a' + (++uidSeq);
    var list = MOTIFS[r.category] || ['bowl'];
    var m = list[hash(r.id + '|' + r.category) % list.length];
    var bias = PALETTE_BIAS[r.category];
    var p = PALETTES[bias
      ? bias[hash(r.id + '|' + r.category) % bias.length]
      : hash(r.id + '|' + r.cuisine) % PALETTES.length];
    var f = p.food;

    var s = '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="رسم توضيحي لطبق ' + esc(r.name) + '">';
    s += defs(uid, p.bg[0], p.bg[1]);
    s += '<rect width="400" height="300" fill="url(#bg' + uid + ')"/>';
    s += '<rect width="400" height="300" fill="url(#gl' + uid + ')"/>';
    s += sparkle(58, 52, 3.2, .55) + sparkle(340, 74, 2.4, .5) + sparkle(96, 236, 2.2, .4) + sparkle(322, 214, 3, .45);
    s += '<circle cx="200" cy="246" r="128" fill="#2b1d14" opacity=".10"/>';

    if (m === 'bowl') {
      s += '<ellipse cx="200" cy="228" rx="132" ry="26" fill="#fff" opacity=".55"/>';
      s += '<path d="M74 168h252c0 44-56 74-126 74S74 212 74 168z" fill="#fdfaf4"/>';
      s += '<path d="M74 168h252c0 44-56 74-126 74S74 212 74 168z" fill="url(#sh' + uid + ')"/>';
      s += '<path d="M88 168c10-30 56-46 112-46s102 16 112 46z" fill="' + f[0] + '"/>';
      s += '<path d="M118 168c14-16 46-24 82-24s68 8 82 24z" fill="' + f[1] + '" opacity=".92"/>';
      s += '<path d="M150 168c10-8 28-12 50-12s40 4 50 12z" fill="' + f[2] + '" opacity=".95"/>';
      s += '<ellipse cx="200" cy="170" rx="126" ry="14" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3"/>';
      s += sparkle(160, 140, 4, .75) + sparkle(238, 146, 3, .7) + sparkle(200, 132, 2.6, .6);
      s += '<path d="M300 150c14-14 30-16 40-10" stroke="#fff" stroke-opacity=".6" stroke-width="4" fill="none" stroke-linecap="round"/>';
    } else if (m === 'pot') {
      s += '<ellipse cx="200" cy="252" rx="122" ry="22" fill="#2b1d14" opacity=".12"/>';
      s += '<path d="M86 148h228v66a34 34 0 0 1-34 34H120a34 34 0 0 1-34-34z" fill="#fdfaf4"/>';
      s += '<path d="M86 148h228v66a34 34 0 0 1-34 34H120a34 34 0 0 1-34-34z" fill="url(#sh' + uid + ')"/>';
      s += '<ellipse cx="200" cy="148" rx="114" ry="26" fill="' + f[0] + '"/>';
      s += '<ellipse cx="200" cy="146" rx="88" ry="18" fill="' + f[1] + '"/>';
      s += '<path d="M150 140c18-8 40-10 58-6" stroke="' + f[2] + '" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/>';
      s += '<path d="M96 150h-16" stroke="#fff" stroke-opacity=".8" stroke-width="8" stroke-linecap="round"/>';
      s += '<path d="M320 150h16" stroke="#fff" stroke-opacity=".8" stroke-width="8" stroke-linecap="round"/>';
      s += '<path d="M168 108c-8-12 6-18-2-30" stroke="#fff" stroke-opacity=".7" stroke-width="5" fill="none" stroke-linecap="round"/>';
      s += '<path d="M204 100c-8-12 6-18-2-30" stroke="#fff" stroke-opacity=".6" stroke-width="5" fill="none" stroke-linecap="round"/>';
      s += '<path d="M238 110c-8-12 6-18-2-30" stroke="#fff" stroke-opacity=".5" stroke-width="5" fill="none" stroke-linecap="round"/>';
    } else if (m === 'tray') {
      s += '<rect x="70" y="96" width="260" height="150" rx="16" fill="#fdfaf4"/>';
      s += '<rect x="70" y="96" width="260" height="150" rx="16" fill="url(#sh' + uid + ')"/>';
      s += '<rect x="88" y="112" width="224" height="118" rx="10" fill="' + f[1] + '"/>';
      for (var i = 0; i < 4; i++) {
        s += '<rect x="' + (98 + i * 54) + '" y="120" width="42" height="102" rx="8" fill="' + f[0] + '" opacity="' + (0.55 + i * 0.1) + '"/>';
      }
      s += '<rect x="88" y="112" width="224" height="46" rx="10" fill="' + f[2] + '" opacity=".55"/>';
      s += '<path d="M96 190c22-10 44 10 66 0s44-10 66 0 44 10 66 0" stroke="' + f[1] + '" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>';
      s += sparkle(120, 132, 3.4, .7) + sparkle(280, 140, 2.8, .65);
    } else if (m === 'rolls') {
      s += '<ellipse cx="200" cy="238" rx="128" ry="26" fill="#fdfaf4"/>';
      for (var row = 0; row < 3; row++) {
        for (var c = 0; c < 4 - row; c++) {
          var x = 118 + c * 54 + row * 27;
          var y = 208 - row * 34;
          s += '<g transform="rotate(-6 ' + x + ' ' + y + ')">' +
            '<rect x="' + x + '" y="' + y + '" width="66" height="26" rx="13" fill="' + (row === 0 ? f[0] : f[1]) + '"/>' +
            '<rect x="' + (x + 8) + '" y="' + (y + 6) + '" width="50" height="7" rx="4" fill="' + f[2] + '" opacity=".65"/>' +
            '</g>';
        }
      }
      s += '<path d="M92 116c14-18 34-26 52-22" stroke="' + f[2] + '" stroke-width="6" fill="none" stroke-linecap="round" opacity=".85"/>';
      s += sparkle(300, 108, 3.4, .7);
    } else if (m === 'dip') {
      s += '<ellipse cx="200" cy="232" rx="120" ry="26" fill="#fdfaf4"/>';
      s += '<path d="M96 172h208c0 34-46 56-104 56s-104-22-104-56z" fill="#fdfaf4"/>';
      s += '<path d="M96 172h208c0 34-46 56-104 56s-104-22-104-56z" fill="url(#sh' + uid + ')"/>';
      s += '<ellipse cx="200" cy="172" rx="104" ry="26" fill="' + f[0] + '"/>';
      s += '<path d="M150 170c14-12 40-14 56-4 16 10 40 8 46-4" stroke="' + f[1] + '" stroke-width="7" fill="none" stroke-linecap="round"/>';
      s += '<ellipse cx="200" cy="166" rx="40" ry="9" fill="#c8452b" opacity=".55"/>';
      s += sparkle(168, 160, 3.2, .8) + sparkle(236, 164, 2.6, .7) + sparkle(200, 156, 2.4, .6);
      s += '<path d="M300 128c12-12 26-14 36-8" stroke="#fff" stroke-opacity=".65" stroke-width="5" fill="none" stroke-linecap="round"/>';
    } else if (m === 'fritters') {
      s += '<ellipse cx="200" cy="236" rx="128" ry="24" fill="#fdfaf4"/>';
      var pts = [[148, 176, 40], [214, 168, 44], [268, 196, 34], [176, 220, 34], [232, 226, 30]];
      for (var k = 0; k < pts.length; k++) {
        var pp = pts[k];
        s += '<circle cx="' + pp[0] + '" cy="' + pp[1] + '" r="' + pp[2] + '" fill="' + (k % 2 ? f[0] : f[1]) + '"/>';
        s += '<circle cx="' + pp[0] + '" cy="' + pp[1] + '" r="' + (pp[2] - 8) + '" fill="' + f[2] + '" opacity=".45"/>';
        s += '<circle cx="' + (pp[0] - 6) + '" cy="' + (pp[1] - 6) + '" r="3" fill="#fff" opacity=".7"/>';
      }
      s += '<path d="M104 150c10-14 24-20 40-18" stroke="' + f[2] + '" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/>';
      s += sparkle(310, 140, 3, .6);
    } else if (m === 'pan') {
      s += '<path d="M330 150h34a12 12 0 0 1 0 24h-34" fill="#2b1d14" opacity=".18"/>';
      s += '<circle cx="200" cy="170" r="104" fill="#fdfaf4"/>';
      s += '<circle cx="200" cy="170" r="88" fill="' + f[0] + '"/>';
      s += '<circle cx="200" cy="170" r="88" fill="url(#sh' + uid + ')"/>';
      var eggs = [[168, 152], [236, 166], [190, 200]];
      for (var e = 0; e < eggs.length; e++) {
        s += '<ellipse cx="' + eggs[e][0] + '" cy="' + eggs[e][1] + '" rx="34" ry="27" fill="' + f[2] + '"/>';
        s += '<circle cx="' + eggs[e][0] + '" cy="' + eggs[e][1] + '" r="12" fill="' + f[1] + '"/>';
      }
      s += sparkle(140, 128, 3.2, .6) + sparkle(262, 214, 2.6, .55);
    } else if (m === 'salad') {
      s += '<ellipse cx="200" cy="234" rx="126" ry="26" fill="#fdfaf4"/>';
      s += '<path d="M84 160h232c0 40-52 68-116 68S84 200 84 160z" fill="#fdfaf4"/>';
      s += '<path d="M84 160h232c0 40-52 68-116 68S84 200 84 160z" fill="url(#sh' + uid + ')"/>';
      s += '<ellipse cx="200" cy="160" rx="116" ry="28" fill="' + f[2] + '"/>';
      var cubes = [[150, 150, 22, f[0]], [196, 142, 20, f[1]], [242, 152, 22, f[0]], [176, 168, 18, f[1]], [226, 170, 18, f[0]], [264, 140, 16, f[1]]];
      for (var q = 0; q < cubes.length; q++) {
        s += '<rect x="' + (cubes[q][0] - cubes[q][2] / 2) + '" y="' + (cubes[q][1] - cubes[q][2] / 2) + '" width="' + cubes[q][2] + '" height="' + cubes[q][2] + '" rx="5" fill="' + cubes[q][3] + '" transform="rotate(' + (q * 17) + ' ' + cubes[q][0] + ' ' + cubes[q][1] + ')"/>';
      }
      s += '<path d="M118 168c14 8 30 10 44 4" stroke="#fff" stroke-opacity=".7" stroke-width="5" fill="none" stroke-linecap="round"/>';
    } else if (m === 'squares') {
      s += '<rect x="72" y="88" width="256" height="164" rx="18" fill="#fdfaf4"/>';
      s += '<rect x="72" y="88" width="256" height="164" rx="18" fill="url(#sh' + uid + ')"/>';
      s += '<rect x="88" y="104" width="224" height="132" rx="10" fill="' + f[0] + '"/>';
      for (var r2 = 0; r2 < 3; r2++) {
        for (var c2 = 0; c2 < 4; c2++) {
          s += '<rect x="' + (98 + c2 * 54) + '" y="' + (114 + r2 * 40) + '" width="44" height="30" rx="6" fill="' + f[2] + '" opacity=".55"/>';
          s += '<circle cx="' + (120 + c2 * 54) + '" cy="' + (129 + r2 * 40) + '" r="5" fill="' + f[1] + '"/>';
        }
      }
      s += sparkle(300, 96, 3, .7) + sparkle(110, 250, 2.6, .5);
    } else if (m === 'glass') {
      s += '<ellipse cx="200" cy="256" rx="70" ry="14" fill="#2b1d14" opacity=".12"/>';
      s += '<path d="M144 60h112l-12 176a20 20 0 0 1-20 18h-48a20 20 0 0 1-20-18z" fill="#ffffff" opacity=".55"/>';
      s += '<path d="M150 106h100l-9 130a16 16 0 0 1-16 14h-50a16 16 0 0 1-16-14z" fill="' + f[0] + '"/>';
      s += '<path d="M150 106h100l-4 60H154z" fill="' + f[1] + '" opacity=".45"/>';
      s += '<rect x="168" y="120" width="26" height="26" rx="6" fill="#fff" opacity=".45" transform="rotate(18 181 133)"/>';
      s += '<rect x="206" y="146" width="22" height="22" rx="5" fill="#fff" opacity=".35" transform="rotate(-14 217 157)"/>';
      s += '<circle cx="214" cy="82" r="17" fill="' + f[2] + '"/>';
      s += '<circle cx="214" cy="82" r="17" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="3"/>';
      s += '<path d="M214 65v34M197 82h34" stroke="#fff" stroke-opacity=".8" stroke-width="2"/>';
      s += '<path d="M232 52l18-32" stroke="' + f[1] + '" stroke-width="6" stroke-linecap="round"/>';
      s += sparkle(160, 200, 3, .6) + sparkle(240, 220, 2.4, .5);
    }
    s += '</svg>';
    return s;
  }

  /* ============================================================
     البيانات
     ============================================================ */
  var RECIPES = [];
  var dataSource = 'sample'; // 'json' | 'inline' | 'none'
  var dataLoaded = false;

  // مسار صورة محلي (images/x.jpg) أو رابط http(s). أي scheme تاني بيترفض
  function imgSrc(v) {
    var s = String(v == null ? '' : v).trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return '';
    return s;
  }

  function sanitize(raw) {
    if (!Array.isArray(raw)) return [];
    var out = [], seen = {};
    for (var i = 0; i < raw.length; i++) {
      var r = raw[i];
      if (!r || typeof r !== 'object') continue;
      var id = String(r.id == null ? '' : r.id).trim();
      var name = String(r.name == null ? '' : r.name).trim();
      if (!id || !name || seen[id]) continue;
      seen[id] = 1;
      out.push({
        id: id,
        name: name,
        cuisine: String(r.cuisine == null ? '' : r.cuisine).trim(),
        category: String(r.category == null ? '' : r.category).trim(),
        desc: String(r.desc == null ? '' : r.desc).trim(),
        time: Number(r.time) || 0,
        servings: Number(r.servings) || 0,
        difficulty: String(r.difficulty == null ? '' : r.difficulty).trim(),
        ingredients: Array.isArray(r.ingredients)
          ? r.ingredients.filter(function (x) { return x != null && String(x).trim() !== ''; }).map(function (x) { return String(x).trim(); })
          : [],
        steps: Array.isArray(r.steps)
          ? r.steps.filter(function (x) { return x != null && String(x).trim() !== ''; }).map(function (x) { return String(x).trim(); })
          : [],
        tip: String(r.tip == null ? '' : r.tip).trim(),
        image: imgSrc(r.image),
        imageCredit: String(r.imageCredit == null ? '' : r.imageCredit).trim(),
        imageLicense: String(r.imageLicense == null ? '' : r.imageLicense).trim(),
        imagePage: (typeof r.imagePage === 'string' && /^https?:\/\//i.test(r.imagePage.trim())) ? r.imagePage.trim() : ''
      });
    }
    return out;
  }

  function loadExternal() {
    var canFetch = typeof window.fetch === 'function' && /^https?:/i.test(location.protocol);
    if (!canFetch) { showNotice('file'); return; }

    window.fetch('recipes.json', { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        var list = sanitize(data);
        if (!list.length) throw new Error('empty');
        RECIPES = list;
        dataSource = 'json';
        dataLoaded = true;
        document.body.setAttribute('data-source', 'json');
        var n = document.getElementById('data-notice');
        if (n) n.hidden = true;
        render();
      })
      .catch(function () { showNotice('fail'); });
  }

  function showNotice(kind) {
    RECIPES = [];
    dataSource = 'none';
    dataLoaded = true;
    document.body.setAttribute('data-source', 'none');
    var notice = document.getElementById('data-notice');
    var text = document.getElementById('data-notice-text');
    if (text) {
      text.innerHTML = kind === 'file'
        ? 'الصفحة دي محتاجة تشتغل من سيرفر عشان تقرا ملف <code>recipes.json</code>. افتحي ملف <b>wasafat-bayti.html</b> (النسخة الكاملة) أو شغّلي الموقع من سيرفر محلي.'
        : 'مش قادرة أحمّل ملف <code>recipes.json</code>. جرّبي تحديث الصفحة، أو افتحي النسخة الكاملة.';
    }
    if (notice) notice.hidden = false;
    render();
  }

  /* ---------- الحالة ---------- */
  var state = { q: '', cuisine: '', cat: '', onlySaved: false };

  function findRecipe(id) {
    for (var i = 0; i < RECIPES.length; i++) if (RECIPES[i].id === id) return RECIPES[i];
    return null;
  }
  function isSaved(id) { return saved.indexOf(id) !== -1; }

  function matches(r, q) {
    if (!q) return true;
    var hay = norm(r.name + ' ' + r.cuisine + ' ' + r.category + ' ' + r.ingredients.join(' '));
    var parts = q.split(' ');
    for (var i = 0; i < parts.length; i++) {
      if (parts[i] && hay.indexOf(parts[i]) === -1) return false;
    }
    return true;
  }

  function visible() {
    var q = norm(state.q);
    return RECIPES.filter(function (r) {
      if (state.onlySaved && !isSaved(r.id)) return false;
      if (state.cuisine && r.cuisine !== state.cuisine) return false;
      if (state.cat && r.category !== state.cat) return false;
      return matches(r, q);
    });
  }

  function distinct(key) {
    var seen = {}, n = 0;
    for (var i = 0; i < RECIPES.length; i++) {
      var v = RECIPES[i][key];
      if (v && !seen[v]) { seen[v] = 1; n++; }
    }
    return n;
  }

  /* ---------- رسم الهيرو (ديسكتوب) ---------- */
  function heroArt() {
    return '' +
    '<svg viewBox="0 0 520 460" role="img" aria-label="طبق أكل بيتي مرسوم">' +
      '<defs>' +
        '<linearGradient id="hPlate" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#fffefb"/><stop offset="1" stop-color="#f7ebda"/>' +
        '</linearGradient>' +
        '<linearGradient id="hMeat" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#c96b46"/><stop offset="1" stop-color="#a2462a"/>' +
        '</linearGradient>' +
        '<radialGradient id="hSauce" cx=".42" cy=".32" r=".85">' +
          '<stop offset="0" stop-color="#d95f3d"/><stop offset="1" stop-color="#ab3d22"/>' +
        '</radialGradient>' +
        '<radialGradient id="hGlow" cx=".5" cy=".12" r=".9">' +
          '<stop offset="0" stop-color="#ffffff" stop-opacity=".85"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>' +
        '</radialGradient>' +
      '</defs>' +
      '<circle cx="266" cy="226" r="212" fill="#f7ead6" opacity=".5"/>' +
      '<ellipse cx="262" cy="424" rx="184" ry="23" fill="#2b1d14" opacity=".13"/>' +
      '<circle cx="262" cy="224" r="184" fill="url(#hPlate)" stroke="#eeddc9" stroke-width="2"/>' +
      '<circle cx="262" cy="224" r="154" fill="#fbf4e9" stroke="#f2e6d5" stroke-width="2"/>' +
      '<ellipse cx="262" cy="230" rx="126" ry="110" fill="#fffdf7"/>' +
      '<ellipse cx="262" cy="230" rx="126" ry="110" fill="url(#hGlow)"/>' +
      '<g transform="rotate(-11 262 230)">' +
        '<path d="M146 183h272M146 223h272M146 263h272M146 303h272" stroke="#c3cbd1" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M146 183h272M146 223h272M146 263h272M146 303h272" stroke="#9aa4ab" stroke-width="2" stroke-linecap="round" opacity=".5"/>' +
        '<rect x="186" y="170" width="144" height="27" rx="13" fill="url(#hMeat)"/>' +
        '<rect x="202" y="210" width="152" height="28" rx="14" fill="#b6522f"/>' +
        '<rect x="192" y="250" width="134" height="27" rx="13" fill="url(#hMeat)"/>' +
        '<rect x="208" y="290" width="146" height="27" rx="13" fill="#b6522f"/>' +
        '<path d="M206 178h104M222 218h112M212 258h96M228 298h106" stroke="#8d3a21" stroke-width="2" stroke-linecap="round" opacity=".26"/>' +
        '<circle cx="232" cy="186" r="3" fill="#f0b489" opacity=".55"/>' +
        '<circle cx="292" cy="226" r="3" fill="#f0b489" opacity=".5"/>' +
        '<circle cx="252" cy="266" r="3" fill="#f0b489" opacity=".5"/>' +
      '</g>' +
      '<g>' +
        '<circle cx="352" cy="158" r="23" fill="#d6492c"/>' +
        '<circle cx="352" cy="158" r="13" fill="#e8704f" opacity=".85"/>' +
        '<circle cx="332" cy="304" r="19" fill="#cf4227"/>' +
        '<circle cx="332" cy="304" r="10" fill="#e8704f" opacity=".85"/>' +
        '<ellipse cx="172" cy="334" rx="20" ry="12" fill="#7d8f5c" transform="rotate(-18 172 334)"/>' +
        '<ellipse cx="146" cy="304" rx="15" ry="9" fill="#8d9f68" transform="rotate(22 146 304)"/>' +
        '<path d="M172 334l-10 16" stroke="#63734a" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M394 250a34 34 0 0 1 0 44l-14-14a16 16 0 0 0 0-16z" fill="#e8c35a"/>' +
        '<path d="M394 250a34 34 0 0 1 0 44l-14-14a16 16 0 0 0 0-16z" fill="none" stroke="#d2ab41" stroke-width="2"/>' +
        '<ellipse cx="300" cy="344" rx="17" ry="9" fill="#e0a32e" opacity=".85"/>' +
      '</g>' +
      '<g>' +
        '<circle cx="58" cy="366" r="42" fill="#fffdf8" stroke="#eeddc9" stroke-width="2"/>' +
        '<circle cx="58" cy="366" r="29" fill="url(#hSauce)"/>' +
        '<path d="M42 358c9-6 24-6 33 0" stroke="#f0b489" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/>' +
      '</g>' +
      '<circle cx="430" cy="96" r="4" fill="#fff" opacity=".8"/>' +
      '<circle cx="458" cy="150" r="3" fill="#fff" opacity=".7"/>' +
      '<circle cx="118" cy="212" r="3" fill="#fff" opacity=".6"/>' +
    '</svg>';
  }

  /* ---------- البطاقة ---------- */
  function cardHTML(r) {
    var on = isSaved(r.id);
    var badge = r.cuisine || r.category || '';
    return '' +
      '<article class="card">' +
        '<div class="card-media">' +
          '<div class="art">' + art(r) + '</div>' +
          (r.image ? '<img class="photo" src="' + esc(r.image) + '" alt="' + esc(r.name) + '" loading="lazy" decoding="async">' : '') +
          (badge ? '<span class="tag">' + esc(badge) + '</span>' : '') +
          '<button class="save-mini" type="button" data-save="' + esc(r.id) + '" aria-pressed="' + on + '" ' +
            'aria-label="' + (on ? 'إزالة من المحفوظات: ' : 'حفظ الوصفة: ') + esc(r.name) + '" title="' +
            (on ? 'إزالة من المحفوظات' : 'حفظ الوصفة') + '">' + (on ? I.heartFill : I.heart) + '</button>' +
        '</div>' +
        '<div class="card-body">' +
          '<h3>' + esc(r.name) + '</h3>' +
          (r.desc ? '<p class="desc">' + tx(r.desc) + '</p>' : '') +
          '<div class="meta">' +
            (r.time ? '<span>' + I.clock + ar(r.time) + ' دقيقة</span>' : '') +
            (r.servings ? '<span>' + I.users + ar(r.servings) + ' أشخاص</span>' : '') +
          '</div>' +
        '</div>' +
        '<a class="card-link" href="#/r/' + encodeURIComponent(r.id) + '" aria-label="افتحي وصفة ' + esc(r.name) + '"></a>' +
      '</article>';
  }

  /* ---------- شرائح التصفية ---------- */
  function chip(v, label, attr, on, n) {
    return '<button class="chip" type="button" data-' + attr + '="' + esc(v) + '" aria-pressed="' + on + '">' +
      esc(label) + (n > 0 ? ' <span class="n">' + ar(n) + '</span>' : '') + '</button>';
  }

  function chipsHTML() {
    var q = norm(state.q);
    function base(r) {
      if (state.onlySaved && !isSaved(r.id)) return false;
      return matches(r, q);
    }

    var cuisineChips = [chip('', 'الكل', 'cuisine', state.cuisine === '', RECIPES.filter(function (r) {
      return base(r) && (!state.cat || r.category === state.cat);
    }).length)];
    CUISINES.forEach(function (c) {
      var n = RECIPES.filter(function (r) {
        return base(r) && r.cuisine === c && (!state.cat || r.category === state.cat);
      }).length;
      cuisineChips.push(chip(c, c, 'cuisine', state.cuisine === c, n));
    });

    var catChips = [chip('', 'الكل', 'cat', state.cat === '', RECIPES.filter(function (r) {
      return base(r) && (!state.cuisine || r.cuisine === state.cuisine);
    }).length)];
    CATS.forEach(function (c) {
      var n = RECIPES.filter(function (r) {
        return base(r) && r.category === c && (!state.cuisine || r.cuisine === state.cuisine);
      }).length;
      catChips.push(chip(c, c, 'cat', state.cat === c, n));
    });

    return '<div class="filter-bar"><div class="wrap">' +
      '<div class="filter-row"><span class="filter-label">المطبخ</span><div class="chips">' + cuisineChips.join('') + '</div></div>' +
      '<div class="filter-row"><span class="filter-label">الوجبة</span><div class="chips">' + catChips.join('') + '</div></div>' +
    '</div></div>';
  }

  function filterLabel() {
    if (state.onlySaved) return 'المحفوظات';
    if (state.q.trim()) return 'نتايج البحث';
    if (state.cuisine && state.cat) return state.cuisine + ' · ' + state.cat;
    return state.cuisine || state.cat || 'كل الوصفات';
  }

  /* ---------- الرئيسية ---------- */
  function renderHome() {
    var list = visible();
    var total = RECIPES.length;

    var grid = list.length
      ? '<div class="grid" id="grid">' + list.map(cardHTML).join('') + '</div>'
      : '<div class="empty">' +
          '<h3>' + (total ? 'مفيش وصفة بالشروط دي' : 'مفيش وصفات لسه') + '</h3>' +
          '<p>' + (total
            ? 'جرّبي كلمة تانية زي «ملوخية» أو «كباب»، أو غيّري المطبخ أو نوع الوجبة.'
            : 'ملف recipes.json فاضي أو مش مقروء.') + '</p>' +
          (total ? '<button class="btn ghost" type="button" id="reset-btn">رجّعيني لكل الوصفات</button>' : '') +
        '</div>';

    document.title = 'وصفات بيتي — أكل بيتي من كل مطبخ';

    return '' +
      '<section class="hero">' +
        '<div class="wrap"><div class="hero-grid">' +
        '<div class="hero-copy">' +
          '<span class="eyebrow"><span class="dot"></span>مطبخ البيت — وصفات مجرّبة</span>' +
          '<h1>أكل بيتي من <em>كل مطبخ</em> بمقادير واضحة</h1>' +
          '<p class="lead">وصفات من المطابخ الشامية والخليجية والعراقية والمصرية والمغاربية، مكتوبة بالتفصيل اللي بيفرق: المقادير، الخطوات، والوقت.</p>' +
          '<div class="search" role="search">' +
            '<span class="search-icon">' + I.search + '</span>' +
            '<input id="q" type="search" inputmode="search" dir="auto" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="دوّري باسم الوصفة أو المكوّن أو المطبخ…" ' +
              'aria-label="ابحثي في الوصفات" value="' + esc(state.q) + '">' +
            '<button class="clear-btn" type="button" id="clear-q" ' + (state.q ? '' : 'hidden') + ' aria-label="مسح البحث">' + I.close + '</button>' +
            '<button class="go" type="button" id="go-q">ابحثي</button>' +
          '</div>' +
          '<div class="hero-stats">' +
            '<div><b>' + ar(total) + '</b><span>وصفة بيتية</span></div>' +
            '<div><b>' + ar(distinct('cuisine')) + '</b><span>مطبخ</span></div>' +
            '<div><b>' + ar(distinct('category')) + '</b><span>نوع وجبة</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="hero-art" aria-hidden="true">' + heroArt() + '</div>' +
        '</div></div>' +
      '</section>' +
      chipsHTML() +
      '<main class="wrap" id="main">' +
        '<section class="section">' +
          '<div class="section-head">' +
            '<h2>' + esc(filterLabel()) + '</h2>' +
            '<span class="result-count" aria-live="polite">' + ar(list.length) + ' وصفة</span>' +
          '</div>' +
          grid +
        '</section>' +
      '</main>';
  }

  /* ---------- صفحة الوصفة ---------- */
  function renderRecipe(r) {
    document.title = r.name + ' — وصفات بيتي';
    var on = isSaved(r.id);

    var ingHTML = r.ingredients.map(function (it) { return '<li>' + tx(it) + '</li>'; }).join('');
    var stepsHTML = r.steps.map(function (st) { return '<li><p>' + tx(st) + '</p></li>'; }).join('');

    var related = RECIPES.filter(function (x) { return x.id !== r.id && x.cuisine === r.cuisine; });
    if (related.length < 4) {
      RECIPES.forEach(function (x) {
        if (related.length < 4 && x.id !== r.id && x.category === r.category && related.indexOf(x) === -1) related.push(x);
      });
    }
    if (related.length < 4) {
      RECIPES.forEach(function (x) {
        if (related.length < 4 && x.id !== r.id && related.indexOf(x) === -1) related.push(x);
      });
    }
    related = related.slice(0, 4);

    var crumbBits = [];
    if (r.category && r.category !== r.cuisine) crumbBits.push(esc(r.category));
    if (r.difficulty) crumbBits.push(esc(r.difficulty));
    var crumb = crumbBits.join('<span class="sep">•</span>');

    return '' +
      '<main class="wrap recipe-view" id="main">' +
        '<div class="back-row"><a class="back-btn" href="#/">' + I.back + 'كل الوصفات</a></div>' +
        '<article>' +
          '<div class="recipe-hero' + (r.image ? '' : ' no-photo') + '">' +
            '<div class="art">' + art(r) + '</div>' +
            (r.image ? '<img class="photo" src="' + esc(r.image) + '" alt="' + esc(r.name) + '" decoding="async">' : '') +
            '<div class="recipe-hero-overlay">' +
              (r.cuisine ? '<span class="cuisine-badge">' + I.pin + esc(r.cuisine) + '</span>' : '') +
              (crumb ? '<div class="crumb">' + crumb + '</div>' : '') +
              '<h1>' + esc(r.name) + '</h1>' +
              (r.desc ? '<p>' + tx(r.desc) + '</p>' : '') +
            '</div>' +
          '</div>' +
          '<div class="facts">' +
            (r.time ? '<div class="fact"><span class="fi">' + I.clock + '</span><div><b>' + ar(r.time) + ' دقيقة</b><span>وقت التحضير</span></div></div>' : '') +
            (r.servings ? '<div class="fact"><span class="fi">' + I.users + '</span><div><b>' + ar(r.servings) + ' أشخاص</b><span>عدد الأشخاص</span></div></div>' : '') +
            (r.difficulty ? '<div class="fact"><span class="fi">' + I.chef + '</span><div><b>' + esc(r.difficulty) + '</b><span>مستوى الصعوبة</span></div></div>' : '') +
            (r.ingredients.length ? '<div class="fact"><span class="fi">' + I.bowl + '</span><div><b>' + ar(r.ingredients.length) + ' مكوّن</b><span>في الوصفة</span></div></div>' : '') +
          '</div>' +
          '<div class="action-row">' +
            '<button class="btn ' + (on ? 'saved' : '') + '" type="button" id="save-btn" data-save="' + esc(r.id) + '" aria-pressed="' + on + '">' +
              (on ? I.heartFill : I.heart) + '<span>' + (on ? 'محفوظة' : 'احفظي الوصفة') + '</span></button>' +
            '<a class="btn ghost pdf-btn" id="pdf-btn" href="pdfs/' + encodeURIComponent(r.id) + '.pdf" target="_blank" rel="noopener" hidden>' +
              I.download + '<span class="pdf-short">PDF</span><span class="pdf-long">حمّلي الوصفة PDF</span></a>' +
            '<button class="btn ghost" type="button" id="share-btn">' + I.share + 'مشاركة</button>' +
            '<button class="btn ghost" type="button" id="print-btn">' + I.print + 'طباعة</button>' +
          '</div>' +
          '<div class="recipe-body">' +
            '<div class="ingredients-col">' +
              '<h2 class="block-title"><span class="num">١</span>المكونات</h2>' +
              '<div class="ing-card">' +
                (r.servings ? '<p class="ing-note">المقادير لـ ' + ar(r.servings) + ' أشخاص</p>' : '') +
                '<ul class="ing-list">' + ingHTML + '</ul>' +
              '</div>' +
            '</div>' +
            '<div class="steps-col">' +
              '<h2 class="block-title"><span class="num">٢</span>طريقة التحضير</h2>' +
              '<ol class="steps">' + stepsHTML + '</ol>' +
              (r.tip ? '<div class="tip-box"><span class="ti">' + I.bulb + '</span><div><b>نصيحة المطبخ</b><p>' + tx(r.tip) + '</p></div></div>' : '') +
            '</div>' +
          '</div>' +
        '</article>' +
        (related.length ? '<section class="more-section">' +
          '<div class="section-head"><h2>وصفات تانية تعجبك</h2></div>' +
          '<div class="grid">' + related.map(cardHTML).join('') + '</div>' +
        '</section>' : '') +
      '</main>';
  }

  /* ---------- حقوق الصور ---------- */
  function renderCredits() {
    document.title = 'حقوق الصور — وصفات بيتي';
    var rows = [], seen = {};
    RECIPES.forEach(function (r) {
      if (!r.image) return;
      var key = r.imagePage || r.image;
      if (seen[key]) return;
      seen[key] = 1;
      rows.push(r);
    });

    var list = rows.map(function (r) {
      return '<li class="credit-row">' +
        '<div class="credit-dish"><a href="#/r/' + encodeURIComponent(r.id) + '">' + esc(r.name) + '</a></div>' +
        '<div class="credit-meta">' +
          '<span class="credit-author">' + esc(r.imageCredit || 'غير معروف') + '</span>' +
          (r.imageLicense ? '<span class="lic">' + esc(r.imageLicense) + '</span>' : '') +
        '</div>' +
        (r.imagePage ? '<a class="credit-src" href="' + esc(r.imagePage) + '" target="_blank" rel="noopener">المصدر</a>' : '') +
      '</li>';
    }).join('');

    return '' +
      '<main class="wrap credits-view" id="main">' +
        '<div class="back-row"><a class="back-btn" href="#/">' + I.back + 'كل الوصفات</a></div>' +
        '<h1 class="page-title">حقوق الصور</h1>' +
        '<p class="page-sub">' + ar(rows.length) + ' صورة في الموقع، كلها من ويكيميديا كومنز برخص حرة (CC أو ملك عام). اسم المصور والرخصة ورابط المصدر لكل صورة تحت.</p>' +
        '<ul class="credit-list">' + list + '</ul>' +
        '<p class="page-note">لو صورة مش ظاهرة (مثلاً من غير إنترنت)، الموقع بيعرض رسمة بدالها. والوصفات اللي ملهاش صورة بتتعرض بالرسمة على طول.</p>' +
      '</main>';
  }

  /* ---------- تنبيه ---------- */
  var toastEl, toastTimer;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  /* ---------- الحفظ ---------- */
  function toggleSave(id) {
    var idx = saved.indexOf(id);
    var nowOn;
    if (idx === -1) { saved.push(id); nowOn = true; }
    else { saved.splice(idx, 1); nowOn = false; }
    writeSaved(saved);
    syncSaveUI(id, nowOn);
    toast(nowOn ? 'اتحفظت في المحفوظات' : 'اتشالت من المحفوظات');
    return nowOn;
  }

  function syncSaveUI(id, on) {
    document.querySelectorAll('[data-save="' + id + '"]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(on));
      if (btn.classList.contains('save-mini')) {
        btn.innerHTML = on ? I.heartFill : I.heart;
        btn.title = on ? 'إزالة من المحفوظات' : 'حفظ الوصفة';
      } else {
        btn.classList.toggle('saved', on);
        btn.innerHTML = (on ? I.heartFill : I.heart) + '<span>' + (on ? 'محفوظة' : 'احفظي الوصفة') + '</span>';
      }
    });
    var badge = document.getElementById('saved-count');
    if (badge) {
      badge.textContent = ar(saved.length);
      if (saved.length) badge.removeAttribute('hidden'); else badge.setAttribute('hidden', '');
    }
    if (state.onlySaved) rerenderGrid();
  }

  function rerenderGrid(skipChips) {
    var host = document.getElementById('main');
    if (!host) return;
    var sec = host.querySelector('.section');
    if (!sec) return;
    var list = visible();
    var grid = sec.querySelector('.grid');
    var empty = sec.querySelector('.empty');
    var cnt = sec.querySelector('.result-count');
    var h2 = sec.querySelector('h2');
    if (cnt) cnt.textContent = ar(list.length) + ' وصفة';
    if (h2) h2.textContent = filterLabel();

    if (list.length === 0) {
      if (grid) grid.remove();
      if (!empty) {
        var d = document.createElement('div');
        d.className = 'empty';
        d.innerHTML = '<h3>مفيش وصفة بالشروط دي</h3><p>جرّبي كلمة تانية زي «ملوخية» أو «كباب»، أو غيّري المطبخ أو نوع الوجبة.</p>' +
          '<button class="btn ghost" type="button" id="reset-btn">رجّعيني لكل الوصفات</button>';
        sec.appendChild(d);
        wireReset();
      }
    } else {
      if (empty) empty.remove();
      if (grid) grid.innerHTML = list.map(cardHTML).join('');
      else {
        var ng = document.createElement('div');
        ng.className = 'grid';
        ng.id = 'grid';
        ng.innerHTML = list.map(cardHTML).join('');
        sec.appendChild(ng);
      }
    }
    wireCards();
    wirePhotos();
    if (!skipChips) syncChips();
  }

  function syncChips() {
    var bar = document.querySelector('.filter-bar');
    if (!bar) return;
    var tmp = document.createElement('div');
    tmp.innerHTML = chipsHTML();
    var fresh = tmp.firstChild;
    bar.parentNode.replaceChild(fresh, bar);
    wireChips();
    fresh.querySelectorAll('.chips').forEach(function (row) {
      var on = row.querySelector('[aria-pressed="true"]');
      if (on && on !== row.firstElementChild) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  }

  /* ---------- الراوتر ---------- */
  function parseHash() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    if (h.indexOf('r/') === 0) return { view: 'recipe', id: decodeURIComponent(h.slice(2)) };
    if (h.indexOf('credits') === 0) return { view: 'credits' };
    return { view: 'home' };
  }

  var app;
  function loadingHTML() {
    return '<main class="wrap" id="main"><div class="loading"><span class="spinner" aria-hidden="true"></span><p>بنجهّز الوصفات…</p></div></main>';
  }

  function render() {
    var route = parseHash();
    if (!dataLoaded && !RECIPES.length) { app.innerHTML = loadingHTML(); return; }
    if (route.view === 'credits') {
      app.innerHTML = renderCredits();
    } else if (route.view === 'recipe') {
      var r = findRecipe(route.id);
      if (!r) { location.hash = '#/'; return; }
      app.innerHTML = renderRecipe(r);
    } else {
      app.innerHTML = renderHome();
    }
    window.scrollTo(0, 0);
    bind();
  }

  /* ---------- ربط الأحداث ---------- */
  function wirePhotos() {
    document.querySelectorAll('img.photo').forEach(function (img) {
      var fail = function () {
        img.hidden = true;
        var hero = img.closest('.recipe-hero');
        if (hero) hero.classList.add('no-photo');
      };
      img.addEventListener('error', fail);
      if (img.complete && img.naturalWidth === 0) fail();
    });
  }

  function wireCards() {
    document.querySelectorAll('[data-save]').forEach(function (btn) {
      if (btn.dataset.wired) return;
      btn.dataset.wired = '1';
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        toggleSave(btn.getAttribute('data-save'));
      });
    });
  }

  function wireChips() {
    document.querySelectorAll('[data-cuisine]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.cuisine = btn.getAttribute('data-cuisine');
        state.onlySaved = false;
        rerenderGrid();
      });
    });
    document.querySelectorAll('[data-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.cat = btn.getAttribute('data-cat');
        state.onlySaved = false;
        rerenderGrid();
      });
    });
  }

  function wirePdf() {
    var btn = document.getElementById('pdf-btn');
    if (!btn) return;
    // على السيرفر: نتأكد إن الملف موجود قبل ما نعرض الزرار.
    // من ملف محلي مفيش طريقة نتحقق، فبنعرضه ولو الملف مش موجود مش بيتفتحش.
    if (!/^https?:/i.test(location.protocol) || typeof window.fetch !== 'function') {
      btn.hidden = false;
      return;
    }
    window.fetch(btn.getAttribute('href'), { method: 'HEAD' })
      .then(function (res) { if (res.ok) btn.hidden = false; })
      .catch(function () {});
  }

  function wireReset() {
    var b = document.getElementById('reset-btn');
    if (b) b.addEventListener('click', function () {
      state.q = ''; state.cuisine = ''; state.cat = ''; state.onlySaved = false;
      render();
    });
  }

  function bind() {
    var q = document.getElementById('q');
    if (q) {
      var t;
      q.addEventListener('input', function () {
        state.q = q.value;
        var c = document.getElementById('clear-q');
        if (c) { if (q.value) c.removeAttribute('hidden'); else c.setAttribute('hidden', ''); }
        clearTimeout(t);
        t = setTimeout(function () { rerenderGrid(true); }, 120);
      });
      q.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { q.value = ''; state.q = ''; rerenderGrid(true); }
      });
    }

    var clearQ = document.getElementById('clear-q');
    if (clearQ) clearQ.addEventListener('click', function () {
      var inp = document.getElementById('q');
      inp.value = ''; state.q = ''; clearQ.setAttribute('hidden', ''); rerenderGrid(true); inp.focus();
    });

    var goQ = document.getElementById('go-q');
    if (goQ) goQ.addEventListener('click', function () {
      var inp = document.getElementById('q');
      if (inp) inp.blur();
      rerenderGrid(true);
    });

    wireChips();
    wireCards();
    wirePhotos();
    wirePdf();
    wireReset();

    var topBtn = document.getElementById('saved-top');
    if (topBtn && !topBtn.dataset.wired) {
      topBtn.dataset.wired = '1';
      topBtn.addEventListener('click', function () {
        if (parseHash().view !== 'home') { state.onlySaved = true; location.hash = '#/'; }
        else {
          state.onlySaved = !state.onlySaved;
          if (state.onlySaved) { state.cuisine = ''; state.cat = ''; }
          rerenderGrid();
        }
        if (state.onlySaved && saved.length === 0) toast('لسه مفيش وصفات محفوظة');
      });
    }

    var shareBtn = document.getElementById('share-btn');
    if (shareBtn) shareBtn.addEventListener('click', function () {
      var url = location.href;
      var r = findRecipe(parseHash().id);
      if (navigator.share) {
        navigator.share({ title: r ? r.name : 'وصفات بيتي', url: url }).catch(function () {});
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { toast('اتنسخ الرابط'); }, function () { toast('الرابط: ' + url); });
      } else {
        toast('الرابط: ' + url);
      }
    });

    var printBtn = document.getElementById('print-btn');
    if (printBtn) printBtn.addEventListener('click', function () { window.print(); });

    var logo = document.getElementById('logo');
    if (logo && !logo.dataset.wired) {
      logo.dataset.wired = '1';
      logo.addEventListener('click', function (e) {
        if (parseHash().view !== 'home') return;
        e.preventDefault();
        state.q = ''; state.cuisine = ''; state.cat = ''; state.onlySaved = false;
        render();
      });
    }
  }

  /* ---------- التشغيل ---------- */
  function boot() {
    app = document.getElementById('app');

    var inline = sanitize(window.RECIPES_DATA || []);
    if (inline.length) {
      RECIPES = inline;
      dataSource = 'inline';
      dataLoaded = true;
      document.body.setAttribute('data-source', 'inline');
    }

    var badge = document.getElementById('saved-count');
    if (badge && saved.length) { badge.textContent = ar(saved.length); badge.removeAttribute('hidden'); }

    window.addEventListener('hashchange', render);
    render();
    if (!inline.length) loadExternal();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
