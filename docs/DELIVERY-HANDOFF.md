# 기체 도시 대작전 · 납품 안내

기존 인계 문서(`HANDOFF.md`)는 없습니다. 기능 설명은 [README](../README.md), 기획은 [PRD](PRD.md)에 있습니다.

## 1. 한눈에

| 항목 | 내용 |
|---|---|
| 프로젝트 | 기체 도시 대작전 (과학34 15번, 폴더 `15 gas`, 패키지 이름 `gas-city-adventure` v1.3.1) |
| 운영 주소 | https://gas-discovery-lab.yelsam.workers.dev |
| 저장소 | 이 폴더의 Git 저장소(`main` 브랜치). 원격 주소는 시트 H열 「깃허브 공개 코드」 |
| 현재 앱 코드 커밋 | `895c18d` (2026-11-22, 최신 인증서) |
| 마지막 점수 | 총점 89, 실기기 제외 96 (`docs/reviews/SCORE-20261121.md`, 앱 `109d368` 기준) |

공식 운영 주소에서 최신 인증서와 앱 코드를 확인했습니다. 아래 인증서 운영 반영 기록의 Worker 버전과 파일 대조를 참고합니다.

## 2. 폴더 구조

배포되는 것(`scripts/build.mjs`가 `dist/`로 만듦)
- `index.html`, `src/`(화면 코드와 CSS), `public/`(`assets/` 그림·영상·음악·효과음·목소리·글꼴, `_headers`, `manifest.webmanifest`)
- `worker/media-range.js` 영상 Range 처리(Worker 코드)

보관용(배포되지 않음)
- `asset-bank/` 원본 그림과 프롬프트, `references/` 참고 자료와 Suno 원본, `films/`, `output/`
- `docs/` 기획, 검수, 점수, 권리 장부, 영상 기록, `scripts/` 빌드·검사 도구, `tests/` 단위 테스트, `thumbnails/`

## 3. 실행·빌드·검사 명령

`package.json`에서 확인한 것입니다. Node.js 20 이상이 필요합니다(선택 의존성 `sharp`).

