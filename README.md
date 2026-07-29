# みえマプ

ベビーカー利用者向けに、屋外の2D地図と屋内の3Dマップをつなぐ施設ナビゲーションMVPです。現在は東京国際フォーラム ガラス棟を想定した検証用プロトタイプで、公開データは現地移動には使用できません。

## 開発

Node.js 22.13以降を使用します。

```bash
npm install
npm run dev
```

ローカル画面は `http://localhost:3000` で確認できます。

## 品質確認

```bash
npm run lint
npm test
```

`npm test` は本番ビルド、サーバーレンダリング、直接QR導線、施設データ参照を確認します。

## 主な構成

- `app/`: 画面エントリ、メタデータ、全体スタイル
- `src/components/`: アプリシェルと状態遷移
- `src/features/outdoor/`: MapLibreによる屋外2D地図
- `src/features/indoor/`: Three.jsによる屋内3Dと2Dフォールバック
- `src/data/`: 検索・案内用の型付きデモデータ
- `public/data/`: 配信用施設データ
- `tests/`: レンダリングとデータ契約のテスト

仕様と安全要件は `MIE-MAP-UIUX-PLAN.md` を参照してください。実地検証、施設データの権利確認、経路APIキーの設定が完了するまで、データ状態は `draft` のまま維持します。
