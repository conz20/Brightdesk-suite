'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('the root documentation navigation contains the agreed main documents and a separate More index', () => {
  for (const file of [
    'README.md',
    'CODE_OF_CONDUCT.md',
    'CONTRIBUTING.md',
    'LICENSE',
    'LICENSING.md',
    'SECURITY.md',
    'MORE.md'
  ]) assert.ok(fs.existsSync(path.join(__dirname, '..', file)), file + ' must exist at the repository root');

  const license = read('LICENSE');
  const licensing = read('LICENSING.md');
  const more = read('MORE.md');

  assert.match(license, /^MIT License/);
  assert.ok(licensing.includes('The root [LICENSE](LICENSE) file contains the MIT License'));
  assert.match(more, /Accessibility and responsive quality/);
  assert.ok(more.includes('docs/architecture/BRIGHTDESK_PORTFOLIO_CHARTER.md'));
  assert.ok(more.includes('docs/INSTALLATION.md'));
  assert.ok(more.includes('docs/VERSIONING.md'));
});

test('the Suite README and scope lock adopt the canonical 29-repository Portfolio Charter', () => {
  const readme = read('README.md');
  const scope = read('PRODUCT_SCOPE_LOCK.md');
  const charter = read('docs/architecture/BRIGHTDESK_PORTFOLIO_CHARTER.md');

  assert.match(readme, /Portfolio contract:.*Brightdesk Portfolio Charter/);
  assert.match(scope, /portfolio-wide.*Brightdesk Portfolio Charter/);
  assert.match(charter, /exactly these 29 repositories/);
  assert.match(charter, /These are the only ten customer applications/);
  assert.ok(charter.includes('The portfolio contains exactly these 29 repositories.'));
  assert.ok(charter.includes('These are the only ten customer applications. Brightdesk-AI, Wiki, Services, Extensions and all other engineering repositories are not extra customer apps.'));
});

