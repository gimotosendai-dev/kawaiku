/*
  詳細モーダル（協力者も、取材レポートも、同じ形）
  上から：写真 → 名前（取材レポートはタイトル。PRなら横に tag-pr.svg）→ 施設名と日付（取材レポートのみ）→ 水色の点線
        → 本文 → インスタと電話のボタン（協力者のみ。URLの文字は出さない）
  一覧モーダルの中のカードから開いたときは、一覧の上に重なり、左上の「戻る」で一覧に戻る
  HTML 標準の <dialog> を使うので、Esc キー・フォーカスの閉じ込めは自動。後ろの暗い所を押しても閉じる。
  開いている間は、後ろの画面がスクロールしない（body に is-modal-open をつける）。
  トップの「おすすめ」と、あそびの地図（#/map）で共通。

  画面ごとに違うデータ（協力者・取材レポート）は、まず「詳細用のデータ」（detail）にそろえてから渡す：
    sponsorDetail(協力者) / reportDetail(取材レポート, 施設)
*/
import { esc } from '../utils/format.js';
import { formatDate } from '../utils/date.js';
import { safeUrl, externalLinkAttrs } from '../utils/sponsor.js';
import { telHref } from '../utils/format.js';

let dialog = null;
let detailMap = {}; // { sp001: {...}, rp001: {...} }。画面を描くときに setDetails で渡される

/** 協力者 → 詳細用のデータ */
export function sponsorDetail(s) {
  return {
    id: s.id,
    type: 'sponsor',
    title: s.name,
    subtitle: '',
    logo_url: s.logo_url,
    main_image_url: s.main_image_url,
    sub_image_urls: s.sub_image_urls ?? [],
    body: s.description,
    is_pr: !!s.is_pr,
    sponsor: s, // リンクの data-sponsor-id に使う
  };
}

/** 取材レポート → 詳細用のデータ（facility はその施設。なくてもよい） */
export function reportDetail(r, facility) {
  return {
    id: r.id,
    type: 'report',
    title: r.title,
    subtitle: [facility?.name, r.date ? formatDate(r.date) : ''].filter(Boolean).join('　'),
    logo_url: null,
    main_image_url: r.main_image_url,
    sub_image_urls: r.sub_image_urls ?? [],
    body: r.body,
    is_pr: false,
    sponsor: null,
  };
}

/**
 * 画像が見つからない・読み込めないときは、壊れた画像のマークを出さず、その枠ごと取り除く。
 * メイン画像・ロゴは画像だけ、サブ画像は1枚分の枠（li）を取り除く。サブ画像が全部なくなったら、並びの枠（ul）も取り除く。
 */
function removeBrokenImage(img) {
  const box = img.closest('li');
  const list = box?.parentElement;
  (box ?? img).remove();
  if (list && list.children.length === 0) list.remove();
}

/** 今の画面で使う詳細のデータを覚えておく（カードの data-detail-open から探すため） */
export function setDetails(list) {
  detailMap = Object.fromEntries(list.map((d) => [d.id, d]));
}

/** 詳細のデータを追加する（左のカラムなど、画面とは別に読み込む分。すでにあるものは上書き） */
export function addDetails(list) {
  Object.assign(detailMap, Object.fromEntries(list.map((d) => [d.id, d])));
}

/**
 * モーダルの中身
 * ・インタビュー：写真、タイトル、施設名と日付、本文
 * ・PR：写真、店名（横に「PR」の札 tag-pr.svg）、紹介文、インスタと電話のボタン（URLの文字は出さない）
 */
