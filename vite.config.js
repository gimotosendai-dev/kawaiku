// Vite（開発サーバー）の設定ファイル
import { defineConfig } from 'vite';
// vite-plugin-pwa：アプリを「ホーム画面に追加できるアプリ（PWA）」にするプラグイン
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  server: {
    // Codespaces など「外のパソコン」から開発サーバーを開けるようにする
    host: true,
    port: 5173,
    // Codespaces の公開URL（〜.app.github.dev）からのアクセスを許可する
    allowedHosts: ['.app.github.dev'],
  },
  plugins: [
    VitePWA({
      // 新しい版が出たら、すぐ入れ替えずに「更新する」ボタンで知らせる（src/components/updateBanner.js）
      registerType: 'prompt',

      // ホーム画面に追加するときの情報（manifest.webmanifest として自動で作られる）
      manifest: {
        name: 'カワイク',
        short_name: 'カワイク',
        description: '薩摩川内市の地域子育て支援センターのイベントを、まとめて見られるアプリ',
        lang: 'ja',
        theme_color: '#2B5B75', // 濃い青（--kw-navy。スマホの上部バーなどの色。ページの背景と同じ）
        background_color: '#2B5B75', // 濃い青（--color-bg-page。起動中の背景。ページの背景と同じ）
        display: 'standalone', // ブラウザの枠なしで、アプリのように開く
        start_url: '/',
        scope: '/',
        // 仮アイコン。ロゴができたら public/icons/app/ のファイルを差し替える（ファイル名は同じにする）
        icons: [
          { src: '/icons/app/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/app/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/app/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },

      workbox: {
        // 画面の部品（JS・CSS・HTML）とアイコンを端末に保存する。
        // イベントなどのデータ（data/*.json）は今は JS の中に入っているので、一緒に保存される
        // （Supabase に切り替えたら、データの保存のしかたは見直す）
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        // どの #/ 画面を開いても、保存した index.html を使えるようにする
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            // Google Fonts の文字の定義（CSS）：保存したものを先に使い、裏で新しくする
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-css' },
          },
          {
            // フォントのファイル本体：一度保存したら、1年間そのまま使う
            urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-files',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
});
