/*
  背景の飾り（川・しずく・飾り・キャラ）
  画面に固定した（position: fixed）1枚の「背景の層」を、最初に1回だけ body に入れる（main.js から mountBackground() を呼ぶ）。
  スクロールしても背景は動かず、本文（白い板）だけが動く。層は板の後ろに置き、押せない（pointer-events: none）。
  素材は public/design/v3/ にある。説明は、その中の README.md。
  位置や大きさは、下の表の数字を変えれば変わる。色は tokens.css、動きは main.css で決めている。

  飾り（deco-01〜06）：画面の四隅と端に大きめに置いて、半分くらい画面の外にはみ出させる
    side：'l'（左端）か 'r'（右端）　y：画面の上から何%の位置か（マイナスや100%近くは、上下にもはみ出す）
    s：スマホでの幅(px。100〜140)　sp：パソコンでの幅(px。160〜240)
    dur：ゆらゆらの1往復の秒数　delay：始まる時間のずれ（秒）
  キャラ（chara-drop-01〜05）：小さく散らす。同じキャラを2回使ってよい
    x・y：画面の左から・上から何%の位置か
    cs：スマホでの幅(28〜40px)　cp：パソコンでの幅(40〜56px)
    dur：ふよふよの1往復の秒数(4〜7)　delay：始まる時間のずれ　amp：上下に動く幅(6〜10px)
*/

const DIR = '/design/v3/';

const DECOS = [
  { n: 1, side: 'l', y: -4, s: 120, sp: 200, dur: 9, delay: 0 },
  { n: 3, side: 'r', y: 0, s: 110, sp: 180, dur: 11, delay: -4 },
  { n: 5, side: 'l', y: 34, s: 100, sp: 160, dur: 10, delay: -2 },
  { n: 6, side: 'r', y: 64, s: 130, sp: 220, dur: 12, delay: -6 },
  { n: 4, side: 'l', y: 90, s: 140, sp: 240, dur: 9.5, delay: -3 },
  { n: 2, side: 'r', y: 88, s: 110, sp: 200, dur: 10.5, delay: -7 },
];

const CHARAS = [
  { n: 1, x: 6, y: 16, cs: 34, cp: 48, dur: 5, delay: 0, amp: 8 },
  { n: 2, x: 92, y: 26, cs: 30, cp: 44, dur: 6.5, delay: -1.5, amp: 7 },
  { n: 3, x: 48, y: 6, cs: 38, cp: 56, dur: 4.5, delay: -3, amp: 10 },
  { n: 4, x: 14, y: 46, cs: 28, cp: 40, dur: 5.5, delay: -2, amp: 6 },
  { n: 5, x: 80, y: 52, cs: 40, cp: 52, dur: 7, delay: -4, amp: 9 },
  { n: 2, x: 30, y: 72, cs: 32, cp: 44, dur: 4, delay: -1, amp: 7 },
  { n: 3, x: 88, y: 78, cs: 36, cp: 50, dur: 6, delay: -5, amp: 8 },
  { n: 4, x: 56, y: 90, cs: 30, cp: 42, dur: 5, delay: -2.5, amp: 6 },
];

function renderDeco(d) {
  const style = `--y:${d.y}%;--s:${d.s}px;--sp:${d.sp}px;--dur:${d.dur}s;--delay:${d.delay}s`;
  return `<img class="bg-deco bg-deco--${d.side}" style="${style}" src="${DIR}deco-0${d.n}.svg" alt="" />`;
}

function renderChara(c) {
  // 中身（SVG）は、あとで fetch で読み込んで入れる（しずくだけを動かすため、<img> ではなく直接入れる）
  const style = `--x:${c.x}%;--y:${c.y}%;--cs:${c.cs}px;--cp:${c.cp}px;--dur:${c.dur}s;--delay:${c.delay}s;--amp:${c.amp}px`;
  return `<div class="bg-chara" style="${style}" data-chara="${c.n}"></div>`;
}

/** キャラのSVGを読み込んで入れる。失敗しても飾りなので、何もしない */
function loadCharas(layer) {
  layer.querySelectorAll('[data-chara]').forEach(async (box) => {
    try {
      const res = await fetch(`${DIR}chara-drop-0${box.dataset.chara}.svg`);
      if (!res.ok) return;
      box.innerHTML = await res.text();
    } catch {
      /* 読み込めなくても、画面の動作には関係ない */
    }
  });
}

/** 背景の層を body の先頭に入れる（最初に1回だけ呼ぶ） */
export function mountBackground() {
  const html = `
    <div class="bg-layer" aria-hidden="true">
      <div class="bg-river">
        <img class="bg-river__img" src="${DIR}bg-river.svg" alt="" />
        <img class="bg-river__drops" src="${DIR}bg-river-drops.svg" alt="" />
      </div>
      ${DECOS.map(renderDeco).join('')}
      ${CHARAS.map(renderChara).join('')}
    </div>
  `;
  document.body.insertAdjacentHTML('afterbegin', html);
  loadCharas(document.querySelector('.bg-layer'));
}