function renderContent(d) {
  const links = [];
  if (d.sponsor) {
    const insta = safeUrl(d.sponsor.links?.instagram);
    if (insta) {
      links.push(`<a class="detail-modal__link" href="${esc(insta)}" ${externalLinkAttrs(d.sponsor)}>
        <img src="/icons/sns/instagram.svg" alt="" width="24" height="24" />Instagram<span class="sr-only">（外部サイトが開きます）</span></a>`);
    }
    if (d.sponsor.phone) {
      links.push(`<a class="detail-modal__link" href="${esc(telHref(d.sponsor.phone))}">
        <img src="/design/v5/icon-phone.svg" alt="" width="24" height="24" />電話する</a>`);
    }
  }
  return `
    <div class="detail-modal__inner">
      ${d.main_image_url ? `<img class="detail-modal__main" src="${esc(d.main_image_url)}" alt="" />` : ''}
      <div class="detail-modal__head">
        <h2 class="detail-modal__name" id="detail-modal-title">${esc(d.title)}</h2>
        ${d.is_pr ? '<img class="detail-modal__prtag" src="/design/v5/tag-pr.svg" alt="PR（広告）" />' : ''}
      </div>
      ${d.subtitle ? `<p class="detail-modal__sub">${esc(d.subtitle)}</p>` : ''}
      <hr class="detail-modal__rule" />
      <p class="detail-modal__text">${esc(d.body)}</p>
      ${links.length ? `<div class="detail-modal__links">${links.join('')}</div>` : ''}
    </div>
  `;
}

// 開いているモーダルの数。1つでも開いている間は、後ろの画面をスクロールさせない（一覧の上に詳細を重ねても、正しく数える）
let openCount = 0;
export function lockBody() {
  openCount += 1;
  document.body.classList.add('is-modal-open');
}
export function unlockBody() {
  openCount = Math.max(0, openCount - 1);
  if (openCount === 0) document.body.classList.remove('is-modal-open');
}

/** モーダルを開く。fromList が true のとき（一覧の中のカードから開いたとき）は、左上に「戻る」を出す。一覧の上に重なって開く */
export function openDetailModal(d, { fromList = false } = {}) {
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.className = 'detail-modal';
    dialog.setAttribute('aria-labelledby', 'detail-modal-title');
    document.body.appendChild(dialog);
    // 後ろの暗い所（dialog 自身）を押したら閉じる
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
    // 画像の読み込みに失敗したとき（error は上に伝わらないので、キャプチャ段階で受ける）
    dialog.addEventListener('error', (e) => e.target instanceof HTMLImageElement && removeBrokenImage(e.target), true);
    dialog.addEventListener('close', unlockBody); // Esc・戻る・×・後ろを押す、どれで閉じても通る
  }
  dialog.innerHTML = `
    ${fromList ? '<button type="button" class="detail-modal__back" data-detail-back><span aria-hidden="true">←</span> 戻る</button>' : ''}
    <button type="button" class="detail-modal__close" aria-label="閉じる"></button>
    <div class="detail-modal__scroll">${renderContent(d)}</div>
  `;
  dialog.querySelector('.detail-modal__close').addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-detail-back]')?.addEventListener('click', () => dialog.close()); // 閉じると、下の一覧が見える
  lockBody();
  dialog.showModal();
  dialog.querySelector('.detail-modal__scroll').scrollTop = 0;
  // すでに失敗している画像（読み込みが終わっているのに、幅が0のもの）も取り除く
  dialog.querySelectorAll('.detail-modal__scroll img').forEach((img) => {
    if (img.complete && img.naturalWidth === 0) removeBrokenImage(img);
  });
}

/**
 * [data-detail-open] のカードを押したら、モーダルを開く。
 * 画面が切り替わっても、左のカラムのように残るカードがあるので、
 * 「ページ全体で押されたものを見る」方式（イベント委譲）にして、最初の1回だけ登録する。
 */
let delegated = false;
export function setupDetailCards() {
  if (delegated) return;
  delegated = true;
  document.addEventListener('click', (e) => {
    const card = e.target.closest?.('[data-detail-open]');
    if (!card) return;
    const d = detailMap[card.dataset.detailOpen];
    if (d) openDetailModal(d, { fromList: !!card.closest('.list-modal') });
  });
}
