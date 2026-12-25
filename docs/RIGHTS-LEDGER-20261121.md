# 권리 장부 — 기체 도시 대작전 (2026-11-21)

대상은 운영 빌드에 들어가는 `public/assets/` 전체(`dist/assets`와 같음)다. 근거는 저장소 안 기록과 `_shared` 출처 문서에서만 찾았다. 추측으로 채운 칸은 없다.

| 상태 | 뜻 |
|---|---|
| 확인됨 | 만든 곳·이용 조건·근거 파일이 모두 있다 |
| 근거 약함 | 만든 곳은 적혀 있지만, 이용 조건(요금제·계약) 근거나 파일별 기록이 비어 있다 |
| 출처 미확인 | 저장소·공유 문서에서 만든 곳을 찾지 못했다 |

## 그림

| 파일(묶음) | 만든 곳 | 만든 날·기록 위치 | 이용 조건 | 근거 파일 | 상태 |
|---|---|---|---|---|---|
| `visuals/` 실험 소품 12종(관 3, 피스톤 2, 풍선 자동차, 중앙 코어, 산소 장치, 소화기, 빈 병, 팬 하우징·날개) + `air-jar-v2.webp` | 내장 image_gen(Codex) | 2026-10-28. 프롬프트 `docs/review/IMAGE-GENERATION-PROMPTS.json`, `asset-bank/original/*-prompts.json`. 해시 `visuals/manifest.json` | Codex 쪽 유료 요금제(사용자 확인 2026-11-21 09:25 「전부 맞아」, `_shared/CODEX-IMAGE-RECORDS-20261121.md`) | `public/assets/CREDITS.md` 「2026-10-28 개념 시각 자료」 | 확인됨(생성 기록 + 사용자 확인) |
| `visuals/pneumatic-bellows-v1.webp`, `cargo-crate-v1.webp` | Higgsfield GPT Image 2.6 | 2026-11-12. 작업 ID·SHA-256 `visuals/manifest.json`. 원본 `asset-bank/original/generated-20261112/` | 요금제 문구 없음 | CREDITS 「2026-11-12 공기 장치 공방 소품」 | 근거 약함: 저장소 기록(`visuals/manifest.json` `tool: Higgsfield connector`, `model: gpt_image_2_6`)은 Higgsfield 경유 GPT 이미지다. 「전부 Codex」 확인과 서비스가 달라 덮어쓰지 않고 그대로 둠(보고) |
| `run-stage/` 3D 산길 그림 20장 | ChatGPT GPT 이미지(Codex 경유) | 2026-11-17. 프롬프트 `docs/RUN-STAGE-3D-PLAN-20261117.md`, `.tmp/run-stage/prompt-table.md`. 원본 `asset-bank/original/generated-20261117/` | Codex 쪽 유료 요금제(사용자 확인 2026-11-21 09:25 「전부 맞아」, `_shared/CODEX-IMAGE-RECORDS-20261121.md`) | CREDITS 「2026-11-17 3D 산길」 | 확인됨(생성 기록 + 사용자 확인) |
| `reward-cards/` 카드 5장 + 썸네일 5장 | ChatGPT Codex 내장 이미지 도구 | 2026-11-18. 원본 `_scratch/reward-cards-20261118/gen/15/` | Codex 쪽 유료 요금제(사용자 확인 2026-11-21 09:25 「전부 맞아」, `_shared/CODEX-IMAGE-RECORDS-20261121.md`) | CREDITS 「2026-11-18 성취 카드」 | 확인됨(생성 기록 + 사용자 확인) |
| `soli-character.webp`(바람여우 솔이) | Codex 기본 이미지 생성 도구 | 2026-11-13 | Codex 쪽 유료 요금제(사용자 확인 2026-11-21 09:25 「전부 맞아」, `_shared/CODEX-IMAGE-RECORDS-20261121.md`) | CREDITS 「개념 영상과 동물 친구」 | 확인됨(생성 기록 + 사용자 확인) |
| `visuals/` 실험 장면 13장: `workshop-bg-v1`, `climate-warm-v1`·`climate-cold-v1`, `facility-snack·breathing·soda·safety-v1`, `weight-bench-v1.jpg`, `gas-nitrogen·oxygen·carbon-v1`, `hand-point-v1`, `rock-block-v1` | ChatGPT GPT 이미지(`gpt-imagegen` 스킬, Codex 경유) | 2026-11-16 14:56~15:39(UTC). Claude Code 세션 `48870090…`·`11d21a6f…`(파일 이름 `workshop-bg.png`, `climate-warm.png`, `facility-*.png`, `weight-bench.png`, `ui-icons.png`). 기체 통·손·바위 5장은 `ui-icons.png` 한 장을 나눈 것(같은 세션). 커밋 `845925e`·`908b23f` | Codex 쪽 유료 요금제(사용자 확인 2026-11-21 09:25 「전부 맞아」, `_shared/CODEX-IMAGE-RECORDS-20261121.md`) | `_shared/codex-image-records-20261121/index-claude.jsonl` | 확인됨(생성 기록 + 사용자 확인) |
| `air-portrait.webp` | 내장 image_gen(`air-fox-v2.png`) | 2026-10-28 프롬프트 기록 | Codex 쪽 유료 요금제(사용자 확인 2026-11-21 09:25 「전부 맞아」, `_shared/CODEX-IMAGE-RECORDS-20261121.md`) | `docs/review/IMAGE-GENERATION-PROMPTS.json` | 확인됨(생성 기록 + 사용자 확인) |
| 배경 7장 `title.webp`, `village.webp`, `flow/weight/climate/delivery/engineering.webp`, `ending.webp`, `logo.webp` | Codex(GPT 이미지) — 사용자 확인 | 2026-10-28 이전(`d6f259a`에서 한꺼번에 들어옴) | Codex 쪽 유료 요금제(사용자 확인 2026-11-21 09:25 「전부 맞아」, `_shared/CODEX-IMAGE-RECORDS-20261121.md`) | CREDITS 「기존 이미지와 글꼴」 | 확인됨(사용자 확인) |
| 인물 `student-walk.webp`, `air-walk.webp`, `lumi-portrait.webp`, `popo-portrait.webp` | Codex(GPT 이미지) — 사용자 확인 | 2026-10-28 이전 | Codex 쪽 유료 요금제(사용자 확인 2026-11-21 09:25 「전부 맞아」, `_shared/CODEX-IMAGE-RECORDS-20261121.md`) | 위와 같음 | 확인됨(사용자 확인) |
| 실험 소품 `prop-*.webp` 12장(풍선, 병, 팬, 병, 노즐, 봉지, 피스톤, 펌프, 저울, 탄산, 공구함, 풍차) | Codex(GPT 이미지) — 사용자 확인 | 2026-10-28 이전 | Codex 쪽 유료 요금제(사용자 확인 2026-11-21 09:25 「전부 맞아」, `_shared/CODEX-IMAGE-RECORDS-20261121.md`) | 위와 같음 | 확인됨(사용자 확인) |
| `npc-dialogue/` 인물 4장(에어·루미·포포·솔이) | Codex 내장 이미지 도구(`image_gen`) | 2026-11-12. Codex 세션 `rollout-2026-11-12T21-49-45-01a1cfce…`: 생성 원본 `exec-a776d9eb…png`를 `_scratch/npc-14-16-20261112/sheet-15-clear.png`로 복사한 뒤 4장으로 나눠 `15 gas/public/assets/npc-dialogue/`에 씀. `_scratch/npc-dialogue-plan-20261112/HANDOFF-5-16.md` 40행. 커밋 `fe51772` | Codex 쪽 유료 요금제(사용자 확인 2026-11-21 09:25 「전부 맞아」, `_shared/CODEX-IMAGE-RECORDS-20261121.md`) | 세션 기록(3-2a G에서 대조) | 확인됨(생성 기록 + 사용자 확인) |
| `npc-dialogue/` 에어·루미·포포 전신 3장(2026-12-17 교체. 위 11-12 상반신 그림은 이 3장에 더 쓰지 않음) | Codex 내장 이미지 도구(`gpt-imagegen`). 기존 인물 그림을 참고로 붙임 | 2026-12-17. 원본 5장과 프롬프트(`prompts.sh`)는 외장 SSD `asset-bank/original/npc-fullbody-20261217/`. 에어의 벌린 입은 `air-portrait.webp`에서 가져옴. `scripts/prepare-npc-dialogue.mjs`로 합성 | Codex 쪽 유료 요금제(위와 같은 계정) | 생성 원본·프롬프트 보관 | 확인됨(생성 기록) |
| `map-residents/` 시설 주민 5장 | ChatGPT GPT 이미지(`gpt-imagegen` 스킬, Codex 경유) | 2026-11-16 15:16(UTC). Claude Code 세션 `48870090…`의 `map-residents.png`(「A single horizontal character sheet … exactly five small full-body chibi」), 커밋 `ace86b1` | Codex 쪽 유료 요금제(사용자 확인 2026-11-21 09:25 「전부 맞아」, `_shared/CODEX-IMAGE-RECORDS-20261121.md`) | `_shared/codex-image-records-20261121/index-claude.jsonl` | 확인됨(생성 기록 + 사용자 확인) |
| `map-encounters/hero-redraw.png`·`ally-redraw.png`·`villain-redraw.png`(지도에서 씀) | Codex 기본 이미지 도구 | 2026-11-14. `_scratch/redraw-12-15-20261114/README.md`(「동일한 운영 캐릭터의 새 자세를 Codex 기본 이미지 도구로」, 15행 커밋 `783c62a`·배포 `58bdade4`) | Codex 쪽 유료 요금제(사용자 확인 2026-11-21 09:25 「전부 맞아」, `_shared/CODEX-IMAGE-RECORDS-20261121.md`) | 위 README·`RELEASE-12-15.json` | 확인됨(생성 기록 + 사용자 확인) |
| `map-encounters/villain-left.png`(3D 산길에서 씀) | Codex 내장 이미지 도구(악당 콘셉트 시트에서 잘라냄) | 2026-11-13. `_scratch/villain-concepts-20261114/prompts-v2.md`, `villains-12-16-v2.png`. Codex 세션 `rollout-2026-11-14T01-24-29-01a1d5b9…`의 자르기 스크립트(`cutouts-12-16.png` → `15 gas/public/assets/map-encounters/villain-left.png`). 커밋 `a1f5344` | Codex 쪽 유료 요금제(사용자 확인 2026-11-21 09:25 「전부 맞아」, `_shared/CODEX-IMAGE-RECORDS-20261121.md`) | 세션 기록·콘셉트 폴더 | 확인됨(생성 기록 + 사용자 확인) |
| `map-encounters/hero.png`·`ally.png`(코드에서 쓰지 않음) | Codex(GPT 이미지) — 사용자 확인 | 2026-11-14 | Codex 쪽 유료 요금제(사용자 확인 2026-11-21 09:25 「전부 맞아」, `_shared/CODEX-IMAGE-RECORDS-20261121.md`) | — | 확인됨(사용자 확인) |
| `og-image.jpg` 공유 그림 | 프로젝트 합성(기존 `title.webp`·로고) | 2026-11-10, 커밋 `3c0f33e` | 원 그림을 따름 | 커밋 메시지 | 확인됨(원 그림이 사용자 확인으로 확인됨) |
| `app-icon.svg`, `soli.svg` | 프로젝트 직접 제작 SVG | — | 자체 제작 | CREDITS 「개념 영상과 동물 친구」(솔이 SVG) | 확인됨(`app-icon.svg`는 손으로 쓴 벡터 코드, `d6f259a`) |

