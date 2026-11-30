---
title: Discord에 표시할 내용 고르기
description: Nowly 프레즌스 크리에이터(베타)에서 페이지 요소를 고르고 상태 줄, 이미지, 버튼, 시간을 설정합니다.
category: creator
order: 4
updated: 2026-11-28
related: presence-creator-pages, presence-creator-conditions, presence-creator-test-troubleshooting
---

[페이지](/guides/presence-creator-pages)마다 읽을 정보와 Discord에 표시할 방식을 정합니다.

> 크리에이터는 **베타** 상태입니다. 스크린샷은 모의 데이터를 사용한 Nowly의 영어 개발 미리보기이며 실제 Discord 연결이 아닙니다.

## 페이지에서 요소 고르기

1. 현재 탭에서 일치하는 사이트 페이지를 엽니다.
2. **페이지 요소**에서 **선택**를 선택합니다.
3. 원하는 부분에 포인터를 올립니다. 위아래 화살표 키로 선택 범위를 넓히거나 좁힙니다. 클릭하거나 Enter를 눌러 확정하고, Escape로 취소합니다. 떠 있는 막대가 가리면 옮길 수 있습니다.
4. **이 요소의 이름 정하기** 창에서 **텍스트**, **이미지**, **링크** 중 읽는 방식을 고르고 이름을 붙인 뒤 확정합니다.

![요소를 고른 뒤 나타나는 이름 지정 패널](https://images.nowly.me/guides-screenshots/presence-creator/09-variable-sheet.png "짧은 이름을 붙이면 요소가 변수가 됩니다(Name this element).")

이름에는 문자와 숫자만 남고, 라틴 문자가 아닌 글자는 삭제됩니다. 문구에서는 `{title}`처럼 중괄호로 사용합니다. 이미지나 링크는 주변 블록이 아니라 이미지나 링크 자체를 선택하세요. 이미지는 `https` 주소여야 합니다.

클릭하기 어려운 정보는 **다른 정보**에서 탭 제목이나 링크 미리보기의 제목, 설명, 이미지를 고를 수 있습니다. 모든 사이트가 제공하는 것은 아닙니다. 한 페이지에는 요소를 12개까지 둘 수 있고, 삽입된 프레임 안의 내용은 선택할 수 없습니다.

> 각 요소는 페이지에서 읽은 **예시 값**을 보관합니다. 이 값은 초안에 저장되고, 동기화가 켜져 있으면 동기화되며, 프레즌스와 함께 전송됩니다. 이름, 이메일 주소, 비공개 메시지 같은 개인 정보는 고르지 마세요.

## 두 줄 작성하기

![title, channel, thumbnail 요소와 Watching {title}, by {channel} 줄](https://images.nowly.me/guides-screenshots/presence-creator/08-page-elements.png "직접 쓴 말과 페이지 요소를 조합합니다.")

**첫째 줄**은 필수이고 **둘째 줄**은 선택이며, 각각 128자까지입니다. **넣기**를 누르면 커서 위치에 요소가 들어갑니다. 예: `{title} 시청 중`과 `채널: {channel}`.

첫 번째 줄에 쓴 요소가 페이지에 없으면, [조건](/guides/presence-creator-conditions)이 그 줄을 대체하지 않는 한 해당 페이지에는 **활동이 표시되지 않습니다**.

## 큰 이미지, 버튼, 시간

![이미지 선택, Watch video 버튼, 표시 시간 설정](https://images.nowly.me/guides-screenshots/presence-creator/10-image-buttons.png "큰 이미지, 버튼, 시간을 설정합니다.")

| 큰 이미지 | 결과 |
| --- | --- |
| 로고 | 기본으로 선택되는 로고 |
| 페이지에서 | 페이지에서 고른 이미지 |
| 주소 | `{variables}`를 넣을 수 있는 직접 입력한 `https` 주소 |

이미지에 필요한 값이 없으면 로고가 사용됩니다.

**버튼은 두 개**까지 추가할 수 있으며 각각 이름(최대 32자)과 링크가 있습니다. 링크는 **현재 페이지**(`?` 뒤의 부분 제외), **페이지에서**에서 고른 링크, 직접 입력한 `https` 주소 중 하나입니다. 필요한 값이 없으면 그 버튼은 빠집니다. 사용자에게는 **버튼 표시** 설정이 생기며 기본값은 켜짐입니다.

**표시할 시간**에서 **머문 시간**은 페이지에 머문 시간을 셉니다. **미디어 진행**은 페이지의 첫 번째 동영상 또는 오디오 플레이어를 따르며, 플레이어가 없으면 머문 시간을 사용합니다. Discord에는 항상 시간이 표시됩니다.

그다음 [페이지를 테스트하세요](/guides/presence-creator-test-troubleshooting).
