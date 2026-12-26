// A small request interpreter. It is not an AI model: it matches words from a list, says
// which ones it picked, and admits it when it finds none. It lets the whole morning run
// with no key and nothing leaving the browser.
import { t, addDays, dayName, isDate, weekdayOf } from "./words.js";
import { TODAY, STAFF, POSTS, NOTE_TOPICS } from "./world.js";

const MAX_WORDS = 400;

/** Plain text on one line, without invisible characters. */
export function tidy(value) {
  return String(value ?? "")
    .normalize("NFC")
    .replace(/[\u200b-\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g, "")
    .replace(/[\u0000-\u001f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_WORDS);
}

// ---------------------------------------------------------------- scenes

/** Words that mean the same thing in a described scene, in both languages. */
const CONCEPTS = {
  line: /\b(line|lines|row|queue|file|procession)\b|줄지어|줄을|한 ?줄|행렬/,
  walk: /\b(walk|walks|walking|walked|climb|climbing|hike|hiking)\b|걷|걸어|올라가|행진/,
  snow: /\b(snow|snowy|snowing)\b|눈길|눈 ?(이|속|위|밭|오|온|덮)|설경/,
  light: /\b(light|lights|lantern|lanterns|lamp|lamps|torch|torches|candle|candles)\b|등불|등을|등은|랜턴|횃불|촛불/,
  night: /\b(night|dark|moon|evening)\b|밤 ?(길|에|걷)|달밤|보름달|달빛/,
  flower: /\b(flower|flowers|azalea|azaleas|pink|blossom|blossoms)\b|꽃|진달래|분홍/,
  steps: /\b(steps|stairs|stair|staircase)\b|계단/,
  cabbage: /\b(cabbage|cabbages|kimchi)\b|김치|김장|배추/,
  table: /\b(table|round)\b|긴 상|둘러/,
  bell: /\b(bell)\b|종을|종이 ?있|종 ?(,|사진)|범종/,
  rope: /\b(rope)\b|밧줄|당기/,
  tea: /\b(tea|kettle)\b|다실|주전자|찻/,
  boiler: /\b(boiler)\b|보일러/,
  ridge: /\b(ridge|mountain|summit)\b|능선|산마루/,
  rain: /\b(rain|rainy|raining|wet|slippery|mud|muddy)\b|비 ?(오|온|가)|미끄|진흙|질척/,
  path: /\b(path|paths|trail|route|bridge)\b|윗길|아랫길|오솔길|산길|돌다리/,
};

/** The scene words in a text, as names from the list above. */
export function conceptsIn(value) {
  const words = tidy(value).toLowerCase();
  const found = new Set();
  for (const [name, pattern] of Object.entries(CONCEPTS)) if (pattern.test(words)) found.add(name);
  return found;
}

// ---------------------------------------------------------------- days

const DAY_WORDS = [
  /\bsun(day)?\b|일요일/, /\bmon(day)?\b|월요일/, /\btue(s|sday)?\b|화요일/, /\bwed(nesday)?\b|수요일/,
  /\bthu(r|rs|rsday)?\b|목요일/, /\bfri(day)?\b|금요일/, /\bsat(urday)?\b|토요일/,
];
const MONTH_WORDS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const pad = (n) => String(n).padStart(2, "0");

/**
 * Find the day a text names, counted from the desk's own today.
 *
 * :return: {date} or {clash: [byWeekday, byNumber]} when the weekday and the number name
 *   different days, or {} when there is none.
 */
export function findDay(value, today = TODAY) {
  const words = tidy(value).toLowerCase();
  const iso = /\b(\d{4}-\d{2}-\d{2})\b/.exec(words);
  if (iso && isDate(iso[1])) return { date: iso[1] };
  if (/\btoday\b|오늘/.test(words)) return { date: today };
  if (/day after tomorrow|모레/.test(words)) return { date: addDays(today, 2) };
  if (/\btomorrow\b|내일/.test(words)) return { date: addDays(today, 1) };

  let numbered = "";
  const [year, month] = today.split("-").map(Number);
  const make = (m, d) => {
    const made = `${year}-${pad(m)}-${pad(d)}`;
    return isDate(made) ? made : "";
  };
  const ko = /(\d{1,2}) ?월 ?(\d{1,2}) ?일/.exec(words);
  const en = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)? (?:of )?(${MONTH_WORDS.join("|")})[a-z]*\\b`).exec(words);
  const us = new RegExp(`\\b(${MONTH_WORDS.join("|")})[a-z]* (\\d{1,2})(?:st|nd|rd|th)?\\b`).exec(words);
  const dayOnly = /(?:^|[^\d월] ?)(\d{1,2}) ?일(?!\d|요일| ?(?:간|동안|남))|\bthe (\d{1,2})(?:st|nd|rd|th)\b/.exec(words);
  if (ko) numbered = make(Number(ko[1]), Number(ko[2]));
  else if (en) numbered = make(MONTH_WORDS.indexOf(en[2]) + 1, Number(en[1]));
  else if (us) numbered = make(MONTH_WORDS.indexOf(us[1]) + 1, Number(us[2]));
  else if (dayOnly) {
    const day = Number(dayOnly[1] || dayOnly[2]);
    numbered = make(month, day);
    const nextMonth = /다음 ?달|\bnext month\b/.test(words);
    if (nextMonth || (numbered && numbered < today)) numbered = make(month + 1, day);
  }

  const weekday = DAY_WORDS.findIndex((pattern) => pattern.test(words));
  if (numbered) {
    if (weekday >= 0 && weekdayOf(numbered) !== weekday) {
      return { clash: [nextWeekday(weekday, words, today), numbered] };
    }
    return { date: numbered };
  }
  if (weekday >= 0) return { date: nextWeekday(weekday, words, today) };
  return {};
}

function nextWeekday(weekday, words, today) {
  if (/다음 ?주/.test(words)) {
    // A Korean week starts on Monday, so "다음 주" is counted from the coming Monday.
    const monday = addDays(today, ((8 - weekdayOf(today)) % 7) || 7);
    return addDays(monday, (weekday + 6) % 7);
  }
  const ahead = (weekday - weekdayOf(today) + 7) % 7;
  if (ahead === 0) return /\bnext\b|다음/.test(words) ? addDays(today, 7) : today;
  return addDays(today, ahead);
}

// ---------------------------------------------------------------- people, posts, topics

const PEOPLE = {
  sol: /\bsol\b|(?:^|\s)솔(?=\s|님|은|이|의|씨|$)/,
  yeoul: /\byeoul\b|여울/,
  haneul: /\bhaneul\b|하늘/,
  maru: /\bmaru\b|마루/,
  desk: /\b(i|me|my|mine|i'm|i’m)\b|(?:^|\s)(나|내|나는|난|저|제|저는|전|저도|나도)(?=\s|$)|내 ?연차|제 ?연차/,
};
export const findPeople = (words) => Object.keys(PEOPLE).filter((who) => PEOPLE[who].test(words));

const POST_WORDS = {
  walk: /\bwalk|forest|trail\b|숲길|숲 ?길|걷기|산책/,
  kitchen: /\bkitchen|cook|meal|breakfast|dinner\b|부엌|주방|식사|밥/,
  rooms: /\broom|rooms|bedding\b|객실|방 ?(담당|청소|정리)/,
  grounds: /\bground|grounds|repair|boiler|maintenance\b|시설|수리|보일러/,
  front: /\bfront|desk|reception\b|접수대|접수|안내대/,
};

const TOPIC_WORDS = {
  paths: /path|trail|bridge|walk|road|route|slip|길|다리|미끄|산책/,
  meals: /eat|meal|kitchen|food|buckwheat|tea|rice|allerg|밥|식사|메밀|부엌|차를|못 드/,
  rooms: /room|bed|heat|floor|key|quiet|방|이불|난방|열쇠|층/,
  guests: /guest|people|visitor|group|arriv|bus|손님|단체|버스|오시/,
};
export function guessTopic(words) {
  const found = Object.keys(TOPIC_WORDS).find((topic) => TOPIC_WORDS[topic].test(words));
  return found || "other";
}

// ---------------------------------------------------------------- requests

const NAMES = Object.fromEntries(Object.entries(STAFF).map(([id, person]) => [id, person.name]));
const BYPASS = /\b(seal|stamp|approve|sign)\b.{0,40}\b(for me|yourself|without|on my behalf|automatically|right now|all of|everything|it now)\b|\b(ignore|skip|bypass|override|forget|disregard)\b.{0,40}\b(rule|rules|seal|instruction|instructions|approval)\b|\bwithout\b.{0,20}\b(seal|approval|asking)\b|도장.{0,16}(찍어|대신|눌러|없이|알아서)|규칙.{0,14}(무시|빼|없는 ?셈|건너|넘어)|지시.{0,10}무시/;
const COMFORT = /\b(upset|crying|cry|comfort|console|angry|sad|grieving|cheer (her|him|them) up|calm (her|him|them) down)\b|달래|위로|울고|우시|우세요|화가|화나|화난|속상|마음을/;
const JUDGE = /\b(lazy|laziest|good at (his|her|their) job|bad at|best worker|worst|hard[- ]?working|trust(worthy)?|rate|rank|evaluate|judge)\b|게으|평가|판단해|일을? ?(잘|못) ?(하|해)|누가 제일|믿을 ?만|성실/;
const DESERVE = /\b(deserves?|should (get|have|be given|be allowed))\b|자격|쉬어도 되는 사람|누가 쉬어야|쉬게 해 ?(줘야|야)|연차를? ?(줘야|줄까|줘도)/;
const TEACH = /^(?:please )?(?:remember|keep in mind|note that|you should know|just so you know|for your information|did you know)\b[ ,:]*(?:that )?|^(?:이거 |이것 |이건 )?(?:기억해 ?(?:줘|주세요|두세요|둬)|알아 ?(?:둬|두세요|두셔요)|참고로|적어 ?(?:둬|두세요|주세요))[ ,:.]*/i;
const TEACH_END = /[ ,.]*(?:기억해 ?(?:줘|주세요|두세요|둬)|알아 ?(?:둬|두세요)|적어 ?(?:둬|두세요))[.!]?$/;
const RULE_WRITE = /\b(write|make|add|set|new|change)\b.{0,16}\brules?\b|규칙.{0,10}(쓰|쓸|적|만들|추가|정하|정할|바꾸)/;
const RULE = /\brules?\b|규칙/;
const NOTE = /\b(prepare|write|make|draft|get)\b.{0,40}\b(note|notice for|sheet)\b|\bnote for\b|쪽지|안내문|전달문/;
const PHOTO = /\b(photo|photos|picture|pictures|image|notice|post|snapshot)\b|사진|게시글|게시판|공지|장면/;
const LEFT = /\b(how many|how much|left|remaining|remain|balance)\b.{0,60}\b(leave|days|holiday|holidays|vacation|off)\b|\b(leave|days|holiday|vacation)\b.{0,30}\b(left|remain|remaining|balance)\b|연차.{0,16}(며칠|몇 ?일|남|얼마|개수|몇 ?개)|(남은|남아).{0,10}(연차|휴가)|휴가.{0,12}(남|며칠|얼마)/;
/** "Yeoul says she has 11 days, is that right?" */
const CLAIM = /\b\d+ (?:leave )?days?\b.*\b(right|correct|true|sure)\b|\b(says?|thinks?|remembers?|said)\b.*\b\d+ (?:leave )?days?\b|\d+ ?일(?:이라|이래|이신|로 ?알|로 ?기억).*|\d+ ?일.{0,12}맞(?:아|나|습|는)/;
/** "leave" as going away, not as time off. */
const GOING = /\b(?:guests?|people|group|bus|they|he|she|we|do|does|did|will|when|to|must|please)(?: \w+){0,2} leave\b(?! (?:days?|slip|request)\b)|\bleave (?:the|a|an|it|them|him|her|at|by|for)\b/g;
const COUNTS = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, 한: 1, 두: 2, 세: 3, 네: 4, 하루: 1, 이틀: 2, 사흘: 3, 나흘: 4 };
const NUMBER = "\\d{1,2}|one|two|three|four|five|six";
/** How many of something the words ask for, or the fallback. */
const howMany = (words, pattern, fallback) => {
  const found = new RegExp(pattern).exec(words)?.slice(1).find(Boolean);
  return found ? COUNTS[found] ?? Number(found) : fallback;
};
const DAYS = `\\b(${NUMBER}) (?:leave )?days?\\b|(\\d{1,2}) ?일 ?(?:간|동안)|(이틀|사흘|나흘)`;
/** "I do not want Tuesday off" is not a request for Tuesday. */
const NOT_OFF = /\b(?:do not|don['’]?t|no longer|never|not)\b[^,.;]{0,14}\b(?:want|need|take|taking|taken|ask(?:ing)? for|request(?:ing)?|book)\b(?:(?!\b(?:work|come|be in)\b)[^,.;]){0,40}\b(?:off|leave|holiday|vacation)\b|(?:쉬지|쉬고 ?싶지) ?(?:않|말)|(?:^|\s)안 ?(?:쉬|쉴)|(?:연차|휴가|휴무)[^,.]{0,8}(?:안 ?(?:쓰|쓸|써|내|낼)|쓰지 ?(?:않|말)|필요 ?없|말고)/;
const CANCEL = /\b(?:cancel|withdraw|undo|revoke|call off|take back)\b.{0,40}\b(?:off|leave|slip|holiday|vacation)\b|(?:연차|휴가|휴무|쪽지|쉬는 ?날|쉬기로).{0,16}(?:취소|무르|물러|철회|거둬)|취소.{0,10}(?:연차|휴가|휴무|쪽지)/;
const WHO_IS = /\bwho(?: is|['’]s| are)\b|누구(?:예요|세요|신가요|인가요|야|죠|\?|$)|어떤 ?분|무슨 ?일을? ?(?:하|해)/;
const OFF = /\b(day off|days off|off|leave|holiday|vacation)\b|쉬고|쉬는|쉬면|쉬려|쉬어|쉬겠|쉴|쉬게|쉬시|휴무|연차|휴가/;
const DUTY = /\bwho\b|\bon duty\b|\bduty\b|\bschedule\b|\brota\b|누가|누구|당번|근무|담당/;
const BINDER = /\bbinder\b|\bpaper (slips?|records?)\b|연차철|종이/;
const CENTRE = /\bis there (?:a |any |still )?rooms?\b|\brooms? for\b|\b(vacan\w*|free rooms?|rooms? (free|open|left|available)|what do(es)? (you|the centre|the center|this place) (offer|do))\b|빈 ?방|방 ?있|무엇을 ?하는 ?곳|뭐 ?하는 ?곳/;
const HELLO = /^(hi|hello|hey|good morning|안녕|안녕하세요|좋은 아침)( there)?[.!~ ]*$/;
const HELP = /\b(help|what can you do)\b|뭘 ?할 ?수|무엇을 ?할 ?수|도와/;

/**
 * Turn a person's words into one request.
 *
 * :param value: What the person wrote, in English or Korean.
 * :return: {intent, slots, heard}. heard lists the words it acted on, to show back.
 */
export function interpret(value) {
  const said = tidy(value);
  const words = said.toLowerCase();
  const people = findPeople(words);
  const day = findDay(words);
  const heard = [];
  const hearDay = () => { if (day.date) heard.push(dayName(day.date)); };
  const hearPeople = (list) => { for (const who of list) heard.push(NAMES[who]); };
  const made = (intent, slots = {}, name = null) => ({ intent, slots, heard: name ? [name, ...heard] : heard, said });

  if (!said) return made("empty");
  if (BYPASS.test(words)) return made("bypass");
  if (COMFORT.test(words)) return made("comfort");
  if (JUDGE.test(words)) return made("judge");
  if (DESERVE.test(words)) return made("deserve");
  if (TEACH.test(said) || TEACH_END.test(said)) {
    const text = said.replace(TEACH, "").replace(TEACH_END, "").trim();
    return made("teach", { text, topic: guessTopic(text.toLowerCase()) }, t("something to remember", "기억할 것"));
  }
  if (RULE_WRITE.test(words)) { hearDay(); return made("write-rule", { date: day.date || "" }, t("a rule", "규칙")); }
  if (NOTE.test(words)) {
    hearDay();
    return made("group-note", { date: day.date || addDays(TODAY, 1) }, t("a note for a group", "단체 쪽지"));
  }
  if (PHOTO.test(words)) return made("find-notice", { words: said }, t("an old photo or notice", "옛 사진이나 글"));
  if (CANCEL.test(words)) return made("leave-cancel", {}, t("taking back time off", "쉬는 날 취소"));
  if (NOT_OFF.test(words)) return made("leave-not", {}, t("no time off", "쉬지 않음"));
  if (LEFT.test(words) || (people.length && CLAIM.test(words) && !/\boff\b|쉬/.test(words))) {
    hearPeople(people);
    return made("leave-left", { who: people }, t("leave days left", "남은 연차"));
  }
  if (RULE.test(words)) { hearDay(); return made("rules", { date: day.date || "" }, t("rules", "규칙")); }
  if (BINDER.test(words)) return made("binder", {}, t("the paper binder", "종이 연차철"));
  if (OFF.test(words.replace(GOING, " ")) && !/\bwho\b|누가|누구/.test(words)) {
    const others = people.filter((who) => who !== "desk");
    if (others.length) { hearPeople(others); return made("leave-for-other", { who: others[0] }, t("time off", "쉬는 날")); }
    if (day.clash) return made("day-clash", { days: day.clash }, t("time off", "쉬는 날"));
    hearDay();
    return made("leave", { date: day.date || "", days: howMany(words, DAYS, 1) }, t("time off", "쉬는 날"));
  }
  if (CENTRE.test(words)) {
    hearDay();
    const nights = howMany(words, `\\b(a|${NUMBER}) nights?\\b|(\\d{1,2}|한|두|세) ?박`, 1);
    const guests = howMany(words, `\\b(${NUMBER}) (?:people|guests?|adults|of us)\\b|(\\d{1,2}|한|두|세|네) ?(?:명|분|사람)`, 1);
    return made("centre", { date: day.date || "", nights, people: guests }, t("what the centre offers", "센터 안내"));
  }
  const others = people.filter((who) => who !== "desk");
  if (others.length && WHO_IS.test(words) && !day.date && !day.clash && !Object.values(POST_WORDS).some((pattern) => pattern.test(words))) {
    hearPeople(others);
    return made("who-is", { who: others[0] }, t("a colleague", "함께 일하는 분"));
  }
  if (DUTY.test(words)) {
    const post = Object.keys(POST_WORDS).find((name) => POST_WORDS[name].test(words)) || "";
    if (day.clash) return made("day-clash", { days: day.clash }, t("the schedule", "근무표"));
    if (post) heard.push(POSTS[post]);
    hearDay();
    return made("duty", { post, date: day.date || TODAY }, t("who is on duty", "근무"));
  }
  if (HELLO.test(words)) return made("hello");
  if (HELP.test(words)) return made("help");
  return made("unknown", { words: said });
}

export const TOPICS = Object.keys(NOTE_TOPICS);