## 영상

| 파일(묶음) | 만든 곳 | 만든 날·기록 | 이용 조건 | 근거 파일 | 상태 |
|---|---|---|---|---|---|
| `concepts/` 개념 영상 10편(WebM·MP4·WebP) | 프로젝트 자체 SVG 모션 그래픽(`scripts/render-concepts.mjs`) | 해시 `concepts/manifest.json` | 자체 제작 | CREDITS 「개념 영상과 동물 친구」 | 확인됨 |
| `concepts-v2/` 개념 영상 10편 | 자체 모션 그래픽(`scripts/render-concepts-v2.mjs`). 그림은 위 소품 그림을 씀 | 2026-10-28 | 자체 제작 + 소품 그림 조건 | CREDITS 「2026-10-28」 | 확인됨(자체 모션 그래픽 + 확인된 소품 그림) |
| `films-story/intro-film.mp4`·`final-film.mp4` 인트로·파이널 한 편 영상(2026-11-21 마무리) | 장면: 인트로 1 Google Flow(Veo 3.1 Fast, 주 계정, 화면 표시 PRO) / 인트로 2·3 Gemini 앱 동영상 만들기(Veo, 보조 계정 1, 화면 표시 AI Pro / PRO, 2026-11-21 17:03·17:09, 사용자 확인 2026-11-21 14:52: 유료) / 파이널 1 Gemini 앱(보조 계정 1, AI Pro / PRO, 17:25)·파이널 3 Gemini 앱(보조 계정 2, AI Pro / PRO, 18:04) / 파이널 2 Gemini 앱(보조 계정 3, AI Pro / PRO, 2026-11-22 11:37). 임시 장면 0. 합성·자막·모션그래픽 자체(`scripts/films-story/compose-film.py`, 공용 `burn.py`) | 2026-11-21. 장면 1: Aside 세션 `FfvuZxu9…`. SHA-256 앞 16자 intro `4084c4ca6f9736cc`, final `9f95b29ee80af04a` | Google AI Pro 유료(사용자 확인 2026-11-21 09:25), 그림 Codex 유료, 주아체 OFL | `public/assets/CREDITS.md` 「인트로·파이널 영상」, `docs/film-captions-20261121/` | 확인됨 |
| `map-encounters/map-finale.mp4` 지도 마지막 영상 | 제미나이(영상) — 사용자 확인 | 2026-11-14 | 제미나이 유료 요금제(사용자 확인 2026-11-21 09:25 「전부 맞아」) | — | 확인됨(사용자 확인) |

