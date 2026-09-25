/* =====================================================================
   SANGEET ADHIKARI — 3D PORTFOLIO · script.js
   ---------------------------------------------------------------------
   Dependency-free. Works from a web host or straight from the folder.
     1. Helpers & environment
     2. Navigation
     3. Scroll choreography (live sections, reveals, headings)
     4. Hero — stat values decode like cleaned data
     5. About — Excel demo (cleaning beam + 3D flip)
     6. Functions — formulas type themselves
     7. Before & After — orbit carousel + project viewer
     8. Pricing — tag cascade order
     9. Contact form + mailto links
    10. WebGL data-cell scene (the 3D motion graphic in the background)
===================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------
     1. HELPERS & ENVIRONMENT
  ------------------------------------------------------------------ */
  var doc = document, root = doc.documentElement, body = doc.body;
  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function media(q) { return window.matchMedia ? window.matchMedia(q) : { matches: false }; }

  var REDUCED = media('(prefers-reduced-motion: reduce)').matches;
  var COARSE = media('(hover: none), (pointer: coarse)').matches;
  var HAS_IO = 'IntersectionObserver' in window;
  var raf = window.requestAnimationFrame || function (f) { return setTimeout(function () { f(Date.now()); }, 16); };
  var scene = null;   // set in section 10

  // run fn once, the first time el scrolls into view
  function whenVisible(el, fn, margin) {
    if (!el) return;
    if (!HAS_IO) { fn(); return; }
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { io.disconnect(); fn(); }
    }, { rootMargin: margin || '0px 0px -12% 0px' });
    io.observe(el);
  }

  /* ------------------------------------------------------------------
     2. NAVIGATION
  ------------------------------------------------------------------ */
  (function nav() {
    var bar = $('#nav'), burger = $('#navBurger'), links = $('#navLinks');
    if (!bar || !burger || !links) return;

    function setOpen(open) {
      burger.classList.toggle('open', open);
      links.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    burger.addEventListener('click', function (e) {
      e.stopPropagation();
      setOpen(!links.classList.contains('open'));
    });
    links.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    doc.addEventListener('click', function (e) {
      if (links.classList.contains('open') && !links.contains(e.target) && !burger.contains(e.target)) setOpen(false);
    });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 1000) setOpen(false); }, { passive: true });

    // deeper nav shadow once the page is scrolled + reading-progress fallback
    var bar2 = $('.scroll-progress');
    var needBar = !(window.CSS && CSS.supports && CSS.supports('animation-timeline: scroll()'));
    var maxScroll = 1, scrolled = null, ticking = false;
    function measure() { maxScroll = Math.max(1, root.scrollHeight - window.innerHeight); }
    function update() {
      ticking = false;
      var y = window.pageYOffset;
      var s = y > 40;
      if (s !== scrolled) { scrolled = s; bar.classList.toggle('scrolled', s); }
      if (needBar && bar2) bar2.style.setProperty('--p', Math.min(1, y / maxScroll).toFixed(4));
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; raf(update); } }, { passive: true });
    window.addEventListener('resize', function () { measure(); update(); }, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(measure).observe(body);
    measure(); update();

    // active link = the section crossing the middle of the screen
    if (HAS_IO) {
      var map = {}, current = null;
      $$('a', links).forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          if (current) current.classList.remove('active');
          current = map[en.target.id] || null;
          if (current) current.classList.add('active');
        });
      }, { rootMargin: '-45% 0px -54% 0px' });
      $$('main section[id]').forEach(function (s) { io.observe(s); });
    }
  })();

  /* ------------------------------------------------------------------
     3. SCROLL CHOREOGRAPHY
  ------------------------------------------------------------------ */
  // 3a. looping CSS animations only run inside on-screen sections
  (function liveSections() {
    var secs = $$('main section');
    var hero = $('#home');
    if (hero) hero.classList.add('live');
    if (!HAS_IO) { secs.forEach(function (s) { s.classList.add('live'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle('live', en.isIntersecting); });
    }, { rootMargin: '12% 0px 12% 0px' });
    secs.forEach(function (s) { io.observe(s); });
  })();

  // 3b. split section titles into words for the 3D flip-up
  $$('.stitle').forEach(function (h) {
    var frag = doc.createDocumentFragment(), k = 0;
    Array.prototype.slice.call(h.childNodes).forEach(function (node) {
      var isC = node.nodeType === 1 && node.classList.contains('c');
      (node.textContent || '').split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(doc.createTextNode(' ')); return; }
        var w = doc.createElement('span');
        w.className = isC ? 'w c' : 'w';
        w.style.setProperty('--w', k++);
        w.textContent = part;
        frag.appendChild(w);
      });
    });
    h.textContent = '';
    h.appendChild(frag);
  });

  // 3c. one-shot reveals — elements that enter together cascade in order
  var revealHooks = [];
  function onReveal(el, fn) { revealHooks.push([el, fn]); }
  function fireHooks(el, delay) {
    for (var i = 0; i < revealHooks.length; i++) if (revealHooks[i][0] === el) revealHooks[i][1](delay);
  }
  function reveal(el, delay) {
    if (el.classList.contains('sec-head')) { el.classList.add('in'); return; }
    el.style.transitionDelay = delay + 'ms';
    el.classList.add('in');
    fireHooks(el, delay);
    // hand the element back to its normal hover transitions once it has landed
    setTimeout(function () {
      el.classList.remove('rv');
      el.style.transitionDelay = '';
    }, delay + 1300);
  }
  (function reveals() {
    var items = $$('.sec-head, .rv');
    if (!HAS_IO || REDUCED) {
      items.forEach(function (el) { reveal(el, 0); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      var batch = entries.filter(function (en) { return en.isIntersecting; }).map(function (en) { return en.target; });
      batch.sort(function (a, b) {
        return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
      });
      var step = 0;
      batch.forEach(function (el) {
        io.unobserve(el);
        reveal(el, el.classList.contains('sec-head') ? 0 : Math.min(step++, 7) * 95);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach(function (el) { io.observe(el); });
  })();

  /* ------------------------------------------------------------------
     4. HERO — stat values "decode" from scrambled data to clean values
  ------------------------------------------------------------------ */
  (function statDecode() {
    if (REDUCED) return;
    var GLYPHS = '#%&$<>/=+?!0123456789ABCDEF';
    $$('[data-scramble]').forEach(function (el, i) {
      var finalText = el.textContent;
      setTimeout(function () {
        el.style.display = 'inline-block';
        el.style.minWidth = el.offsetWidth + 'px';
        var start = null, dur = 900 + finalText.length * 120;
        raf(function step(t) {
          if (start === null) start = t;
          var p = Math.min(1, (t - start) / dur);
          var settled = Math.floor(p * p * finalText.length);
          var out = finalText.slice(0, settled);
          for (var k = settled; k < finalText.length; k++) out += GLYPHS.charAt((Math.random() * GLYPHS.length) | 0);
          el.textContent = out;
          if (p < 1) raf(step);
          else { el.textContent = finalText; el.style.minWidth = ''; el.style.display = ''; }
        });
      }, 1250 + i * 110);
    });
  })();

  /* ------------------------------------------------------------------
     5. ABOUT — Excel demo: tabs flip the sheet in 3D; on first view a
        cleaning beam sweeps the raw data and it flips to the clean one
  ------------------------------------------------------------------ */
  (function excelDemo() {
    var demo = $('#xlDemo');
    if (!demo) return;
    var flip = $('#xlFlip'), stage = $('.xl-stage', demo);
    var tabRaw = $('#xlTabRaw'), tabClean = $('#xlTabClean');
    var faceRaw = $('#xlBodyRaw'), faceClean = $('#xlBodyClean');
    var auto = true, timer = 0;

    function show(clean, byUser) {
      if (byUser) { auto = false; clearTimeout(timer); stage.classList.remove('scanning'); }
      flip.classList.toggle('flipped', clean);
      tabRaw.classList.toggle('active', !clean);
      tabClean.classList.toggle('active', clean);
      tabRaw.setAttribute('aria-selected', String(!clean));
      tabClean.setAttribute('aria-selected', String(clean));
      faceRaw.setAttribute('aria-hidden', String(clean));
      faceClean.setAttribute('aria-hidden', String(!clean));
    }
    tabRaw.addEventListener('click', function () { show(false, true); });
    tabClean.addEventListener('click', function () { show(true, true); });

    if (REDUCED) return;
    whenVisible(demo, function () {
      timer = setTimeout(function () {
        if (!auto) return;
        stage.classList.add('scanning');
        timer = setTimeout(function () {
          stage.classList.remove('scanning');
          if (auto) show(true, false);
        }, 1550);
      }, 1100);
    }, '0px 0px -25% 0px');
  })();

  /* ------------------------------------------------------------------
     6. FUNCTIONS — each formula types itself like the Excel formula
        bar, then its result unfolds in 3D
  ------------------------------------------------------------------ */
  (function formulaTyping() {
    if (REDUCED) return;
    $$('.fn-card').forEach(function (card) {
      var code = $('.fn-code', card);
      if (!code) return;
      var parts = [], total = 0;
      var walker = doc.createTreeWalker(code, NodeFilter.SHOW_TEXT, null, false);
      while (walker.nextNode()) {
        parts.push({ node: walker.currentNode, text: walker.currentNode.data });
        total += walker.currentNode.data.length;
      }
      if (!total) return;
      parts.forEach(function (p) { p.node.data = ''; });
      card.classList.add('pre');

      onReveal(card, function (delay) {
        setTimeout(function () {
          code.classList.add('typing');
          var start = null, perChar = 42;
          raf(function step(t) {
            if (start === null) start = t;
            var shown = Math.min(total, Math.floor((t - start) / perChar));
            var left = shown;
            for (var i = 0; i < parts.length; i++) {
              var s = parts[i].text.slice(0, Math.max(0, Math.min(left, parts[i].text.length)));
              if (parts[i].node.data !== s) parts[i].node.data = s;
              left -= parts[i].text.length;
            }
            if (shown < total) { raf(step); return; }
            card.classList.remove('pre');
            setTimeout(function () { code.classList.remove('typing'); }, 1600);
          });
        }, delay + 520);
      });
    });
  })();

  /* ------------------------------------------------------------------
     7. BEFORE & AFTER — orbit carousel (CSS) + project viewer
  ------------------------------------------------------------------ */
  var PROJECTS = {
    p1: {
      fname: 'Inventory_Stock_Data.xlsx',
      file: 'assets/files/Inventory_Stock_Data.xlsx',
      rawCount: '1,036', cleanCount: '1,036',
      rawCols: ['Raw Line (as received)'],
      rawRows: [
        ['P001__Logitech Mouse__Accessories__Ingram|46027##150##450'],
        ['P002_Dell Keyboard_Accessories_Redington||46037##120##550'],
        ['P003___HP Printer 2336___Printers___HP Direct||46063##25##4200'],
        ['P004__Samsung SSD 1TB__Storage__Ingram|46086#80#3800'],
        ['P005__WD HDD 2TB__Storage__Redington|46101#60#3200'],
        ['P006_Asus Monitor 24"_Monitors_Asus Direct|||46113#18#8200']
      ],
      cleanCols: ['Product ID', 'Product Name', 'Category', 'Supplier', 'Purchase Date', 'Stock Qty', 'Cost Price'],
      cleanRows: [
        ['P001', 'Logitech Mouse', 'Accessories', 'Ingram', '05-Jan-2026', '150', '₹450'],
        ['P002', 'Dell Keyboard', 'Accessories', 'Redington', '15-Jan-2026', '120', '₹550'],
        ['P003', 'HP Printer 2336', 'Printers', 'HP Direct', '10-Feb-2026', '25', '₹4200'],
        ['P004', 'Samsung SSD 1TB', 'Storage', 'Ingram', '05-Mar-2026', '80', '₹3800'],
        ['P005', 'WD HDD 2TB', 'Storage', 'Redington', '20-Mar-2026', '60', '₹3200'],
        ['P006', 'Asus Monitor 24"', 'Monitors', 'Asus Direct', '01-Apr-2026', '18', '₹8200']
      ],
      rawNote: '⚠ 1,036 rows · inconsistent delimiters (__, |, ##, #) · every field merged into one column · no headers',
      cleanNote: '✓ 1,036 rows · split into 7 proper columns · dates parsed · ready to filter and analyze'
    },
    p2: {
      fname: 'Customer_Ledger_Records.xlsx',
      file: 'assets/files/Customer_Ledger_Records.xlsx',
      rawCount: '14,038', cleanCount: '14,038',
      rawCols: ['Raw Line (as received)'],
      rawRows: [
        ['500112345 AARAV INDUSTRIES - PRIVATE LIMITED  Internal ₹2,45,890.50 CR'],
        ['500223456 MEHTA AGRO FOODS - PROPRIETOR  Internal ₹0.00 CR'],
        ['500334567 SHIVNERI INFRA DEVELOPERS - PARTNERSHIP  Internal ₹18,75,600.00 CR'],
        ['500445678 KRISHNA ALLOYS - PROPRIETOR  Internal ₹6,540.75 DR'],
        ['500556789 VARDHAN EXPORT HOUSE - PRIVATE LIMITED  Internal ₹9,87,000.00 CR'],
        ['500667890 NEXA RETAIL SOLUTIONS - LLP  Internal ₹3,450.00 CR']
      ],
      cleanCols: ['Customer ID', 'Company Name', 'Status', 'Amount'],
      cleanRows: [
        ['500112345', 'Aarav Industries', 'Private Limited', '₹2,45,890.50'],
        ['500223456', 'Mehta Agro Foods', 'Proprietor', '₹0.00'],
        ['500334567', 'Shivneri Infra Developers', 'Partnership', '₹18,75,600.00'],
        ['500445678', 'Krishna Alloys', 'Proprietor', '₹6,540.75'],
        ['500556789', 'Vardhan Export House', 'Private Limited', '₹9,87,000.00'],
        ['500667890', 'Nexa Retail Solutions', 'LLP', '₹3,450.00']
      ],
      rawNote: '⚠ 14,038 rows · one long unstructured text line per customer · name, status and amount all mixed together',
      cleanNote: '✓ 14,038 rows · split into 4 clean columns · amounts formatted · ready for CRM / accounting import'
    },
    p3: {
      fname: 'Employee_Attendance.xlsx',
      file: 'assets/files/Employee_Attendance.xlsx',
      rawCount: '1,050', cleanCount: '1,050',
      rawCols: ['Raw Line (as received)'],
      rawRows: [
        ['E001 | 1-12-25 | mr | rahul | sharma | sales | sales executive | 9:05 | 18:10'],
        ['E002 | 1-12-25 | ms | anita | verma | hr | HR manager | 8:55 | 17:45'],
        ['E003 | 1-12-25 | mr | rohit | gupta | IT | data analyst | 9:00 | 11:00'],
        ['E004 | 1-12-25 | mr | sumit | kumar | finance | accountant | 9:10 | 18:00'],
        ['E005 | 1-12-25 | ms | pooja | sharma | sales | sales coordinator | 9:15 | 18:00'],
        ['E006 | 1-12-25 | mr | ankit | verma | IT | software tester | 9:00 | 17:55']
      ],
      cleanCols: ['Emp ID', 'Date', 'Name', 'Department', 'Designation', 'In Time', 'Out Time'],
      cleanRows: [
        ['E001', '1-12-25', 'Mr Rahul Sharma', 'Sales', 'Sales Executive', '9:05', '18:10'],
        ['E002', '1-12-25', 'Ms Anita Verma', 'Hr', 'Hr Manager', '8:55', '17:45'],
        ['E003', '1-12-25', 'Mr Rohit Gupta', 'It', 'Data Analyst', '9:00', '11:00'],
        ['E004', '1-12-25', 'Mr Sumit Kumar', 'Finance', 'Accountant', '9:10', '18:00'],
        ['E005', '1-12-25', 'Ms Pooja Sharma', 'Sales', 'Sales Coordinator', '9:15', '18:00'],
        ['E006', '1-12-25', 'Mr Ankit Verma', 'It', 'Software Tester', '9:00', '17:55']
      ],
      rawNote: '⚠ 1,050 rows · pipe-delimited text dump · title/name/department all lower-case and unstructured',
      cleanNote: '✓ 1,050 rows · name + title merged into one field · department & designation properly capitalized'
    },
    p4: {
      fname: 'Sales_Transactions.xlsx',
      file: 'assets/files/Sales_Transactions.xlsx',
      rawCount: '110', cleanCount: '100',
      rawCols: ['Txn ID', 'Date', 'First Name', 'Last Name', 'Product, Categories', 'Qty', 'Price/Unit', 'Total', 'Rating', 'City', 'Payment', 'Status'],
      rawRows: [
        ['TXN-1001', '29-Sep-2024', 'Margaret', 'Robinson', 'Laptop, Electronics', '1', '31753', '31753', '3', 'Amberberg', 'UPI', '#VALUE!'],
        ['TXN-1002', '21-Nov-2024', 'Ann', 'Kramer', 'Laptop, Electronics', '4', '32859', '131436', '5', 'North Cory', 'UPI', '#VALUE!'],
        ['TXN-1003', '18-Oct-2024', 'Alexander', 'Young', 'Headphones, Electronics', '4', '43765', '175060', '2', 'Carolborough', 'Debit Card', '#VALUE!'],
        ['TXN-1004', '08-Jul-2024', 'Aaron', 'Frank', 'Smartwatch, Electronics', '2', '29571', '59142', '2', 'West Sophia', 'Credit Card', '#VALUE!'],
        ['— blank row —', '', '', '', '', '', '', '', '', '', '', ''],
        ['TXN-1005', '06-Aug-2024', 'Brian', 'Grant', 'Headphones, Accessories', '2', '19048', '38096', '3', 'Parkborough', 'UPI', '#VALUE!']
      ],
      cleanCols: ['Txn ID', 'Date', 'Full Name', 'Product', 'Category', 'Qty', 'Price/Unit', 'Total', 'Rating', 'City', 'Payment'],
      cleanRows: [
        ['TXN-1001', '29-Sep-2024', 'Margaret Robinson', 'Laptop', 'Electronics', '1', '31753', '31753', '3', 'Amberberg', 'UPI'],
        ['TXN-1002', '21-Nov-2024', 'Ann Kramer', 'Laptop', 'Electronics', '4', '32859', '131436', '5', 'North Cory', 'UPI'],
        ['TXN-1003', '18-Oct-2024', 'Alexander Young', 'Headphones', 'Electronics', '4', '43765', '175060', '2', 'Carolborough', 'Debit Card'],
        ['TXN-1004', '08-Jul-2024', 'Aaron Frank', 'Smartwatch', 'Electronics', '2', '29571', '59142', '2', 'West Sophia', 'Credit Card'],
        ['TXN-1005', '06-Aug-2024', 'Brian Grant', 'Headphones', 'Accessories', '2', '19048', '38096', '3', 'Parkborough', 'UPI'],
        ['TXN-1006', '13-May-2024', 'Mary Briggs', 'Smartwatch', 'Electronics', '3', '10863', '32589', '1', 'Weaverberg', 'UPI']
      ],
      rawNote: '⚠ 110 rows · #VALUE! errors in Status column · First/Last Name split · Product & Category merged · blank rows',
      cleanNote: '✓ 100 rows · broken Status column removed · names merged · product/category split · blank rows removed'
    }
  };

  (function projects() {
    var overlay = $('#pmOverlay');
    if (!overlay) return;
    var box = $('.pm-box', overlay), pmBody = $('#pmBody'), note = $('#pmNote');
    var tabRaw = $('#pmTabRaw'), tabClean = $('#pmTabClean'), dl = $('#pmDownload'), closeBtn = $('#pmClose');
    var current = null, tab = 'raw', lastFocus = null, turn = false, hideTimer = 0;

    function esc(v) {
      return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function table(cols, rows) {
      var h = '<table class="pm-table"><thead><tr><th>#</th>';
      for (var c = 0; c < cols.length; c++) h += '<th>' + esc(cols[c]) + '</th>';
      h += '</tr></thead><tbody>';
      for (var r = 0; r < rows.length; r++) {
        h += '<tr><td class="rn" data-label="Row">' + (r + 1) + '</td>';
        for (var k = 0; k < rows[r].length; k++) h += '<td data-label="' + esc(cols[k] || '') + '">' + esc(rows[r][k]) + '</td>';
        h += '</tr>';
      }
      return h + '</tbody></table>';
    }
    function render(animate) {
      var p = PROJECTS[current], raw = tab === 'raw';
      tabRaw.classList.toggle('active', raw);
      tabClean.classList.toggle('active', !raw);
      tabRaw.setAttribute('aria-selected', String(raw));
      tabClean.setAttribute('aria-selected', String(!raw));
      pmBody.innerHTML = table(raw ? p.rawCols : p.cleanCols, raw ? p.rawRows : p.cleanRows);
      pmBody.scrollTop = 0;
      note.textContent = raw ? p.rawNote : p.cleanNote;
      if (animate && !REDUCED) {           // alternate class names so the page-turn replays
        turn = !turn;
        pmBody.classList.remove('turn-a', 'turn-b');
        pmBody.classList.add(turn ? 'turn-a' : 'turn-b');
      }
    }
    function open(key) {
      if (!PROJECTS[key]) return;
      current = key; tab = 'raw';
      var p = PROJECTS[key];
      $('#pmFname').textContent = p.fname;
      $('#pmBadgeRaw').textContent = p.rawCount;
      $('#pmBadgeClean').textContent = p.cleanCount;
      dl.setAttribute('href', p.file);
      dl.setAttribute('download', p.fname);
      render(false);
      clearTimeout(hideTimer);
      lastFocus = doc.activeElement;
      overlay.hidden = false;
      overlay.classList.remove('closing');
      overlay.classList.add('open');
      var gap = window.innerWidth - root.clientWidth;
      if (gap > 0) body.style.paddingRight = gap + 'px';
      body.classList.add('modal-open');
      if (scene) scene.pause();
      raf(function () { closeBtn.focus({ preventScroll: true }); });
    }
    function close() {
      if (overlay.hidden || overlay.classList.contains('closing')) return;
      overlay.classList.remove('open');
      overlay.classList.add('closing');
      hideTimer = setTimeout(function () {
        overlay.hidden = true;
        overlay.classList.remove('closing');
      }, REDUCED ? 0 : 320);
      body.classList.remove('modal-open');
      body.style.paddingRight = '';
      if (scene) scene.resume();
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }

    $$('.dock-card[data-project]').forEach(function (card) {
      card.addEventListener('click', function () { open(card.getAttribute('data-project')); });
    });
    tabRaw.addEventListener('click', function () { if (tab !== 'raw') { tab = 'raw'; render(true); } });
    tabClean.addEventListener('click', function () { if (tab !== 'clean') { tab = 'clean'; render(true); } });
    closeBtn.addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    doc.addEventListener('keydown', function (e) {
      if (overlay.hidden) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'Tab') {                      // keep keyboard focus inside the viewer
        var f = $$('a[href], button, [tabindex="0"]', box);
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    // touch: hold the orbit still while a finger is on it, so taps land
    var stage = $('#orbitStage'), holdTimer = 0;
    if (stage) {
      stage.addEventListener('touchstart', function () { clearTimeout(holdTimer); stage.classList.add('hold'); }, { passive: true });
      stage.addEventListener('touchend', function () {
        holdTimer = setTimeout(function () { stage.classList.remove('hold'); }, 2200);
      }, { passive: true });
    }
    var drum = $('.drum-stage'), drumTimer = 0;
    if (drum) {
      drum.addEventListener('touchstart', function () { clearTimeout(drumTimer); drum.classList.add('hold'); }, { passive: true });
      drum.addEventListener('touchend', function () {
        drumTimer = setTimeout(function () { drum.classList.remove('hold'); }, 2200);
      }, { passive: true });
    }
  })();

  /* ------------------------------------------------------------------
     8. PRICING — order for the "I also know" tag cascade
  ------------------------------------------------------------------ */
  $$('.also-can-list').forEach(function (list) {
    $$('.also-tag', list).forEach(function (t, i) { t.style.setProperty('--t', i); });
  });

  /* ------------------------------------------------------------------
     9. CONTACT FORM (opens the visitor's email app) + mailto links
  ------------------------------------------------------------------ */
  (function contact() {
    var form = $('#contactForm');
    if (!form) return;
    var ok = $('#formSuccess'), err = $('#formError');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#cf_name').value.trim();
      var email = $('#cf_email').value.trim();
      var pkg = $('#cf_package').value;
      var service = $('#cf_service').value.trim();
      var message = $('#cf_message').value.trim();
      ok.hidden = true;
      err.hidden = true;
      if (!name || !message) { err.hidden = false; return; }

      var subject = pkg === 'Custom Package'
        ? 'Custom Package - Excel Data Cleaning'
        : pkg === '$15 Basic Clean Package'
          ? '$15 Package - Excel Data Cleaning'
          : 'New Inquiry - Excel Data Cleaning';
      var text =
        'Hi Sangeet,' +
        '\n\nI am contacting you from your portfolio.' +
        '\n\n--- CLIENT DETAILS ---' +
        '\nName    : ' + name +
        '\nEmail   : ' + (email || 'Not provided') +
        '\nPackage : ' + (pkg || 'Not selected') +
        '\nService : ' + (service || 'Not specified') +
        '\n\n--- MESSAGE ---\n' + message +
        '\n\n---\nSent from portfolio contact form.';

      window.location.href = 'mailto:sangeetadhikari178@gmail.com' +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(text);
      setTimeout(function () { ok.hidden = false; }, 500);
    });

    // open mail links directly (some in-app browsers ignore plain mailto clicks)
    $$('a[href^="mailto:"]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); window.location.href = a.href; });
    });
  })();

  /* ==================================================================
     10. WEBGL DATA-CELL SCENE
     ------------------------------------------------------------------
     Thousands of spreadsheet "cells" are drawn with ONE instanced draw
     call. Every formation is uploaded to the GPU once; each frame the
     CPU only sends a few uniforms (time, camera, blend factor) and the
     vertex shader moves every cell. The scroll position chooses which
     two formations are blended, so the whole page plays like a motion
     graphic: messy data -> clean sheet -> bar-chart city -> ...
  ================================================================== */
  scene = (function createScene() {
    var canvas = $('#gl');
    if (!canvas) return null;

    var FORCE = /[?&]gl=force/.test(location.search);
    var DPR = window.devicePixelRatio || 1;
    var SMALL = Math.min(window.innerWidth, screen.width || 9999) < 760;
    var CORES = navigator.hardwareConcurrency || 4;
    var attrs = {
      alpha: false, antialias: !COARSE && DPR < 1.5, depth: true, stencil: false,
      preserveDrawingBuffer: false, powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: !FORCE      // never fall back to slow software rendering
    };
    var gl = null;
    try { gl = canvas.getContext('webgl', attrs) || canvas.getContext('experimental-webgl', attrs); } catch (e) { gl = null; }
    var inst = gl && gl.getExtension('ANGLE_instanced_arrays');
    if (!gl || !inst) { root.classList.add('no-gl'); return null; }

    /* ---------------- quality budget ---------------- */
    var N = SMALL ? 1100 : (CORES <= 4 ? 1800 : 2600);   // cells
    var DUST = SMALL ? 450 : 1300;                         // glowing dust points
    var SPRITES = SMALL ? 0 : 34;                          // floating error / formula chips
    var baseDpr = Math.min(DPR, COARSE ? 1.25 : 1.5);
    var level = 0;                                         // adaptive degrade level 0..3
    var DPR_STEPS = [1, 0.8, 0.8, 0.62];
    var drawN = N, drawDust = DUST, cap30 = false;
    var lastInput = performance.now();                     // idle power saver: 30 fps after 10 s without scrolling
    function poke() { lastInput = performance.now(); }
    ['scroll', 'wheel', 'touchstart', 'keydown'].forEach(function (ev) { window.addEventListener(ev, poke, { passive: true }); });

    /* ---------------- tiny math ---------------- */
    function perspective(o, fovy, aspect, near, far) {
      var f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
      o[0] = f / aspect; o[1] = 0; o[2] = 0; o[3] = 0;
      o[4] = 0; o[5] = f; o[6] = 0; o[7] = 0;
      o[8] = 0; o[9] = 0; o[10] = (far + near) * nf; o[11] = -1;
      o[12] = 0; o[13] = 0; o[14] = 2 * far * near * nf; o[15] = 0;
    }
    function lookAt(o, e, c) {
      var zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2];
      var l = 1 / Math.hypot(zx, zy, zz); zx *= l; zy *= l; zz *= l;
      var xx = zz, xy = 0, xz = -zx;                        // cross((0,1,0), z)
      l = 1 / (Math.hypot(xx, xy, xz) || 1); xx *= l; xz *= l;
      var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0;
      o[4] = xy; o[5] = yy; o[6] = zy; o[7] = 0;
      o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
      o[12] = -(xx * e[0] + xy * e[1] + xz * e[2]);
      o[13] = -(yx * e[0] + yy * e[1] + yz * e[2]);
      o[14] = -(zx * e[0] + zy * e[1] + zz * e[2]);
      o[15] = 1;
    }
    function mul(o, a, b) {
      for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) {
        o[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3];
      }
    }
    function mulberry(a) {
      return function () {
        a |= 0; a = a + 0x6D2B79F5 | 0;
        var t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }
    var rnd = mulberry(20250925);
    function gauss() { return Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.2831853 * rnd()); }
    function lerp3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    function scale3(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }

    /* ---------------- palette (site colours) ---------------- */
    var C = {
      cyan: [0.05, 0.95, 1.0], cyan2: [0.0, 0.62, 0.82], teal: [0.0, 0.44, 0.6],
      violet: [0.48, 0.38, 1.0], gold: [1.0, 0.72, 0.0], green: [0.0, 0.85, 0.49],
      red: [1.0, 0.3, 0.43], ice: [0.8, 0.96, 1.0]
    };
    function errColor() {
      var r = rnd();
      return r < 0.28 ? C.red : r < 0.5 ? C.gold : r < 0.72 ? C.violet : r < 0.88 ? C.cyan : C.cyan2;
    }

    /* ==================================================================
       FORMATIONS — each returns N slots [x, y, z, scale, colour, chaos]
       mode: 0 upright · 1 lying flat · 2 facing out of a sphere
             3 stretched along the radius of a cylinder
       anim: [spin around Y, spin around X, wave height, swirl]
    ================================================================== */
    var portrait = (window.innerWidth / Math.max(1, window.innerHeight)) < 0.9;

    function gridDims(n, ratio) { var c = Math.max(1, Math.round(Math.sqrt(n * ratio))); return [c, Math.ceil(n / c)]; }

    var FORMS = [
      { name: 'nebula', mode: 0, anim: [0.07, 0, 0, 1], gen: function (i) {
        if (rnd() < 0.08) {                                  // stray outliers
          return [(rnd() - 0.5) * 80, (rnd() - 0.5) * 36, -40 + rnd() * 56, 0.3 + rnd() * 0.5, errColor(), 1];
        }
        var r = 2.5 + 25 * Math.pow(rnd(), 0.75);
        var th = (i % 3) * 2.0944 + r * 0.19 + gauss() * 0.32;
        return [Math.cos(th) * r, gauss() * (2.9 - r * 0.07), Math.sin(th) * r, 0.42 + rnd() * 0.62, errColor(), 1];
      } },
      { name: 'sheet', mode: 0, anim: [0, 0, 0, 0], gen: (function () {
        var d = gridDims(N, portrait ? 0.9 : 1.8), cols = d[0], rows = d[1];
        return function (i) {
          var c = i % cols, r = (i / cols) | 0;
          var col = r === 0 ? C.violet : c === 0 ? C.gold : (rnd() < 0.04 ? C.green : (r % 2 ? C.cyan2 : C.teal));
          return [(c - (cols - 1) / 2) * 1.25, ((rows - 1) / 2 - r) * 0.58 + 1, 0, 0.7, col, 0];
        };
      })() },
      { name: 'skyline', mode: 1, anim: [0.035, 0, 0, 0], gen: (function () {
        var per = 11, gx = Math.max(4, Math.round(Math.sqrt(N / per * 1.3))), gz = Math.max(3, Math.round(N / per / gx));
        var colsArr = [], total = 0, a, b;
        for (a = 0; a < gx; a++) for (b = 0; b < gz; b++) {
          var x = a - (gx - 1) / 2, z = b - (gz - 1) / 2;
          var h = 0.3 + Math.pow(0.5 + 0.5 * Math.sin(x * 0.55 + 1.3) * Math.cos(z * 0.62 - 0.4), 1.6) + rnd() * 0.3;
          h *= 1.3 - Math.min(1, Math.sqrt(x * x + z * z) / (gx * 0.55)) * 0.7;
          colsArr.push({ x: x * 2.05, z: z * 1.3, h: h, n: 0, f: 0 });
          total += h;
        }
        var used = 0;
        colsArr.forEach(function (c) { var v = c.h / total * N; c.n = Math.floor(v); c.f = v - c.n; used += c.n; });
        colsArr.slice().sort(function (p, q) { return q.f - p.f; }).slice(0, N - used).forEach(function (c) { c.n++; });
        var slots = [], maxN = 1;
        colsArr.forEach(function (c) { maxN = Math.max(maxN, c.n); });
        colsArr.forEach(function (c) {
          for (var l = 0; l < c.n; l++) {
            var t = l / maxN;
            var col = t < 0.4 ? lerp3(C.teal, C.cyan, t / 0.4) : t < 0.75 ? lerp3(C.cyan, C.violet, (t - 0.4) / 0.35) : lerp3(C.violet, C.gold, (t - 0.75) / 0.25);
            slots.push([c.x, -9 + l * 0.42, c.z, 1, col, 0]);
          }
        });
        return function (i) { return slots[i]; };
      })() },
      { name: 'wave', mode: 1, anim: [0, 0, 1.25, 0], gen: (function () {
        var d = gridDims(N, 2.2), cols = d[0], rows = d[1];
        return function (i) {
          var c = i % cols, r = (i / cols) | 0;
          var col = rnd() < 0.05 ? C.gold : lerp3(C.cyan, C.violet, r / rows);
          return [(c - (cols - 1) / 2) * 1.9, -4, (r - (rows - 1) / 2) * 1.05, 1, col, 0];
        };
      })() },
      { name: 'split', mode: 0, anim: [0, 0, 0, 0], gen: (function () {
        var nL = Math.floor(N * 0.46), nD = Math.floor(N * 0.05), nR = N - nL - nD;
        var gc = Math.ceil(Math.sqrt(nR * (portrait ? 0.7 : 0.8))), gr = Math.ceil(nR / gc);
        var off = portrait ? [0, 11] : [16, 0];
        return function (i) {
          if (i < nL) {                                        // BEFORE: tumbling chaos
            var r = 9.5 * Math.cbrt(rnd()), th = rnd() * 6.2832, ph = Math.acos(2 * rnd() - 1);
            return [-off[0] + r * Math.sin(ph) * Math.cos(th), off[1] + r * Math.cos(ph) * 0.85, r * Math.sin(ph) * Math.sin(th), 0.38 + rnd() * 0.5, errColor(), 1];
          }
          if (i < nL + nD) {                                   // the dividing line
            var t = (i - nL) / Math.max(1, nD - 1);
            return portrait ? [(t - 0.5) * 24, 0, 0, 0.45, C.ice, 0] : [0, (t - 0.5) * 26, 0, 0.45, C.ice, 0];
          }
          var k = i - nL - nD, c = k % gc, rr = (k / gc) | 0;  // AFTER: tidy table
          var col = rr === 0 ? C.violet : c === 0 ? C.gold : (rr % 2 ? C.cyan : C.green);
          return [off[0] + (c - (gc - 1) / 2) * 0.9, -off[1] + ((gr - 1) / 2 - rr) * 0.42, 0, 0.5, col, 0];
        };
      })() },
      { name: 'helix', mode: 3, anim: [0.16, 0, 0, 0], gen: (function () {
        // DNA of data: two glowing strands joined by rungs of cells
        var H = 56, R = 9, turns = 2.6;
        var K = SMALL ? 26 : 36, M = Math.max(3, Math.floor(N * 0.5 / K)), nRung = K * M, nStrand = N - nRung;
        return function (i) {
          if (i >= nRung) {
            var q = i - nRung, strand = q % 2, t = (q >> 1) / Math.max(1, (nStrand >> 1));
            var a = t * turns * 6.2832 + strand * Math.PI;
            return [Math.cos(a) * R + gauss() * 0.35, (t - 0.5) * H + gauss() * 0.25, Math.sin(a) * R + gauss() * 0.35,
                    0.5 + rnd() * 0.3, strand ? C.violet : C.cyan, 0];
          }
          var k = Math.floor(i / M), j = i % M;
          var tt = (k + 0.5) / K, ang = tt * turns * 6.2832, sj = (j + 0.5) / M;
          return [Math.cos(ang) * R * (1 - 2 * sj), (tt - 0.5) * H, Math.sin(ang) * R * (1 - 2 * sj), 0.42, lerp3(C.gold, C.green, sj), 0];
        };
      })() },
      { name: 'globe', mode: 2, anim: [0.09, 0, 0, 0], gen: (function () {
        var R = Math.sqrt(N * 1.5 / (4 * Math.PI)), golden = Math.PI * (3 - Math.sqrt(5));
        return function (i) {
          var y = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), phi = i * golden;
          var x = Math.cos(phi) * r, z = Math.sin(phi) * r;
          var n = Math.sin(x * 3.4 + 1.3) * Math.sin(y * 4.2 + 0.7) * Math.sin(z * 3.8 + 2.1) +
                  0.5 * Math.sin(x * 6.2 + y * 4.6 + 0.4) * Math.sin(z * 5.4 - 1.1);
          var land = n > 0.1;
          var col = land ? (rnd() < 0.12 ? C.gold : C.green) : scale3(C.cyan2, 0.6);
          return [x * R, y * R, z * R, land ? 1 : 0.82, col, 0];
        };
      })() },
      { name: 'rings', mode: 2, anim: [0.08, 0, 0, 0], gen: (function () {
        function basis(tx, ty) {                               // two unit vectors spanning a tilted ring plane
          var cx = Math.cos(tx), sx = Math.sin(tx), cy = Math.cos(ty), sy = Math.sin(ty);
          return [[cy, 0, -sy], [sy * sx, cx, cy * sx]];
        }
        var rings = [
          { R: 17, b: basis(1.25, 0), c: C.cyan },
          { R: 14.5, b: basis(1.25, 2.094), c: C.violet },
          { R: 12, b: basis(1.25, 4.189), c: C.gold }
        ];
        var core = Math.floor(N * 0.06);
        return function (i) {
          if (i < core) {
            var r = 3.2 * Math.cbrt(rnd()), th = rnd() * 6.2832, ph = Math.acos(2 * rnd() - 1);
            return [r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th), 0.5, rnd() < 0.5 ? C.ice : C.cyan, 0];
          }
          var g = rings[i % 3], u = rnd() * 6.2832, rr = g.R + gauss() * 0.55, h = gauss() * 0.45;
          var e1 = g.b[0], e2 = g.b[1], cu = Math.cos(u) * rr, su = Math.sin(u) * rr;
          var nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
          return [e1[0] * cu + e2[0] * su + nx * h, e1[1] * cu + e2[1] * su + ny * h, e1[2] * cu + e2[2] * su + nz * h, 0.62, g.c, 0];
        };
      })() },
      { name: 'floor', mode: 1, anim: [0, 0, 0.35, 0], gen: (function () {
        var d = gridDims(N, 2.4), cols = d[0], rows = d[1];
        return function (i) {
          var c = i % cols, r = (i / cols) | 0, q = rnd();
          var col = q < 0.05 ? C.cyan : q < 0.08 ? C.violet : scale3(C.teal, 0.8);
          return [(c - (cols - 1) / 2) * 2.2, -7, 12 - r * 1.3, 1, col, 0];
        };
      })() }
    ];

    // section -> formation + camera keyframe (eye, look-at target)
    var SHOTS = {
      'home':         { f: 0, eye: [0, 6, 44],     at: [-10, 1, 0] },
      'about':        { f: 1, eye: [24, 4, 34],    at: [-3, 0, -2] },
      'services':     { f: 2, eye: [-30, 24, 31],  at: [-9, -9, 5] },
      'functions':    { f: 3, eye: [0, 10, 31],    at: [0, -3, -8] },
      'before-after': { f: 4, eye: [0, 2, 44],     at: [0, 0, 0] },
      'process':      { f: 5, eye: [-14, 5, 36],   at: [-4, 1, 0] },
      'why':          { f: 6, eye: [0, 5, 46],     at: [0, 0, 0] },
      'pricing':      { f: 6, eye: [-28, 15, 27],  at: [0, 0, 0] },
      'clients':      { f: 7, eye: [0, 15, 40],    at: [0, 0, 0] },
      'contact':      { f: 8, eye: [0, 11, 33],    at: [0, -4, -26] }
    };
    var secEls = $$('main > section[id]').filter(function (s) { return SHOTS[s.id]; });
    var shots = secEls.map(function (s) { return SHOTS[s.id]; });
    if (!shots.length) return null;

    /* ---------------- shaders ---------------- */
    var CELL_VS = [
      'precision highp float;',
      'attribute vec3 aPos; attribute vec3 aNrm;',
      'attribute vec4 aA; attribute vec4 aCA; attribute vec4 aB; attribute vec4 aCB; attribute vec4 aSeed;',
      'uniform mat4 uVP; uniform float uTime; uniform float uMix; uniform float uSame; uniform float uIntro;',
      'uniform vec4 uAnimA; uniform vec4 uAnimB; uniform vec2 uMode; uniform vec3 uDims; uniform vec3 uEye; uniform float uFogD;',
      'varying vec3 vN; varying vec3 vV; varying vec3 vW; varying vec3 vL; varying vec3 vC; varying float vG; varying float vF;',
      'vec3 rY(vec3 p, float a){ float c=cos(a), s=sin(a); return vec3(c*p.x+s*p.z, p.y, c*p.z-s*p.x); }',
      'vec3 rX(vec3 p, float a){ float c=cos(a), s=sin(a); return vec3(p.x, c*p.y-s*p.z, s*p.y+c*p.z); }',
      'vec3 rAxis(vec3 v, vec3 k, float a){ float c=cos(a), s=sin(a); return v*c + cross(k,v)*s + k*dot(k,v)*(1.0-c); }',
      // formation idle motion: galaxy swirl, slow spin, rolling waves
      'vec3 idle(vec3 p, vec4 an, out vec2 ang){',
      '  float r = length(p.xz);',
      '  ang = vec2(uTime*an.x*(1.0 + an.w*2.5/(1.0 + r*0.12)), uTime*an.y);',
      '  vec3 q = rX(rY(p, ang.x), ang.y);',
      '  q.y += an.z*(sin(q.x*0.32 + uTime*1.1)*cos(q.z*0.27 + uTime*0.8)*0.8 + sin((q.x+q.z)*0.15 + uTime*0.6)*0.5);',
      '  return q;',
      '}',
      // how a cell sits inside its formation
      'vec3 orient(vec3 v, vec3 p, float mode, vec2 ang){',
      '  if (mode < 0.5) return rX(rY(v, ang.x), ang.y);',
      '  if (mode < 1.5) return rX(rY(vec3(v.x, v.z, -v.y), ang.x), ang.y);',
      '  vec3 rt; vec3 u; vec3 f;',
      '  if (mode < 2.5) {',
      '    f = normalize(p + vec3(0.0, 0.0, 1e-4));',
      '    u = abs(f.y) > 0.98 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);',
      '    rt = normalize(cross(u, f)); u = cross(f, rt);',
      '  } else {',
      '    rt = normalize(vec3(p.x, 0.0, p.z) + vec3(1e-4, 0.0, 0.0)); u = vec3(0.0, 1.0, 0.0); f = cross(rt, u);',
      '  }',
      '  return rt*v.x + u*v.y + f*v.z;',
      '}',
      'void main(){',
      '  float S = 0.55;',
      '  float p = clamp((uMix - aSeed.x*S)/(1.0 - S), 0.0, 1.0);',
      '  p = p < 0.5 ? 4.0*p*p*p : 1.0 - pow(-2.0*p + 2.0, 3.0)*0.5;',
      '  float move = 1.0 - uSame;',
      '  float arc = sin(p*3.14159265)*move;',
      '  vec2 angA; vec2 angB;',
      '  vec3 pa = idle(aA.xyz, uAnimA, angA);',
      '  vec3 pb = idle(aB.xyz, uAnimB, angB);',
      '  vec3 dir = aSeed.yzw*2.0 - 1.0;',
      '  vec3 pos = mix(pa, pb, p) + dir*arc*7.0;',
      '  float scl = mix(aA.w, aB.w, p);',
      '  float chaos = mix(aCA.w, aCB.w, p);',
      '  float ip = clamp((uIntro - aSeed.x*0.55)/0.45, 0.0, 1.0);',
      '  ip = 1.0 - pow(1.0 - ip, 3.0);',
      '  pos *= ip; scl *= ip;',
      '  vec3 lp = aPos*uDims;',
      '  float flip = p*3.14159265*move;',               // half-turn while flying: a box looks the same after 180 deg
      '  vec3 lf = rX(lp, flip); vec3 nf = rX(aNrm, flip);',
      '  vec3 l = mix(orient(lf, pa, uMode.x, angA), orient(lf, pb, uMode.y, angB), p);',
      '  vec3 n = mix(orient(nf, pa, uMode.x, angA), orient(nf, pb, uMode.y, angB), p);',
      '  vec3 axis = normalize(dir + vec3(1e-3));',
      '  float tumble = chaos*(uTime*(0.35 + aSeed.y*0.9) + aSeed.z*6.2831853);',
      '  l = rAxis(l, axis, tumble); n = rAxis(n, axis, tumble);',
      '  scl *= smoothstep(5.0, 16.0, length(uEye - pos));',
      '  vec3 world = pos + l*scl;',
      '  vW = world; vN = n; vL = lp; vC = mix(aCA.rgb, aCB.rgb, p); vG = arc;',
      '  vec3 toEye = uEye - world;',
      '  vV = normalize(toEye);',
      '  vF = clamp(1.0 - exp(-dot(toEye, toEye)*uFogD), 0.0, 1.0);',
      '  gl_Position = uVP*vec4(world, 1.0);',
      '}'
    ].join('\n');

    var CELL_FS = [
      'precision mediump float;',
      'varying vec3 vN; varying vec3 vV; varying vec3 vW; varying vec3 vL; varying vec3 vC; varying float vG; varying float vF;',
      'uniform vec3 uFog; uniform vec3 uHalf; uniform vec2 uScan; uniform float uBright;',
      'void main(){',
      '  vec3 n = normalize(vN);',
      '  vec3 v = normalize(vV);',
      '  float dif = max(dot(n, vec3(0.3511, 0.8528, 0.3868)), 0.0);',
      '  float fr = 1.0 - abs(dot(n, v)); fr *= fr;',
      '  vec3 d = uHalf - abs(vL);',
      '  float mn = min(d.x, min(d.y, d.z)); float mx = max(d.x, max(d.y, d.z));',
      '  float e = d.x + d.y + d.z - mn - mx;',                 // distance to the nearest edge of this face
      '  float edge = 1.0 - smoothstep(0.018, 0.075, e);',
      '  vec3 c = vC*(0.08 + 0.24*dif + 0.3*fr) + vC*edge;',
      '  float scan = exp(-pow((vW.y - uScan.x)*0.8, 2.0))*uScan.y;',
      '  c += vec3(0.25, 0.95, 1.0)*scan*(0.35 + edge*0.9);',
      '  c *= uBright*(1.0 + vG*0.8);',
      '  gl_FragColor = vec4(mix(c, uFog, vF), 1.0);',
      '}'
    ].join('\n');

    var DUST_VS = [
      'precision highp float;',
      'attribute vec4 aP; attribute vec4 aQ;',
      'uniform mat4 uVP; uniform float uTime; uniform float uPx;',
      'varying vec3 vC; varying float vA;',
      'void main(){',
      '  vec3 p = aP.xyz;',
      '  p.y = mod(p.y + uTime*(0.25 + aQ.w*0.6) + 30.0, 60.0) - 30.0;',
      '  p.x += sin(uTime*0.21 + aQ.w*6.2831)*1.2;',
      '  p.z += cos(uTime*0.17 + aQ.w*4.0)*1.2;',
      '  vec4 cp = uVP*vec4(p, 1.0);',
      '  gl_Position = cp;',
      '  gl_PointSize = clamp(aP.w*uPx/max(cp.w, 0.1), 1.0, 28.0);',
      '  vC = aQ.rgb;',
      '  vA = clamp(1.0 - cp.w/110.0, 0.0, 1.0)*clamp(cp.w/6.0, 0.0, 1.0);',
      '}'
    ].join('\n');
    var DUST_FS = [
      'precision mediump float;',
      'varying vec3 vC; varying float vA; uniform float uAlpha;',
      'void main(){',
      '  vec2 q = gl_PointCoord - 0.5;',
      '  float a = exp(-dot(q, q)*18.0)*vA*uAlpha;',
      '  gl_FragColor = vec4(vC*a, a);',
      '}'
    ].join('\n');

    var SPR_VS = [
      'precision highp float;',
      'attribute vec2 aCorner; attribute vec4 aS; attribute vec4 aT; attribute vec4 aU;',
      'uniform mat4 uV; uniform mat4 uP; uniform float uTime; uniform float uAlpha;',
      'varying vec2 vUV; varying float vA;',
      'void main(){',
      '  float a = uTime*(0.04 + aU.z*0.05) + aU.y;',
      '  vec3 c = vec3(aS.x*cos(a) - aS.z*sin(a), aS.y + sin(uTime*0.6 + aU.y*3.0)*0.8, aS.x*sin(a) + aS.z*cos(a));',
      '  vec4 vp = uV*vec4(c, 1.0);',
      '  vp.xy += aCorner*vec2(aS.w*aU.x, aS.w);',
      '  gl_Position = uP*vp;',
      '  vUV = vec2(aT.x + (aCorner.x + 0.5)*aT.z, aT.y + (0.5 - aCorner.y)*aT.w);',
      '  float dz = -vp.z;',
      '  vA = uAlpha*clamp((dz - 5.0)/8.0, 0.0, 1.0)*clamp(1.0 - dz/95.0, 0.0, 1.0);',
      '}'
    ].join('\n');
    var SPR_FS = [
      'precision mediump float;',
      'uniform sampler2D uTex; varying vec2 vUV; varying float vA;',
      'void main(){ vec4 t = texture2D(uTex, vUV); gl_FragColor = vec4(t.rgb*vA, t.a*vA); }'
    ].join('\n');

    /* ---------------- GL objects (re-created after a context loss) ---------------- */
    var progCell, progDust, progSpr, bufCube, bufIdx, bufSeed, bufForm = [], bufDust, bufCorner, bufSpr, tex = null;
    var atlas = null, enabled = {}, maxAttr = 8, lost = false;

    function compile(vs, fs, loc0) {
      function sh(type, src) {
        var s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
        return s;
      }
      var p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
      gl.bindAttribLocation(p, 0, loc0);
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
      var info = { p: p, a: {}, u: {} };
      var na = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES), nu = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS), i, x;
      for (i = 0; i < na; i++) { x = gl.getActiveAttrib(p, i); info.a[x.name] = gl.getAttribLocation(p, x.name); }
      for (i = 0; i < nu; i++) { x = gl.getActiveUniform(p, i); info.u[x.name] = gl.getUniformLocation(p, x.name); }
      return info;
    }
    function buffer(data, target) {
      var b = gl.createBuffer();
      gl.bindBuffer(target || gl.ARRAY_BUFFER, b);
      gl.bufferData(target || gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return b;
    }
    // bind a list of attributes, disabling whatever the previous program left enabled
    function attribs(prog, list) {
      var want = {};
      for (var i = 0; i < list.length; i++) {
        var a = list[i], loc = prog.a[a[0]];
        if (loc === undefined || loc < 0) continue;
        want[loc] = 1;
        gl.bindBuffer(gl.ARRAY_BUFFER, a[1]);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, a[2], gl.FLOAT, false, a[3], a[4]);
        inst.vertexAttribDivisorANGLE(loc, a[5]);
      }
      for (var l = 0; l < maxAttr; l++) {
        if (enabled[l] && !want[l]) { gl.disableVertexAttribArray(l); inst.vertexAttribDivisorANGLE(l, 0); }
      }
      enabled = want;
    }

    function cubeGeometry() {
      var faces = [
        [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
        [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
        [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]
      ];
      var v = [], idx = [], corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      faces.forEach(function (f, fi) {
        var n = f[0], u = f[1], w = f[2];
        corners.forEach(function (c) {
          v.push((n[0] + u[0] * c[0] + w[0] * c[1]) * 0.5, (n[1] + u[1] * c[0] + w[1] * c[1]) * 0.5, (n[2] + u[2] * c[0] + w[2] * c[1]) * 0.5, n[0], n[1], n[2]);
        });
        var o = fi * 4;
        idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
      });
      return { v: new Float32Array(v), i: new Uint16Array(idx) };
    }

    function buildFormationData() {
      return FORMS.map(function (F) {
        var out = new Float32Array(N * 8), order = new Uint32Array(N), i, j;
        for (i = 0; i < N; i++) order[i] = i;
        for (i = N - 1; i > 0; i--) { j = (rnd() * (i + 1)) | 0; var t = order[i]; order[i] = order[j]; order[j] = t; }
        for (i = 0; i < N; i++) {
          var s = F.gen(i), o = order[i] * 8;          // random slot -> cell mapping = a swarm, not a slide
          out[o] = s[0]; out[o + 1] = s[1]; out[o + 2] = s[2]; out[o + 3] = s[3];
          out[o + 4] = s[4][0]; out[o + 5] = s[4][1]; out[o + 6] = s[4][2]; out[o + 7] = s[5];
        }
        return out;
      });
    }
    var formData = buildFormationData();

    var seedData = new Float32Array(N * 4);
    for (var si = 0; si < N * 4; si++) seedData[si] = rnd();

    var dustData = new Float32Array(DUST * 8);
    var DUST_COL = [C.cyan, C.cyan, C.violet, C.gold, C.ice];
    for (var di = 0; di < DUST; di++) {
      var dc = DUST_COL[(rnd() * DUST_COL.length) | 0], o8 = di * 8;
      dustData[o8] = (rnd() - 0.5) * 140; dustData[o8 + 1] = (rnd() - 0.5) * 60; dustData[o8 + 2] = (rnd() - 0.5) * 140;
      dustData[o8 + 3] = 0.12 + rnd() * 0.22;
      dustData[o8 + 4] = dc[0]; dustData[o8 + 5] = dc[1]; dustData[o8 + 6] = dc[2]; dustData[o8 + 7] = rnd();
    }

    // "messy data" chips drawn into one texture atlas — floating around the hero nebula
    var TOKENS = [
      ['#N/A', '#ff4d6d'], ['#VALUE!', '#ff4d6d'], ['#REF!', '#ff4d6d'], ['#DIV/0!', '#ff4d6d'],
      ['########', '#ffb800'], ['NULL', '#ffb800'], ['"  extra   spaces "', '#ffb800'], ['DUPLICATE', '#ffb800'],
      ['=TRIM(A2)', '#0cf2ff'], ['=CLEAN(B2)', '#0cf2ff'], ['=PROPER(C2)', '#0cf2ff'], ['=SUBSTITUTE()', '#9d8bff'],
      ['=VLOOKUP()', '#9d8bff'], ['=IFERROR()', '#9d8bff'], ['=COUNTIF()', '#00d97e'], ['✓ 0 Errors', '#00d97e']
    ];
    function buildAtlas() {
      var cv = doc.createElement('canvas'), W = 1024, H = 512, rowH = 64, colW = 512;
      cv.width = W; cv.height = H;
      var g = cv.getContext('2d');
      if (!g) return null;
      g.font = '600 34px "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
      g.textBaseline = 'middle';
      var rects = [];
      TOKENS.forEach(function (tk, i) {
        var x = (i % 2) * colW, y = ((i / 2) | 0) * rowH;
        var w = Math.min(colW - 24, g.measureText(tk[0]).width + 40), h = rowH - 18, bx = x + 10, by = y + 9, r = 10;
        g.save();
        g.shadowColor = tk[1]; g.shadowBlur = 12;
        g.beginPath();
        g.moveTo(bx + r, by); g.lineTo(bx + w - r, by); g.quadraticCurveTo(bx + w, by, bx + w, by + r);
        g.lineTo(bx + w, by + h - r); g.quadraticCurveTo(bx + w, by + h, bx + w - r, by + h);
        g.lineTo(bx + r, by + h); g.quadraticCurveTo(bx, by + h, bx, by + h - r);
        g.lineTo(bx, by + r); g.quadraticCurveTo(bx, by, bx + r, by);
        g.closePath();
        g.globalAlpha = 0.16; g.fillStyle = tk[1]; g.fill();
        g.globalAlpha = 0.9; g.lineWidth = 2; g.strokeStyle = tk[1]; g.stroke();
        g.globalAlpha = 1; g.shadowBlur = 8; g.fillStyle = tk[1];
        g.fillText(tk[0], bx + 20, by + h / 2 + 1);
        g.restore();
        rects.push([x / W, y / H, (w + 20) / W, rowH / H, (w + 20) / rowH]);
      });
      return { canvas: cv, rects: rects };
    }
    function spriteData(rects) {
      var d = new Float32Array(SPRITES * 12);
      for (var i = 0; i < SPRITES; i++) {
        var rc = rects[i % rects.length], a = rnd() * 6.2832, rad = 12 + rnd() * 14, o = i * 12;
        d[o] = Math.cos(a) * rad; d[o + 1] = (rnd() - 0.5) * 18; d[o + 2] = Math.sin(a) * rad; d[o + 3] = 0.55 + rnd() * 0.35;
        d[o + 4] = rc[0]; d[o + 5] = rc[1]; d[o + 6] = rc[2]; d[o + 7] = rc[3];
        d[o + 8] = rc[4]; d[o + 9] = rnd() * 6.2832; d[o + 10] = rnd(); d[o + 11] = 0;
      }
      return d;
    }
    function uploadAtlas() {
      if (!atlas || lost) return;
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas.canvas);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      bufSpr = buffer(spriteData(atlas.rects));
    }
    function makeAtlasWhenFontReady() {
      var done = false;
      function go() { if (done) return; done = true; atlas = buildAtlas(); uploadAtlas(); }
      if (doc.fonts && doc.fonts.load) {
        doc.fonts.load('600 34px "JetBrains Mono"').then(go, go);
        setTimeout(go, 2500);
      } else go();
    }

    function init() {
      maxAttr = Math.min(16, gl.getParameter(gl.MAX_VERTEX_ATTRIBS) || 8);
      enabled = {};
      progCell = compile(CELL_VS, CELL_FS, 'aPos');
      progDust = compile(DUST_VS, DUST_FS, 'aP');
      progSpr = SPRITES ? compile(SPR_VS, SPR_FS, 'aCorner') : null;
      var cube = cubeGeometry();
      bufCube = buffer(cube.v);
      bufIdx = buffer(cube.i, gl.ELEMENT_ARRAY_BUFFER);
      bufSeed = buffer(seedData);
      bufForm = formData.map(function (d) { return buffer(d); });
      bufDust = buffer(dustData);
      bufCorner = buffer(new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]));
      tex = null;
      if (atlas) uploadAtlas();
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      gl.clearColor(0.016, 0.035, 0.059, 1);
      resize(true);
    }

    /* ---------------- state ---------------- */
    var H = 1, aspect = 1, viewH = window.innerHeight;
    var tops = [], sCur = 0, time = 0, intro = REDUCED ? 1 : 0, running = false, paused = false, last = 0, acc = 0;
    var Pm = new Float32Array(16), Vm = new Float32Array(16), VPm = new Float32Array(16);
    var eye = [0, 0, 40], at = [0, 0, 0];
    var fovY = 0.73;

    function resize(force) {
      var w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
      var d = baseDpr * DPR_STEPS[level];
      var bw = Math.max(1, Math.round(w * d)), bh = Math.max(1, Math.round(h * d));
      aspect = w / h;
      var minHalfH = Math.tan(0.30);                        // keep >= ~34 deg horizontal view on phones
      fovY = Math.max(0.73, 2 * Math.atan(minHalfH / aspect));
      if (force || bw !== canvas.width || bh !== canvas.height) {
        canvas.width = bw; canvas.height = bh;
        H = bh;
        gl.viewport(0, 0, bw, bh);
      }
    }
    function measure() {
      var y = window.pageYOffset;
      tops = secEls.map(function (el) { return el.getBoundingClientRect().top + y; });
      viewH = window.innerHeight;
    }
    // continuous "story position": 3.4 = 40% of the way from shot 3 to shot 4
    function scrollTarget() {
      var y = window.pageYOffset, s = 0;
      for (var k = 1; k < tops.length; k++) {
        var p = (viewH * 0.9 - (tops[k] - y)) / (viewH * 0.65);
        if (p <= 0) break;
        s = k - 1 + Math.min(1, p);
      }
      return s;
    }
    function smooth(t) { return t * t * (3 - 2 * t); }

    /* ---------------- adaptive quality ---------------- */
    var ema = 1 / 60, slow = 0, warm = 0;
    function monitor(dt) {
      warm += dt;
      if (warm < 2) return;                                   // ignore start-up hitches
      ema += (dt - ema) * 0.05;
      if (ema > 1 / 42) {
        slow += dt;
        if (slow > 1.5 && level < 3) {
          level++; slow = 0; warm = 0.5;
          if (level >= 2) { drawN = Math.floor(N * 0.6); drawDust = Math.floor(DUST * 0.5); }
          if (level >= 3) cap30 = true;
          resize(false);
        }
      } else slow = Math.max(0, slow - dt);
    }

    /* ---------------- frame ---------------- */
    function render() {
      if (lost) return;
      var n = shots.length;
      var k = Math.floor(sCur), m = sCur - k;
      if (k >= n - 1) { k = n - 1; m = 0; }
      var A = shots[k], B = shots[Math.min(k + 1, n - 1)];
      var fa = A.f, fb = B.f, FA = FORMS[fa], FB = FORMS[fb];
      var cm = smooth(m);

      // camera: keyframes + a slow hand-held drift (time based, never mouse based)
      for (var i = 0; i < 3; i++) {
        eye[i] = A.eye[i] + (B.eye[i] - A.eye[i]) * cm;
        at[i] = A.at[i] + (B.at[i] - A.at[i]) * cm;
      }
      eye[0] += Math.sin(time * 0.13) * 1.6;
      eye[1] += Math.sin(time * 0.11 + 1.3) * 0.9;
      eye[2] += Math.cos(time * 0.09) * 1.2;
      perspective(Pm, fovY, aspect, 0.5, 260);
      lookAt(Vm, eye, at);
      mul(VPm, Pm, Vm);

      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // --- cells ---
      var pc = progCell, u = pc.u;
      gl.useProgram(pc.p);
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      attribs(pc, [
        ['aPos', bufCube, 3, 24, 0, 0], ['aNrm', bufCube, 3, 24, 12, 0],
        ['aA', bufForm[fa], 4, 32, 0, 1], ['aCA', bufForm[fa], 4, 32, 16, 1],
        ['aB', bufForm[fb], 4, 32, 0, 1], ['aCB', bufForm[fb], 4, 32, 16, 1],
        ['aSeed', bufSeed, 4, 16, 0, 1]
      ]);
      gl.uniformMatrix4fv(u.uVP, false, VPm);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uMix, m);
      gl.uniform1f(u.uSame, fa === fb ? 1 : 0);
      gl.uniform1f(u.uIntro, intro);
      gl.uniform4fv(u.uAnimA, FA.anim);
      gl.uniform4fv(u.uAnimB, FB.anim);
      gl.uniform2f(u.uMode, FA.mode, FB.mode);
      gl.uniform3f(u.uDims, 1.6, 0.7, 0.34);
      gl.uniform3f(u.uHalf, 0.8, 0.35, 0.17);
      gl.uniform3f(u.uEye, eye[0], eye[1], eye[2]);
      gl.uniform3f(u.uFog, 0.016, 0.035, 0.059);
      gl.uniform1f(u.uFogD, 0.00042);
      var sheetW = (fa === 1 ? 1 - m : 0) + (fb === 1 ? m : 0);
      gl.uniform2f(u.uScan, 13 - (time * 7) % 34, sheetW);
      gl.uniform1f(u.uBright, SMALL ? 0.64 : 0.78);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufIdx);
      inst.drawElementsInstancedANGLE(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0, drawN);

      // --- glowing additive layers (no depth writes) ---
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.depthMask(false);

      var sprAlpha = Math.max(0, 1 - sCur * 1.6) * intro;
      if (progSpr && tex && bufSpr && sprAlpha > 0.01) {
        var ps = progSpr;
        gl.useProgram(ps.p);
        attribs(ps, [
          ['aCorner', bufCorner, 2, 8, 0, 0],
          ['aS', bufSpr, 4, 48, 0, 1], ['aT', bufSpr, 4, 48, 16, 1], ['aU', bufSpr, 4, 48, 32, 1]
        ]);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1i(ps.u.uTex, 0);
        gl.uniformMatrix4fv(ps.u.uV, false, Vm);
        gl.uniformMatrix4fv(ps.u.uP, false, Pm);
        gl.uniform1f(ps.u.uTime, time);
        gl.uniform1f(ps.u.uAlpha, sprAlpha * 0.6);
        inst.drawArraysInstancedANGLE(gl.TRIANGLE_STRIP, 0, 4, SPRITES);
      }

      var pd = progDust;
      gl.useProgram(pd.p);
      attribs(pd, [['aP', bufDust, 4, 32, 0, 0], ['aQ', bufDust, 4, 32, 16, 0]]);
      gl.uniformMatrix4fv(pd.u.uVP, false, VPm);
      gl.uniform1f(pd.u.uTime, time);
      gl.uniform1f(pd.u.uPx, H / (2 * Math.tan(fovY / 2)));
      gl.uniform1f(pd.u.uAlpha, 0.55 * intro + 0.1);
      gl.drawArrays(gl.POINTS, 0, drawDust);

      gl.depthMask(true);
    }

    function frame(now) {
      if (!running) return;
      raf(frame);
      var dt = (now - last) / 1000;
      last = now;
      if (!(dt > 0) || dt > 0.25) dt = 1 / 60;               // first frame / returning from a background tab
      var idle = now - lastInput > 10000;
      if (cap30 || idle) { acc += dt; if (acc < 1 / 31) return; dt = acc; acc = 0; }
      if (!idle) monitor(dt);                                  // intentional idle throttling is not a slow GPU
      time += dt;
      if (intro < 1) intro = Math.min(1, intro + dt / 2.6);
      var target = scrollTarget();
      sCur += (target - sCur) * (1 - Math.exp(-dt * 3.2));
      if (Math.abs(target - sCur) < 1e-4) sCur = target;
      render();
      if (!root.classList.contains('gl-on')) root.classList.add('gl-on');
    }
    function start() {
      if (running || paused || lost || REDUCED) return;
      running = true;
      last = performance.now();
      raf(frame);
    }
    function stop() { running = false; }

    // reduced motion: a still, calm frame that only updates when the visitor scrolls
    var pending = false;
    function renderStill() {
      pending = false;
      if (paused || lost) return;
      sCur = scrollTarget();
      time = 14;
      render();
      root.classList.add('gl-on');
    }
    function requestStill() { if (!pending) { pending = true; raf(renderStill); } }

    /* ---------------- boot ---------------- */
    try { init(); } catch (err) {
      if (window.console) console.warn('3D scene disabled:', err);
      root.classList.add('no-gl');
      return null;
    }
    if (SPRITES) makeAtlasWhenFontReady();
    measure();
    sCur = scrollTarget();

    var remeasure = false;
    function scheduleMeasure() {
      if (remeasure) return;
      remeasure = true;
      raf(function () { remeasure = false; measure(); if (REDUCED) requestStill(); });
    }
    window.addEventListener('resize', function () { resize(false); scheduleMeasure(); }, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(scheduleMeasure).observe($('main'));
    window.addEventListener('load', scheduleMeasure);
    if (REDUCED) window.addEventListener('scroll', requestStill, { passive: true });

    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; stop(); }, false);
    canvas.addEventListener('webglcontextrestored', function () {
      lost = false;
      try { init(); } catch (err) { root.classList.add('no-gl'); return; }
      if (REDUCED) requestStill(); else start();
    }, false);

    if (REDUCED) requestStill(); else start();

    return {
      pause: function () { paused = true; stop(); },
      resume: function () { paused = false; if (REDUCED) requestStill(); else start(); }
    };
  })();

  if (!scene) root.classList.add('no-gl');
})();
