# in-place — 제자리(In Place)

"Re-place, not replace." 산속 센터의 접수대에서 보내는 아침 한 번을 겪게 해, AI가 사람을 대신하는 것이 아니라 네 가지(컴퓨터·옛 도구·판단·사람)를 제자리로 돌려놓는 것임을 직접 써 보며 알게 하는 공개 웹사이트다. Open Agentic Web Challenge 출품작이고, 다른 에이전트 사이트가 가져다 쓸 수 있는 작은 모듈(`shared/in-place/`)을 함께 낸다. 서버 없이 정적 파일만으로 돈다.

## 일하기 전에

- 화면을 고치기 전에 `DESIGN.md`를 읽는다. 바꾼 원칙은 거기에 함께 적는다.
- `runtime/`과 `bridge/action-bridge.html`은 공식 배포본 그대로다. 고치지 않는다.

## 폴더

| 자리 | 무엇 |
|---|---|
| `shared/in-place/` | 공유 모듈: 출처표, 사람의 규칙, 사람의 도장. 의존성 없음 |
| `js/world.js` | 지어낸 센터의 사람·자료·부탁. 숫자의 정본 |
| `js/desk.js` | 접수대: 읽기, 초안, 도장, 손으로 고치기 |
| `js/interpreter.js`, `js/colleague.js` | 키 없이 부탁을 알아듣고 답하는 부분 |
| `js/app.js`, `js/sheets.js`, `js/art.js`, `js/strings.js` | 화면, 도구 다섯, 그림, 화면 글(영어·한국어) |
| `js/lang.js` | 화면이 그려지기 전에 말을 정해 그 말의 그림만 받게 하는 짧은 코드 |
| `js/live.js` | 그림 속 모니터·근무표·연차 쪽지에 지금 값을 얹는 부분. 그림과 연 도구가 다른 말을 하지 않게 한다 |
| `art/`, `pictures/` | 그림의 원본(Blender 장면 코드, 쓰는 법은 `art/README.md`)과 뽑은 그림. `pictures/`와 `js/room-map.js`는 `art/pack.py`가 만들고 손으로 고치지 않는다 |
| `site-actions.js`, `site.js` | 에이전트가 쓰는 동작, 공식 런타임과 화면을 잇는 부분 |
| `walking-club/` | 두 번째 사이트(이웃). 센터에는 `bridge/`로만 닿고, 글꼴·`runtime/`·`js/words.js`·`js/dom.js`·`js/art.js`·공유 모듈을 함께 쓴다 |
| `bridge/` | 다른 사이트에 여는 창. `js/public-facts.js`와 말 도구만 가져온다 |
| `in_place_desk.hocon` | 에이전트 구성의 원본. `*.network.json`, `agent-mcp.json`, `.well-known/`은 여기서 만들어진다 |

## 지킬 것

- 이 저장소는 공개된다. 실제 단체·사람·시스템·도메인·숫자를 쓰지 않는다. 나오는 것은 모두 지어낸 것이고, 성과나 줄어든 시간을 주장하지 않는다.
- 기록은 사람이 도장을 직접 눌렀을 때만 생긴다. 규칙은 사람만 쓴다. 지침뿐 아니라 코드와 시험으로 지킨다.
- 모든 답은 도구와 자리와 값을 함께 낸다. 새 동료는 종이 연차철을 읽지 못한다.
- `bridge/`에서 직원·연차·장부·규칙에 닿는 파일을 가져오지 않는다(`tests/peers.test.mjs`가 막는다).
- 화면 글은 영어와 한국어를 함께 고친다. 한국어는 따뜻하고 쉬운 존댓말이다.
- 키나 추적 코드를 넣지 않는다. 경로는 모두 상대 경로다.

## 확인

- `npm test`
- `in_place_desk.hocon`이나 `agent-manifest.json`을 고치면 `README.md` "Work on it"의 명령으로 다시 만든다.
- 화면을 고치면 375px과 1280px, 두 언어로 처음부터 끝까지 걸어 본다.
- 새 글자를 화면에 넣으면 `tools/build-fonts.py`를 다시 돌린다.
