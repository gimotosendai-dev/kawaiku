/*
  メニュー（画面の右側に出るパネル）
  パソコンもスマホも同じ作り：画面の上部に固定したバー（左にロゴ、右にメニューを開くボタン）。
  ボタンを押すと、後ろが暗くなり、右からパネルがすべり込む。
  パネルの背景（.menu-panel-bg）は、中身（.menu-panel__scroll）とは別の部品にしてある
  （あとで有機的な形のフレーム SVG に差し替えやすくするため）。
  画面が切り替わっても消えないよう、main.js から最初に1回だけ mountMenu() を呼んで body に入れる。
*/

import { FOOTER_LINKS } from './footerLinks.js';

// 移動先のセクションが、画面を描き終わるまで覚えておく（別の画面からメニューを押したとき用）
let pendingTarget = null;

// 項目の種類：href は別のページへ、target はトップ画面のセクション（id）まで移動する
// size は見た目の大きさ（lg 大きめ・アイコン付き／md 中くらい／sm 小さめ／xs いちばん小さい）
const TOP_ITEM = { label: 'トップ', href: '#/', size: 'sm', top: true };
const MAIN_ITEMS = [
  { label: '今日のイベント', target: 'sec-today', size: 'lg', icon: 'menu_event.svg' },
  { label: 'イベントをさがす', href: '#/events', size: 'lg', icon: 'menu_search.svg' },
  { label: 'あそびの地図', href: '#/map', size: 'lg', icon: 'menu_introduce.svg' },
];
const SECTION_ITEMS = [
  { label: '支援センター一覧', target: 'sec-facilities', size: 'md' },
  { label: 'おたより', target: 'sec-newsletters', size: 'md' },
  { label: 'お知らせ', target: 'sec-notices', size: 'md' },
];

/** footerLinks.js の項目を、href の名前（faq など）で取り出す */
function footerLink(key, size) {
  const link = FOOTER_LINKS.find((l) => l.href === `#/${key}`);
  return link ? { ...link, size } : null;
}
const INFO_ITEMS = ['faq', 'contact', 'terms', 'privacy'].map((k) => footerLink(k, 'sm')).filter(Boolean);
const CAUTION_ITEM = footerLink('notes', 'xs');

/**
 * 項目1行。行全体が押せる（高さ48px以上）。右端に、濃い青の丸に白い ▶。
 * 画面（ready）がまだない項目は、押せない「準備中」の表示にする
 */
function renderItem(item) {
  if (!item) return '';
  const icon = item.icon
    ? `<img class="menu-item__icon" src="/icons/${item.icon}" alt="" width="40" height="40" />`
    : '';
  const label = `${icon}<span class="menu-item__label">${item.label}</span>`;

  if (item.ready === false) {
    return `
      <li><div class="menu-item menu-item--${item.size} is-disabled" aria-disabled="true">
        ${label}<span class="menu-item__badge">準備中</span>
      </div></li>`;
  }
  const attr = item.target ? `href="#/" data-menu-target="${item.target}"` : `href="${item.href}" data-menu-link${item.top ? ' data-menu-top' : ''}`;
  return `
    <li><a class="menu-item menu-item--${item.size}" ${attr}>
      ${label}<span class="menu-item__go" aria-hidden="true"></span>
    </a></li>`;
}

const list = (items) => `<ul class="menu-list">${items.map(renderItem).join('')}</ul>`;