## 음악

| 파일 | 만든 곳 | 만든 날·기록 | 이용 조건 | 근거 파일 | 상태 |
|---|---|---|---|---|---|
| `audio/bgm/main-theme.mp3`, `final-theme.mp3` | Suno(사용자 생성·제공) | 2026-11-17. 프롬프트 `_shared/music-prompts-10-16.html`. 원본 `references/suno/` | 생성 당시 Suno Premier 유료 요금제(2026-11-18 사용자 확인) | CREDITS 「배경음 2곡」 | 근거 약함(요금제 화면·계정 증빙 파일은 저장소에 없음, 사용자 확인 문장만) |

## 효과음

| 파일 | 만든 곳 | 기록 | 이용 조건 | 근거 파일 | 상태 |
|---|---|---|---|---|---|
| `audio/` 7개(tap, rotate, pump, connect, success, award, hint) | Kenney Interface Sounds 1.0 | 2026-10-22 공식 ZIP | CC0 1.0 | CREDITS 「효과음」, `audio/Kenney-CC0.txt` | 확인됨 |
| `audio/sfx/card-*.mp3` 5개 | 과학34 공통 라이브러리(Freesound CC0 원본) | 2026-11-18 | CC0 | CREDITS 「성취 카드」 표(원본·제작자·주소) | 확인됨 |
| `audio/sfx/step-1·2`, `stage-open`, `stage-twinkle`, `pickup` | 공통 라이브러리(Freesound·Kenney CC0) | 2026-11-19 | CC0 | CREDITS 「발자국·스테이지 열림」 표 | 확인됨 |
| `audio/sfx/attack-swing`, `hit-light`, `hit-heavy`, `villain-exit`, `villain-appear`, `hurt-bump` | 공통 라이브러리. 파일 해시가 `wind-whoosh-01`, `hit-light-02`, `hit-heavy-02`, `spray-hiss-02`, `villain-appear-02`, `hurt-bump-01`과 같다 | 2026-11-17 효과음 작업(`_shared/SFX-APPLY-BRIEF-20261117.md`) | CC0(라이브러리 `manifest.json`, `license_rechecked:true`) | 라이브러리 `manifest.json`. **프로젝트 CREDITS에는 6줄이 빠져 있다** | 근거 약함(근거는 있으나 CREDITS 누락) |
| 절차 생성 소리(`src/theme-effects.js`, Web Audio) | 자체 코드 | — | 자체 제작 | `docs/AUDIO-PROVENANCE.md` | 확인됨 |

## 목소리

| 파일(묶음) | 만든 곳 | 기록 | 이용 조건 | 근거 파일 | 상태 |
|---|---|---|---|---|---|
| `audio/voices/el-*.mp3` 96줄(에어·루미·포포·솔이·바람 훼방꾼) | ElevenLabs `eleven_v4`, 목소리 Klamon·Sora·Hun·oki·Harry | 2026-11-18. 줄마다 생성 ID·받아쓰기·SHA-256 | 유료 Creator 요금제, 상업 이용 가능(CREDITS 문장). 실제 사람 목소리 복제 없음 | `docs/VOICE-FILL-20261118.json`, CREDITS 「캐릭터 목소리 통일」, `_shared/voice-provenance-20261118.md` | 근거 약함(요금제 화면 증빙 없음) |
| `audio/voices/el-film-invite.mp3`, `el-film-cheer.mp3` (영상 끝 초대·축하 2줄) | ElevenLabs `eleven_v4`, 에어 Klamon `dnZGOA54w68T7vLLPFTp` / 포포 Hun `AjALR5PRxl87zOoe9Q31` | 2026-11-21, 요청 ID `SuytOO6axIDo7RKjTr0y`·`8A6iA9ZiGAncXLhYU2nU`, SHA-256 앞 16자 `7ac156adebc63b10`·`36962e1abc246c9f`, 받아쓰기 일치 | 유료 Creator 요금제(상업 이용) | `docs/film-captions-20261121/README.md` | 확인됨 |
| `audio/voices/` 이름 있는 13줄(welcome, title-buddy, story-1~3, stage-* 등) | ElevenLabs v4, Klamon 등 | 2026-11-12 | 「ElevenLabs account and Voice Library terms」 | `docs/VOICE-PROVENANCE-20261110.json` | 근거 약함(위와 같음) |
| `audio/voices/` reward-*·retry-* 17줄 | Qwen3-TTS 1.7B VoiceDesign(로컬 모모) | 2026-11-10 | Apache-2.0(Qwen3-TTS) | `docs/VOICE-PROVENANCE-20261110.json` | 근거 약함(모델 라이선스 원문 파일이 저장소에 없음) |
| `audio/voices/ending-1~3.mp3` | Qwen3-TTS 0.6B Base, 참조 음성 합성 | 2026-11-10 | Apache-2.0. 참조 음성은 ElevenLabs 조건을 따름 | 같은 파일 | 근거 약함 |
| `audio/npc-welcome.m4a` | momo-voice / Supertonic 3 | 2026-11-07 | OpenRAIL-M(`docs/SUPERTONIC3-LICENSE.txt`) | `docs/AUDIO-PROVENANCE.md` | 확인됨 |
| 위 3개 묶음 밖의 나머지 이름 있는 목소리 파일 | `docs/VOICE-PROVENANCE-20261110.json`에 33줄만 있다. 이름 있는 파일은 33개라 수가 맞다 | — | — | — | 확인됨(수 대조) |

