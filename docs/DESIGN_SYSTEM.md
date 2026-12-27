# 정진용의 인터랙티브 CV

홈의 주제는 정진용의 학업과 연구, 직접 만든 프로젝트, 함께한 사람들과의 활동입니다. 방문자는 3D 공부 노트를 펼치거나 공개 기록에 관해 질문하거나 한 페이지의 이력을 바로 읽을 수 있습니다.

## 화면과 콘텐츠

| 경로 | 구성 |
| --- | --- |
| `/` | 공부 노트, 경력·학력 및 평점 그래프, 대표 프로젝트, 논문, 수상, 글, 연락처 |
| `/projects/` | 공개 저장소 목록과 검색 |
| `/blog/` | 글 목록, 카테고리와 검색 |
| `/about/` | 소개 페이지 |
| `/chat/` | 말투를 학습한 4B와 일상 대화 |
| `/admin/`, `/admin/projects/`, `/admin/about/` | 기존 콘텐츠 관리 화면 |

`src/config/cv.ts`가 홈과 대화의 공통 이력 데이터입니다. 경력, 학력, 논문, 수상은 소유자의 공개 프로필을 바탕으로 작성했습니다. 연구실 시작 시점은 기존 사이트의 기록을 따릅니다. 논문에는 저자 역할 및 게재·발행 예정 상태를 보존하고, 날짜를 확인하지 못한 수상에는 `—`를 표시합니다. [LinkedIn 프로필](https://www.linkedin.com/in/jinyongjeong/)

## 색상과 서체

공통 UI의 색상과 서체는 `src/styles/tokens.css`에서 관리합니다. 책 표지와 용 문양은 `src/assets/folio.svg`와 기존 `engineering/design/logo2.png`를 사용합니다. `src/scripts/folio.ts`가 표지, 종이 단면과 책갈피를 Three.js로 렌더링합니다. WebGL을 쓸 수 없으면 SVG 표지에서 같은 공부 노트를 엽니다.

| 역할 | 토큰 | 색상 | 사용처 |
| --- | --- | --- | --- |
| 기본 바탕 | `--color-paper` | `#f8f7f1` | 페이지 |
| Primary | `--color-primary` | `#1e352f` | 큰 제목, 주 동작, 링크 |
| Secondary | `--color-secondary` | `#536e5c` | 이름의 성, 선택된 기록, 보조 제목 |
| Bronze | `--color-bronze` | `#a07942` | 작은 강조 |
| 본문 | `--color-ink` | `#212d28` | 글 |
| 보조 글 | `--color-muted` | `#626b62` | 날짜와 출처 |
| 표면 | `--color-surface` | `#fffef9` | 파일과 대화창 |
| 경계선 | `--color-border` | `#d8dcd0` | 구획 |
| 키보드 초점 | `--color-focus` | `#9c642c` | 조작 중인 요소 |

영문 제목과 탐색 메뉴에는 Manrope Variable(`--font-display`)을 씁니다. 이름과 섹션 제목을 정자로 조판하고 두 번째 단어에는 세이지색과 가벼운 굵기를 적용합니다. 공부 노트 안쪽 제목을 포함한 한글과 본문은 SUIT Variable(`--font-sans`)을 사용합니다. 두 서체 모두 npm의 Fontsource 패키지로 설치해 사이트에서 직접 제공합니다. SVG 표지의 금박 레터링은 원래 도안을 유지합니다.

홈과 아카이브의 가로 폭은 `--frame`, 좌우 여백은 `--gutter`, 섹션 간격은 `--rhythm`을 적용합니다. 목록은 구분선과 여백으로 나눕니다. 기준이 되는 제목과 본문을 함께 `data-reveal`로 묶어 등장시키고, 운영체제에서 모션 줄이기를 선택하면 움직임을 생략합니다. 프로젝트마다 `WorkSketch.astro`에서 주제에 맞는 SVG를 그립니다.

제목 위의 작은 분류명은 생략합니다. 학력 항목의 `GradeTrend.astro`는 이수한 학기 순으로 전체 평점을 연결하고 마지막 점을 브론즈로 강조합니다. 전체·전공 누적 평점은 별도로 표기합니다. 화면 읽기 도구는 각 점의 연도, 학년, 학기와 점수를 읽습니다.

## 상호작용

| 동작 | 구현 | 연결되는 내용 |
| --- | --- | --- |
| 표지 펼치기, 책갈피 선택, 드래그·스와이프로 책장 넘기기 | `RecordDesk.astro`, `record-desk.ts`, `record-desk.css`, `record-gesture.css` | 학력·프로젝트·연구·대외활동 네 챕터와 관련 자료. 화살표 버튼과 방향키로도 이동 |
| 펼쳐진 페이지에서 질문하기 | `cv:ask` 이벤트 | 질문과 관련 이력을 대화창에 전달 |
| 기록을 바탕으로 대화하기 | `PersonaGuide.astro`, `config/persona.ts`, `lib/persona.ts`, `scripts/persona-guide.ts` | 자유 입력, 후속 질문, 관련 이력·원문, 생성 중지, 새 대화 |
| CV 문서 읽기 | `pages/index.astro`, `scripts/cv.ts`, `styles/cv.css` | 경력·논문의 상세 설명, 프로젝트 파일 선택, 직접 링크 |
| 본문을 읽으면서 질문하기 | `PersonaGuide.astro`, `persona-guide.css` | 아바타를 누르면 데스크톱에서는 오른쪽에, 모바일에서는 아래쪽에 대화창이 열립니다. |

정적 HTML에 프로젝트와 이력 전문이 들어 있습니다. CV와 글에 대해 먼저 근거로 답하며, 방문자가 AI를 켜면 Qwen3-1.7B가 근거를 요약합니다. CV 탐색에는 Astro `ClientRouter`와 `transition:persist`를 사용합니다. `/chat/`은 별도 문서이며 Qwen3.5-4B를 사용합니다. 자세한 동작과 로컬 파일 위치는 [개발 인수인계](AI_HANDOFF.md)를 참고하세요.

CV의 탭·전역 이벤트와 공부 노트는 페이지 교체 전에 정리하고 새 본문에서 다시 연결합니다. 글·프로젝트·통합 검색도 `astro:page-load`에서 새 입력 요소에 연결합니다. 새로고침, 독립 문서로 이동, 탭 종료의 `pagehide`에서 모델을 해제합니다. 브라우저가 문서를 복원하면 새 모델 요청이 있을 때 다시 준비합니다. 4B는 공개 저장소에서 받은 파일을 로딩 중에만 브라우저의 임시 공간에 보관합니다. [Astro 전환·상태 유지 문서](https://docs.astro.build/en/guides/view-transitions/)

## 레퍼런스에서 가져온 동작

- 상자를 연 뒤 설명서를 직접 넘기는 동작을 공부 노트의 표지와 책장에 적용했습니다. [Amber · Awwwards](https://www.awwwards.com/sites/amber-2)
- 물건을 조작하면 해당 물건과 연결된 기록이 나타나는 방식을 참고해, 책상 위 책에서 실제 학력·활동과 원문을 열 수 있게 했습니다. [KINORIA · GDWEB](https://www.gdweb.co.kr/sub/view.asp?str_no=27676)
- 인물을 탐색하는 중의 대화를 참고해, 펼쳐 놓은 페이지가 챗봇의 첫 질문과 출처를 결정하도록 했습니다. [Sunny’s Journey · Awwwards](https://www.awwwards.com/sites/sunnys-journey)

## 로컬 검증

`npm run check`로 타입을 확인하고 `npm run build`로 정적 페이지를 생성합니다. 화면 변경 시 데스크톱과 좁은 화면에서 책장을 넘기고, 프로젝트에 대한 질문과 후속 질문을 보내고, 근거 링크로 돌아오는 흐름을 확인합니다.
