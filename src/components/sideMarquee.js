/*
  左のカラム（インタビュー・PR）の「流れる動き」。幅1280px以上で、動きを減らす設定ではないときだけ。
  ・カードを、列の数（2列／1800px以上は3列）に、順番に配る（1枚目→1列目、2枚目→2列目…）。インタビュー2つ→PR1つの並びは、そのまま
  ・1列目は上へ、2列目は下へ、3列目は上へ、ゆっくり流れる。カード1枚が流れるのに約25秒
  ・途切れないよう、列の中身をもう1組コピーしてつなげる（コピーは aria-hidden と tabindex="-1" で、読み上げ・Tab 移動から外す）
  ・列にマウスを乗せる／キーボードでカードを選ぶと、その列は止まる（CSS の :hover / :focus-within）
  ・一時停止ボタン（aria-pressed）で、全部の列を止める／動かす
  ・動くのは transform だけ（CSS アニメーション）。画面に見えていないときは止める（IntersectionObserver）
  ・動かない条件のときは、コピーを出さず、今までの動かない一覧（列に分けただけ）のまま
*/
const SECONDS_PER_CARD = 25; // カード1枚が流れるのにかかる秒数
const MQ_WIDE = window.matchMedia('(min-width: 1280px)');
const MQ_MOTION = window.matchMedia('(prefers-reduced-motion: no-preference)');
const MQ_3COL = window.matchMedia('(min-width: 1800px)');

let observer = null;
let cardHtml = []; // 最初の（1列の）カードのHTML。列の数が変わるたびに、ここから作り直す

/** 列の数に合わせて、カードを配り直す */
function build(block) {
  const list = block.querySelector('#side-list');
  if (!list) return;
  const n = MQ_3COL.matches ? 3 : 2;
  const marquee = MQ_WIDE.matches && MQ_MOTION.matches;
  const cols = Array.from({ length: n }, () => []);
  cardHtml.forEach((html, i) => cols[i % n].push(html));

  list.style.setProperty('--cols', n);
  list.classList.add('side-cols');
  list.innerHTML = cols
    .map((cards, c) => {
      const dir = c % 2 === 0 ? 'up' : 'down'; // 1列目は上へ、2列目は下へ、3列目は上へ
      const set = `<div class="side-col__set">${cards.join('')}</div>`;
      // コピーの組：読み上げと Tab から外す
      const clone = marquee
        ? set.replace('class="side-col__set"', 'class="side-col__set" aria-hidden="true"').replace(/<button /g, '<button tabindex="-1" ')
        : '';
      return `<div class="side-col side-col--${dir}" style="--dur:${cards.length * SECONDS_PER_CARD}s"><div class="side-col__track">${set}${clone}</div></div>`;
    })
    .join('');

  block.classList.toggle('is-marquee', marquee);
  const pause = block.querySelector('#side-pause');
  if (pause) pause.hidden = !marquee;

  // 画面に見えていない列は止める
  observer?.disconnect();
  observer = new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle('is-visible', e.isIntersecting));
  });
  list.querySelectorAll('.side-col').forEach((col) => observer.observe(col));
}

/** 左のカラムを描いたあとに1回呼ぶ */
export function setupSideMarquee() {
  const block = document.querySelector('.side-block--mixed');
  if (!block) return;
  const list = block.querySelector('#side-list');
  cardHtml = [...list.children].map((el) => el.outerHTML);

  const pause = block.querySelector('#side-pause');
  pause?.addEventListener('click', () => {
    const paused = pause.getAttribute('aria-pressed') !== 'true';
    pause.setAttribute('aria-pressed', String(paused));
    block.classList.toggle('is-paused', paused);
  });

  build(block);
  [MQ_WIDE, MQ_MOTION, MQ_3COL].forEach((mq) => mq.addEventListener('change', () => build(block)));
}