## 글꼴·코드

| 파일 | 만든 곳 | 이용 조건 | 근거 파일 | 상태 |
|---|---|---|---|---|
| `fonts/jua-korean-400.woff2`, `jua-latin-400.woff2` | Jua, Woowahan Brothers / Google Fonts | SIL OFL 1.1 | `fonts/Jua-OFL.txt` | 확인됨 |
| `fonts/NanumSquareNeoTTF-bRg·cBd.woff2` | 네이버 나눔스퀘어 네오 공식 배포 | SIL OFL 1.1 | `fonts/NanumSquareNeo-OFL.txt`, CREDITS | 확인됨 |
| `fonts/title-400.woff2`, `title-700.woff2`(글꼴 이름 「Gas City Title」) | 나눔스퀘어 네오를 쓰는 글자만 남겨 줄인 파생본(fontTools `subset.Subsetter`) | SIL OFL 1.1(원 글꼴과 같음, 이름을 바꾼 파생본) | Codex 세션 `rollout-2026-11-13T21-43-10-01a1d4ee…`: 같은 세션의 서브셋 스크립트(`NanumSquareNeoTTF-*.woff2` → 제목 서브셋)와 15번 커밋 명령 「Lighten gas city title fonts」(`3c96402`) | 확인됨 |
| `vendor/three/three.module.min.js` | three.js r170 | MIT | `vendor/three/THREE-LICENSE.txt` | 확인됨 |
| 공통 성취 카드 코드 `src/reward-cards.*` | 과학34 공통 자체 제작 | 자체 제작 | CREDITS | 확인됨 |

## 집계

**출처 미확인 줄 수**

| 시점 | 줄 수 | 근거 |
|---|---|---|
| 11-21 첫 장부 | 8 | — |
| 3-2a G | 5 | 생성 기록 대조 |
| 3-2a 뒤 | **0** | 사용자 확인 2026-11-21 09:25: 「16곳 그림은 전부 Codex(GPT), 영상은 제미나이, 모두 유료 요금제로 만든 게 맞아?」 → 「전부 맞아」 |

- **생성 로그가 없는 옛 그림 25장과 영상 1편:** 배경 7, 인물 4, 소품 12, 쓰지 않는 지도 그림 2, `map-finale.mp4`. 위 확인을 근거로 「확인됨(사용자 확인)」으로 적었다. CREDITS의 「사용자 제공 이미지 및 기존 프로젝트의 AI 생성 에셋」과 어긋나지 않는다.
- **생성 기록이 있던 Codex·GPT 이미지 줄:** 요금제가 확인돼 「확인됨」으로 바꿨다.

**어긋나서 덮어쓰지 않은 줄(보고):**
- `pneumatic-bellows-v1.webp`, `cargo-crate-v1.webp` 2장. 저장소 기록은 Higgsfield 경유 GPT Image 2.6이다. 「Codex」 확인과 서비스가 달라서 근거 약함으로 둔다. Higgsfield 요금제 기록이 있으면 확인됨이 된다.

**이 확인의 범위 밖(음악·목소리):** 각자의 출처 문서를 따른다. 그대로 둔 줄은 다음과 같다.
- Suno 음악: 사용자 확인 Premier(CREDITS)
- ElevenLabs 목소리: Creator(CREDITS)
- Qwen3-TTS: 라이선스 원문 사본이 저장소에 없다

## 사용자가 줘야 하는 자료

1. Higgsfield 요금제 기록. 공방 소품 2장(`pneumatic-bellows-v1`, `cargo-crate-v1`)에 필요하다. 없으면 3-3단계에서 Codex로 다시 그려 바꿀 수 있다.
2. Qwen3-TTS 라이선스 원문(Apache-2.0) 사본. 저장소 `docs/`에 넣는다.
3. 요금제 화면 캡처(ChatGPT·제미나이·ElevenLabs·Suno). 납품 때 붙이는 증빙이고, 장부를 채우는 데는 필요하지 않다.

~~저장소만으로 할 일: 지도 악당 효과음 6줄을 CREDITS에 적는다.~~ 2026-11-22 채움(`5ee7d1b`, CREDITS 「지도 악당 효과음」, 라이브러리 파일과 해시 같음).

## 2026-11-22 점검 (판매 준비)

- 줄 수: 전체 35줄 · 확인됨 28 · 근거 약함 7 · 출처 미확인 0. 위 표는 고치지 않았다.
- 「임시 판」으로 남은 줄: 없다. 인트로·파이널 영상 줄은 임시 장면 0, 장면별 도구·계정(주 계정, 보조 계정 1·2·3)·시각이 이미 적혀 있다.
- 2026-11-21 사용자 확인(그림은 모두 Codex, 이야기 영상은 구글 제미나이, 모두 유료)은 이미 위 표에 반영돼 있어 이번에 바꾼 줄은 없다.
- 남은 근거 약함 7줄과 이유
  - `pneumatic-bellows-v1.webp`, `cargo-crate-v1.webp`: 저장소 기록이 Higgsfield 경유 GPT Image다. Higgsfield 요금제 기록은 사용자 자료 대기(없으면 Codex로 다시 그리기).
  - Suno 배경음 2곡: 요금제 화면·계정 증빙은 사용자 자료 대기(Premier라는 사용자 확인 문장만 있음).
  - 지도 악당 효과음 6줄: 근거는 공통 라이브러리 `manifest.json`에 있으나 `public/assets/CREDITS.md`에 빠져 있다. 저장소 안에서 채울 수 있지만 배포 폴더(`public/`) 파일이라 이번 문서 작업에서는 고치지 않았다.
  - 목소리 묶음 3줄(ElevenLabs 96줄, 이름 있는 13줄, Qwen3-TTS 17줄)과 `ending-1~3.mp3`: 요금제 화면 증빙과 Qwen3-TTS 라이선스 원문(Apache-2.0) 사본은 사용자 자료 대기.
