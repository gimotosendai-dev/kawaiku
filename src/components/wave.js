/*
  波の区切り（セクションとセクションの間・上部バーの下の縁に置く共通の部品）
  SVG の波の形を、requestAnimationFrame で毎回、正弦波（sin）から計算して描き直す。
  形は public/design/v5/README.md の「波」の数字に合わせる：
    1周期 105px（README の76pxでは狭すぎ、140pxでは広すぎたため、中間。中央の列の幅に関係なく、いつも同じ）／上下の幅 約12〜13px／高さ 28px（波の部分だけ。下にベタ塗りを足さない）
  ・動くのは「上下」だけ。横には流れない（山と谷の位置は動かず、高さだけがゆっくり変わる）
  ・波の色は、下のセクションの背景色（below）。上の色（above）は、波の後ろの色
  ・上部バーの波だけは例外：波の線より上（バー側）だけをバーの色で塗り、下は透明（下の内容の上に重なる）
  ・横幅いっぱい。実際の幅を測って描くので、左右の端にすき間は出ない（画面の幅が変わったら測り直す）
  ・画面に見えていない波は、計算を止める（IntersectionObserver）
  ・「視差効果を減らす」設定の人には、動かさず、静止した波を1回だけ描く
*/

export const WAVE_H = 28;       // 波の高さ（px）。24〜32 の範囲。main.css の --wave-h と同じ値
const BASE = WAVE_H / 2;        // 波の中心の高さ
const PERIOD_PX = 105;          // 1周期の長さ（px）。76px は狭すぎ、140px は広すぎたので、その中間
const FIXED = 4;                // 固定の山の高さ（px）
const SWING = 5.5;              // 上下に揺れる幅（px）。最大の山は約6.8px＝上下で約13px
const STATIC_AMP = 6.25;        // 静止した波の山の高さ（px）＝上下で約12.5px
const STEP = 6;                 // 点を打つ間隔（細かいほど、なめらか）
const PERIOD_MS = 4500;         // 1往復の時間（ミリ秒）

let defaultWidth = 480;         // 測る前の仮の横幅（px）

/** 波1本のHTML。above：上の色、below：下の色（どちらも CSS の値。省略すると CSS 側で決める） */
export function renderWave(above = null, below = null, extraClass = '') {
  const vars = [above && `--wave-above:${above}`, below && `--wave-below:${below}`].filter(Boolean).join(';');
  return `
    <div class="wave ${extraClass}" aria-hidden="true"${vars ? ` style="${vars}"` : ''}>
      <svg viewBox="0 0 ${defaultWidth} ${WAVE_H}" preserveAspectRatio="none" focusable="false"><path d=""/></svg>
    </div>`;
}

/** 揺れ swing（-1〜1）のときの、横幅 width の波の path を作る。swing が null なら、静止した形。
    全部の波で、この同じ関数・同じ数値を使う。
    形：固定の山（sin）に、「cos の山 × 揺れ」を足す。山と谷の位置は動かない（横に流れない） */
function buildPath(width, swing, fillAbove = false) {
  const k = (Math.PI * 2) / PERIOD_PX;
  let d = '';
  for (let x = -STEP; x <= width + STEP; x += STEP) {
    const y =
      swing === null
        ? BASE + STATIC_AMP * Math.sin(k * x)
        : BASE + FIXED * Math.sin(k * x) + SWING * swing * Math.cos(k * x);
    d += `${d ? 'L' : 'M'}${x},${y.toFixed(2)}`;
  }
  // 線の下を閉じる（下の色で塗る。高さは波の部分だけ）。上部バーの波は、線の上を閉じる（上だけ塗る）
  return fillAbove ? `${d}L${width + STEP},0L${-STEP},0Z` : `${d}L${width + STEP},${WAVE_H}L${-STEP},${WAVE_H}Z`;
}

let observer = null;      // 前の画面の波を見ていた observer
let onResize = null;      // 画面の幅が変わったときの測り直し

/** 画面の中の波に動きをつける（画面を描いたあとに毎回呼ぶ） */
export function setupWaves() {
  observer?.disconnect();
  if (onResize) window.removeEventListener('resize', onResize);
  const waves = [...document.querySelectorAll('.wave')];
  if (waves.length === 0) return;
  const pathOf = (wave) => wave.querySelector('path');
  const widths = new Map();   // 波ごとの、実際の横幅（1周期をどの波もいつも76pxにするため、1本ずつ測る）

  const measure = () => {
    waves.forEach((w) => {
      const width = Math.round(w.clientWidth) || defaultWidth;
      widths.set(w, width);
      w.querySelector('svg').setAttribute('viewBox', `0 0 ${width} ${WAVE_H}`);
    });
    defaultWidth = widths.get(waves[0]);
  };
  /** 全部の波を、揺れ swing で描く（同じ幅の波は、計算を使い回す） */
  const draw = (list, swing) => {
    const cache = new Map();
    list.forEach((w) => {
      const width = widths.get(w);
      const above = w.classList.contains('wave--topbar');   // 上部バーの波は、上側を塗る
      const key = `${width}-${above}`;
      if (!cache.has(key)) cache.set(key, buildPath(width, swing, above));
      pathOf(w).setAttribute('d', cache.get(key));
    });
  };
  measure();

  // 静止した波：1回だけ描く（「視差効果を減らす」設定の人用）
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    draw(waves, null);
    onResize = () => {
      measure();
      draw(waves, null);
    };
    window.addEventListener('resize', onResize);
    return;
  }

  const visible = new Set();   // いま画面に見えている波
  let raf = 0;
  const tick = (now) => {
    draw(visible, Math.sin((now / PERIOD_MS) * Math.PI * 2));
    raf = visible.size ? requestAnimationFrame(tick) : 0;   // 見えている波がなければ止める
  };

  draw(waves, 0);
  observer = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
    if (visible.size && !raf) raf = requestAnimationFrame(tick);
  });
  waves.forEach((w) => observer.observe(w));
  onResize = measure;
  window.addEventListener('resize', onResize);
}
