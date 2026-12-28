# 国試 理解ツール

イメージしづらい国試の論点を、動くアニメーションで確かめるための静的サイトです。
ログインもサーバーもデータベースも使いません。ファイルを置くだけで動きます。

## フォルダ構成

```
rikai-tool/
├─ index.html                      … トップの一覧（ハブ）ページ
├─ assets/
│  ├─ css/common.css               … 全ページ共通のスタイル（配色など）
│  └─ js/
│     ├─ concepts.js               … ページの一覧データ（★ここを編集して増やす）
│     ├─ hub.js                    … 一覧ページの表示
│     └─ theme.js                  … 明暗テーマの切り替え（共通）
└─ concepts/
   └─ riboflavin/                  … 1テーマ＝1フォルダ
      ├─ index.html
      ├─ style.css                 … このページ固有のスタイル
      └─ script.js                 … このページ固有の動き
```

## ページを増やす手順

1. `concepts/` の下に新しいフォルダを作ります（例：`concepts/first-pass/`）。
   中に `index.html` / `style.css` / `script.js` を置きます。
   既存の `concepts/riboflavin/` を丸ごとコピーして作り変えると早いです。
2. `assets/js/concepts.js` の配列に1件追加します。
   `field`（分野）・`title`・`desc`・`href` を書けば、一覧に自動で並びます。

共通の見た目は `common.css` を直すと全ページにまとめて反映されます。

## 動作確認

`index.html` をブラウザで直接開くだけで動きます（サーバー不要）。

## GitHub Pages へ置く

この `rikai-tool` の中身（`index.html` や `assets/` など）をリポジトリに入れて、
GitHub Pages を有効にすれば公開できます。サブフォルダ運用にする場合も、
リンクはすべて相対パスなので、そのまま動きます。
