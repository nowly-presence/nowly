---
title: 코딩 없이 Discord 프레즌스 만들기
description: Nowly 프레즌스 크리에이터(베타)로 웹사이트를 Discord에 표시하세요. 준비물, 여섯 단계, 첫 예시를 코드 없이 안내합니다.
category: creator
order: 1
updated: 2026-11-28
related: presence-creator-identity, presence-creator-pages, presence-creator-submit, create-your-first-presence
---

프레즌스는 웹사이트를 사용하는 동안 Discord에 무엇을 보여 줄지 Nowly에 알려 줍니다. 프레즌스 크리에이터를 사용하면 확장 프로그램 안에서 직접 만들 수 있습니다. 이미지와 문구를 추가한 뒤, 페이지에서 클릭해 Discord에 표시할 내용을 고르면 됩니다. 코드는 Nowly가 생성합니다.

> 프레즌스 크리에이터는 **베타** 상태입니다. 일부 화면과 규칙은 바뀔 수 있습니다. 스크린샷은 모의 데이터를 사용한 Nowly의 영어 개발 미리보기입니다. 확장 프로그램 화면을 설명할 뿐, 실제 Discord 연결이 아닙니다.

## 시작하기 전에

- 데스크톱 브라우저에서 Nowly **2.6.0 이상**을 사용하세요. Chrome, 다른 Chromium 브라우저 또는 Firefox를 지원합니다. 모바일 Firefox에서는 확장 프로그램이 실행되지 않습니다.
- 초안을 만들고 수정하는 데는 계정이 필요 없습니다. [프레즌스를 보내려면](/guides/presence-creator-submit) Discord로 로그인한 Nowly 계정이 필요합니다.
- 내 프로필에서 테스트하려면 **Nowly Desktop**과 Discord 데스크톱 앱을 여세요. Nowly가 처음이라면 [Nowly 설정하기](/guides/set-up-nowly)를 따라 하세요.
- 아직 라이브러리에 없는 사이트를 고르세요. 두 프레즌스가 같은 이름을 쓸 수 없습니다.

## 크리에이터 열기

![환영 카드와 새 프레즌스 버튼이 있는 만들기 탭](https://images.nowly.me/guides-screenshots/presence-creator/01-create-tab.png "만들기(Create) 탭에서 New presence로 시작합니다.")

1. Nowly 사이드 패널을 열고 **만들기** 탭을 선택합니다. 화면 제목은 **프레즌스 만들기**이며 **베타** 배지가 붙어 있습니다.
2. **새 프레즌스**를 선택합니다.

라이브러리 검색 결과가 없을 때는 **프레즌스 만들기** 버튼으로도 들어갈 수 있습니다. 탭이 보이지 않으면 **설정**의 **내비게이션** 항목을 확인하세요. 숨겼을 수 있습니다.

## 여섯 단계

| 단계 | 할 일 | 가이드 |
| --- | --- | --- |
| 이미지 | 배너, 로고, 아이콘 추가 | [이미지와 정보](/guides/presence-creator-identity) |
| 기본 정보 | 서비스 이름, 웹사이트, 색상, 카테고리 입력 | [이미지와 정보](/guides/presence-creator-identity) |
| 언어 | 작성 언어와 번역 방식 선택 | [언어](/guides/presence-creator-identity) |
| 설명 | 라이브러리용 설명 작성 | [설명](/guides/presence-creator-identity) |
| 감지할 페이지 | 대상 페이지와 Discord 표시 내용 지정 | [페이지](/guides/presence-creator-pages) |
| 확인하고 보내기 | 모두 확인하고 보내기 | [검토](/guides/presence-creator-submit) |

## 첫 예시

동영상 사이트를 예로 들겠습니다. 예시 값은 직접 쓰는 값으로 바꾸세요.

1. 이미지 세 개를 추가하고 배너를 사용할 수 있다는 항목에 체크합니다.
2. 서비스 이름과 `example-tube.com` 같은 도메인을 입력합니다.
3. 한 언어로만 쓰려면 **자동 번역** 설정을 유지합니다.
4. 짧은 설명과 기능을 하나 이상 작성합니다.
5. **페이지 추가**를 선택하고 이름을 동영상으로 정한 뒤 주소에 `/watch`를 입력합니다.
6. 현재 탭에서 동영상을 열고 **선택**를 선택한 다음, 제목을 클릭해 `title`이라고 이름 붙입니다. 이 단계는 [페이지 내용](/guides/presence-creator-page-content) 가이드에서 설명합니다.
7. 첫 번째 줄에 `{title} 시청 중`을 입력합니다.
8. **실시간 테스트**에서 **테스트**를 선택해 [결과를 확인합니다](/guides/presence-creator-test-troubleshooting).

## 단계 이동

현재 단계에 문제가 있으면 **다음 단계** 버튼이 비활성화됩니다. 버튼 위의 메시지가 고칠 부분을 알려 줍니다. 위쪽 단계 선택기를 누르면 **이동** 목록이 열리고 원하는 단계나 페이지로 이동할 수 있습니다. **나중에 계속하기**를 누르면 크리에이터에서 나갑니다. 초안은 작성하는 동안 브라우저에 저장되고, 페이지 변경 사항은 확정할 때 저장됩니다.

나중에 [조건](/guides/presence-creator-conditions)으로 페이지에 따라 상태를 바꿀 수 있습니다. 직접 코드를 작성하고 싶다면 [첫 Nowly 프레즌스 만들기](/guides/create-your-first-presence)를 참고하세요.
