/*
  あそびの地図（#/map）
  大きなキャンバスの上を、指やマウスで上下左右に動かして、取材レポートと協力者のカードを見て回る。
  - 最初はキャンバスの中央。離すと少しすべって止まり、端より先には行かない
  - 地図の中では、ページ全体はスクロールしない（body.is-map。main.css）
  - 画面の端の「一覧で見る」ボタンで、同じカードを縦に並べた表示に切り替えられる（動かせない人のため）
  - カードを押すと、詳細のモーダル（components/detailModal.js）が開く。モーダルは、トップの「おすすめ」と同じもの
  カードの並べ方（位置）は utils/mapLayout.js。毎回同じ並びになる。
*/
import { getReports, getSponsors, getFacilities } from '../data/index.js';
import { getToday } from '../utils/date.js';
import { esc } from '../utils/format.js';
import { buildLayout } from '../utils/mapLayout.js';
import { safeUrl, externalLinkAttrs } from '../utils/sponsor.js';
import { setDetails, sponsorDetail, reportDetail, setupDetailCards } from '../components/detailModal.js';

const DESIGN = '/design/v3';

/** 取材レポートのカード：左上にキャラと「みてね！」、写真（4:3・白い枠）、タイトルの帯、施設名、タグ */
function renderReportCard(r, facility, pos) {
  const tags = (r.tags ?? []).map((t) => `<span class="tag">${esc(t)}</span>`).join('');
  return `
    <article class="map-card map-card--report" style="--x:${pos.x}px;--y:${pos.y}px;--h:${pos.h}px">
      <button type="button" class="map-card__open" data-detail-open="${esc(r.id)}">
        <span class="map-card__chara" aria-hidden="true">
          <img src="${DESIGN}/chara-drop-02.svg" alt="" width="44" />
          <span class="map-card__bubble">みてね！</span>
        </span>
        <span class="map-card__photo"><img src="${esc(r.main_image_url)}" alt="" loading="lazy" /></span>
        <span class="map-card__band">${esc(r.title)}</span>
        <span class="map-card__facility">${esc(facility?.name ?? '')}</span>
        <span class="map-card__tags">${tags}</span>
      </button>
    </article>`;
}

/** 協力者のカード：ロゴと名前 → 点線 → メイン画像（4:3）→ 短い紹介文（3行まで）→ Instagram のリンク */
function renderSponsorCard(s, pos) {
  const logo = s.logo_url ? `<img class="map-card__logo" src="${esc(s.logo_url)}" alt="" width="36" height="36" />` : '';
  const insta = safeUrl(s.links?.instagram);
  return `
    <article class="map-card map-card--sponsor${s.is_pr ? ' map-card--pr' : ''}" style="--x:${pos.x}px;--y:${pos.y}px;--h:${pos.h}px">
      ${s.is_pr ? '<span class="pr-badge" aria-label="広告">PR</span>' : ''}
      <button type="button" class="map-card__open" data-detail-open="${esc(s.id)}">
        <span class="map-card__head">${logo}<span class="map-card__name">${esc(s.name)}</span></span>
        <span class="map-card__rule" aria-hidden="true"></span>
        <span class="map-card__photo map-card__photo--plain"><img src="${esc(s.main_image_url)}" alt="" loading="lazy" /></span>
        <span class="map-card__text">${esc(s.summary)}</span>
      </button>
      ${
        insta
          ? `<a class="map-card__insta" href="${esc(insta)}" ${externalLinkAttrs(s)}><img src="/icons/sns/instagram.svg" alt="" width="20" height="20" />Instagram</a>`
          : ''
      }
    </article>`;
}

