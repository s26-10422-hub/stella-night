# 스텔라의 밤

스텔라이브 비공식 팬사이트의 소스코드입니다. 은하수, 멤버 소개, 방송 정보, 추천곡·전체곡, 음악 돌파 소식을 제공합니다. 스텔라이브 및 소속사와 무관한 팬 프로젝트입니다.

## 로컬 실행

Node.js 24에서 다음 명령을 실행합니다.

```bash
npm ci
npm run dev
```

프로젝트 루트의 `.dev.vars`에 본인이 발급한 다음 세 값을 설정해야 외부 정보 조회를 사용할 수 있습니다. 실제 키는 저장소에 포함하지 않습니다.

```text
YOUTUBE_API_KEY=
CHZZK_CLIENT_ID=
CHZZK_CLIENT_SECRET=
```

## 빌드·검사

```bash
npm run build
node scripts/check-sky.mjs
node scripts/check-social.mjs
node scripts/check-music.mjs
node scripts/check-music-supplement.mjs
```

`npm run check`는 원래 작업 환경의 외부 전용 도구를 참조하므로 이 저장소만으로 실행되지 않습니다. `test/checks.mjs`와 사용하지 않는 관리 화면 등은 초기 견본입니다.

## 구성

- `src/`: 화면·애니메이션·멤버와 음악 자료
- `worker/`: 외부 정보 조회 처리
- `public/`: 아이콘·공유 이미지
- `scripts/`: 실행·자료 수집·검사
- `schema.sql`: 저장 구조

실제 운영 중 저장된 수치·돌파 기록은 포함하지 않습니다. 외부 영상·이미지·글꼴·멤버 관련 자료의 권리를 이 저장소가 양도하는 것은 아닙니다. 별도 라이선스가 기재되지 않은 코드를 임의로 오픈소스 라이선스로 간주하지 마세요.

## 다른 계정에 게시

이 앱은 정적 화면만 올리면 모든 기능이 작동하는 형태가 아닙니다. 조회 처리와 D1 저장 공간, 비밀키 세 개를 함께 연결해야 합니다. 현재 기본 `wrangler.jsonc`의 `database_id: "local"`은 로컬용 표시이므로 실제 계정으로 게시하기 전에 별도 설정이 필요합니다. `schema.sql`을 적용하면 빈 저장 공간부터 시작하며 기존 공개 사이트 기록은 자동 이전되지 않습니다.

새 주소로 게시할 때는 `index.html`의 공유용 주소와 이미지 주소도 변경해야 합니다.

## 외부 예약 갱신

게시한 주소의 `/api/music-refresh`에 GET 요청을 매분 보내면 방문자 없이도 음악 조회를 한 묶음씩 이어갑니다. 전체 갱신 완료 후 1시간 대기하며, 대기 중에는 매분 외부 정보를 다시 조회하지 않습니다. 정확히 매시 정각 완료를 의미하지 않습니다. 방송·구독자 예약 조회는 이 통로의 대상이 아닙니다. 외부 예약 서비스 설정은 저장소에 포함하지 않습니다.

## 소유자 Cloudflare 계정 설정

기존 BAZE 게시와 분리한 설정은 `wrangler.cloudflare.jsonc`입니다. Cloudflare에서 GitHub `main`에 대한 자동 게시를 연결할 때 다음을 사용합니다.

- 빌드 명령: `node scripts/build-cloudflare.mjs`
- 게시 명령: `npx wrangler deploy --config wrangler.cloudflare.jsonc`
- 루트 폴더: `/`
- 실행 비밀값: `YOUTUBE_API_KEY`, `CHZZK_CLIENT_ID`, `CHZZK_CLIENT_SECRET` (Cloudflare에만 설정)

첫 게시 전 별도 D1에 `schema.sql`을 적용해야 합니다. 기존 BAZE 저장 내용과 외부 예약 작업은 자동 이전하지 않습니다. 이후 저장 구조 변경도 해당 계정에 별도로 적용해야 합니다. Cloudflare용 빌드는 공유 주소만 새 주소에 맞추며 기존 BAZE 소스 설정은 바꾸지 않습니다.

### Cloudflare 자체 음악 예약 갱신

Cloudflare 전용 진입점 `worker/cloudflare.ts`와 `triggers.crons: ["* * * * *"]`가 매분 음악 갱신을 한 단계씩 이어갑니다. 기존 공유 잠금·1시간 대기를 그대로 사용하므로 외부 예약 요청이나 방문자가 함께 있어도 강제 재조회하지 않습니다. 이 주소에는 cron-job.org 예약이 필수가 아니며 방송·구독자 예약 조회는 포함하지 않습니다. BAZE 주소는 별도 목록이고 이 예약의 대상이 아닙니다.

기존 `/api/music-refresh`는 호환을 위해 유지합니다. Cloudflare의 예약 설정 전파에는 최대 15분이 걸릴 수 있습니다. 실행 기록의 `music_scheduled_refresh`에서 working/waiting/delayed를 구분하며, 연결 없음·갱신 지연은 예약 실패로 보고합니다. 실제 예약으로 시작된 한 순회가 끝나야 다음 1시간 대기가 시작됩니다.
