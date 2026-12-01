/*
  新しい版のお知らせ（PWA）
  新しい版を公開すると、端末は裏で新しい版を受け取る。
  すぐに入れ替えると、見ている途中の画面が急に変わってしまうので、
  画面の下に「新しい情報があります　更新する」と出して、押されたときに入れ替える。
*/
import { registerSW } from 'virtual:pwa-register';

/** アプリの最初に1回だけ呼ぶ */
export function setupUpdateBanner() {
  // 新しい版が待機中になったら onNeedRefresh が呼ばれる。updateSW(true) で入れ替えて再読み込みする
  const updateSW = registerSW({
    onNeedRefresh() {
      showBanner(() => updateSW(true));
    },
  });
}

function showBanner(onUpdate) {
  if (document.getElementById('update-banner')) return; // すでに出ているときは、もう1つ出さない

  const banner = document.createElement('div');
  banner.id = 'update-banner';
  banner.className = 'update-banner';
  banner.setAttribute('role', 'status'); // 読み上げソフトにも知らせる
  banner.innerHTML = `
    <span class="update-banner__text">新しい情報があります</span>
    <button type="button" class="update-banner__button">更新する</button>
  `;
  banner.querySelector('button').addEventListener('click', onUpdate);
  document.body.appendChild(banner);
}
