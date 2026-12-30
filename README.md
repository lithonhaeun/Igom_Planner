# 🐻 이곰플래너

**Claude에게 말하면 채워지는 플래너예요.**

"금요일 7시에 동아리 회의 넣어줘", "점심 김치찌개 8500원", "오늘 알고리즘 2시간 반 했어"
이렇게 Claude에게 말하면, Claude가 일정·할일·가계부·공부 시간·일기를 플래너에 넣어 줘요.
플래너에서는 그걸 한눈에 보기만 하면 돼요.

👉 **https://igom-planner-app.vercel.app**

![이곰플래너 홈 화면](docs/home.png)

---

## 이런 걸 할 수 있어요

| | |
|---|---|
| 📅 **일정** | 주간·월별 캘린더, 리스트 보기. 칸을 끌어서 옮기고 눌러서 새로 넣어요 |
| ✅ **할일** | 오늘 할 일, 다가오는 할 일, 마감 지난 일을 나눠서 보여 줘요 |
| 🕰 **생활계획표** | 하루를 시계 모양으로 계획하고, 타임박스로 실제 한 일과 비교해요 |
| 📚 **공부 시간** | 달력에 하루 공부 시간이 쌓여요. GitHub 아이디를 넣으면 잔디도 같이 보여요 |
| 💰 **재무** | 이번 달 수입·지출·저축, 카테고리별 지출, 월별 그래프, 매달 나가는 고정 지출 |
| 📔 **일기** | 날짜별 일기와 사진. 갓생! / 노력했다 / 놀았다로 하루를 남기고, 365칸에 한 해가 채워져요 |
| 🧭 **시간의 방향** | 일기에 8가지 영역(건강, 성장, 재정, 관계 …) 점수를 매기면 레이더로 한 달을 돌아봐요 |
| 🎯 **D-day · 올해 목표** | 다가오는 날과 올해 꼭 할 일 10가지 |

## Claude와 이렇게 써요

이곰플래너는 **Claude 커넥터**로 Claude와 이어져요. 따로 AI 요금이 들지 않고, 내 Claude 구독으로 써요.

```
나: 내일 3시에 과제 제출 넣어줘
Claude: 내일 오후 3시에 '과제 제출' 할일을 넣었어요.

나: 점심 김치찌개 8500원
Claude: 가계부 식비에 '점심 김치찌개' 8,500원을 넣었어요.

나: 오늘 하루 정리해줘
Claude: 오늘은 일정 2개, 할일 4개 중 3개 끝냈고, 공부는 150분 했어요 …
```

Claude가 넣은 건 플래너에 30초 안에 보여요. 일정 고치기, 지우기, 일기 쓰기, D-day, 올해 목표도 다 말로 할 수 있어요.

<p align="center"><img src="docs/mobile.png" width="300" alt="휴대폰 화면"></p>

## 시작하기

1. **로그인:** [이곰플래너](https://igom-planner-app.vercel.app/account)에서 **Google로 로그인**해요. Google 계정은 누구인지 알아보는 데만 써요. 캘린더나 메일은 보지 않아요.
2. **연결 키 만들기:** 계정 화면에서 **연결 키 만들기**를 눌러요.
3. **Claude에 연결:** Claude → 설정 → 커넥터 → **커스텀 커넥터 추가**
   - 이름: `이곰플래너`
   - 서버 URL: `https://igom-planner-app.vercel.app/api/mcp`
   - 로그인 방법 **API 키**에 연결 키(`igom_…`)를 넣어요
4. 이제 Claude에게 말하면 돼요!

📱 휴대폰에서는 앱처럼 설치할 수 있어요.
- **아이폰:** Safari로 열기 → 공유 → **홈 화면에 추가**
- **갤럭시:** Chrome으로 열기 → ⋮ → **앱 설치**

![재무 화면](docs/finance.png)

---

## 만든 것들

- **Next.js 15 · React 19 · TypeScript**, 스타일은 CSS만 썼어요
- **Neon (Postgres)**: 계정마다 플래너 데이터를 저장해요
- **MCP 서버** (`/api/mcp`): Claude 커넥터가 쓰는 도구 23개 (일정·할일·공부·가계부·일기·D-day·목표)
- **PWA**: 휴대폰 홈 화면에 앱처럼 설치
- 디자인은 Figma에서 먼저 그리고 옮겼어요

<details>
<summary>직접 배포해 보고 싶다면</summary>

Vercel에 올리고 환경 변수를 넣으면 돼요. 진짜 값은 Vercel에만 넣어요 (`.env.example` 참고).

- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`: Google Cloud OAuth 클라이언트 (웹). 리디렉션 URI는 `https://<내 주소>/api/auth/google/callback`
- `SESSION_SECRET`: 아무 긴 무작위 문자열 (`openssl rand -base64 32`)
- `DATABASE_URL`: Neon DB (Vercel → Storage에서 연결하면 자동으로 들어가요)
- `ALLOWED_EMAIL` (선택): 이 이메일들만 로그인할 수 있어요

```bash
npm install
npm run dev
```

</details>
