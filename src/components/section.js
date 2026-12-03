/*
  トップの「見出しの帯＋枠」で囲んだセクション
  - 見出し：角丸のラベル（左右に余白）の中に、メニューと同じアイコン・セクション名・日付を入れる。ラベルの色は --heading-bg
  - 中身は白い背景。帯と中身の間に横線を1本
  - framed を false にすると、白い板も枠も帯もなくす（トップの「今日・近日のイベント」用）。
    見出しは濃い背景の上に直接置く
  - collapsible が true のセクションは、見出しの右の ∧／∨ で中身を閉じられる
    （HTML 標準の <details> を使うので、JavaScript なしで開閉できる。最初は開いた状態）
*/
import { esc } from '../utils/format.js';

/**
 * @param options.id          セクションの id（メニューからの移動先）
 * @param options.color       セクションの色（tokens.css の --section-◯◯ の「◯◯」）
 * @param options.icon        public/icons/ のアイコンのファイル名
 * @param options.title       セクション名
 * @param options.sub         見出しの横に出す小さな文字（日付など）。省略すると出さない（空文字なら、あとで書き換えられる枠だけ作る）
 * @param options.collapsible 開閉ボタンをつけるか
 * @param options.framed      枠と見出しの帯をつけるか（false なら背景の上に直接置く）
 * @param options.body        中身の HTML
 */
export function renderSection({ id, color, icon, title, sub = null, collapsible = true, framed = true, body }) {
  // 枠なし：見出しを背景の上に直接置く
  if (!framed) {
    const head = `
      <span class="box__badge" aria-hidden="true"><img class="box__icon" src="/icons/${esc(icon)}" alt="" width="24" height="24" /></span>
      <h2 class="box__title">${esc(title)}${sub !== null ? ` <span class="box__sub">${esc(sub)}</span>` : ''}</h2>
      ${collapsible ? '<span class="box__toggle" aria-hidden="true"></span>' : ''}
    `;
    const inner = collapsible
      ? `<details class="open__details" open>
           <summary class="open__head">${head}</summary>
           <div class="open__body">${body}</div>
         </details>`
      : `<div class="open__head">${head}</div>
         <div class="open__body">${body}</div>`;
    return `<section class="section section--open" id="${esc(id)}">${inner}</section>`;
  }

  const head = `
    <span class="box__badge" aria-hidden="true"><img class="box__icon" src="/icons/${esc(icon)}" alt="" width="24" height="24" /></span>
    <h2 class="box__title">${esc(title)}${sub !== null ? ` <span class="box__sub">${esc(sub)}</span>` : ''}</h2>
    ${collapsible ? '<span class="box__toggle" aria-hidden="true"></span>' : ''}
  `;

  const inner = collapsible
    ? `<details class="box__details" open>
         <summary class="box__head">${head}</summary>
         <div class="box__body">${body}</div>
       </details>`
    : `<div class="box__head">${head}</div>
       <div class="box__body">${body}</div>`;

  return `<section class="section box box--${esc(color)}" id="${esc(id)}">${inner}</section>`;
}
