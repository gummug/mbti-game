# 플레이 나침반

상담 활동용 MBTI 자체 문항 24개와 게임 취향 문항 6개를 제공합니다. 검사 결과에서 게임 장르와 추천 이유를 확인하고, 같은 브라우저에서 완료한 두 회차를 비교할 수 있습니다.

## 바로 실행하기

1. ZIP을 폴더에 모두 풉니다.
2. 폴더의 `index.html`을 Chrome 또는 Edge에서 엽니다.
3. **검사 시작하기**를 누릅니다. 두 번 완료한 뒤 상단의 **회차 비교**를 엽니다.

일부 브라우저는 파일 주소에서 저장을 제한합니다. 기록 저장 경고가 나오면 폴더에서 정적 웹 서버를 실행해 같은 주소로 접속하세요. 예를 들어 Python 3가 설치돼 있다면 프로젝트 폴더에서 `python -m http.server 8000`을 실행하고 [http://localhost:8000](http://localhost:8000)을 엽니다.

기록과 작성 중인 답변은 이 브라우저의 localStorage에 저장합니다. 여러 학생이 브라우저를 공유한다면 학생이 바뀔 때 회차 비교의 **모든 회차와 작성 중인 답변 삭제**를 사용하세요. 메뉴의 **참고문헌**에서 문항과 추천 기준, 사용한 자료를 확인할 수 있습니다.

## 소스 수정 위치

| 파일 또는 폴더 | 수정할 내용 |
| --- | --- |
| `index.html` | 시작 페이지 |
| `sub/quiz.html`, `sub/result.html`, `sub/compare.html`, `sub/references.html` | 각 메뉴 페이지 |
| `js/data.js` | 문항, 배점, 분기, 게임과 출처, 상담 질문 |
| `js/guide.js` | 채점, 추천 순위, 로컬 저장 |
| `js/app.js` | 메뉴, 화면 문구, 비교 표, 버튼 동작 |
| `css/style.css` | 스타일, 로열 그린과 스틸 색, 화면 너비별 배치 |
| `img/` | 홈과 회차 비교의 삽화 |
| `fonts/` | 나눔고딕 파일과 OFL 원문 |
| `sql/supabase.sql` | 검사 회차 테이블과 본인 접근 정책 |

문항과 게임을 수정할 때 기존 ID가 이미 저장된 회차와 연결되어 있는지 확인하세요. 문항의 뜻이나 채점 기준을 바꿨다면 `data.js`의 `version`도 올려 주세요.

## GitHub Pages

압축 안의 파일이 저장소의 `gh-pages` 브랜치 루트에 오도록 올립니다. 저장소의 **Settings → Pages**에서 **Deploy from a branch → gh-pages → / (root) → Save**를 선택합니다. 루트에 있는 `.nojekyll`도 함께 올리세요. [GitHub Pages 게시 소스 설정](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Supabase 연결 준비

1. Supabase 프로젝트의 **SQL Editor**에서 `sql/supabase.sql`을 실행합니다. 현재 웹의 로컬 저장은 SQL 실행과 별개입니다.
2. 이 브라우저의 익명 세션으로 시작하려면 Supabase Auth에서 **Anonymous Sign-Ins**를 켜고, 연결할 때 브라우저당 세션 하나를 재사용합니다. 학생 개인 계정이나 기기 간 복구가 필요하면 별도로 로그인 방식을 정합니다.
3. 연결 작업에서 프로젝트 URL과 공개용 **Publishable key**를 사용하고, 인증된 사용자로 아래 형식의 완료 회차를 전송합니다. secret 및 service_role 키는 HTML·JS와 GitHub에 저장하지 않습니다.
4. 재전송으로 같은 UUID의 회차가 이미 존재한다면 본인 기록인지 조회해 처리합니다. 기록 삭제 기능을 연결할 때는 로컬과 서버 양쪽의 처리 결과를 확인하세요.

| DB 열 | 로컬 회차에서 넘길 값 |
| --- | --- |
| `id` | `run.id` |
| `user_id` | 서버 기본값인 인증 사용자 ID |
| `run_number` | `run.number` |
| `completed_at` | `run.completedAt` |
| `questionnaire_version` | `run.version` |
| `type_code` | `run.type` |
| `snapshot` | `axes`, `choices`, `genres`, `recommendations`, `topTags`, `mode` 객체 |

- [Supabase 익명 로그인](https://supabase.com/docs/guides/auth/auth-anonymous)
- [Supabase 행 수준 보안](https://supabase.com/docs/guides/database/postgres/row-level-security)

## 검색과 링크 미리보기

현재 공개 주소는 [플레이 나침반](https://gummug.github.io/mbti-game/)입니다. 첫 화면과 서브 페이지 HTML 상단에 검색 제목, 설명, 기준 주소와 Open Graph 태그를 넣었습니다.

홈 화면의 **공유 링크 복사**는 새 미리보기 카드에 맞춘 [공유용 주소](https://gummug.github.io/mbti-game/?preview=3)를 복사합니다. 검색 기준 주소는 기본 공개 주소입니다.

공유 이미지는 `img/social-preview-compass.jpg`(1734 × 907)입니다. 도메인이나 저장소 이름을 변경할 때는 각 HTML의 `canonical`, `og:url`, `og:image`와 `sitemap.xml`의 주소를 함께 바꿔 주세요.

첨부한 나침반 그림에 문구나 자르기를 적용하지 않고 공유 이미지로 사용합니다. 이전에 공유한 카드가 참조하는 `img/social-preview.jpg`와 `img/social-preview-v3.jpg`에도 같은 이미지를 제공합니다.

이미 공유한 주소에서 예전 미리보기가 보이면 앱에 저장된 미리보기를 초기화할 수 있습니다. [카카오 Open Graph 캐시 초기화](https://developers.kakao.com/tool/clear/og)
