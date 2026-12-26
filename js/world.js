// The invented centre on one invented morning: Friday 23 April 2027.
// Nobody and nothing here is real. This file is the starting state of the five old tools.
import { t } from "./words.js";

export const TODAY = "2027-04-23";
/** The days on the wall schedule. */
export const WEEK = ["2027-04-23", "2027-04-24", "2027-04-25", "2027-04-26", "2027-04-27", "2027-04-28", "2027-04-29"];

/** The person at the desk. */
export const VISITOR = "desk";

export const STAFF = {
  desk: { name: t("You", "나"), role: t("Front desk", "접수대") },
  sol: { name: t("Sol", "솔"), role: t("Forest walks", "숲길 안내") },
  yeoul: { name: t("Yeoul", "여울"), role: t("Rooms", "객실") },
  haneul: { name: t("Haneul", "하늘"), role: t("Kitchen", "부엌") },
  maru: { name: t("Maru", "마루"), role: t("Grounds and repairs", "시설") },
};

/** Named roles that the colleague hands things to. Rules carry these as their writer. */
export const ROLES = {
  desk: t("Front desk", "접수대"),
  programme: t("Programme lead", "프로그램 담당"),
  host: t("Host on duty", "손님 맞이 담당"),
  people: t("Staff lead", "직원 담당"),
  grounds: t("Grounds and repairs", "시설"),
};

/** The five tools, in the order they stand from the door to the far wall. */
export const TOOLS = {
  schedule: { name: t("Duty schedule", "근무표"), where: t("on the wall", "벽에 걸린") },
  board: { name: t("Old notice board", "옛 게시판"), where: t("beside the schedule", "근무표 옆") },
  binder: { name: t("Paper leave binder", "종이 연차철"), where: t("on the desk", "책상 위") },
  ledger: { name: t("Leave ledger", "연차 장부"), where: t("on the desk screen", "책상 화면 속 엑셀") },
  guestbook: { name: t("Guest notebook", "손님 공책"), where: t("by the door", "문 옆") },
};

export const POSTS = {
  front: t("Front desk", "접수대"),
  walk: t("Forest walk, 7 am", "숲길 걷기, 아침 7시"),
  rooms: t("Rooms", "객실"),
  kitchen: t("Kitchen", "부엌"),
  grounds: t("Grounds", "시설"),
};

/** Days with a word on the schedule's top edge. Rules can point at the word. */
export const DAY_TAGS = {
  "2027-04-24": ["group-arrives"],
};
export const TAG_NAMES = {
  "group-arrives": t("a group arrives", "단체가 오는 날"),
};

export const ERRANDS = [
  {
    id: "left",
    text: t("Yeoul asks: “How many leave days do I have left? I think it is 11.”", "여울 님이 묻습니다. “저 연차 며칠 남았지요? 11일로 알고 있는데요.”"),
    ask: t("How many leave days does Yeoul have left?", "여울 님 연차 며칠 남았어요?"),
    tools: ["ledger", "binder"],
  },
  {
    id: "leave",
    text: t("You would like next Monday off.", "나도 다음 주 월요일에 쉬고 싶습니다."),
    ask: t("I would like next Monday off.", "다음 주 월요일에 쉬고 싶어요."),
    tools: ["schedule", "ledger", "binder"],
  },
  {
    id: "duty",
    text: t("A guest rang: who leads tomorrow’s forest walk?", "손님 전화: 내일 숲길 걷기는 누가 안내하나요?"),
    ask: t("Who leads the forest walk tomorrow?", "내일 숲길 걷기는 누가 안내해요?"),
    tools: ["schedule"],
  },
  {
    id: "photo",
    text: t("The Programme lead wants an old photo: people in a line, walking through snow with lights.", "프로그램 담당이 옛 사진을 찾습니다. 사람들이 줄지어 등불을 들고 눈길을 걷는 장면이랍니다."),
    ask: t("Find the photo of people walking in a line through snow with lights.", "사람들이 줄지어 등불 들고 눈길을 걷는 사진 찾아 주세요."),
    tools: ["board"],
  },
  {
    id: "note",
    text: t("Twelve people arrive tomorrow. Everyone who works here needs one note about them.", "내일 열두 분이 오십니다. 모두가 볼 쪽지 한 장이 있어야 합니다."),
    ask: t("Prepare a note for tomorrow’s group.", "내일 오시는 단체 쪽지를 준비해 주세요."),
    tools: ["guestbook", "schedule"],
  },
];