- 사용자 자료 대기: Higgsfield 요금제, Qwen3-TTS 라이선스 원문 사본, ChatGPT·제미나이·ElevenLabs·Suno 요금제 화면 캡처.

## 인증서 그림 추가 · 2026-11-22

| 파일 | 도구·소재 | 원본·기록 | 상태 |
|---|---|---|---|
| `public/assets/certificate-frame-20261122.webp` | Codex 기본 imagegen(GPT 이미지), 풍선·바람개비·공기 펌프·구름 도시 수채 테두리. 글자 없음, 1회 생성, 1800×1273, 146,200 bytes | 2026-11-22. 원본 `assets/generated/certificate-20261122.png`, 프롬프트 `assets/generated/PROMPT-15.txt` | 생성 도구·외장 파일 직접 확인. 기존 Codex 사용자 확인(2026-11-21), 요금제 증빙 대기는 유지 |

- 추가 뒤 전체36줄, 확인됨29줄·근거 약함7줄·출처 미확인0줄. 기존 대기 항목은 그대로입니다.

### 2026-11-30 지도 고도화 추가

| 파일 | 도구·소재 | 원본·기록 | 상태 |
|---|---|---|---|
| `public/assets/map-airship/balloon.webp`, `base.webp`, `base-deflated.webp` | Codex 기본 imagegen(GPT 이미지), 1회 생성 시트(열기구에 탄 주인공·여우, 풍선 악당 본거지, 바람 빠진 본거지). 참고 그림은 이 프로젝트의 지도·주인공·솔이·악당 스프라이트. 글자 없음, 투명 배경 | 원본 `references/map-upgrade-20261130/airships-sheet.png`(2172×724), 잘라서 webp 변환. 내장 임시 원본은 적용 확인 뒤 삭제 | 확인됨 |
| `public/assets/map-airship/` 2차 보강 18장(`gauge-frame`, `gauge-full`, `gauge-flat`, `base-sag`, `puff-a`, `puff-b`, `plug`, `sparkle`, `tube`, `joint`, `capsule`, `pinwheel`, `pole`, `btn-balloon`, `btn-boots`, `pad`, `dot`, `flame`) | Codex 기본 imagegen(GPT 이미지), 시트 4회 생성. 참고 그림은 이 프로젝트의 지도·1차 비행선 시트·악당 스프라이트. 글자 없음, 투명 배경 | 원본 `references/map-upgrade-20261130/gauge-sheet.png`, `base-sheet.png`, `tube-sheet.png`, `ride-sheet.png`. 알파 섬 단위로 잘라 webp 변환. 내장 임시 원본은 적용 확인 뒤 삭제 | 확인됨 |

### 2026-12-01 세부 활동 고도화 추가

| 파일 | 도구·소재 | 원본·기록 | 상태 |
|---|---|---|---|
| `public/assets/visuals/air-gust-v1.webp`, `climate-room-v1.webp`, `example-pingpong-v1.webp`, `example-fridge-bottle-v1.webp`, `example-air-cushion-v1.webp`, `example-airplane-bag-v1.webp` | Codex 기본 imagegen(GPT 이미지), 그림마다 1회 생성. 참고 그림은 이 프로젝트의 기존 소품·배경. 글자 없음 | 2026-12-01. 원본 `asset-bank/original/generated-20261201/`(Git 제외), 프롬프트·원본 해시 `assets/generated/PROMPT-15-activity-20261201.txt`, 쓰는 곳 `public/assets/CREDITS.md` 「세부 활동 그림 6장」 | 생성 기록 확인됨(요금제 화면 증빙은 기존 대기 항목과 같음) |
| `public/assets/visuals/example-soccer-pump-v1.webp` | Codex 기본 imagegen(GPT 이미지), 1회 생성. 참고 그림 `example-pingpong-v1.webp`. 글자 없음 | 2026-12-01(120점 고도화). 원본 `asset-bank/original/generated-20261201/example-soccer-pump-v1.png`(Git 제외), 프롬프트·원본 해시 `assets/generated/PROMPT-15-activity-20261201.txt` | 생성 기록 확인됨 |
| `public/assets/audio/sfx/act-tap.mp3` 등 CC0 효과음 11개 | 과학34 공통 효과음 라이브러리(`_shared/sfx-library-20261117`)에서 이름만 바꿔 복사. 모두 CC0, 라이브러리 `manifest.json`에 원본 페이지 재확인 기록 | 2026-12-01. 파일별 원본·제작자·출처는 `public/assets/CREDITS.md` 「활동 효과음」 | 확인됨(라이브러리 파일과 해시 같음) |
| `public/assets/audio/sfx/act-fan.mp3`, `act-balloon.mp3` | ElevenLabs 효과음 `eleven_text_to_sound_v3`. 2026-12-01 계정 조회: Creator 요금제(연간, 사용 중) | 2026-12-01. 생성 ID `NGsBegw5WtH4yt7qS7eb`, `sf6PzAlLx9xTb7BP9Ovl`. 프롬프트·가공·해시는 `public/assets/CREDITS.md` 「활동 효과음」, 원본 `asset-bank/original/generated-20261201/sfx/`(Git 제외) | 생성 기록 확인됨(요금제 화면 증빙은 기존 대기 항목과 같음) |

- 추가 뒤 줄 수는 위 세 줄만큼 늘었다. 기존 「근거 약함」·「사용자 자료 대기」 항목은 그대로다.

### 2026-12-02 세부 활동 마무리 추가

