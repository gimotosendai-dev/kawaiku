/*
  メニュー
  ・1024px以上：画面の右のカラム（#side-right）に、いつも表示する（高さは画面に固定）
  ・1023px以下：上部バーのメニューボタンで開く、右からすべり込むモーダル
  どちらも同じ中身（renderMenuBody）を使う。
  画面が切り替わっても消えないよう、main.js から最初に1回だけ mountMenu() を呼ぶ。
*/
import { FOOTER_LINKS } from './footerLinks.js';
import { renderWave } from './wave.js';
import { getExternalServices } from '../data/index.js';
import { esc } from '../utils/format.js';

// 外部サービス（data/external-services.json）。mountMenu で読み込む。空なら、メニューには何も出さない
let externalServices = [];

// 移動先のセクションが、画面を描き終わるまで覚えておく（別の画面からメニューを押したとき用）
let pendingTarget = null;

// 項目：href は別のページへ、target はトップ画面のセクション（id）まで移動する。main は上の大きめの項目
const MAIN_ITEMS = [
  { label: '今日のイベント', target: 'sec-today', main: true },
  { label: 'イベントをさがす', href: '#/events', main: true, icon: 'icon-search' },
  { label: 'インタビュー・おすすめ', target: 'sec-recommended', main: true, icon: 'icon-star' },
];
const SECTION_ITEMS = [
  { label: '支援センター一覧', target: 'sec-facilities', icon: 'icon-building' },
  { label: 'おたより', target: 'sec-newsletters', icon: 'icon-mailbox' },
  { label: 'お知らせ', target: 'sec-notices', icon: 'icon-megaphone' },
];
/** footerLinks.js の項目を、href の名前（faq など）で取り出す */
const footerLink = (key) => FOOTER_LINKS.find((l) => l.href === `#/${key}`);
// 下のグループのアイコン（public/design/v5/ の SVG）
const INFO_ICONS = { faq: 'icon-talk', contact: 'icon-chat', terms: 'icon-book', privacy: 'icon-support', notes: 'icon-alert' };
const INFO_ITEMS = Object.keys(INFO_ICONS)
  .map((k) => ({ ...footerLink(k), icon: INFO_ICONS[k], small: true }))
  .filter((l) => l.href);

/** 項目1行：左にアイコン（指定がなければ、仮の赤ちゃんの顔。あとで差し替える）、右に濃い青の丸＋白い ▶。行全体が押せる */
function renderItem(item) {
  const attr = item.target
    ? `href="#/" data-menu-target="${item.target}"`
    : `href="${item.href}" data-menu-link`;
  return `
    <li>
      <a class="menu-item${item.small ? ' menu-item--small' : ''}" ${attr}>
        <img class="menu-item__icon" src="/design/v5/${item.icon ?? 'icon-menu-item'}.svg" alt="" width="28" height="28" />
        <span class="menu-item__label">${item.label}</span>
        <span class="menu-item__go" aria-hidden="true"></span>
      </a>
    </li>`;
}

/** 外部サービス1行：▶の代わりに、外部リンクを示す ↗。別タブで開く */
function renderExternalItem(s) {
  const label = `${s.name}（外部サイト・新しいタブで開きます）`;
  return `
    <li>
      <a class="menu-item menu-item--small menu-item--external" href="${esc(s.url)}" target="_blank" rel="noopener"
         aria-label="${esc(label)}" data-track="external-${esc(s.id)}">
        <img class="menu-item__icon" src="/design/v5/${esc(s.icon ?? 'icon-menu-item.svg')}" alt="" width="28" height="28" />
        <span class="menu-item__label">${esc(s.name)}</span>
        <span class="menu-item__ext" aria-hidden="true">↗</span>
      </a>
    </li>`;
}

/** 「プライバシーポリシー」などの下：区切り線 → 小見出し「外部サービス」→ 各サービス */
const externalGroup = () =>
  externalServices.length
    ? `<hr class="menu-divider" />
       <p class="menu-subhead">外部サービス</p>
       <ul class="menu-list">${externalServices.map(renderExternalItem).join('')}</ul>`
    : '';

/** 項目のまとまり（まとまりの間は、太めの区切り線） */
const group = (items) => `<ul class="menu-list">${items.map(renderItem).join('')}</ul>`;

/** メニューの中身（右のカラムとモーダルで共通） */
function renderMenuBody() {
  return `
    <a class="menu-logo" href="#/" data-menu-link aria-label="KAWAIQU トップへ">
      <img class="menu-logo__img" src="/design/v5/logo-full.svg" alt="KAWAIQU カワイク" width="130" height="23" />
    </a>
    <div class="menu-login">
      <button type="button" class="menu-login__btn" data-coming-soon>ログイン</button>
      <button type="button" class="menu-login__btn" data-coming-soon>支援センターログイン</button>
      <p class="menu-login__msg" role="status" aria-live="polite" hidden>準備中です</p>
    </div>
    <nav class="menu-nav" aria-label="メニュー">
      ${group(MAIN_ITEMS)}
      <hr class="menu-divider" />
      ${group(SECTION_ITEMS)}
      <hr class="menu-divider" />
      ${group(INFO_ITEMS)}
      ${externalGroup()}
    </nav>`;
}

