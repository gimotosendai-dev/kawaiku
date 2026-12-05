/*
  協力者（協賛）まわりの小さな道具
*/

// SNS・Webサイトの種類と表示名。上にあるものほど優先（Instagram が最優先）
export const LINK_ORDER = [
  ['instagram', 'Instagram'],
  ['x', 'X'],
  ['facebook', 'Facebook'],
  ['website', 'ウェブサイト'],
];

/** http / https のURLだけ通す（変なリンクを防ぐ）。それ以外は null */
export function safeUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url) ? url : null;
}

/** 協力者のリンクを、優先順に { key, label, url } の配列にする（ないものは入れない） */
export function sponsorLinks(sponsor) {
  return LINK_ORDER.map(([key, label]) => ({ key, label, url: safeUrl(sponsor.links?.[key]) })).filter((l) => l.url);
}

/** いちばん優先するリンクのURL（Instagram → ほかのSNS → Webサイト）。なければ null */
export function primaryLinkUrl(sponsor) {
  return sponsorLinks(sponsor)[0]?.url ?? null;
}

/** 外部リンクにつける属性（新しいタブ・広告のリンク・あとで押された回数を数えるための id） */
export function externalLinkAttrs(sponsor) {
  return `target="_blank" rel="noopener noreferrer sponsored" data-sponsor-id="${sponsor.id}"`;
}
