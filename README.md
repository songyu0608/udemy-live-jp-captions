# Udemy Live Japanese Caption Translator

> Translate existing English Udemy captions into Japanese as the video plays.

Udemy の英語 CC を視聴中に日本語へ切り替える Chrome 拡張機能です。日本語訳の準備ができるまでは英語字幕を表示し、機能をオフにすれば元に戻ります。

## 実装のポイント

約 150 ミリ秒ごとにプレーヤーの英語字幕を読み取り、訳が届いたときにも字幕を確認します。字幕が変わっていれば、前の訳は表示しません。翻訳に失敗した場合は英語を表示したまま、約 1 秒後に同じ字幕が続いていれば 1 回だけ再試行します。

翻訳には Chrome の内蔵モデルを使います。翻訳サービスのアカウントや API キーは不要です。

## インストール

デスクトップ版 Chrome 138 以降のうち、[Translator API](https://developer.chrome.com/docs/ai/translator-api) が使える環境が必要です。初回は翻訳モデルの取得にインターネット接続が必要な場合があります。

1. **Code → Download ZIP** で取得・展開します。
2. `chrome://extensions` でデベロッパー モードを有効にします。
3. パッケージ化されていない拡張機能の読み込みから、`manifest.json` のあるフォルダーを選び、Udemy タブを再読み込みします。

字幕（CC）を英語に設定し、プレーヤーの **「日本語字幕 開始」** を押します。初回は翻訳の準備に時間がかかることがあります。英語 CC がない動画、音声からの字幕生成、クイズ翻訳は対象外です。

プレーヤー全体がすでに全画面でも、開始ボタンと翻訳字幕はその中に表示されます。動画要素（`<video>`）だけを全画面にすると、ボタンと翻訳字幕は表示できません。このとき、拡張機能は元の英語字幕を非表示にしません。

## 動作確認

リポジトリのルートから `node --test` を実行します（Node.js 24 で確認済み）。テストは模擬 DOM と翻訳器のスタブを使い、全画面表示の切り替え、再試行、字幕の切り替えや停止後に届いた訳の扱いを確認します。実際の動画や Chrome の翻訳モデルは使いません。

## 関連ツール

- [Quiz Translator (JA)](https://github.com/songyu0608/udemy-quiz-translator-ja)：クイズを日本語で表示
- [Dual Subtitles](https://github.com/songyu0608/udemy-dual-subtitles)：英語字幕と韓国語訳を同時に表示