/** 1023px以下の上部バー＋モーダルのHTML */
function renderMobileParts() {
  return `
    <header class="top-bar" id="top-bar">
      <a class="top-bar__logo" href="#/">
        <img src="/design/v5/logo-white.svg" alt="KAWAIQU カワイク" width="104" height="15" />
      </a>
      <button type="button" class="menu-toggle" id="menu-toggle"
              aria-label="メニューを開く" aria-controls="site-menu" aria-expanded="false"><img src="/design/v5/btn-menu.svg" alt="" width="36" height="36" /></button>
      ${renderWave(null, null, 'wave--topbar')}
    </header>
    <div class="menu" id="site-menu" role="dialog" aria-modal="true" aria-label="メニュー">
      <div class="menu__backdrop" id="menu-backdrop"></div>
      <div class="menu-panel" id="menu-panel" tabindex="-1">
        <div class="menu-panel__scroll">
          ${renderMenuBody()}
          <button type="button" class="menu__close" id="menu-close" aria-label="メニューを閉じる"></button>
        </div>
      </div>
    </div>`;
}

const isMenuOpen = () => document.getElementById('site-menu').classList.contains('is-open');

function openMenu() {
  document.getElementById('site-menu').classList.add('is-open');
  document.getElementById('menu-toggle').setAttribute('aria-expanded', 'true');
  document.body.classList.add('is-menu-open'); // 後ろの画面がスクロールしないようにする
  document.getElementById('menu-panel').focus({ preventScroll: true });
}

function closeMenu({ returnFocus = true } = {}) {
  if (!isMenuOpen()) return;
  document.getElementById('site-menu').classList.remove('is-open');
  const toggle = document.getElementById('menu-toggle');
  toggle.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('is-menu-open');
  if (returnFocus) toggle.focus({ preventScroll: true });
}

/** Tab キーで、パネルの外にフォーカスが出ないようにする（開いている間だけ） */
function keepFocusInPanel(e) {
  if (e.key !== 'Tab' || !isMenuOpen()) return;
  const panel = document.getElementById('menu-panel');
  const items = [...panel.querySelectorAll('a[href], button:not([disabled])')];
  if (items.length === 0) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

/** 指定のセクションまでスクロールする。そのセクションが見えていない（左のカラムに出ているとき）は、左のカラムの先頭へ */
function scrollToTarget(id) {
  const target = document.getElementById(id);
  if (target && target.getClientRects().length > 0) {
    target.querySelector('details')?.setAttribute('open', ''); // 閉じているセクションなら開く
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else if (id === 'sec-recommended') {
    document.getElementById('side-left')?.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

/** 画面を描き終わったあとに main.js から呼ばれる。メニューで選んだセクションがあれば、そこまでスクロールする */
export function scrollToPendingTarget() {
  if (!pendingTarget) return;
  scrollToTarget(pendingTarget);
  pendingTarget = null;
}

/** メニューを入れて、動きをつける（最初に1回だけ呼ぶ） */
export async function mountMenu() {
  externalServices = await getExternalServices();
  // 右のカラム
  document.getElementById('side-right').innerHTML = renderMenuBody();
  // 上部バーとモーダル（1023px以下で使う）
  document.body.insertAdjacentHTML('beforeend', renderMobileParts());
  // 上部バーは、中央のカラムの先頭に移す
  document.getElementById('center').prepend(document.getElementById('top-bar'));

  document.getElementById('menu-toggle').addEventListener('click', openMenu);
  document.getElementById('menu-close').addEventListener('click', () => closeMenu());
  document.getElementById('menu-backdrop').addEventListener('click', () => closeMenu());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu();
    keepFocusInPanel(e);
  });
  // 画面を広げて右のカラムが出たら、モーダルは閉じる
  window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => {
    if (e.matches) closeMenu({ returnFocus: false });
  });

  // 別のページへ移動する項目：モーダルを閉じるだけ（移動はリンクが行う）
  document.querySelectorAll('[data-menu-link]').forEach((item) =>
    item.addEventListener('click', (e) => {
      closeMenu({ returnFocus: false });
      // すでにトップのとき、ロゴを押したら一番上へ
      if (item.classList.contains('menu-logo') && (location.hash || '#/') === '#/') {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }),
  );

  // セクションの項目：モーダルを閉じて、トップの該当セクションへ移動する
  document.querySelectorAll('[data-menu-target]').forEach((tile) => {
    tile.addEventListener('click', (e) => {
      const id = tile.dataset.menuTarget;
      closeMenu({ returnFocus: false });
      if ((location.hash || '#/') === '#/') {
        e.preventDefault(); // すでにトップなら、移動せずスクロールだけ
        scrollToTarget(id);
      } else {
        pendingTarget = id; // 別の画面なら、トップを描いたあとでスクロールする
      }
    });
  });

  // 「ログイン」「支援センターログイン」：まだ作っていないので「準備中です」と出す（3秒で消える）
  let timer;
  document.querySelectorAll('[data-coming-soon]').forEach((btn) =>
    btn.addEventListener('click', () => {
      document.querySelectorAll('.menu-login__msg').forEach((m) => (m.hidden = false));
      clearTimeout(timer);
      timer = setTimeout(() => document.querySelectorAll('.menu-login__msg').forEach((m) => (m.hidden = true)), 3000);
    }),
  );
}
