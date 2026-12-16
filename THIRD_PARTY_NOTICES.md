# 素材と外部コンポーネント

このページは Mimo 6.25 に含まれる外部コンポーネントと、開発時の参考資料を区別して記載しています。

| 対象 | 出典と内容 |
| --- | --- |
| 顔の検出・ランドマーク | [@vladmandic/face-api](https://github.com/vladmandic/face-api) のブラウザ用コード、Tiny Face Detector と Face Landmark 68 Tiny の重み。コードの [MIT 表示](notices/face-api-MIT.txt) は配布ファイルの先頭にもあります。上流は [face-api.js](https://github.com/justadudewhohacks/face-api.js) です。 |
| 推論エンジン | [TensorFlow.js](https://github.com/tensorflow/tfjs) と WebAssembly バックエンド。Copyright The TensorFlow Authors. [Apache License 2.0](notices/Apache-2.0.txt) |
| 身体の検出 | Google [MoveNet SinglePose Lightning v4](https://tfhub.dev/google/movenet/singlepose/lightning/4) の TensorFlow.js 変換版。モデル JSON に生成元と変換情報があります。[Apache License 2.0](notices/Apache-2.0.txt) |
| 音声 | [音声の出典と加工](notices/voice.md) に記載した HTS Voice “Mei” を使用。再生用の合成音声を収録しています。[CC BY 3.0](notices/CC-BY-3.0.txt) |
| ナギの原画と表情・振り向き参考 | Google Gemini の画像生成を使用。原画と差分を分割・位置合わせして収録しています。 |
| コハク、ルナリア、モモカ、ツバキ、ネオン | 生成画像をもとに構成しています。ルナリア、モモカ、ツバキ、ネオンは三面図からパーツを抽出し、位置と形状を調整しています。4 名の虹彩は Google の Nano Banana で別途生成した素材（`assets/irises.jpg`）を使用しています。 |
| サンプル画像 | アオイ、ミントの画像とパーツはプロジェクト制作時の生成画像をもとに構成しています。 |

## 開発時の参考資料

[LangCore Live2D Studio](https://github.com/Misakago/langcore-live2d-studio) の頭部の回転、髪の追従、視線と発話の比較方法を参考にしています。本プロジェクトは独立したブラウザ向けの実装です。Live2D Cubism SDK や Yuhe のキャラクター素材は同梱していません。

この公開にあたって、本プロジェクト固有のコードやキャラクター素材に新しい利用許諾は設定していません。外部コンポーネントにはそれぞれの利用条件が適用されます。