test('Suite navigation uses the approved 238 px sidebar with horizontal icon-and-label rows', () => {
  const styles = read('src/styles.css');
  const start = styles.lastIndexOf('/* Approved 238 px Suite navigation');
  assert.notEqual(start, -1, 'the Suite navigation layout must be explicit and easy to audit');
  const suiteNavigation = styles.slice(start);

  assert.match(suiteNavigation, /body\.suite-navigation \.sidebar\s*\{[^}]*width:\s*238px;[^}]*background:\s*#14233f;/s);
  assert.match(suiteNavigation, /body\.suite-navigation \.sidebar\s*\{[^}]*border-right:\s*0;/s);
  assert.match(suiteNavigation, /body\.suite-navigation \.sidebar > \.nav\s*\{[^}]*flex-direction:\s*row;/s);
  assert.match(suiteNavigation, /@media \(max-width: 700px\)\s*\{\s*body\.suite-navigation\s*\{[^}]*flex-direction:\s*column;/s);
  assert.ok(styles.includes('.top-notifications-button,.top-settings-button{width:38px;height:38px;display:inline-grid;place-items:center;flex:0 0 38px;padding:0;border:1px solid #dfe4ed;border-radius:50%;'));
  assert.match(suiteNavigation, /body\.suite-navigation \.sidebar > \.nav \.app-icon-image\s*\{[^}]*width:\s*20px;[^}]*height:\s*20px;/s);
  assert.match(suiteNavigation, /body\.suite-navigation \.sidebar > \.nav > span\s*\{[^}]*text-align:\s*left;/s);
  assert.match(suiteNavigation, /body\.suite-navigation \.sidebar > \.nav small\s*\{\s*display:\s*none;/s);
  assert.match(suiteNavigation, /@media\s*\(max-width:\s*900px\)\s*and\s*\(min-width:\s*701px\)[\s\S]*?width:\s*180px;/);
  assert.match(suiteNavigation, /@media\s*\(max-width:\s*700px\)[\s\S]*?width:\s*100%;/);
});

test('the Home screen has one YOUR WORKSPACE eyebrow and no duplicate sidebar caption', () => {
  const app = read('src/app.js');
  const html = read('src/index.html');

  assert.match(app, /\$\('sidebar-section-label'\)\.hidden = Boolean\(launchAppId\) \|\| suitePage/);
  assert.match(html, /<div class="eyebrow" data-i18n="sidebar\.workspace">YOUR WORKSPACE<\/div><h1 id="app-title">Your apps<\/h1>/);
});

test('the 1600 px Home reference fits five 240 px cards and four 16 px gaps exactly', () => {
  const styles = read('src/styles.css');
  const home = read('assets/product-experience/brightdesk-home.svg');

  const availableWidth = 1600 - 238 - (1600 * 0.02) - (1600 * 0.04125);
  const fiveCardRowWidth = (5 * 240) + (4 * 16);
  assert.equal(availableWidth, fiveCardRowWidth);

  assert.match(styles, /body\.suite-home \.main\s*\{[^}]*padding:\s*56px 4\.125vw 20px 2vw;/s);
  assert.match(styles, /body\.suite-home\s*\{[^}]*height:\s*100vh;[^}]*overflow:\s*hidden;/s);
  assert.match(styles, /body\.suite-home \.app-manager\s*\{[^}]*width:\s*100%;[^}]*align-self:\s*stretch;[^}]*overflow:\s*auto;/s);
  assert.match(styles, /body\.suite-home \.app-manager\.home-view\s*\{[^}]*scrollbar-width:\s*none;/s);
  assert.match(styles, /body\.suite-home \.app-manager\.home-view::\-webkit-scrollbar\s*\{[^}]*width:\s*0;[^}]*height:\s*0;/s);
  assert.match(styles, /body\.suite-home \.app-manager\.home-view \.manager-grid\s*\{[^}]*column-gap:\s*16px;[^}]*row-gap:\s*18px;/s);
  assert.match(styles, /body\.suite-home \.app-manager\.home-view \.manager-grid\s*\{[^}]*grid-template-columns:\s*repeat\(5,\s*minmax\(0,\s*1fr\)\);[^}]*column-gap:\s*16px;[^}]*row-gap:\s*18px;/s);
  assert.match(styles, /\.app-manager\.home-view \.app-card\s*\{[^}]*padding:\s*15px 20px;/s);
  assert.match(styles, /@media \(max-width: 1499px\) and \(min-width: 1200px\)[\s\S]*?grid-template-columns: repeat\(4,/);
  assert.match(styles, /@media \(max-width: 1199px\) and \(min-width: 900px\)[\s\S]*?grid-template-columns: repeat\(3,/);
  assert.match(styles, /@media \(max-width: 899px\) and \(min-width: 701px\)[\s\S]*?grid-template-columns: repeat\(2,/);
  assert.match(home, /<rect width="238" height="900" fill="#14233F"\/>/);
  assert.match(home, /Your apps/);
  assert.match(home, /Your products/);
  assert.match(home, /Ten focused tools, connected by one Brightdesk experience\./);
});

test('Home artwork and live cards use short product names and the correct Suite actions', () => {
  const app = read('src/app.js');
  const home = read('assets/product-experience/brightdesk-home.svg');
  const labels = [...home.matchAll(/<text[^>]*>([^<]+)<\/text>/g)].map(match => match[1]);

  assert.equal((home.match(/id="product-settings-menu-/g) || []).length, 10);
  assert.equal(labels.filter(label => label === 'IN YOUR SUITE').length, 10);
  assert.equal(labels.filter(label => label === 'Open').length, 10);
  assert.equal(labels.filter(label => label === 'Remove from Suite').length, 10);
  assert.ok(app.includes(String.raw`name.textContent = homeView ? item.name.replace(/^Brightdesk\s+/, '') : item.name;`));
  assert.ok(app.includes('if (!homeView) footer.append(version);'));
  assert.ok(app.includes('if (!homeView) card.append(description);'));
  assert.ok(app.includes('card.append(header);'));
  assert.doesNotMatch(home, /Local-first · Your files stay here|Uninstall|AVAILABLE TO INSTALL/);
});

test('the public Home and design documentation agree on the 238 px original Brightdesk sidebar', () => {
  const readme = read('README.md');
  const standard = read('docs/BRIGHTDESK_VISUAL_STANDARD.md');
  const home = read('assets/product-experience/brightdesk-home.svg');

  assert.match(readme, /238 px wide/);
  assert.match(readme, /20 px icon sits beside its text-only label/);
  assert.doesNotMatch(readme, /76 px rail|Adobe Creative Cloud/);
  assert.match(standard, /238 px-wide.*Suite sidebar/);
  assert.match(standard, /238 px.*deep-navy sidebar/);
  assert.doesNotMatch(standard, /76 px-wide.*navigation rail|76 px solid deep-navy navigation rail/);
  assert.match(home, /238 px wide.*deep-navy sidebar/i);
});

test('Suite-launched products remain top-level windows inside Suite and share local data', () => {
  const main = read('src/main.js');
  const standard = read('docs/BRIGHTDESK_VISUAL_STANDARD.md');

  assert.match(main, /productWindowManager\.open\(requestedApplicationId\)/);
  assert.match(main, /kind:\s*'suite-product-window'/);
  assert.match(standard, /top-level application window inside the Suite process/i);
  assert.match(standard, /share the Suite's on-device data store/i);
  assert.match(standard, /A separately packaged product retains its own native operating-system identity/i);
  assert.match(standard, /Selecting another product must open or focus its own top-level product window inside the existing Suite process/i);
  assert.match(standard, /Selecting another product must launch or focus that product's separately installed native operating-system application/i);
  assert.doesNotMatch(standard, /Do not create product windows inside the Suite process/);
});

test('the scope lock preserves free-forever, privacy, network and brand boundaries', () => {
  const scope = read('PRODUCT_SCOPE_LOCK.md');
  const readme = read('README.md');

  for (const requirement of [
    /free forever/i,
    /No subscriptions, trials, paid tiers or billing/,
    /No customer accounts, sign-in, passwords, profiles, activation codes, serial numbers or activation servers/,
    /No telemetry, analytics, advertising, crash reporting, cloud sync, collaboration or customer text uploads/,
    /No remote AI service or customer document uploads/,
    /Network access is limited to Brightdesk-controlled product-update and language-resource services/,
    /Do not add Adobe applications, services, runtime dependencies or integrations/,
    /Microsoft products may be used as internal workflow references only/,
    /Brightdesk-AI is internal engineering tooling only and is not product #11/,
    /Do not add PDF conversion features or workflows/,
    /Do not add usage quotas, credits, feature-gated tiers or metered AI minutes/
  ]) assert.match(scope, requirement);

  assert.match(readme, /free forever/i);
  assert.match(readme, /No telemetry, analytics, advertising, crash reporting, cloud sync or collaboration/);
});

test('the internal Wiki uses the ten-product scope and the original Brightdesk identity', () => {
  const wiki = read('apps/wiki/index.html');
  assert.match(wiki, /ten approved product workspaces/);
  assert.match(wiki, /top-level windows inside the Suite process/);
  assert.match(wiki, /original Brightdesk design system/);
  assert.doesNotMatch(wiki, /10 standalone productivity applications|Microsoft 365, Adobe, and Craft|Standalone Apps/i);
});