| 파일 | 도구·소재 | 원본·기록 | 상태 |
|---|---|---|---|
| `public/assets/visuals/pneumatic-bellows-v3.webp`, `cargo-crate-v2.webp` | Codex 기본 imagegen(GPT 이미지), 1회 생성(주머니는 v3). 예전 Higgsfield 경유 그림 2장을 바꿈 | 2026-12-02. 프롬프트·원본 해시 `assets/generated/PROMPT-15-props-20261202.txt`, 원본 `asset-bank/original/generated-20261202/`(Git 제외), 쓰는 곳 `public/assets/CREDITS.md` 「공방 소품 다시 그리기」. 내장 임시 원본은 적용 확인 뒤 삭제 | 생성 기록 확인됨. 위 표의 `pneumatic-bellows-v1`·`cargo-crate-v1` 「근거 약함」 줄은 이제 코드에서 쓰지 않는다(파일은 남김) |
| `public/assets/audio/voices/el-brief-climate-v2.mp3`, `el-retry-gas-{nitrogen,oxygen,carbon}.mp3` | ElevenLabs API `eleven_v4`(Creator), 같은 voiceId | 2026-12-02. 요청 ID·받아쓰기·SHA-256 `docs/VOICE-FILL-20261118.json` | 생성 기록 확인됨(요금제 화면 증빙은 기존 대기 항목과 같음) |

### 2026-12-05 남은 약점 고치기 추가

| 파일 | 도구·소재 | 원본·기록 | 상태 |
|---|---|---|---|
| `public/assets/visuals/air-car-body-v1.webp` | Codex 기본 imagegen(GPT 이미지), 1회 생성. 예전 `balloon-car.webp`를 참고 그림으로 붙임 | 2026-12-05. 프롬프트·원본 해시 `assets/generated/PROMPT-15-car-20261205.txt`, 원본 `asset-bank/original/generated-20261205/`(Git 제외) | 생성 기록 확인됨 |
| `docs/QWEN3-TTS-LICENSE.txt` | Qwen3-TTS 라이선스 원문 사본(Apache License 2.0) | 2026-12-05 공식 저장소 `https://raw.githubusercontent.com/QwenLM/Qwen3-TTS/main/LICENSE`에서 그대로 받음. Hugging Face 모델 카드 `Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign`·`Qwen/Qwen3-TTS-12Hz-0.6B-Base` 둘 다 `license: apache-2.0` 확인 | 위 Qwen3-TTS 17줄·`ending-1~3.mp3`의 「라이선스 원문 사본 없음」 해소. 요금제 화면 증빙(ChatGPT·ElevenLabs 등)은 여전히 사용자 자료 대기 |
| `public/assets/audio/voices/*-lv.mp3` 8줄 | 기존 대사 원본에 음량만 더한 사본(ffmpeg, 새 녹음·생성 없음) | 2026-12-05. 원본·측정값 `public/assets/CREDITS.md` 「대사 8줄 음량 맞춘 사본」 | 원본 줄과 같은 권리 |

### 2026-12-06 오답음 바꿈

| 파일 | 도구·소재 | 원본·기록 | 상태 |
|---|---|---|---|
| `public/assets/audio/sfx/act-wrong.mp3` | 코드 합성(numpy·scipy, ffmpeg로 MP3 변환). 녹음·샘플·생성 서비스 안 씀 | 2026-12-06. 만든 코드 `assets/generated/sfx-wrong-20261206.py`, 측정 `docs/reviews/AUDIO-FIX-20261206.md` | 자체 제작, 권리 제한 없음 |

## 2026-12-06 요금제 화면 증빙 연결

증빙은 `docs/rights-evidence/`에 있다. 2026-12-06 아침 사용자 크롬에서 캡처했고, 이름·이메일은 잘라 냈다. 목록과 한계는 같은 폴더의 `README.md`에 있다. 공용 원본은 `_shared/ai-plan-evidence-20261206/`(깃 밖)다. Suno·ElevenLabs는 결제일·크레딧을 가린 사본만 넣었고, 나머지 4장은 원본과 바이트 단위로 같다.

| 증빙 | 보강하는 줄 | 판정 |
|---|---|---|
| `chatgpt-plan-pro-20261206.png`(ChatGPT Pro), `openai-terms-header-20261206.png`·`openai-terms-output-ownership-20261206.png`(OpenAI 약관, 2026-01-01 발효, 「콘텐츠의 소유권」: 출력은 사용자 소유, 권리 양도) | 그림 전부(Codex·GPT 이미지 줄) | 확인됨 유지. 요금제·약관 화면 붙임 |
| `google-ai-pro-plan-20261206.png`(Google AI Pro 5TB, 주 계정) | `map-finale.mp4`, 인트로·파이널 영상 줄 | 확인됨 유지. 보조 계정 1~3은 화면 없음(사용자 확인 2026-11-21만) |
| `suno-plan-premier-20261206-masked.png`(Premier, 연간, 「Commercial use rights」 표기) | `audio/bgm/` 2곡 | 확인됨 유지. 화면 붙임 |
| `elevenlabs-plan-creator-20261206-masked.png`(Creator, 갱신일 가림) | `el-*.mp3` 96줄, 영상 끝 2줄, 12-01·12-02 생성분 | 확인됨 유지. 화면 붙임 |

남은 것(이번 화면으로 풀리지 않음):

- **2026-11-12 ElevenLabs 13줄**(`welcome`, `title-buddy`, `story-1~3`, `stage-*` 5줄, `map-next-flow`, `map-done`)과 그 `-lv` 사본 8줄은 지금도 쓴다. 생성 기록의 이용 조건은 「ElevenLabs account and Voice Library terms」다.
  - 가리지 않은 원본(깃 밖)의 갱신일로 보면 지금 연간 구독은 11-12 이후에 시작됐다.
  - 11-12 생성 당시 요금제는 이 화면으로 보이지 않는다. 그래서 **근거 약함을 유지**한다. 사용자 확인이나 결제 내역이 있으면 확인됨이 된다.
