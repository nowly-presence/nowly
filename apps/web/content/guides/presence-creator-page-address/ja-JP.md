---
title: ページのアドレスをステータスに使う
description: ページのアドレスの一部(識別子や検索語など)をページの要素として取り出し、Nowly のプレゼンスクリエイター(ベータ)でテキスト、リンク、条件に使います。
category: creator
order: 10
updated: 2026-12-03
related: presence-creator-clean-text, presence-creator-page-content, presence-creator-detail-vs-profile
---

動画の識別子、ユーザー名、検索語など、アドレスにしか載っていない情報があります。作成機能は、ほかの[ページの要素](/guides/presence-creator-page-content)と同じようにアドレスを読み取れます。

> 作成機能は**ベータ版**です。スクリーンショットは英語の Nowly 開発プレビューで、データはシミュレーションです。実際の Discord 接続ではありません。

## アドレスの一部を取り出す

1. **ページの要素**で**その他の情報**、続けて**アドレスの一部**を選びます。
2. **パスの一部**と**部分の番号**、または**? パラメーター**と**パラメーター名**を選びます。
3. **名前**を付けて**保存**を選びます。**ページで見つかった内容**には、開いているタブで読み取った値が表示されます。

`https://site.com/watch/abc123?t=5` では、1番目が `watch`、2番目が `abc123`、パラメーター `t` は `5` です。ない部分は空の値になり、未設定として扱われます。編集ボタンで要素を開き直して、部分を変えられます。

![番号と名前を入れた「アドレスの一部」シート](https://images.nowly.me/guides-screenshots/presence-creator/25-address-part-sheet.png "番号と名前を入れた「アドレスの一部」シート.")

![アドレスから読み取った要素を含むページ要素の一覧](https://images.nowly.me/guides-screenshots/presence-creator/26-address-part-element.png "アドレスから読み取った要素を含むページ要素の一覧.")

## ページのアドレス全体を追加する

1. **ページの要素**で**その他の情報**を選びます。
2. **ページの隠れた情報**で**ページのアドレス**を選びます。

![ページの隠れた情報のシート](https://images.nowly.me/guides-screenshots/presence-creator/27-more-information-sheet.png "ページの隠れた情報のシート.")

この要素には、`?` や `#` の後ろも含めたアドレス全体が入ります。検出するページのアドレスとは別物で、そちらはパスだけを比較し、`?` より後ろは無視します([詳細ページとプロフィールを見分ける](/guides/presence-creator-detail-vs-profile)を参照)。

アドレスはお使いのデバイス上で読み取られます。テキストやリンクに入れたときだけ Discord に届くので、プロフィールに表示してよいものだけを使ってください。

![ページのアドレスを含むページ要素の一覧](https://images.nowly.me/guides-screenshots/presence-creator/19-element-page-address.png "ページのアドレスを含むページ要素の一覧.")

## 一部を読み取る

要素の横にある魔法の杖を選び、ブロックを追加します([テキストを整えて分割する](/guides/presence-creator-clean-text)を参照)。`https://site.com/watch/abc123?t=5` を例にします。

- **パターン...を探す**に `/watch/([^/?#]+)` を指定すると、かっこの部分の `abc123` が残ります。
- または、`/watch/` で**...より後を残す**を使い、続けて `?` で**...で分割して...を残す**を使って最初のパーツを残しても `abc123` になります。
- **パターン...を探す**に `[?&]t=(\d+)` を指定すると、`t` パラメーターの値 `5` が残ります。

**サンプル**には、要素を選んだときに読み取ったアドレスが最初から入っています。別のアドレスを入力してブロックを試せます。何も見つからないブロックは空の結果になり、「ない」ものとして扱われます。

## 結果を使う

- テキストでは、`{videoId}` のように波かっこで要素の名前を書きます。
- ボタンや画像のリンクでは、`https://site.com/watch/{videoId}` のように `https://` で始まるカスタムリンクを使います。値がない間、そのボタンや画像は表示されません。
- [条件](/guides/presence-creator-conditions)では、**ページの要素**でこの要素を選びます。例: アドレスが `/live/` **を含む**。

実際のページで[ライブテスト](/guides/presence-creator-test-troubleshooting)を行い、値を確認してください。
