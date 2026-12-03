---
title: 페이지 주소를 상태에 사용하기
description: 식별자나 검색어 같은 페이지 주소의 일부를 페이지 요소로 가져와 Nowly 프레즌스 크리에이터(베타)의 텍스트, 링크, 조건에서 사용합니다.
category: creator
order: 10
updated: 2026-12-03
related: presence-creator-clean-text, presence-creator-page-content, presence-creator-detail-vs-profile
---

동영상 식별자, 사용자 이름, 검색어처럼 주소에만 나오는 정보가 있습니다. 크리에이터는 다른 [페이지 요소](/guides/presence-creator-page-content)와 똑같이 주소를 읽을 수 있습니다.

> 크리에이터는 **베타**입니다. 스크린샷은 영어로 된 Nowly 개발 미리보기이며 데이터는 시뮬레이션입니다. 실제 Discord 연결이 아닙니다.

## 주소의 일부 가져오기

1. **페이지 요소**에서 **다른 정보**, 이어서 **주소의 일부**을 선택합니다.
2. **경로의 일부**와 **부분 번호**, 또는 **? 매개변수**와 **매개변수 이름**을 선택합니다.
3. **이름**을 지정하고 **저장**를 선택합니다. **페이지에서 찾은 내용**에는 열려 있는 탭에서 읽은 값이 표시됩니다.

`https://site.com/watch/abc123?t=5`에서 1번 부분은 `watch`, 2번 부분은 `abc123`, 매개변수 `t`는 `5`입니다. 없는 부분은 빈 값이 되며 누락된 것으로 취급됩니다. 편집 버튼으로 요소를 다시 열어 부분을 바꿀 수 있습니다.

![번호와 이름이 있는 주소의 일부 시트](https://images.nowly.me/guides-screenshots/presence-creator/25-address-part-sheet.png "번호와 이름이 있는 주소의 일부 시트.")

![주소에서 읽은 요소가 있는 페이지 요소 목록](https://images.nowly.me/guides-screenshots/presence-creator/26-address-part-element.png "주소에서 읽은 요소가 있는 페이지 요소 목록.")

## 페이지 전체 주소 추가하기

1. **페이지 요소**에서 **다른 정보**를 선택합니다.
2. **페이지의 숨은 정보**에서 **페이지 주소**를 선택합니다.

![숨겨진 페이지 정보 시트](https://images.nowly.me/guides-screenshots/presence-creator/27-more-information-sheet.png "숨겨진 페이지 정보 시트.")

이 요소에는 `?`와 `#` 뒤의 부분까지 포함한 전체 주소가 들어 있습니다. 경로만 비교하고 `?` 뒤는 무시하는 감지된 페이지의 주소와는 다릅니다([상세 페이지와 프로필 구분하기](/guides/presence-creator-detail-vs-profile) 참고).

주소는 기기에서 읽습니다. 텍스트나 링크에 넣을 때만 Discord로 전달되므로, 프로필에 보여 줘도 괜찮은 것만 사용하세요.

![페이지 주소 요소가 있는 페이지 요소 목록](https://images.nowly.me/guides-screenshots/presence-creator/19-element-page-address.png "페이지 주소 요소가 있는 페이지 요소 목록.")

## 일부만 읽기

요소 옆의 마술봉을 선택하고 블록을 추가합니다([텍스트 정리하고 나누기](/guides/presence-creator-clean-text) 참고). `https://site.com/watch/abc123?t=5`를 예로 들겠습니다.

- **패턴 ... 찾기**에 `/watch/([^/?#]+)`를 넣으면 괄호 안의 `abc123`이 남습니다.
- 또는 `/watch/`로 **... 뒷부분 남기기**를 쓰고, 이어서 `?`로 **...에서 나누고 ... 남기기**를 써서 첫 번째 부분을 남겨도 `abc123`이 됩니다.
- **패턴 ... 찾기**에 `[?&]t=(\d+)`를 넣으면 `t` 매개변수의 값 `5`가 남습니다.

**샘플**에는 요소를 선택할 때 읽은 주소가 미리 들어 있습니다. 다른 주소를 입력해 블록을 시험해 보세요. 아무것도 찾지 못한 블록은 빈 결과를 내며, 이는 없는 값으로 취급됩니다.

## 결과 사용하기

- 텍스트에서는 `{videoId}`처럼 중괄호로 요소 이름을 적습니다.
- 버튼이나 이미지 링크에서는 `https://site.com/watch/{videoId}`처럼 `https://`로 시작하는 사용자 지정 링크를 씁니다. 값이 없는 동안에는 해당 버튼이나 이미지가 생략됩니다.
- [조건](/guides/presence-creator-conditions)에서는 **페이지 요소**에서 이 요소를 선택합니다. 예: 주소가 `/live/`를 **포함**.

실제 페이지에서 [라이브 테스트](/guides/presence-creator-test-troubleshooting)로 값을 확인하세요.