- Qwen3-TTS 줄(`reward-*`·`retry-*` 17줄, `ending-1~3`)은 지금 `src`에서 부르는 곳이 0곳이다(`el-reward-*`, `el-ending-*` 등 ElevenLabs 줄로 바뀜). 그래서 화면 기준 **해당 없음**이다. Qwen3-TTS 라이선스 원문은 12-05에 `docs/QWEN3-TTS-LICENSE.txt`로 들어왔다. 파일 일부는 `public/`에 남아 배포본에 같이 올라간다.
- **Higgsfield 2장**(`pneumatic-bellows-v1.webp`, `cargo-crate-v1.webp`): Higgsfield 요금제 기록은 없다.
  - 화면에서는 쓰지 않는다. 12-02에 GPT로 다시 그린 `pneumatic-bellows-v3`·`cargo-crate-v2`로 바꿨고, `src`에서 v1을 부르는 곳은 0곳이다. 그래서 화면 기준으로는 **해당 없음**이다.
  - 다만 두 파일은 `public/assets/visuals/`에 남아 있어 빌드·운영 배포에 같이 올라간다(운영 주소로 직접 열 수 있음). 지우거나 빌드에서 빼는 것은 사용자 결정으로 남긴다.

## 2026-12-18 환경 관측소 온도 실험 그림 추가

| 파일 | 도구·소재 | 원본·기록 | 상태 |
|---|---|---|---|
| `public/assets/visuals/thermal-balloon-v1.webp`, `thermal-bottle-v1.webp` | Codex 기본 imagegen(GPT 이미지, `gpt-imagegen`), 1회 생성한 한 장(풍선을 입구에 씌운 유리병)을 풍선과 병으로 나눔. 참고 그림은 이 프로젝트의 `empty-bottle-v1.webp`, `prop-balloon.webp`. 글자 없음, 투명 배경 | 2026-12-18. 원본 `asset-bank/original/generated-20261218/thermal/gen/bottle-balloon-a.png`(Git 제외), 프롬프트·원본 해시·가공 `assets/generated/PROMPT-15-thermal-20261218.txt`, 쓰는 곳 `public/assets/CREDITS.md` 「환경 관측소 온도 실험 그림 4장」. 내장 임시 원본은 적용 확인 뒤 삭제 | 생성 기록 확인됨(요금제 화면 증빙은 2026-12-06 것이고, 12-18 화면은 따로 없음) |
| `public/assets/visuals/thermal-bath-warm-v1.webp`, `thermal-bath-cold-v1.webp` | 같은 도구, 그림마다 1회 생성(따뜻한 물 수조, 얼음물 수조). 참고 그림은 위 병 그림과 따뜻한 물 수조 그림. 글자 없음, 투명 배경 | 2026-12-18. 원본 `asset-bank/original/generated-20261218/thermal/gen/bath-warm-a.png`, `bath-cold-a.png`(Git 제외). 프롬프트·쓰는 곳은 위 줄과 같음. 내장 임시 원본은 적용 확인 뒤 삭제 | 생성 기록 확인됨(위 줄과 같음) |

- 예전 `empty-bottle-v1.webp`, `climate-cold-v1.webp`, `climate-warm-v1.webp`는 지우지 않았다. 이번 변경 뒤 `src`에서 부르는 곳은 0곳이고, `public/`에 남아 배포본에는 같이 올라간다.

## 2026-12-18 지도 중앙광장 분수 추가

| 파일 | 도구·소재 | 원본·기록 | 상태 |
|---|---|---|---|
| `public/assets/map-airship/fountain.webp` | Codex 기본 imagegen(GPT 이미지, `gpt-imagegen` 스킬), 1회 생성. 참고 그림은 이 프로젝트의 지도 배경(`village.webp` 광장 부분)과 `map-airship/` 소품 모음. 글자 없음, 투명 배경. 분수 위에서 도는 바람개비는 기존 `map-airship/pinwheel.webp`를 그대로 쓴다(새 그림 아님) | 2026-12-18. 프롬프트·원본 해시·가공 `assets/generated/PROMPT-15-map-fountain-20261218.txt`, 원본 `asset-bank/original/generated-20261218/map-fountain-a.png`(1536×1024, Git 제외). 내장 임시 원본은 적용 확인 뒤 삭제 | 생성 기록 확인됨(요금제 화면 증빙은 기존 대기 항목과 같음) |

- 걷는 길에 놓이는 그림이라 `public/assets/world-map.json`의 `fountain`(바닥 타원)으로 그 자리를 막았다. 지도 배경 `village.webp`는 바꾸지 않았다.

## 2026-12-22 2차: 배송소 성질 시험 그림 6장

| 파일 | 도구·소재 | 원본·기록 | 상태 |
|---|---|---|---|
| `public/assets/visuals/test-ember-before-v1.webp`, `test-ember-after-v1.webp` | Codex 기본 imagegen(GPT 이미지, `gpt-imagegen` 스킬), 장당 1회 생성. 참고 그림 `facility-soda-v1.webp`(그림체만) | 원본 PNG `.tmp/r2-img/`(Git 제외), 512px WebP로 줄임 | 자체 생성, 글자 없음 |
| `test-bottle-before-v1.webp`, `test-bottle-after-v1.webp` | 같음 | 같음 | 자체 생성, 글자 없음 |
| `test-lime-before-v1.webp`, `test-lime-after-v1.webp` | 같음 | 같음 | 자체 생성, 글자 없음 |

- 음성 3줄(`el-test-ember/bottle/lime.mp3`)은 포포의 기존 ElevenLabs 목소리(eleven_v4)로 만들고 `docs/VOICE-FILL-20261118.json`에 적었다.

## 2026-12-24 공기 공작소 의뢰 4개 새 그림 23장·음성 32줄·개념 영상 1편

