/*
  予約ボタン（イベント詳細の画面下に固定）
  docs/02_画面一覧.md の「予約ボタンの出し分け」の表のとおりに、表示を変える。
  フェーズ1なので、自前予約の施設（phone / onsite_or_phone）は「お電話で予約」。
  フェーズ2で「予約する」→ 予約画面へ、に差し替える予定。
*/
import { esc } from '../utils/format.js';

/** http:// か https:// で始まるURLだけを「安全なURL」として扱う（javascript: などを防ぐ） */
function isSafeUrl(url) {
  return typeof url === 'string' && /^https?:\/\//.test(url);
}

/** 電話ボタン（タップで発信） */
function phoneButton(facility, label) {
  if (!facility?.phone) return '';
  return `<a class="btn btn--primary" href="tel:${esc(facility.phone)}">📞 ${esc(label)}（${esc(facility.phone)}）</a>`;
}

/**
 * 予約まわりの表示をつくる
 * @param event    イベント1件
 * @param facility そのイベントの施設
 */
export function renderReservationBar(event, facility) {
  const parts = [];

  // 食事系のイベントには、アレルギーの注意を出す
  if (event.category === 'food') {
    parts.push(
      '<p class="reserve-bar__warn">⚠️ アレルギーのある方は、事前に施設へお電話ください</p>',
    );
  }

  const type = facility?.reservation_type;
  const externalUrl = facility?.reservation_url;

  if (event.status === 'cancelled') {
    // 中止になったイベントには予約ボタンを出さない
    parts.push('<p class="reserve-bar__text">このイベントは中止になりました</p>');
  } else if (!event.reservation_required) {
    // 予約不要：ボタンではなく、表示だけ
    parts.push('<p class="reserve-bar__text">予約不要・直接どうぞ</p>');
  } else if (type === 'external_web' || type === 'external_app') {
    if (isSafeUrl(externalUrl)) {
      // 施設の予約ページへ案内する（このアプリでは予約を受けない）
      parts.push(
        `<a class="btn btn--primary" href="${esc(externalUrl)}" target="_blank" rel="noopener noreferrer">施設の予約ページへ</a>`,
      );
    } else {
      // URL がまだわからないとき
      parts.push('<p class="reserve-bar__text">施設のアプリで予約できます</p>');
      parts.push(phoneButton(facility, '施設に電話する'));
    }
  } else {
    // phone / onsite_or_phone（フェーズ1）
    parts.push(phoneButton(facility, 'お電話で予約'));
  }

  return `<div class="reserve-bar">${parts.join('')}</div>`;
}
