# OGP 画像とアイコンの作り方

`public/og-default.png`（1200×630）、`public/icon-192.png`・`icon-512.png`・`apple-touch-icon.png` は、ここの `og.html` と `public/favicon.svg` から作る（前作と同じ道具）。
文言を変えたら作り直す。

```
npm i --no-save playwright-core   # Chrome がインストールされている前提
node tools/og/render_assets.mjs tools/og/og.html public/favicon.svg public
```
