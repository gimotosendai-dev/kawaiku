/*
  画面の切り替え（ハッシュルーティング）
  URL の「#」より後ろを見て、どの画面を表示するかを決める。
    #/              → トップ
    #/events?age=8  → さがす（?より後ろは絞り込みの条件）
    #/event/ev001   → イベント詳細（ev001 がイベントのID）
    #/facility/sukusuku → 支援センター詳細
    #/newsletter/nl001  → おたより
    #/notice/nt001      → お知らせ詳細
  「#」より後ろが変わってもページの再読み込みは起きないので、切り替えが速い。
*/
import { renderTop, setupTop } from './pages/top.js';
import { renderEvent } from './pages/event.js';
import { renderEvents, setupEvents } from './pages/events.js';
import { renderFacility } from './pages/facility.js';
import { renderNewsletter } from './pages/newsletter.js';
import { renderNotice } from './pages/notice.js';
import { renderNotFound } from './pages/not-found.js';
import { mountMenu, scrollToPendingTarget } from './components/menu.js';
import { setupUpdateBanner } from './components/updateBanner.js';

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
  const [path, queryString = ''] = hash.split('?');
  const query = new URLSearchParams(queryString);

  for (const route of routes) {
    const params = matchRoute(route.path, path);
    if (params) {
      app.innerHTML = await route.render(params, query);
      route.setup?.(params, query); // setup がある画面だけ実行する
      window.scrollTo(0, 0); // 画面が変わったら一番上から表示
      scrollToPendingTarget(); // メニューで選んだセクションがあれば、そこまで移動
      return;
    }
  }
  app.innerHTML = renderNotFound();
}

// メニュー（全画面共通）を最初に1回だけ入れる
mountMenu();

// 通信を預かる仕組み（Service Worker）を登録し、新しい版が出たときのお知らせを用意する
setupUpdateBanner();

// 「#」より後ろが変わったとき、最初に開いたときに画面を描く
window.addEventListener('hashchange', router);
router();