export async function renderMap() {
  const today = getToday();
  const [reports, sponsors, facilities] = await Promise.all([
    getReports(),
    getSponsors(today, 'map'), // 掲載場所に map があり、掲載期間内の協力者だけ
    getFacilities(),
  ]);
  const facilityMap = Object.fromEntries(facilities.map((f) => [f.id, f]));
  setDetails([...sponsors.map(sponsorDetail), ...reports.map((r) => reportDetail(r, facilityMap[r.facility_id]))]);

  // カードの並び：位置は id から決まるので、毎回同じ
  const items = [
    ...reports.map((r) => ({ id: r.id, type: 'report', data: r })),
    ...sponsors.map((s) => ({ id: s.id, type: 'sponsor', data: s })),
  ];
  const mobile = window.matchMedia('(max-width: 1023px)').matches;
  const layout = buildLayout(items, mobile);

  const cards = layout.cards
    .map(({ item, x, y, h }) =>
      item.type === 'sponsor'
        ? renderSponsorCard(item.data, { x, y, h })
        : renderReportCard(item.data, facilityMap[item.data.facility_id], { x, y, h }),
    )
    .join('');

  // 背景の飾りとキャラ（キャラはふよふよ動く。動きは main.css）
  const decos = layout.decos
    .map(
      (d) =>
        `<img class="map-${d.kind}" src="${DESIGN}/${d.file}.svg" alt="" style="--x:${d.x}px;--y:${d.y}px;--s:${d.size}px;--deg:${d.deg}deg;--delay:${d.delay}s" />`,
    )
    .join('');

  return `
    <div class="map-view" id="map-view" tabindex="0" role="region"
         aria-label="あそびの地図（ドラッグか矢印キーで動かせます。「一覧で見る」で縦に並べて見られます）">
      <div class="map-canvas" id="map-canvas" style="--w:${layout.width}px;--h:${layout.height}px;--card-w:${layout.size.cardW}px">
        <div class="map-bg" aria-hidden="true">
          <img class="map-river" src="/design/v4/bg-river.svg" alt="" />
          ${decos}
        </div>
        ${cards}
      </div>
      <div class="map-controls" role="group" aria-label="地図の大きさ">
        <button type="button" data-zoom="in" aria-label="拡大"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></button>
        <button type="button" data-zoom="out" aria-label="縮小"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg></button>
        <button type="button" data-zoom="fit" aria-label="全体を見る"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" /></svg></button>
      </div>
      <button type="button" class="map-toggle" id="map-toggle" aria-pressed="false">一覧で見る</button>
    </div>`;
}

// 拡大・縮小の範囲（40%〜120%）。最初は100%
const SCALE_MIN = 0.4;
const SCALE_MAX = 1.2;
const BUTTON_STEP = 1.25; // ＋ − を1回押したときの倍率