/** メニュー全体のHTML */
function renderMenu() {
  return `
    <header class="top-bar" id="top-bar">
      <a class="top-bar__logo" href="#/">
        <img class="logo-on-dark" src="/design/v4/logo-kawaiku-on-dark.svg" alt="カワイク 川のまちの子育て案内" width="95" height="40" />
        <img class="logo-on-light" src="/design/v4/logo-kawaiku-on-light.svg" alt="" width="95" height="40" />
      </a>
      <button type="button" class="menu-toggle" id="menu-toggle"
              aria-label="メニューを開く" aria-controls="site-menu" aria-expanded="false"><img class="icon-on-dark" src="/design/v3/icon-menu.svg" alt="" width="48" height="48" /><img class="icon-on-light" src="/design/v3/icon-menu-on-light.svg" alt="" width="48" height="48" /></button>
    </header>
    <div class="menu" id="site-menu" role="dialog" aria-modal="true" aria-label="メニュー">
      <div class="menu__backdrop" id="menu-backdrop"></div>
      <div class="menu-panel" id="menu-panel" tabindex="-1">
        <div class="menu-panel-bg" aria-hidden="true"></div>
        <button type="button" class="menu__close" id="menu-close" aria-label="メニューを閉じる"></button>
        <nav class="menu-panel__scroll" aria-label="メニュー">
          ${list([TOP_ITEM])}
          ${list(MAIN_ITEMS)}
          <hr class="menu-divider" />
          ${list(SECTION_ITEMS)}
          <hr class="menu-divider" />
          ${list(INFO_ITEMS)}
          ${list([CAUTION_ITEM])}
        </nav>
      </div>
    </div>
  `;
}

function isMenuOpen() {
  return document.getElementById('site-menu').classList.contains('is-open');
}

function openMenu() {
  document.getElementById('site-menu').classList.add('is-open');
  document.getElementById('menu-toggle').setAttribute('aria-expanded', 'true');
  document.body.classList.add('is-menu-open'); // 後ろの画面がスクロールしないようにする
  // パネルの中にフォーカスを移す（キーボード・読み上げの人のため）
  document.getElementById('menu-panel').focus({ preventScroll: true });
}

function closeMenu() {
  if (!isMenuOpen()) return;
  document.getElementById('site-menu').classList.remove('is-open');
  const toggle = document.getElementById('menu-toggle');
  toggle.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('is-menu-open');
  toggle.focus({ preventScroll: true }); // メニューボタンにフォーカスを戻す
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

/** 指定のセクションまでスクロールする（なければ何もしない） */
function scrollToTarget(id) {
  const target = document.getElementById(id);
  target?.querySelector('details')?.setAttribute('open', ''); // 閉じているセクションなら開く
  target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * 画面を描き終わったあとに main.js から呼ばれる。
 * メニューで選んだセクションがあれば、そこまでスクロールする。
 */
export function scrollToPendingTarget() {
  if (!pendingTarget) return;
  scrollToTarget(pendingTarget);
  pendingTarget = null;
}

/** メニューを body に入れて、ボタンの動きをつける（最初に1回だけ呼ぶ） */
export function mountMenu() {
  document.body.insertAdjacentHTML('beforeend', renderMenu());

  document.getElementById('menu-toggle').addEventListener('click', openMenu);
  document.getElementById('menu-close').addEventListener('click', closeMenu);
  document.getElementById('menu-backdrop').addEventListener('click', closeMenu); // 後ろの暗い所を押しても閉じる
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu();
    keepFocusInPanel(e);
  });

  // 別のページへ移動する項目：メニューを閉じるだけ（移動はリンクが行う）
  document.querySelectorAll('[data-menu-link]').forEach((item) => item.addEventListener('click', closeMenu));

  // 「トップ」：すでにトップなら、画面は切り替わらないので、いちばん上までスクロールする
  document.querySelector('[data-menu-top]')?.addEventListener('click', (e) => {
    if ((location.hash || '#/') === '#/') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  // セクションの項目を押したとき：メニューを閉じて、トップの該当セクションへ移動する
  document.querySelectorAll('[data-menu-target]').forEach((tile) => {
    tile.addEventListener('click', (e) => {
      const id = tile.dataset.menuTarget;
      closeMenu();
      const onTop = (location.hash || '#/') === '#/';
      if (onTop) {
        e.preventDefault(); // すでにトップなら、移動せずスクロールだけ
        scrollToTarget(id);
      } else {
        pendingTarget = id; // 別の画面なら、トップを描いたあとでスクロールする
      }
    });
  });
}
