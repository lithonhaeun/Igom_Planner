# 이곰플래너

Claude와 함께 쓰는 플래너 웹앱 (PWA). 일정, 할일, 공부 시간, 가계부, 일기, D-day, 올해 목표를 한 화면에서 봐요.
아이폰·갤럭시에서는 "홈 화면에 추가"로 앱처럼 써요.

## 어떻게 쓰나요

1. 사이트에서 **Google로 로그인**해요. Google 계정은 누구인지 알아보는 데만 써요 (캘린더·메일은 보지 않아요).
2. **계정** 화면에서 **연결 키**를 만들어요.
3. Claude → 설정 → 커넥터 → **커스텀 커넥터 추가**
   - 서버 URL: `https://<배포 주소>/api/mcp`
   - 이름: 이곰플래너
   - 로그인 방법 **API 키**에 연결 키(`igom_…`)를 넣어요 (Authorization: Bearer)
4. 이제 Claude에게 말하면 Claude가 플래너에 넣고 고쳐 줘요.
   - "금요일 7시에 동아리 회의 넣어줘"
   - "점심 김치찌개 8500원"
   - "오늘 알고리즘 2시간 반 했어"
   - "오늘 일기 써줘, 갓생이었어"

Claude가 넣은 것은 사이트에 30초 안에, 또는 앱을 다시 열 때 보여요.

## 화면

| 주소 | 화면 |
|---|---|
| `/` | 홈: 캘린더 + 타임라인·타임박스·레포트 |
| `/calendar` | 캘린더 크게 보기 |
| `/schedule` | 일정 list 보기 |
| `/todo` | 할일 |
| `/finance` | 재무 (지출·수입, 매달 나가는 금액) |
| `/diary` | 일기 |
| `/account` | 로그인, Claude 연결 |

## 배포 (Vercel)

환경 변수 (`.env.example` 참고, 진짜 값은 Vercel에만 넣어요):

- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`: Google Cloud의 OAuth 클라이언트 (승인된 리디렉션 URI: `https://<배포 주소>/api/auth/google/callback`)
- `SESSION_SECRET`: 아무 긴 무작위 문자열
- `DATABASE_URL`: Neon DB (Vercel → Storage에서 Neon을 연결하면 자동으로 들어가요)
- `ALLOWED_EMAIL` (선택): 이 이메일들만 로그인 가능

## 내 컴퓨터에서 실행

```bash
npm install
npm run dev
```

## 구조

```
app/            화면 (주소별 폴더)
app/api/        로그인, 데이터 저장, Claude 커넥터(MCP)
components/     하단 바, 캘린더, 차트, 팝업
lib/store.ts    화면 데이터 + 계정별 저장
lib/mcp.ts      Claude 커넥터 도구
lib/db.ts       Neon DB
public/         아이콘, manifest, 서비스 워커, 글꼴
```