/** 画面を描いたあとに動かす処理：カードのモーダル、ドラッグ・ピンチでの移動と拡大縮小、一覧の切り替え */
export function setupMap() {
  setupDetailCards();

  const view = document.getElementById('map-view');
  const canvas = document.getElementById('map-canvas');
  const toggle = document.getElementById('map-toggle');
  if (!view || !canvas) return;

  const W = canvas.offsetWidth; // 拡大前（100%）のキャンバスの大きさ
  const H = canvas.offsetHeight;
  let x = 0; // キャンバスの左上の、画面での位置
  let y = 0;
  let scale = 1;
  let vx = 0; // すべる速さ（px/ミリ秒）
  let vy = 0;
  let raf = 0;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  /** 動かせる範囲：拡大・縮小した大きさで、キャンバスの端が画面の端より内側に入らない。画面のほうが大きいときは中央 */
  const range = () => {
    const vw = view.clientWidth;
    const vh = view.clientHeight;
    const w = W * scale;
    const h = H * scale;
    return {
      minX: w > vw ? vw - w : (vw - w) / 2,
      maxX: w > vw ? 0 : (vw - w) / 2,
      minY: h > vh ? vh - h : (vh - h) / 2,
      maxY: h > vh ? 0 : (vh - h) / 2,
    };
  };
  // 動かすのは transform（位置と scale）だけ。レイアウトのやり直しが起きないので、スマホでも軽い
  const apply = () => {
    const r = range();
    x = clamp(x, r.minX, r.maxX);
    y = clamp(y, r.minY, r.maxY);
    canvas.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
    updateButtons();
  };
  const center = () => {
    x = (view.clientWidth - W * scale) / 2;
    y = (view.clientHeight - H * scale) / 2;
    apply();
  };

  /** 地図全体が画面に収まる倍率 */
  const fitScale = () => Math.min(view.clientWidth / W, view.clientHeight / H);

  /**
   * 画面の点（cx, cy）を中心にして、倍率を newScale にする。中心の下にある地図の点は、動かない。
   * 下限は、ふつう 40%。「全体を見る」で40%より小さくなったあとは、そこから先は縮めない（minScale で渡す）
   */
  const zoomAt = (cx, cy, newScale, minScale = Math.min(SCALE_MIN, scale)) => {
    const next = clamp(newScale, minScale, SCALE_MAX);
    const px = (cx - x) / scale; // 中心の下にある、地図の上の点
    const py = (cy - y) / scale;
    scale = next;
    x = cx - px * scale;
    y = cy - py * scale;
    apply();
  };

  /** ＋ − 「全体を見る」のボタンのときだけ、なめらかに動かす */
  let animTimer = 0;
  const animate = (change) => {
    cancelAnimationFrame(raf);
    if (!reduce.matches) {
      canvas.classList.add('is-anim');
      clearTimeout(animTimer);
      animTimer = setTimeout(() => canvas.classList.remove('is-anim'), 300);
    }
    change();
  };

  const zoomButtons = view.querySelectorAll('[data-zoom]');
  const updateButtons = () => {
    zoomButtons.forEach((b) => {
      if (b.dataset.zoom === 'in') b.disabled = scale >= SCALE_MAX - 0.001;
      if (b.dataset.zoom === 'out') b.disabled = scale <= SCALE_MIN + 0.001; // 40% まで（「全体を見る」で、それより小さくなったあとも押せない）
    });
  };

  center(); // 最初は、100% でキャンバスの中央

  view.querySelector('.map-controls').addEventListener('click', (e) => {
    const kind = e.target.closest('[data-zoom]')?.dataset.zoom;
    if (!kind) return;
    const cx = view.clientWidth / 2; // ボタンは、画面の中心を基準に拡大・縮小する
    const cy = view.clientHeight / 2;
    animate(() => {
      if (kind === 'in') zoomAt(cx, cy, scale * BUTTON_STEP);
      if (kind === 'out') zoomAt(cx, cy, scale / BUTTON_STEP);
      if (kind === 'fit') {
        // 全体が収まる倍率まで縮める（画面が小さいと、40% より小さくなることがある）
        scale = Math.min(fitScale(), SCALE_MAX);
        center();
      }
    });
  });

  // 画像・リンクをつかんだとき、ブラウザの「ドラッグ＆ドロップ」が始まって、移動が止まらないようにする
  view.addEventListener('dragstart', (e) => e.preventDefault());

  // ----- ドラッグ（1本指・マウス）とピンチ（2本指） -----
  const pointers = new Map(); // 今、画面に触れている指（pointerId → 位置）
  let drag = null; // { id, startX, startY, lastX, lastY, lastT, moved }
  let pinch = null; // { dist, midX, midY }。2本指のとき
  let suppressClick = false; // ドラッグ・ピンチの直後の click（カードを押した扱い）を止める

  const twoPointers = () => {
    const [a, b] = [...pointers.values()];
    return { dist: Math.hypot(a.x - b.x, a.y - b.y), midX: (a.x + b.x) / 2, midY: (a.y + b.y) / 2 };
  };

  view.addEventListener('pointerdown', (e) => {
    if (view.classList.contains('is-list') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (e.target.closest('.map-toggle, .map-controls')) return;
    cancelAnimationFrame(raf);
    canvas.classList.remove('is-anim');
    suppressClick = false;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    vx = 0;
    vy = 0;
    if (pointers.size === 2) {
      // 2本目の指：ピンチを始める。1本指のドラッグはやめる（このあとの click も、カードを押した扱いにしない）
      drag = null;
      view.classList.remove('is-dragging');
      suppressClick = true;
      const t = twoPointers();
      pinch = t.dist > 0 ? t : null;
    } else if (pointers.size === 1) {
      drag = { id: e.pointerId, startX: e.clientX, startY: e.clientY, lastX: e.clientX, lastY: e.clientY, lastT: e.timeStamp, moved: false };
    }
  });

  view.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // ピンチ：指の間の距離の変化で拡大・縮小し、指の間（中点）を中心にする。中点が動いたぶん、地図も動く
    if (pinch && pointers.size >= 2) {
      const t = twoPointers();
      if (t.dist > 0) {
        zoomAt(t.midX, t.midY, scale * (t.dist / pinch.dist));
        x += t.midX - pinch.midX;
        y += t.midY - pinch.midY;
        apply();
      }
      pinch = t;
      return;
    }

    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved) {
      // 6px 以上動いたら「ドラッグ」とみなす（それまでは、ただのタップ＝カードを押した扱い）
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 6) return;
      drag.moved = true;
      view.setPointerCapture(e.pointerId);
      view.classList.add('is-dragging');
    }
    const dt = Math.max(1, e.timeStamp - drag.lastT);
    const dx = e.clientX - drag.lastX;
    const dy = e.clientY - drag.lastY;
    x += dx;
    y += dy;
    // 速さは、直前の動きとなめらかにつなぐ
    vx = vx * 0.6 + (dx / dt) * 0.4;
    vy = vy * 0.6 + (dy / dt) * 0.4;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.lastT = e.timeStamp;
    apply();
  });

  const endPointer = (e) => {
    if (!pointers.delete(e.pointerId)) return;
    if (pinch) {
      // ピンチが終わった。指が1本残っていれば、そのままドラッグを続ける（クリックにはならない）
      pinch = null;
      const rest = [...pointers.entries()][0];
      if (rest) {
        const [id, p] = rest;
        drag = { id, startX: p.x, startY: p.y, lastX: p.x, lastY: p.y, lastT: e.timeStamp, moved: true };
      }
      scheduleClickGuardEnd();
      return;
    }
    if (!drag || e.pointerId !== drag.id) return;
    const moved = drag.moved;
    drag = null;
    view.classList.remove('is-dragging');
    if (!moved) return; // 動かしていない＝ふつうのタップ。そのまま click になる（カードが開く）
    suppressClick = true;
    scheduleClickGuardEnd();
    if (!reduce.matches) glide(); // 「動きを減らす」設定の人には、すべらず、その場で止める
  };
  view.addEventListener('pointerup', endPointer);
  view.addEventListener('pointercancel', endPointer);

  /** click を止める期間の終わり：次のタッチの開始（pointerdown）か、少し時間がたったら */
  let guardTimer = 0;
  function scheduleClickGuardEnd() {
    clearTimeout(guardTimer);
    guardTimer = setTimeout(() => (suppressClick = false), 300);
  }

  // ドラッグ・ピンチの直後の click（カードやリンクが押されたことになるもの）を止める。モーダルは開かない
  view.addEventListener(
    'click',
    (e) => {
      if (suppressClick) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );

  /** 離したあと、少しすべって止まる（だんだん遅くなる。端に着いたら、その方向は止める） */
  function glide() {
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(32, now - last);
      last = now;
      const r = range();
      const nx = x + vx * dt;
      const ny = y + vy * dt;
      if (nx < r.minX || nx > r.maxX) vx = 0;
      if (ny < r.minY || ny > r.maxY) vy = 0;
      x = nx;
      y = ny;
      apply();
      const friction = Math.pow(0.995, dt); // 1ミリ秒ごとに 0.5% ずつ遅くなる
      vx *= friction;
      vy *= friction;
      if (Math.hypot(vx, vy) > 0.02 && view.isConnected) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  // ----- マウスのホイール・トラックパッドのピンチ・キーボード -----
  view.addEventListener(
    'wheel',
    (e) => {
      if (view.classList.contains('is-list')) return;
      e.preventDefault(); // ページ全体は動かさない（ページの拡大も、地図の中ではしない）
      cancelAnimationFrame(raf);
      if (e.ctrlKey) {
        // Ctrl＋ホイール、またはトラックパッドのピンチ（ブラウザは ctrlKey 付きのホイールとして送ってくる）
        const d = clamp(e.deltaY, -30, 30); // 1回の変化が大きくなりすぎないようにする
        zoomAt(e.clientX, e.clientY, scale * Math.exp(-d * 0.01));
      } else {
        x -= e.deltaX;
        y -= e.deltaY;
        apply();
      }
    },
    { passive: false },
  );
  view.addEventListener('keydown', (e) => {
    if (view.classList.contains('is-list') || e.target !== view) return;
    const k = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key];
    if (k) {
      e.preventDefault();
      x += k[0];
      y += k[1];
      apply();
    } else if (e.key === '+' || e.key === '=' || e.key === '-') {
      e.preventDefault();
      view.querySelector(`[data-zoom="${e.key === '-' ? 'out' : 'in'}"]`).click();
    }
  });
  // キーボードでカードに移動したとき、見える位置まで地図を動かす
  view.addEventListener('focusin', (e) => {
    const card = e.target.closest?.('.map-card');
    if (!card || view.classList.contains('is-list')) return;
    const vw = view.clientWidth;
    const vh = view.clientHeight;
    const cx = card.offsetLeft + card.offsetWidth / 2;
    const cy = card.offsetTop + card.offsetHeight / 2;
    const sx = cx * scale + x;
    const sy = cy * scale + y;
    if (sx < 40 || sx > vw - 40 || sy < 80 || sy > vh - 40) {
      x = vw / 2 - cx * scale;
      y = vh / 2 - cy * scale;
      apply();
    }
  });

  // 画面の大きさが変わったとき、範囲の外に出ないようにする
  const onResize = () => {
    if (!view.isConnected) return window.removeEventListener('resize', onResize);
    apply();
  };
  window.addEventListener('resize', onResize);

  // ----- 「一覧で見る」 -----
  toggle.addEventListener('click', () => {
    const list = view.classList.toggle('is-list');
    toggle.textContent = list ? '地図で見る' : '一覧で見る';
    toggle.setAttribute('aria-pressed', String(list));
    cancelAnimationFrame(raf);
    if (list) {
      canvas.style.transform = 'none';
      view.scrollTop = 0;
    } else {
      center();
    }
  });
}
