/*
  セクションの見出し
  日本語（太字・#1E4558）の下に、英語の小見出し（大文字）。
  見出しの横に、キャラとつぶやき（「ナニカアル？」など）を置く。キャラとつぶやきは飾りなので aria-hidden。
  on が 'dark' のときは、濃い背景の上なので文字を白にする（背景が #5F93A5・#2C5B75 のセクション）。
*/
import { esc } from '../utils/format.js';

/**
 * @param ja    日本語の見出し
 * @param en    英語の小見出し（大文字で書く）
 * @param chara キャラの素材（v5 の chara-◯◯.svg の「◯◯」）。省略するとキャラなし
 * @param say   つぶやき（仮の文字）
 * @param on    'dark' なら白い文字
 */
export function renderSectionHead({ ja, en, chara = null, say = '', on = 'light' }) {
  const deco = chara
    ? `<div class="sec-head__deco" aria-hidden="true">
         ${say ? `<span class="sec-head__say">${esc(say)}</span>` : ''}
         <img src="/design/v5/chara-${esc(chara)}.svg" alt="" height="48" />
       </div>`
    : '';
  return `
    <header class="sec-head${on === 'dark' ? ' sec-head--dark' : ''}">
      <div>
        <h2 class="sec-head__ja">${esc(ja)}</h2>
        <p class="sec-head__en" lang="en">${esc(en)}</p>
      </div>
      ${deco}
    </header>`;
}
