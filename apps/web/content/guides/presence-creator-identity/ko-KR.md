---
title: 이미지, 정보, 언어, 설명
description: 프레즌스 크리에이터(베타)의 이미지 크기, 이름과 도메인 규칙, 자동 및 수동 번역, 설명 길이 제한을 안내합니다.
category: creator
order: 2
updated: 2026-11-28
related: create-presence-without-code, presence-creator-pages
---

[프레즌스 크리에이터](/guides/create-presence-without-code)의 처음 네 단계가 라이브러리와 Discord에서 보이는 모습을 정합니다.

> 크리에이터는 **베타** 상태입니다. 스크린샷은 모의 데이터를 사용한 Nowly의 영어 개발 미리보기이며 실제 Discord 연결이 아닙니다.

## 이미지

![배너, 로고, 아이콘을 추가한 이미지 단계](https://images.nowly.me/guides-screenshots/presence-creator/02-visuals.png "Visuals 단계에서 Banner, Logo, Icon을 추가합니다.")

| 이미지 | 최종 크기 | 규칙 |
| --- | --- | --- |
| 배너 | 1920 x 1080, JPG | 틀을 채우도록 잘림 |
| 로고 | 300 x 300, PNG | 배경 포함, 정사각형을 채우도록 잘림 |
| 아이콘 | 128 x 128, PNG | 투명 배경, 정사각형 안에 맞춤 |

PNG, JPEG, WebP, SVG 파일을 각각 **12 MB**까지 가져올 수 있습니다. 크기는 Nowly가 조정합니다. 이미지를 확대해야 했다면 흐리게 보일 수 있다는 경고가 나타납니다. 가장자리가 불투명한 아이콘은 거부됩니다.

배너가 저작권 부담이 없거나 서비스에서 제공한 것이며 사용할 수 있다는 확인란에도 체크해야 합니다.

## 정보

![Example Tube, example-tube.com, 색상, 카테고리를 입력한 정보 단계](https://images.nowly.me/guides-screenshots/presence-creator/03-identity.png "서비스 이름, 웹사이트, 대표 색상, 카테고리를 입력합니다.")

- **서비스 이름**: 1자에서 40자까지입니다. 문자, 숫자, 공백, `. + ! & ' -`를 쓸 수 있고 문자나 숫자로 시작해야 합니다. 라이브러리의 프레즌스가 이미 쓰는 이름은 사용할 수 없습니다.
- **웹사이트**: `https://`와 `www` 없이 도메인을 하나 이상 추가합니다. 하위 도메인도 포함됩니다. 최대 10개까지 허용됩니다.
- **대표 색상**: 로고에서 추천되며 바꿀 수 있습니다.
- **카테고리**: 스트리밍, 음악, 동영상, 소셜, 게임, 도구, AI, 학습, 크리에이터, 기타 중 하나입니다.

작성자는 입력하지 않습니다. 보낼 때 내 계정이 작성자로 표시됩니다.

## 언어

![작성 언어와 번역 방식을 고르는 언어 단계](https://images.nowly.me/guides-screenshots/presence-creator/04-language.png "작성 언어를 고른 뒤 다른 언어를 만드는 방식을 선택합니다.")

**작성 언어** 항목은 브라우저에서 자동으로 감지됩니다. 그다음 하나를 선택합니다.

- **자동 번역**: 해당 언어로만 작성합니다. 게시 전에 Nowly가 Microsoft Azure AI Translator로 사이트의 모든 언어로 번역합니다. `{title}`처럼 중괄호 안의 이름은 유지됩니다. 번역이 너무 길면 버튼 라벨은 원문을 유지하고, 다른 문구는 단어 단위로 잘립니다.
- **직접 번역**: 언어를 고르고 각각 직접 작성합니다. 영어는 필수입니다. 설명과 페이지 문구에 언어 탭이 나타납니다.

## 설명

![짧은 설명, 긴 설명, 기능을 입력하는 설명 단계](https://images.nowly.me/guides-screenshots/presence-creator/05-descriptions.png "설치 전에 사람들이 읽을 내용을 작성합니다.")

| 항목 | 필수 | 제한 |
| --- | --- | --- |
| 짧은 설명 | 예 | 120자 |
| 자세한 설명 | 아니요 | 600자 |
| 기능 | 하나 이상 | 최대 5개, 각 80자 |

수동 번역에서는 선택한 모든 언어의 필수 항목을 채우세요. Discord에 무엇이 나타나는지 구체적으로 적으세요.

다음: [사이트의 페이지 추가하기](/guides/presence-creator-pages).
