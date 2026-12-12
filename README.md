# Udemy Live Japanese Caption Translator

> Translate existing English Udemy captions into Japanese as the video plays.

Udemy の英語 CC を視聴中に日本語へ切り替える Chrome 拡張機能です。日本語訳の準備ができるまでは英語字幕を表示し、機能をオフにすれば元に戻ります。

## 実装のポイント

字幕の切り替えと翻訳の完了は同時とは限りません。すでに終了した字幕の訳が後から届いても、現在の字幕として表示しないようにしています。Chrome の内蔵モデルで処理し、別途翻訳アカウントや API キーは不要です。

## インストール

デスクトップ版 Chrome 138 以降のうち、[Translator API](https://developer.chrome.com/docs/ai/translator-api) が使える環境が必要です。初回は翻訳モデルの取得にインターネット接続が必要な場合があります。

1. **Code → Download ZIP** で取得・展開します。
2. `chrome://extensions` でデベロッパー モードを有効にします。
3. パッケージ化されていない拡張機能の読み込みから、`manifest.json` のあるフォルダーを選び、Udemy タブを再読み込みします。

字幕（CC）を英語に設定し、プレーヤーの **「日本語字幕 開始」** を押します。初回は翻訳の準備に時間がかかることがあります。英語 CC がない動画、音声からの字幕生成、クイズ翻訳は対象外です。一部の全画面モードでは表示できない場合があります。

## 関連ツール

- [Quiz Translator (JA)](https://github.com/songyu0608/udemy-quiz-translator-ja)：クイズを日本語で表示
- [Dual Subtitles](https://github.com/songyu0608/udemy-dual-subtitles)：英語字幕と韓国語訳を同時に表示
