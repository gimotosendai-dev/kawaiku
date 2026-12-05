/*
  セクションの見出し
  見出しは文字ではなく、public/design/v5/heading-◯◯.svg（日本語＋英語の小見出しが入った画像）を中央に置く。
  alt には、見出しの文章を入れる（読み上げ・画像が読めないとき用）。
  キャラ（chara-◯◯.svg）は、つぶやきの文字がSVGにもう入っているので、SVGだけを置く（飾りなので aria-hidden）。
  キャラの位置は side で決める：'right' なら見出しの右横、'left' なら左横。見出しと同じ高さの中央に置く
  （見出しの上に余計な高さを作らないよう、場所はとらず、重ねて置く）。
*/
import { esc } from '../utils/format.js';

/**
 * @param heading 見出しSVGの名前（heading-◯◯.svg の「◯◯」）
 * @param alt     見出しの文章（alt に入れる）
 * @param chara   キャラの名前（chara-◯◯.svg の「◯◯」）。省略するとキャラなし
 * @param side    キャラを置く側（'right' | 'left'）
 * @param small   true なら、キャラを約60%の大きさにする（子どものキャラ用）
 * @param edge    true なら、キャラを見出しの横ではなく、中央の列の端（side の側）に寄せる。高さは見出しとそろえたまま
 */
export function renderSectionHead({ heading, alt, chara = null, side = 'right', small = false, edge = false }) {
  const deco = chara
    ? `<img class="sec-head__chara motion-chara sec-head__chara--${side === 'left' ? 'left' : 'right'}${small ? ' sec-head__chara--small' : ''}" src="/design/v5/chara-${esc(chara)}.svg" alt="" aria-hidden="true" />`
    : '';
  return `
    <header class="sec-head${edge ? ' sec-head--edge' : ''}">
      <div class="sec-head__row">
        <h2 class="sec-head__title"><img src="/design/v5/heading-${esc(heading)}.svg" alt="${esc(alt)}" /></h2>
        ${deco}
      </div>
    </header>`;
}
