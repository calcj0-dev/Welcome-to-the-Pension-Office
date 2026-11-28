# 年金運用課へようこそ（Welcome to the Pension Office）

100人の職員で、架空の国「ナンデモ共和国」の年金を20年運用するブラウザゲーム（BAKA-109）。

- 進捗：[docs/ロードマップ.md](docs/ロードマップ.md)
- 公開URL（仮）：https://welcome-to-the-pension-office.vercel.app/

## 開発
Node.js 24 以降。

```
npm install
npm run dev        # 開発サーバー
npm test           # テスト
npm run build      # 型チェック＋ビルド（dist/）
```

- Windows では、ドライブ名が小文字のパス（`c:\Users\...`）からテストを動かすと、Vitest が `Cannot read properties of undefined (reading 'config')` で止まる。`C:\Users\...` に移ってから動かす
- ゲームのデータは `src/data/` の JSON で持つ（コードに文言を書かない）
- バージョンは `package.json` の `version` だけで持ち、タイトル画面の右上に出る

本作はジョークであり、投資の助言ではありません。国・機関・ニュース・人物・値動きはすべて架空です。
