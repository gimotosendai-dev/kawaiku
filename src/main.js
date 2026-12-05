/*
  画面の切り替え（ハッシュルーティング）
  URL の「#」より後ろを見て、どの画面を表示するかを決める。
    #/              → トップ
    #/events?age=8  → さがす（?より後ろは絞り込みの条件）
    #/event/ev001   → イベント詳細（ev001 がイベントのID）
    #/facility/sukusuku → 支援センター詳細
    #/newsletter/nl001  → おたより
    #/notice/nt001      → お知らせ詳細
    #/map          → なくなった画面。トップへ移す
    #/faq #/contact #/terms #/privacy #/notes → 固定ページ（背景は単色）
  「#」より後ろが変わってもページの再読み込みは起きないので、切り替えが速い。
*/
import { renderTop, setupTop } from './pages/top.js';
import { renderEvent } from './pages/event.js';
import { renderEvents, setupEvents } from './pages/events.js';
import { renderFacility } from './pages/facility.js';
import { renderNewsletter } from './pages/newsletter.js';
import { renderNotice } from './pages/notice.js';
import { staticPage, setupStaticPage } from './pages/staticPage.js';
import { renderNotFound } from './pages/not-found.js';
import { mountMenu, scrollToPendingTarget } from './components/menu.js';
import { setupUpdateBanner } from './components/updateBanner.js';
import { renderSideLists } from './components/sideLists.js';
import { setupDetailCards } from './components/detailModal.js';
import { setupWaves } from './components/wave.js';
import { setupSideMarquee } from './components/sideMarquee.js';
import { setupListModal } from './components/listModal.js';

// 画面を描く場所（index.html の <main id="app">）
const app = document.getElementById('app');

// URL の形と、そのとき使う画面の関数の対応表
// :id の部分は何でもよく、画面の関数に params.id として渡される
// setup は「画面を描いたあとに動かす処理」（ボタンの動きなど）。ない画面は書かなくてよい
const routes = [
  { path: '/', render: renderTop, setup: setupTop },
  { path: '/events', render: renderEvents, setup: setupEvents },
  { path: '/event/:id', render: renderEvent },
  { path: '/facility/:id', render: renderFacility },
  { path: '/newsletter/:id', render: renderNewsletter },
  { path: '/notice/:id', render: renderNotice },
  // 固定ページ
  { path: '/faq', render: staticPage('faq'), setup: setupStaticPage },
  { path: '/contact', render: staticPage('contact'), setup: setupStaticPage },
  { path: '/terms', render: staticPage('terms'), setup: setupStaticPage },
  { path: '/privacy', render: staticPage('privacy'), setup: setupStaticPage },
  { path: '/notes', render: staticPage('notes'), setup: setupStaticPage },
];

/**
 * 今のURLの形が、対応表の path に合うか調べる
 * 合えば { id: 'ev001' } のような値を、合わなければ null を返す
 */
function matchRoute(routePath, currentPath) {
  const routeParts = routePath.split('/');
  const currentParts = currentPath.split('/');
  if (routeParts.length !== currentParts.length) return null;

  const params = {};
  for (let i = 0; i < routeParts.length; i++) {
    if (routeParts[i].startsWith(':')) {
      // :id のような部分は、その位置の文字を値として取り出す
      params[routeParts[i].slice(1)] = decodeURIComponent(currentParts[i]);
    } else if (routeParts[i] !== currentParts[i]) {
      return null;
    }
  }
  return params;
}

/** 今のURLに合わせて画面を描き直す */
async function router() {
  // 「#/event/ev001」→「/event/ev001」。「#」がなければトップ扱い
  // 「?」より前が画面の場所、「?」より後ろは絞り込みなどの条件（#/events?age=8 など）
  const hash = location.hash.slice(1) || '/';
  // あそびの地図はなくなったので、#/map に来た人はトップへ移す（履歴には残さない）
  if (hash === '/map' || hash.startsWith('/map?')) {
    location.replace('#/');
    return;
  }
  const [path, queryString = ''] = hash.split('?');
  const query = new URLSearchParams(queryString);

  for (const route of routes) {
    const params = matchRoute(route.path, path);
    if (params) {
      app.classList.toggle('app--bleed', route.path === '/'); // トップだけ、セクションの背景を横いっぱいに敷く
      app.innerHTML = await route.render(params, query);
      route.setup?.(params, query); // setup がある画面だけ実行する
      setupWaves(); // 上部バーとセクションの波（画面を描くたびに、測り直して動かす）
      window.scrollTo(0, 0); // 画面が変わったら一番上から表示
      scrollToPendingTarget(); // メニューで選んだセクションがあれば、そこまで移動
      return;
    }
  }
  app.innerHTML = renderNotFound();
}

// メニュー（右のカラム・スマホのモーダル）を、最初に1回だけ入れる
mountMenu().catch((err) => console.error('メニューを描けませんでした', err));
// 左のカラム（インタビューとPR）。データを読み込んでから入れる。失敗しても画面は動かす
setupDetailCards();
setupListModal();
renderSideLists()
  .then((html) => {
    document.getElementById('side-left').innerHTML = html;
    setupSideMarquee(); // 1280px以上で、列ごとにゆっくり流す
  })
  .catch((err) => console.error('左のカラムを描けませんでした', err));

// 通信を預かる仕組み（Service Worker）を登録し、新しい版が出たときのお知らせを用意する
setupUpdateBanner();

// 「#」より後ろが変わったとき、最初に開いたときに画面を描く
window.addEventListener('hashchange', router);

/** 最初の読み込み中の表示（index.html の #kw-loading）を消す。2回目以降の画面切り替えでは出さない */
function hideLoading() {
  document.getElementById('kw-loading')?.remove();
}
// 画面を描き終わったら、すぐに消す（演出のために待たせない）。失敗したときも消す
router().finally(hideLoading);
