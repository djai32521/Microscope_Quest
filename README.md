# 마이크로 탐험대 (Microscope Quest)

> 표본을 10배부터 1000배까지 확대하고 초점을 맞춰, 숨은 구조를 찾아 촬영하는 현미경 게임
> 양파 속껍질의 핵, 혈액의 호중구, 이끼 속 물곰까지 표본 7장에서 28가지를 찾습니다.

**🔗 바로 플레이:** https://djai32521.github.io/Microscope_Quest/
**🧪 데모 모드(API 키 없이 AI 화면까지):** https://djai32521.github.io/Microscope_Quest/?demo

![게임 화면](docs/game_ko.png)

## 주요 기능

| 기능 | 설명 |
|---|---|
| 다섯 배율 | ×10, ×40, ×100, ×400, ×1000. 같은 자리로 계속 확대해 들어가며, 눈금자가 실제 크기를 알려 줍니다 |
| 초점 맞추기 | 배율을 바꾸면 초점이 어긋납니다. 손잡이를 돌려 선명하게 만들어야 찍힙니다 |
| 표본 7장 | 양파 속껍질, 잎 뒷면, 나비 날개, 사람 혈액, 연못 물, 이끼 속 물, 요구르트 |
| 살아 있는 표본 | 짚신벌레, 볼복스, 유글레나, 물곰은 움직여서 앞질러 기다려야 합니다 |
| 필름 12장 | 발견, 가운데·선명, 알맞은 배율로 별 세 개. 필름을 다 쓰면 실패하고, 힌트에도 필름이 듭니다 |
| 관찰 도감 | 내가 찍은 사진과 크기, 설명이 28칸에 모입니다. 다 채우면 수료증 |
| 번개 관찰 | 2분 동안 지시한 대상을 이어서 찾는 기록 도전 |
| Gemini (선택) | 내가 찍은 사진으로 관찰 노트를 쓰고, 표본에 대한 질문에 답합니다 |

표본 그림은 실제 크기 비율에 맞춰 **코드로 그린 것**이며 진짜 현미경 사진이 아닙니다. 대상 설명은 앱에 고정된 글이고, `?demo`의 AI 답변은 **사전 준비된 예시**입니다.

## 조작

| 동작 | 키보드·마우스 | 터치 |
|---|---|---|
| 이동 | 끌기, 방향키, WASD | 끌기, 화면 방향 키패드(누르고 있기) |
| 배율 | 휠, 1~5, + − | 대물렌즈 버튼, 두 손가락 벌리기 |
| 초점 | Q E, Shift+휠, 손잡이 끌기 | − + 버튼(누르고 있기), 손잡이 끌기 |
| 촬영 | Space | 촬영 버튼 |
| 힌트 | H | 힌트 버튼 |

## Gemini 연결

게임은 키 없이 끝까지 할 수 있습니다. AI 기능은 [Google AI Studio](https://aistudio.google.com/apikey)에서 만든 키를 **API 키** 버튼에 넣으면 켜집니다. 기본 모델은 `gemini-4-neon`이고 `gemini-4-carbon`, `gemini-helium`, 직접 입력을 고를 수 있습니다. 키는 브라우저의 localStorage에만 저장됩니다. AI 답변은 틀릴 수 있습니다.

## 핵심 코드: 끝없이 확대되는 표본

8 mm 표본에 있는 적혈구 수십만 개를 저장하지 않습니다. 칸 번호로 난수를 만들어 필요한 구역만 그때그때 그립니다. 판정도 같은 함수를 쓰므로 보이는 것과 찍히는 것이 항상 같습니다.

```js
const rbc = (i, j) => {                       // i, j: 8.7 µm 격자 칸
  if (h(i, j, 59) < 0.2) return null;         // h: 같은 칸이면 늘 같은 값이 나오는 난수
  const x = (i + (h(i, j, 60) - 0.5) * 0.34 + (j & 1) * 0.5) * 8.7;
  const y = (j + (h(i, j, 61) - 0.5) * 0.34) * 8.7;
  return inSmear(x, y) ? { x, y, r: 3.5 + h(i, j, 62) * 0.4 } : null;
};
```

## 로컬 실행

```bash
git clone https://github.com/djai32521/Microscope_Quest.git
cd Microscope_Quest
npx serve .
```

## 파일 구조

```
index.html     화면 구조, SEO 메타
specimens.js   표본 7종과 움직이는 생물을 µm 단위로 그리기, 대상 찾기
app.js         타일 렌더러, 배율·초점·촬영, 도감, 번개 관찰, Gemini 호출
core.js        한/영 문구, API 키 대화상자, 효과음
i18n.js        한국어/영어 문구, 대상 28가지 설명, 데모용 준비 응답
```

## 라이선스

MIT

---

### English

**Microscope Quest** is an observation game. Zoom into seven slides from 10× to 1000×, refocus at every power, and photograph 28 structures, from onion nuclei and neutrophils to a walking tardigrade. You have 12 frames of film per slide and up to three stars per target; photos fill a field guide, and Lightning lab is a two-minute score run. Specimens are drawn by code at true relative size and are not real micrographs. Full touch controls with an on-screen pad. Optional Gemini features (your own key) write a field note about your photo and answer questions. In `?demo`, AI replies are pre-made examples. Korean by default, `?lang=en` for English.