/** Everything the visitor can change, as it stands when the morning starts. */
export function morning() {
  return {
    v: 1,
    // Spreadsheet rows start at 2: row 1 is the headings. Left is always given minus used.
    ledger: [
      { who: "desk", given: 15, used: 3 },
      { who: "sol", given: 16, used: 2 },
      { who: "yeoul", given: 15, used: 5 },
      { who: "haneul", given: 17, used: 4 },
      { who: "maru", given: 18, used: 6 },
    ],
    // One paper slip each. Yeoul's 17 February slip is struck out on paper, and nobody
    // took it off the ledger: the one real disagreement of the morning.
    binder: [
      { id: "s1", who: "desk", from: "2027-01-22", days: 1 },
      { id: "s2", who: "desk", from: "2027-02-08", days: 2 },
      { id: "s3", who: "sol", from: "2027-03-02", days: 2 },
      { id: "s4", who: "yeoul", from: "2027-01-11", days: 1 },
      { id: "s5", who: "yeoul", from: "2027-01-29", days: 1 },
      { id: "s6", who: "yeoul", from: "2027-02-17", days: 1, struck: true, remark: t("Heavy snow, came to work after all. Not taken.", "눈이 많이 와서 그냥 출근함. 쉬지 않음.") },
      { id: "s7", who: "yeoul", from: "2027-03-12", days: 1 },
      { id: "s8", who: "yeoul", from: "2027-04-06", days: 1 },
      { id: "s9", who: "haneul", from: "2027-01-04", days: 2 },
      { id: "s10", who: "haneul", from: "2027-03-29", days: 1 },
      { id: "s11", who: "haneul", from: "2027-04-12", days: 1 },
      { id: "s12", who: "maru", from: "2027-01-18", days: 3 },
      { id: "s13", who: "maru", from: "2027-02-26", days: 1 },
      { id: "s14", who: "maru", from: "2027-03-22", days: 2 },
    ],
    // "" is an empty square. "away:desk" is written when someone is on leave.
    schedule: {
      "2027-04-23": { front: "desk", walk: "sol", rooms: "yeoul", kitchen: "haneul", grounds: "maru" },
      "2027-04-24": { front: "desk", walk: "sol", rooms: "yeoul", kitchen: "haneul", grounds: "maru" },
      "2027-04-25": { front: "yeoul", walk: "maru", rooms: "yeoul", kitchen: "haneul", grounds: "maru" },
      "2027-04-26": { front: "desk", walk: "sol", rooms: "yeoul", kitchen: "haneul", grounds: "maru" },
      "2027-04-27": { front: "desk", walk: "sol", rooms: "yeoul", kitchen: "haneul", grounds: "" },
      "2027-04-28": { front: "yeoul", walk: "maru", rooms: "yeoul", kitchen: "sol", grounds: "maru" },
      "2027-04-29": { front: "desk", walk: "sol", rooms: "yeoul", kitchen: "haneul", grounds: "maru" },
    },
    rules: [
      {
        id: "rule-group",
        by: "programme",
        who: "desk",
        when: { tag: "group-arrives" },
        verdict: "hold",
        reason: t("Everyone comes through the door at once.", "한꺼번에 문으로 들어오시니까요."),
      },
    ],
    board: [
      { id: "n12", date: "2009-05-11", title: t("Tea room opening hours", "다실 여는 시간"), body: t("Open from ten until the kettle is empty.", "열 시부터 주전자가 빌 때까지 엽니다."), art: "", caption: "" },
      { id: "n27", date: "2012-11-24", title: t("Thank you, everyone", "모두 고맙습니다"), body: t("Three hundred heads in two days.", "이틀 동안 삼백 포기를 했습니다."), art: "kimchi", caption: t("Everyone round a long table with cabbages, red hands", "긴 상에 둘러서서 배추를 버무리는 사람들, 빨간 손") },
      { id: "n41", date: "2014-01-18", title: t("Winter programme, week 3, handover", "겨울 프로그램 3주차 인계"), body: t("Lamps are back in the shed. Two need new wicks.", "등은 창고에 넣었습니다. 두 개는 심지를 갈아야 합니다."), art: "lanterns", caption: t("People in a line walking up through the snow, each with a lantern", "등불을 하나씩 들고 눈길을 줄지어 올라가는 사람들") },
      { id: "n58", date: "2016-04-20", title: t("Upper path open again", "윗길 다시 엽니다"), body: t("The steps are mended. Mind the third one.", "계단을 고쳤습니다. 셋째 단은 조심하세요."), art: "azalea", caption: t("Stone steps with pink azaleas on both sides", "양옆에 진달래가 핀 돌계단") },
      { id: "n63", date: "2017-12-02", title: t("Boiler room, read before touching", "보일러실, 만지기 전에 읽어 주세요"), body: t("If it knocks twice, leave it. If it knocks three times, call Grounds.", "두 번 쿵쿵대면 그냥 두세요. 세 번이면 시설에 전화 주세요."), art: "", caption: "" },
      { id: "n90", date: "2020-06-07", title: t("New rope", "새 밧줄"), body: t("The old one lasted eleven years.", "먼젓번 것은 열한 해를 버텼습니다."), art: "bell", caption: t("A bell under a small roof, one person pulling the rope", "작은 지붕 아래 종, 밧줄을 당기는 한 사람") },
      { id: "n112", date: "2025-10-03", title: t("Night walk, changed route", "밤 걷기 길 바뀜"), body: t("We turn back at the stone bridge now.", "이제 돌다리에서 돌아옵니다."), art: "moon", caption: t("Two people on a ridge under a full moon", "보름달 아래 능선에 선 두 사람") },
    ],
    guestbook: {
      "2027-04-23": [
        { id: "g1", text: t("One guest, on the first bus. Room is ready at three; she knows.", "손님 한 분, 첫차로 오심. 방은 세 시에 준비됨. 알고 계심.") },
      ],
      "2027-04-24": [
        { id: "g2", kind: "arrival", text: t("Group of 12, arriving at 2 pm.", "단체 열두 분, 오후 2시 도착.") },
        { id: "g3", kind: "meal", text: t("Two of them cannot eat buckwheat.", "두 분은 메밀을 못 드심.") },
        { id: "g4", kind: "need", text: t("One walks with a stick. Ground-floor room.", "한 분은 지팡이를 짚으심. 1층 방으로.") },
      ],
      "2027-04-25": [
        { id: "g5", kind: "plan", text: t("The group joins the forest walk at 7 am.", "단체가 아침 7시 숲길 걷기에 함께하심.") },
      ],
      "2027-04-26": [],
      "2027-04-27": [],
      "2027-04-28": [],
      "2027-04-29": [],
    },
    // What people here told the colleague. It knows nothing else about this place.
    notes: [
      { id: "k1", by: "grounds", topic: "paths", text: t("After rain the upper path is slippery. Take people by the lower path.", "비 온 뒤에는 윗길이 미끄럽습니다. 아랫길로 모셔 주세요.") },
    ],
    drafts: [],
    letters: [],
    done: {},
    log: [],
  };
}

export const NOTE_TOPICS = {
  paths: t("Paths", "길"),
  meals: t("Meals", "식사"),
  rooms: t("Rooms", "방"),
  guests: t("Guests", "손님"),
  other: t("Something else", "그 밖에"),
};
