---
title: コードを書かずに Discord プレゼンスを作る
description: Nowly のプレゼンス作成機能 (ベータ) でサイトを Discord に表示する方法。必要なもの、6 つのステップ、最初の例をコードなしで説明します。
category: creator
order: 1
updated: 2026-11-28
related: presence-creator-identity, presence-creator-pages, presence-creator-submit, create-your-first-presence
---

プレゼンスは、サイトを使っている間に Discord へ何を表示するかを Nowly に伝えます。プレゼンス作成機能なら拡張機能の中で作れます。画像と文章を追加し、ページ上でクリックして Discord に表示したいものを選ぶだけです。コードは Nowly が生成します。

> プレゼンス作成機能は**ベータ版**です。画面やルールは今後変わる可能性があります。スクリーンショットは、模擬データを使った Nowly の英語版開発プレビューです。拡張機能の画面を示すもので、実際の Discord 接続ではありません。

## はじめる前に

- パソコンのブラウザーで Nowly **2.6.0 以降**を使います。Chrome、そのほかの Chromium ブラウザー、または Firefox です。モバイル版 Firefox ではこの拡張機能は動きません。
- 下書きの作成と編集にアカウントは不要です。[プレゼンスを送信する](/guides/presence-creator-submit)には、Discord でサインインした Nowly アカウントが必要です。
- 自分のプロフィールで試すには、**Nowly Desktop** と Discord のデスクトップアプリを開きます。Nowly が初めての方は [Nowly のセットアップ](/guides/set-up-nowly)をご覧ください。
- まだライブラリにないサイトを選んでください。同じ名前のプレゼンスは 2 つ作れません。

## 作成機能を開く

![ウェルカムカードと新規プレゼンスのボタンがある作成タブ](https://images.nowly.me/guides-screenshots/presence-creator/01-create-tab.png "作成 (Create) タブの New presence から始めます。")

1. Nowly のサイドパネルを開き、**作成** タブを選びます。画面のタイトルは **プレゼンスを作成** で、**ベータ版** のバッジが付いています。
2. **新しいプレゼンス** を選びます。

ライブラリの検索で何も見つからないときは、**プレゼンスを作成** ボタンからも開けます。タブが表示されない場合は **設定** の **ナビゲーション** を確認してください。非表示にできます。

## 6 つのステップ

| ステップ | すること | ガイド |
| --- | --- | --- |
| 画像 | バナー、ロゴ、アイコンを追加する | [画像と基本情報](/guides/presence-creator-identity) |
| 基本情報 | サービス名、サイト、色、カテゴリを入力する | [画像と基本情報](/guides/presence-creator-identity) |
| 言語 | 記述言語と翻訳方法を選ぶ | [言語](/guides/presence-creator-identity) |
| 説明 | ライブラリ向けの説明を書く | [説明文](/guides/presence-creator-identity) |
| 検出するページ | 対象ページと Discord の表示内容を決める | [ページ](/guides/presence-creator-pages) |
| 確認して送信 | 全体を確認して送信する | [審査](/guides/presence-creator-submit) |

## 最初の例

動画サイトを例にします。値はご自身のものに置き換えてください。

1. 3 つの画像を追加し、バナーを使用できることを確認します。
2. サービス名とドメイン (例: `example-tube.com`) を入力します。
3. 1 つの言語だけで書くには **自動で翻訳** のままにします。
4. 短い説明と、機能を 1 つ以上書きます。
5. **ページを追加** を選び、名前を「動画」にしてアドレスに `/watch` を入力します。
6. 現在のタブで動画を開き、**選択** を選んでタイトルをクリックし、`title` と名付けます。この手順は[ページの内容](/guides/presence-creator-page-content)で詳しく説明します。
7. 1 行目に `{title} を視聴中` と入力します。
8. **ライブテスト** で **テスト** を選び、[結果を確認します](/guides/presence-creator-test-troubleshooting)。

## ステップ間の移動

現在のステップに問題がある間は、**次のステップ** は押せません。ボタンの上のメッセージに修正内容が表示されます。上部のステップ選択から **移動先** を開くと、どのステップやページにも移動できます。**あとで続ける** で作成機能を閉じます。下書きは入力中にブラウザーへ保存され、ページの変更は確定したときに保存されます。

後から[条件](/guides/presence-creator-conditions)を使って、ページに応じてステータスを変えられます。コードを書きたい場合は[初めてのNowlyプレゼンスを作る](/guides/create-your-first-presence)をご覧ください。