| 명령 | 하는 일 |
|---|---|
| `npm run dev` | 개발 서버(http://127.0.0.1:4176) |
| `npm run build` | `dist/` 생성 |
| `npm run preview` | `dist/` 배포본 확인 |
| `npm test` | 단위 테스트(`node --test tests/*.test.mjs`) |
| `npm run qa:browser` `qa:layout` `qa:responsive` `qa:playback` `qa:run-stage` | 브라우저 검사(학습 흐름, 배치, 반응형, 재생, 3D 산길) |
| `npm run media:render` `media:render:v2` `media:verify` | 개념 영상 만들기와 확인 |
| `npm run assets:prepare` | 그림 준비 |

## 4. 배포

- 호스팅: Cloudflare Workers(정적 자산 + Worker). Worker 이름 `gas-discovery-lab`.
- 설정 파일: 저장소 안에는 `wrangler` 설정이 없습니다. 설정은 `_scratch/deploy-20261118/cfg/15.json`에 있습니다(정적 자산 폴더 `dist`, 진입점 `worker/media-range.js`, 자산 바인딩 `ASSETS`).
- 배포 명령: `_scratch/deploy-20261118/deploy.sh 15 "15 gas" worker-cfg gas-discovery-lab` 형식(다른 프로젝트 배포 기록과 같은 방식. 15번 마지막 실제 명령은 `deploy-15-*.out` 확인 필요).
- 영상 Range 처리: `worker/media-range.js`. 정적 자산은 Range 요청에 전체 파일(200)을 돌려주어 영상 탐색이 안 되므로, `/assets/concepts/*`, `/assets/concepts-v2/*`, `/assets/map-encounters/*`, `/assets/films-story/*`를 Worker가 먼저 받아 206 조각으로 답합니다.
- 이 저장소에는 푸시로 배포를 실행하는 워크플로가 없습니다. 푸시만으로는 운영이 바뀌지 않습니다.

## 5. 다른 호스팅으로 옮길 때 챙길 것

- 정적 파일 폴더: `npm run build`가 만든 `dist/` 전체(`_headers` 포함).
- 서비스 워커·캐시: 오프라인 준비 코드(`src/offline.js`)가 있습니다. 연결 상태에서는 HTML, 실행 코드, 글꼴을 서버에서 먼저 확인합니다.
- Range 처리: mp4, webm 요청에 `Range`를 지원해야 합니다.
- 환경 값: 서버, 데이터베이스, 비밀 값은 없습니다. 기록은 학생 기기의 브라우저에만 저장됩니다.

## 6. 버전과 변경 이력

앱 버전은 `1.3.1`입니다. 최근 주요 변경(`git log`)

- 2026-11-22 `6649625` 첫 화면 우당탕 양식: 가운데 위 로고 + 「시작하기/새로 시작」·「이어 하기」만 남김. 「에어와 친구들 이야기」·「안내 목소리 듣기」·「공기 장치 미션」은 설정으로 옮김. Worker 버전 `d54e4cb2`, cmp MATCH (지침 `_shared/START-SCREEN-UDANGTANG-20261122.md`)
- 2026-11-22 `e8fe109` 지도 악당을 다 물리쳐도 지도 피날레 영상을 띄우지 않음(악당은 성취 카드만, 파이널 영상은 코어 복구 때 한 번). Worker 버전 `327af835`
- 2026-11-22 `44aafd6` 인트로·파이널 영상 자막 겹침 6건 → 0
- 2026-11-22 `282992d` 파이널 영상 2장면을 Gemini 영상으로 교체(임시 장면 0)
- 2026-11-21 `f1af076` 산길 소품을 Meshy 3D 모형으로
- 2026-11-21 `7136b6b` 인증서 화면 함수를 `certificate.js`로 분리(동작 같음)
- 2026-11-21 `524db75` 인트로·파이널 한 편 영상(전체 화면, 자막, 목소리)
- 2026-11-21 `109d368` 배송 힌트 문구 개선과 첫 시도·다시 찾기 표시, 4번 시설 끌어 넣기
- 2026-11-18 성취 카드(악당 격퇴 보상) 추가
- 2026-11-17 3D 산길 스테이지, Suno 배경음 2곡
- 2026-11-16 학습 흐름 정리
- 2026-10-28 이미지 고도화와 반복 클릭 줄이기

## 7. 권리·출처

[권리 장부](RIGHTS-LEDGER-20261121.md)에 배포되는 그림, 영상, 음악, 효과음, 목소리, 글꼴 35줄이 있습니다. 한 줄 요약: 확인됨 28줄, 근거 약함 7줄, 출처 미확인 0줄입니다. 근거 약함은 Higgsfield로 만든 소품 그림 2장, Suno 배경음(요금제 화면 증빙), 지도 악당 효과음(CREDITS 누락), 목소리 묶음(요금제·모델 라이선스 원문)입니다.

## 8. 알려진 한계와 남은 일

`docs/reviews/SCORE-20261121.md`의 남은 감점입니다.

- C4: 폰 가로 915×412 교사 시연에서 「공기 장치 미션」이 교사 도구 밑에 깔립니다(학생 화면은 해당 없음).
- E2: 300자가 넘는 압축형 줄이 일부 남아 있습니다.
- 자료 대기: 교사 검수(A12), Qwen3-TTS 라이선스 원문 사본과 Higgsfield 요금제 기록(F11).
- 실기기·수업 대기: 학생 난이도(A6), 수업 진행(B16), 저사양 태블릿과 실기기 FPS, 실제 손가락 조작(B19).

## 운영 대조 기록 (2026-11-22 12:56)

- 조율 세션이 운영 주소의 `index`와 스크립트·스타일 파일 40개를 저장소 `origin/main`과 대조했습니다. 결과는 모두 일치입니다(불일치 0).
- 위 본문에 「운영 반영 확인 필요」로 적힌 칸은 이 대조로 확인된 것입니다. 이후 앱을 다시 배포하면 `_scratch/final-recheck-20261120/prodcmp.sh 15`로 다시 대조합니다.

## 인증서 운영 반영 · 2026-11-22

- 그림 dc525ad, 앱 895c18d, 장부 fc816cc. 기존 Workers gas-discovery-lab 버전 ea60c4f3-ee0e-41c6-ae68-8aeef8d573f2에 배포했습니다. 공식 운영 주소는 그대로입니다.
- A4 가로 상장과 손기입 빈칸, 인쇄/PDF·2400×1697 PNG를 적용했습니다. 진행 숫자는 종이에 표시하지 않고 선택한 정성 역량은 유지합니다. 제목900·얇은 동색 스트로크를 PNG에도 적용합니다. 기존 별명/탐구 기록과 완료 판정·저장 형식은 보존합니다.
- 단위 시험92개·빌드, 운영1280×800/1024×768/1920×1080 전체 종이/버튼·입력0·겹침/넘침/콘솔오류0, A4가로PDF1쪽, 학교54.9mm·이름68.3mm·쓰기높이11.3mm를 확인했습니다. 시스템/앱 움직임 줄이기에서 애니메이션0, 기존 역량 선택·저장·새로고침 유지도 확인했습니다.
- 운영 index+코드/스타일40개, 새 테두리SHA256이 배포 빌드와 같습니다. 비교 .tmp/cert-design-20261122/compare.png는 최신 운영 화면·저장 PNG입니다.
- graphify-out 기존 다른 세션의 tracked 미커밋5개는 보존했습니다. 그래프 갱신은 덮어쓰지 않도록 이 프로젝트에 한해 하지 않았습니다.


## 최신 인증서·운영 확인 (2026-11-22)

- 앱 코드 `895c18d`, 기존 운영 Worker 버전 `ea60c4f3-ee0e-41c6-ae68-8aeef8d573f2`입니다. 배포 기준 커밋 `fc816cc`에는 해당 앱과 출처·문서 갱신이 포함됩니다.
- 공식 주소 `https://gas-discovery-lab.yelsam.workers.dev/`의 index와 실제 참조 코드·스타일 및 인증서 핵심 파일 14개를 현재 검증 빌드와 SHA256으로 다시 대조하여 모두 일치함을 확인했습니다. 앱이 이미 최신이어서 운영 버전은 유지했습니다.
- 학교·학년·반·번호·이름은 출력 후 손으로 적는 빈칸입니다. A4 가로 인쇄/PDF와 2400×1697 PNG를 지원하며, 진행 숫자 요약은 표시하지 않고 제목 굵기·획은 PNG에도 적용됩니다. 기존 세 화면·PDF·PNG 검증 근거는 각 인증서 작업 기록에 있습니다.
- 교사·실기기·수업 검수와 사용자 제공 권리 증빙은 기존 미확인 상태를 유지합니다.

## 좌측 상단 지도 버튼 (2026-12-11)

- 공통 헤더(`src/main.js` `controls()`)에 홈 → 되돌아가기 → 지도 아이콘 버튼. 지도 버튼은 시작·지도 화면을 뺀 이야기·시설·활동·코어·엔딩·인증서에 나오고 기존 `icon('map')`·`icon-button` 모양을 쓴다. 누르면 `navigate({screen:'map'})`(시설·활동에서는 그 시설 앞에 선다).
- 앱 코드 `7689e4f`, `USE_WT=1 deploy.sh 15nav "15 gas" worker-cfg gas-discovery-lab`로 기존 Worker 버전 `2abe2ebd-6321-4a26-8eb2-84f67caffa1b`에 배포. `cmp.sh 15nav` `src/main.js`·`sw.js`·index MATCH.
- `npm test` 118/118, `npm run build` 463 files. 운영 주소를 헤드리스 Chrome(`--mute-audio`)으로 1280×720·1024×768·844×390에서 지도·이야기·시설·활동·코어·인증서 확인: 겹침·잘림 0, 지도 화면엔 지도 버튼 없음, 활동·시설·이야기·인증서의 지도 버튼 → `#map`, 홈 → `#home`, 되돌아가기 → 시설. 캡처 `_scratch/nav-buttons-20261211/15/`.

## 개념영상 ↔ 스테이지 흐름 맞춤 (2026-12-11)

- 판정표·고친 장면·확인: `docs/reviews/CONCEPT-FIT-20261211.md`. 10편 중 9편 고침(flow·weight·temperature·pressure·nitrogen·oxygen·extinguisher·car 장면, carbon 결론 띄어쓰기), engineering은 그대로. 영상 그림은 모두 게임이 쓰는 그림이고 새로 그린 그림은 없다.
- 자막·대사가 바뀐 줄 5개: pressure-3, oxygen-1·2·3, extinguisher-3(ElevenLabs eleven_v4, 기존 목소리, −16 LUFS, 받아쓰기 일치). 기록 `docs/VOICE-FILL-20261118.json`.
- 앱 코드 `82503bb`, `USE_WT=1 deploy.sh 15cv "15 gas" worker-cfg gas-discovery-lab`로 Worker 버전 `ddbf639f-fb90-4c8e-b968-e5b875cd4fe3`(100%). 운영 주소에서 개념영상 30개·manifest·새 대사 5개·`src/concept-clips.js`·`src/voice-lines.js`·`sw.js`·index SHA-256 = 배포 빌드, `pressure.mp4`·`oxygen.webm` Range 요청 206.
- `npm test` 118/118(이 커밋만 깨끗한 작업 트리에서도), `npm run media:verify` PASS, 빌드 463 files. 실제 태블릿·소리 켠 재생은 확인 못 함.