| 파일 | 도구·소재 | 원본·기록 | 상태 |
|---|---|---|---|
| `public/assets/visuals/ws-bg-launch.webp`, `ws-bg-garden.webp`, `ws-bg-road.webp`, `ws-bg-core.webp`(의뢰별 배경 4장) | Codex 기본 imagegen(GPT 이미지, `gpt-imagegen` 스킬), 그림마다 1장. 참고 그림은 이 프로젝트의 `ending`·`title`·`engineering` 배경 | 2026-12-24. 프롬프트·원본 해시·쓰는 곳 `assets/generated/PROMPT-15-workshop-20261224.txt`, 원본 PNG `asset-bank/original/generated-20261224-workshop/`(Git 제외), 가공 `scripts/workshop-art.cjs`. 내장 임시 원본은 화면 적용을 확인한 뒤 삭제 | 자체 생성, 글자 없음 |
| `ws-rocket`, `ws-nose`, `ws-sling-stand`, `ws-island`, `ws-car`, `ws-wheel`, `ws-nozzle`, `ws-depot`, `ws-station`, `ws-part`, `ws-orb`, `ws-lamp`(장치 소품 12장, 모두 `.webp`. `ws-sling-stand`는 저녁에 당겨 쏘기로 바꾸며 그렸고, 그때 안 쓰게 된 `ws-launch-base`·`ws-launch-tube`는 뺌) | 같음. 참고 그림은 이 프로젝트의 `balloon-car.png`, `air-core.png` | 같음 | 자체 생성, 글자 없음 |
| `ws-greenhouse.webp`, `ws-roof.webp`(온실과 여닫이 지붕. 한 장에서 나눔) | 같음 | 같음. 분홍 배경을 걷고 오른쪽 지붕을 떼어 냄 | 자체 생성, 글자 없음 |
| `ws-vent.webp`(엔딩 줄의 풍선 씌운 병) | 새로 만들지 않음. 이 장부에 있는 `empty-bottle-v1.webp`와 `thermal-balloon-v1.webp`를 겹침 | 2026-12-24. `scripts/workshop-art.cjs vent` | 두 그림의 조건을 따름 |
| `ws-plant-happy.webp`, `ws-plant-hot.webp`, `ws-plant-cold.webp`(화분 3장) | 같음. 시든 화분·언 화분은 앞에서 만든 화분 그림을 참고로 붙임 | 같음 | 자체 생성, 글자 없음 |
| `audio/voices/el-ws-*.mp3` 31줄, `el-concept-engineering-1~3.mp3`(에어, 같은 이름으로 바꿈), `el-villain-5-1.mp3`·`el-villain-5-3.mp3`(바람 훼방꾼, 같은 이름으로 바꿈) | ElevenLabs `eleven_v4`, 목소리 Klamon·Harry(장부의 `el-*.mp3` 줄과 같은 목소리·요금제) | 2026-12-24. 줄마다 요청 ID·받아쓰기·SHA-256 `docs/VOICE-FILL-20261118.json` | 자체 대사, 실제 사람 목소리 복제 없음 |
| `concepts-v2/engineering.*`(공기의 성질로 움직이는 장치) | 자체 모션 그래픽(`films/films.data.mjs`, HyperFrames). 그림은 위 소품과 기존 `air-core`·`thermal-balloon-v1`·`empty-bottle-v1`·`air-gust-v1` | 2026-12-24. 해시 `concepts-v2/manifest.json` | 자체 제작 |

## 2026-12-25 무게 연구소 악당 대사 3줄

| 파일 | 도구·소재 | 원본·기록 | 상태 |
|---|---|---|---|
| `public/assets/audio/voices/el-villain-2-3-v2.mp3`, `el-villain-2-4-v2.mp3`, `el-villain-2-5-v2.mp3`(바람 훼방꾼, 맞을 때 두 줄과 물러날 때 한 줄) | ElevenLabs `eleven_v4`, 목소리 Harry(장부의 `el-*.mp3` 줄과 같은 목소리·요금제) | 2026-12-25. 줄마다 요청 ID·받아쓰기·SHA-256 `docs/VOICE-FILL-20261118.json`. 예전 `el-villain-2-3~5.mp3`는 지우지 않고 쓰지 않음 | 자체 대사, 실제 사람 목소리 복제 없음 |

## 2026-12-25 고도화(배송소 시험, 새는 틈 찾기, 공기 대시)

| 파일 | 도구·소재 | 원본·기록 | 상태 |
|---|---|---|---|
| `public/assets/visuals/test-{bench,pouch-fresh,pouch-brown,pouch-flat,clock,clock-hand,robot-rest,robot-green,robot-amber,candle,flame,smoke,jug}-v1.webp`, `test-bottle-{full,dent,flat}-v2.webp`, `leak-{feather,plug}-v1.webp`, `example-soccer-leak-v1.webp`, `public/assets/run-stage/dash-{ball,flag,bush,gate}.webp` | Codex 기본 imagegen(GPT 이미지, `gpt-imagegen` 스킬), 원본 9장. 참고 그림은 모두 이 프로젝트의 것 | 프롬프트·원본·SHA-256 `assets/generated/PROMPT-15-upgrade-20261225.txt`, 자르기 `scripts/upgrade-art.cjs` | 자체 생성, 글자 없음 |
| `public/assets/run-stage/dash-blades.webp` | 산길의 `run-stage/pinwheel.webp`에서 막대를 지우고 날개만 남김 | 같은 문서 | 기존 그림 고침 |
| `public/assets/audio/voices/el-seen-*.mp3` 10줄, `el-retry-gas-{nitrogen,oxygen,carbon}-v2.mp3`, `el-retry-delivery-reason-v3.mp3`(포포), `el-dash-weight-v2.mp3`(루미), `el-dash-wind-v2.mp3`(에어) | ElevenLabs `eleven_v4`, 목소리 Hun·Sora·Klamon(장부의 `el-*.mp3` 줄과 같은 목소리·요금제) | 2026-12-25. 줄마다 요청 ID·받아쓰기·SHA-256 `docs/VOICE-FILL-20261118.json` | 자체 대사, 실제 사람 목소리 복제 아님 |
| `public/assets/audio/voices/el-concept-flow-1-v2.mp3`(에어), `public/assets/concepts-v2/flow.{mp4,webm}`(첫 자막만 「펌프에서 공기를 보내요.」로 다시 넣음) | ElevenLabs `eleven_v4`, 목소리 Klamon(같은 목소리·요금제) / 자막 없는 자체 영상에 `docs/concept-captions-20261118/burn-concepts.py`로 자막 | 2026-12-25. `docs/VOICE-FILL-20261118.json`, `docs/concept-captions-20261118/flow.json`, 해시 `concepts-v2/manifest.json` | 자체 대사·자체 영상 |

- 쓰지 않게 되어 남겨 둔 파일(지우지 않음): `test-ember-*`·`test-lime-*`·`test-bottle-{before,after}-v1.webp`, `example-soccer-pump-v1.webp`, `el-test-{ember,bottle,lime}.mp3`, `el-dash-{weight,wind}.mp3`, `el-retry-gas-{nitrogen,oxygen,carbon}.mp3`, `el-retry-delivery-reason-v2.mp3`, `el-concept-flow-1.mp3`.
