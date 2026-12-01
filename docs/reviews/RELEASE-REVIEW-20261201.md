# 기체 도시 대작전 최종점검 (12-01, 120점 채점)

스킬 `edu-final-check`(읽기 전용) 절차: 빌드 → 자동 스윕 → 브라우저 실측 → 저장을 심어 뒤 화면 진입 → 저장·새로고침. 화면 크기 1280×800·1920×1080·1024×768·915×412. 점수와 칸별 근거는 `SCORE-20261201.md`.

## 판정

- **고치기 전(`main` `cc0d175`)**: 조건부 배포 가능. 학생 화면 FAIL 0. WARNING: C4(915×412 교사 시연 제목 가림), E2(큰 파일·압축형 줄), F11(라이선스 원문·요금제 기록). NOT TESTED는 수업·실기기·교사 검수.
- **고친 뒤(`58b0878`)**: 조건부 배포 가능(학생 화면 FAIL 0). C4 PASS(교사 시연 `qa:responsive` 3크기 33화면 실패 0). 남은 WARNING은 E2·F11, NOT TESTED는 수업·실기기·교사 검수. `npm test` 111/111, 빌드 443파일, `qa:browser`·`qa:playback`·`qa:storage`·`qa:layout`·`qa:run-stage` PASS, 고친 화면 4크기 겹침 0.

## A~G 요약 (고치기 전)

| 영역 | 결과 | 근거 |
|---|---|---|
| A 교육적 품질 | PASS(A12·A6 NOT TESTED) | `ACTIVITY-POLISH-20261201.md` 2·5절(같은 앱 코드 `779e763`), 성취기준 4개 ↔ 시설 대응 |
| B 기능 | PASS(B16·B19 NOT TESTED) | 뒤로 가기·새로고침 초안·연타·재보상 없음(`before/interact.json`), `qa:browser` 20개 의뢰·영상·엔딩·인증서 |
| C 태블릿 UI | WARNING 1(C4) | 대비 실패 0, 글자 잘림 0, 키보드 도달 100%, 가로 스크롤 0(`before/screens.json`·`zoom.json`·`sizes-*.json`) |
| D 성능 | PASS(D10·D13 NOT TESTED) | 첫 그림 24~40ms(로컬), 1.5MB, 왕복 힙 안정(`load.json`·`perf.json`) |
| E 코드 품질 | WARNING 1(E2) | `npm test` 108/108(main), 콘솔 오류 0 |
| F 데이터 안전 | WARNING 1(F11) | 깨진 저장 보존·안내, 깊은 주소 정상(`misc.json`), `qa:storage` PASS |
| G 배포 | PASS | OG·파비콘·404·`lang`·인증서 인쇄 1쪽 |

측정 도구가 못 잰 것: 「처음 이야기 보기」 버튼 이름이 달라 그 화면의 공통 측정 3종이 시간 초과(앱 문제 아님, `qa:browser`가 영상 흐름을 따로 확인).
