const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { execFile, spawnSync } = require('node:child_process');
const { promisify } = require('node:util');
const test = require('node:test');

const root = path.join(__dirname, '..');
const execFileAsync = promisify(execFile);

test('navigation, dark mode and responsive layouts work in a browser', async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-browser-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const site = path.join(tmp, 'site');
  const build = spawnSync('bundle', ['exec', 'jekyll', 'build', '--destination', site], {
    cwd: root, encoding: 'utf8'
  });
  assert.equal(build.status, 0, build.stderr || build.stdout);

  fs.writeFileSync(path.join(site, 'browser-check.html'), `<!doctype html>
<html><body data-result="running">
<iframe id="site" title="Site under test"></iframe>
<script>
  const frame = document.getElementById('site');
  const check = (condition, message) => { if (!condition) throw new Error(message); };
  const load = (url) => new Promise((resolve) => {
    frame.onload = () => resolve(frame.contentWindow);
    frame.src = url;
  });
  const navigate = (link) => new Promise((resolve) => {
    frame.onload = () => resolve(frame.contentWindow);
    link.click();
  });
  const fits = (win, page) => {
    const doc = win.document.documentElement;
    const overflow = [...doc.querySelectorAll('*')].filter((el) => el.getBoundingClientRect().right > doc.clientWidth + 1)
      .map((el) => el.tagName + '.' + el.className).slice(0, 5).join(', ');
    check(doc.scrollWidth <= doc.clientWidth + 1,
      page + ' has horizontal overflow at ' + doc.clientWidth + ': ' + overflow);
  };
  const checkCardContrast = (win, dark) => {
    const doc = win.document;
    const card = doc.querySelector('.project-card');
    const rgba = (value) => value.match(/[\\d.]+/g).map(Number);
    const panel = rgba(win.getComputedStyle(card.querySelector('.project-content')).backgroundColor);
    check(panel.length === 4 && panel[3] < 1, 'project panel should remain translucent');
    const background = panel.slice(0, 3).map((value) =>
      (value * panel[3] + (dark ? 255 : 0) * (1 - panel[3])) / 255);
    const luminance = (rgb) => rgb.map((value) => value <= 0.04045 ? value / 12.92 :
      ((value + 0.055) / 1.055) ** 2.4)
      .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
    for (const selector of ['.header', '.meta', '.description', '.ui.basic.label']) {
      const foreground = rgba(win.getComputedStyle(card.querySelector(selector)).color)
        .slice(0, 3).map((value) => value / 255);
      const levels = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
      check((levels[0] + 0.05) / (levels[1] + 0.05) >= 4.5,
        (dark ? 'dark' : 'light') + ' project card ' + selector + ' has insufficient contrast');
    }
  };
  (async () => {
    for (const [width, height] of [[320, 568], [390, 844], [600, 800], [601, 800], [1280, 800]]) {
      localStorage.clear();
      frame.style.width = width + 'px';
      frame.style.height = height + 'px';
      let win = await load('/');
      let doc = win.document;
      fits(win, 'home');
      const socialLinks = (node) => [...node.querySelectorAll('a')].map((link) =>
        [link.getAttribute('href'), link.getAttribute('aria-label')]);
      const homeLinks = socialLinks(doc.querySelector('#links-container'));
      const iconFonts = await doc.fonts.load('16px Icons');
      check(iconFonts.length > 0 && iconFonts.every((font) => font.status === 'loaded'),
        'icon font did not load');
      if (width === 390) {
        check(doc.documentElement.scrollHeight <= doc.documentElement.clientHeight + 1,
          'home unnecessarily scrolls at 390x844: ' + doc.documentElement.scrollHeight + '/' + doc.documentElement.clientHeight);
      }
      check(doc.querySelector('main h1') && doc.querySelector('.home-portrait img').alt,
        'home needs a heading and portrait description');
      const portrait = doc.querySelector('.home-portrait').getBoundingClientRect();
      const card = doc.querySelector('.home-profile-card').getBoundingClientRect();
      check(doc.querySelector('.home-portrait img').naturalWidth > 0, 'portrait image did not load');
      check(Math.abs((portrait.left + portrait.right) - (card.left + card.right)) < 2,
        'portrait is not centered on the card');
      check(!doc.querySelector('[data-theme-toggle]'), 'home unexpectedly has a theme toggle');
      win = await navigate(doc.querySelector('a[href="/projects/"]'));
      doc = win.document;
      fits(win, 'projects');
      checkCardContrast(win, false);
      const firstCard = doc.querySelector('.project-card');
      check(win.getComputedStyle(firstCard.querySelector('.date')).fontStyle === 'italic',
        'project date is not italic');
      check(firstCard.querySelector('.description strong'), 'project description emphasis is missing');
      firstCard.focus();
      check(firstCard.matches(':focus-visible') && parseFloat(win.getComputedStyle(firstCard).outlineWidth) >= 3,
        'project card keyboard focus is not visible');
      firstCard.blur();
      const art = firstCard.querySelector('.project-art');
      check(art.complete && art.naturalWidth > 0 && art.getAttribute('src').includes('/static/assets/'),
        'first project image did not load');
      const rowCards = [...doc.querySelectorAll('.project-area:first-of-type .project-card')].slice(0, 2)
        .map((card) => card.getBoundingClientRect().top);
      const columns = width <= 600 ? 1 : width < 992 ? 2 : 3;
      check((Math.abs(rowCards[0] - rowCards[1]) < 1) === (columns > 1),
        'projects should use ' + columns + ' column(s) at ' + width + 'px');
      const areaBar = doc.querySelector('[data-area-nav]');
      if (width <= 600) {
        check(areaBar.querySelector('a').getAttribute('aria-current') === 'location',
          'first project area is not highlighted on load');
        const securityChip = areaBar.querySelector('a[href="#security"]');
        securityChip.click();
        check(securityChip.getAttribute('aria-current') === 'location' && win.location.hash === '#security',
          'tapped project area is not highlighted');
        const heading = doc.querySelector('#security h2');
        const gap = () => heading.getBoundingClientRect().top - areaBar.getBoundingClientRect().bottom;
        for (let i = 0, last = NaN; i < 60 && (gap() !== last || gap() < 0 || gap() > 16); i++) {
          last = gap();
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
        check(gap() >= 0 && gap() <= 16, 'project area heading is not just below the sticky bar: ' + gap());
        check(areaBar.classList.contains('is-stuck'), 'sticky project area bar is not marked stuck');
        win.scrollTo(0, 0);
      } else {
        check(win.getComputedStyle(areaBar).position === 'static', 'project areas should only stick on phones');
      }
      if (width === 1280) {
        const cards = [...doc.querySelectorAll('.project-area:first-of-type .project-card')];
        for (const row of [cards.slice(0, 3), cards.slice(3, 5)]) {
          const positions = row.map((card) => card.querySelector('.description').getBoundingClientRect().top);
          check(row.length >= 2 && Math.max(...positions) - Math.min(...positions) < 1,
            'project descriptions are not aligned across the row');
        }
      }
      const toggle = doc.querySelector('nav [data-theme-toggle]');
      check(toggle && win.getComputedStyle(toggle).position !== 'fixed', 'toggle is not in the navbar');
      const brand = doc.querySelector('nav .brand');
      const brandImage = brand.querySelector('img').getBoundingClientRect();
      const brandName = brand.querySelector('span').getBoundingClientRect();
      const artifacts = doc.querySelector('nav a[href="/artifacts/"]');
      check(artifacts && artifacts.textContent.trim() === 'Artifacts', 'artifacts tab missing');
      check([...doc.querySelectorAll('nav a.item:not(.brand)')].map((link) => link.textContent.trim()).join(',') ===
        'Resume,Projects,Artifacts', 'navbar tabs are not in the expected order');
      const activeShade = win.getComputedStyle(doc.querySelector('nav .active.item'), '::before');
      check(activeShade.display !== 'none' && activeShade.backgroundColor === 'rgb(238, 243, 248)',
        'light navbar selected tab shading missing');
      check(parseFloat(activeShade.top) > 0 && parseFloat(activeShade.borderTopLeftRadius) > 0 &&
        parseFloat(activeShade.borderTopRightRadius) > 0,
        'selected tab shading is not inset and rounded');
      check(win.getComputedStyle(doc.querySelector('nav a[href="/bio/"]')).backgroundColor === 'rgba(0, 0, 0, 0)',
        'unselected navbar tab is shaded');
      const resumeTab = doc.querySelector('nav a[href="/bio/"]');
      check(win.getComputedStyle(resumeTab, '::before').backgroundColor === 'rgba(0, 0, 0, 0)',
        'unselected navbar tab has visible shading');
      resumeTab.focus();
      check(resumeTab.matches(':focus-visible'), 'keyboard focus is not visible on navbar tab');
      check(win.getComputedStyle(resumeTab, '::before').backgroundColor === 'rgb(242, 246, 250)' &&
        win.getComputedStyle(resumeTab).color === 'rgb(27, 38, 51)',
        'light navbar focus styling missing');
      resumeTab.blur();
      const selectedTab = doc.querySelector('nav .active.item');
      selectedTab.focus();
      check(win.getComputedStyle(selectedTab, '::before').backgroundColor === 'rgb(238, 243, 248)',
        'light selected tab shading changed on focus');
      selectedTab.blur();
      check(parseFloat(win.getComputedStyle(brand).borderRadius) >= 20, 'navbar brand is not a pill');
      check(brandImage.width >= (width <= 370 ? 34 : 42) && parseFloat(win.getComputedStyle(brand).fontSize) >= 15.9,
        'navbar brand is too small');
      for (const link of doc.querySelectorAll('nav a.item:not(.brand)')) {
        const style = win.getComputedStyle(link);
        const bounds = link.getBoundingClientRect();
        const toggleBounds = toggle.getBoundingClientRect();
        check(parseFloat(style.fontSize) >= (width <= 370 ? 13.9 : 15.9) && parseInt(style.fontWeight, 10) >= 600,
          'navbar tab is not prominent enough');
        check(bounds.right <= toggleBounds.left || bounds.bottom <= toggleBounds.top || bounds.top >= toggleBounds.bottom,
          'navbar tab overlaps theme toggle');
      }
      if (width === 1280) {
        const firstTab = doc.querySelector('nav a[href="/bio/"]').getBoundingClientRect();
        check(firstTab.left - brand.getBoundingClientRect().right < 25,
          'navbar tabs are not aligned next to the brand');
        check(Math.abs((firstTab.top + firstTab.bottom) - (brandImage.top + brandImage.bottom)) < 3,
          'navbar tabs and brand are not vertically aligned');
      }
      const name = brand.querySelector('span');
      if (width <= 600) {
        check(brandName.width <= 1 && win.getComputedStyle(name).position === 'absolute' &&
          win.getComputedStyle(name).visibility === 'visible' && name.textContent.trim(),
          'mobile navbar name is not visually hidden while retaining its label');
      } else {
        check(Math.abs((brandImage.top + brandImage.bottom) - (brandName.top + brandName.bottom)) < 2,
          'navbar portrait and name are not aligned');
        check(name.scrollWidth <= brandName.width + 1, 'navbar name is clipped');
      }
      check(toggle.getBoundingClientRect().width >= 44 && toggle.getBoundingClientRect().height >= 44,
        'theme toggle target is too small');
      check(parseFloat(win.getComputedStyle(toggle.querySelector('.theme-icon-moon')).strokeWidth) >= 2.4,
        'theme icon is too thin');
      check(win.getComputedStyle(toggle).color === 'rgb(27, 38, 51)', 'light theme icon contrast missing');
      toggle.click();
      check(toggle.getAttribute('aria-pressed') === 'true', 'dark mode state not announced');
      check(win.getComputedStyle(doc.querySelector('nav')).backgroundColor === 'rgb(24, 34, 45)',
        'dark navbar background missing');
      check(win.getComputedStyle(doc.querySelector('nav .active.item')).borderBottomColor === 'rgb(130, 199, 255)',
        'dark navbar active indicator missing');
      check(win.getComputedStyle(doc.querySelector('nav .active.item'), '::before').backgroundColor === 'rgb(42, 64, 84)',
        'dark navbar selected tab shading missing');
      check(win.getComputedStyle(doc.querySelector('nav .active.item')).color === 'rgb(255, 255, 255)',
        'dark navbar active text is not legible');
      resumeTab.focus();
      check(win.getComputedStyle(resumeTab, '::before').backgroundColor === 'rgb(36, 55, 70)' &&
        win.getComputedStyle(resumeTab).color === 'rgb(244, 247, 250)',
        'dark navbar focus styling missing or text is not legible');
      resumeTab.blur();
      selectedTab.focus();
      check(win.getComputedStyle(selectedTab, '::before').backgroundColor === 'rgb(42, 64, 84)',
        'dark selected tab shading changed on focus');
      selectedTab.blur();
      check(win.getComputedStyle(doc.querySelector('.theme-icon-sun')).display !== 'none',
        'dark mode icon missing');
      check(win.getComputedStyle(toggle).color === 'rgb(244, 247, 250)', 'dark theme icon contrast missing');
      win = await navigate(brand);
      doc = win.document;
      check(!doc.querySelector('[data-theme-toggle]'), 'home unexpectedly has a theme toggle');
      check(doc.documentElement.dataset.theme === 'dark', 'theme did not persist on home');
      check(win.getComputedStyle(doc.body).backgroundColor === 'rgb(17, 24, 32)', 'dark background missing');
      check(win.getComputedStyle(doc.querySelector('.home-portrait img')).borderTopColor === 'rgb(255, 255, 255)',
        'dark portrait border missing');
      check(win.getComputedStyle(doc.querySelector('#links-container i')).backgroundColor === 'rgba(0, 0, 0, 0)',
        'dark profile icons have a background');
      win = await navigate(doc.querySelector('a[href="/projects/"]'));
      doc = win.document;
      fits(win, 'projects');
      check(doc.querySelector('.project-card .project-art').getAttribute('src').includes('/static/assets/'),
        'project image does not use the static asset path');
      check(doc.documentElement.dataset.theme === 'dark', 'theme did not persist across navigation');
      checkCardContrast(win, true);
      doc.querySelector('.project-card').focus();
      check(parseFloat(win.getComputedStyle(doc.querySelector('.project-card')).outlineWidth) >= 3,
        'dark project card keyboard focus is not visible');
      const areaLinks = [...doc.querySelectorAll('.project-areas a')];
      check(areaLinks.length === 6 && areaLinks.every((link) =>
        doc.querySelector(link.getAttribute('href') + '.project-area .card')),
        'project area links do not match the sections');
      for (const [area, titles] of [
        ['networks', ['Go-Back-N Simulation', 'OSPF Routing Simulation', 'Slotted Aloha Simulation']],
        ['security', ['DHE-1', 'TrafficLeak']]
      ]) {
        const cards = [...doc.querySelectorAll('#' + area + ' .project-card .header > span:first-child')]
          .map((title) => title.textContent.trim()).sort();
        check(JSON.stringify(cards) === JSON.stringify(titles.sort()), area + ' projects are incorrect');
      }
      check(doc.querySelector('nav a[aria-current="page"]').textContent.trim() === 'Projects',
        'projects navigation not marked current');
      const nav = doc.querySelector('nav a[aria-current="page"]').getBoundingClientRect();
      const button = doc.querySelector('[data-theme-toggle]').getBoundingClientRect();
      check(nav.right <= button.left || nav.bottom <= button.top || nav.top >= button.bottom,
        'theme toggle overlaps project navigation');
      win = await navigate(doc.querySelector('nav a[href="/bio/"]'));
      doc = win.document;
      fits(win, 'resume');
      const footer = doc.querySelector('.myfooter');
      check(footer && JSON.stringify(socialLinks(footer)) === JSON.stringify(homeLinks),
        'footer and home social links differ');
      const footerIcon = footer.querySelector('.icon-color');
      check(parseFloat(win.getComputedStyle(footerIcon).fontSize) ===
        2 * parseFloat(win.getComputedStyle(footerIcon.parentElement).fontSize),
        'footer icon size changed');
      check((await fetch(doc.querySelector('a[download]').href, { method: 'HEAD' })).ok,
        'resume PDF did not load');
      check(doc.querySelector('nav a[aria-current="page"]').textContent.trim() === 'Resume',
        'resume navigation not marked current');
      check(win.getComputedStyle(doc.querySelector('nav a[aria-current="page"]'), '::before').backgroundColor === 'rgb(42, 64, 84)',
        'resume selected tab shading missing');
      const detail = doc.querySelector('details.resume-detail');
      check(detail && detail.querySelector('summary'), 'resume disclosure missing');
      const wasOpen = detail.open;
      detail.querySelector('summary').click();
      check(detail.open !== wasOpen, 'resume disclosure did not toggle');
      const courses = [...doc.querySelectorAll('details')].find((item) => item.textContent.includes('Course Work'));
      check(courses, 'course disclosure missing');
      courses.open = true;
      check(win.getComputedStyle(courses.querySelector('th')).backgroundColor === 'rgba(0, 0, 0, 0)',
        'course table header obscures dark-mode text');
      doc.querySelector('[data-theme-toggle]').click();
      check(doc.documentElement.dataset.theme === 'light', 'could not switch back to light mode');
    }
    document.body.dataset.result = 'pass';
  })().catch((error) => {
    document.body.dataset.result = 'fail';
    document.body.appendChild(document.createTextNode(error.message));
  });
</script></body></html>`);

  const server = http.createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');
    const relative = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    let file = path.resolve(site, relative);
    if (!file.startsWith(site + path.sep) && file !== site) {
      response.writeHead(403).end();
      return;
    }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    fs.readFile(file, (error, content) => {
      if (error) {
        response.writeHead(404).end();
        return;
      }
      const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
      response.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
      response.end(content);
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const browser = process.env.CHROME_BIN || 'google-chrome';
  const { stdout } = await execFileAsync(browser, [
    '--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
    '--user-data-dir=' + path.join(tmp, 'chrome'),
    '--virtual-time-budget=15000', '--dump-dom',
    'http://127.0.0.1:' + server.address().port + '/browser-check.html'
  ], { timeout: 60000, maxBuffer: 1024 * 1024 });
  const result = stdout.match(/<body data-result="(pass|fail|running)">/);
  const message = stdout.match(/<\/script>([^<]*)<\/body>/);
  assert.equal(result && result[1], 'pass', message && message[1] || 'Browser check did not finish');
});
