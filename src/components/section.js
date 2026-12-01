/*
  トップの「見出しの帯＋枠」で囲んだセクション
  - 見出しの帯：そのセクションの淡い色の背景、左にメニューと同じアイコン（白い丸のバッジの中）、セクション名
  - 中身は白い背景。帯と中身の間に横線を1本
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
 * @param options.body        中身の HTML
 */
export function renderSection({ id, color, icon, title, sub = null, collapsible = true, body }) {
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
