// Small language helpers: two-language strings, dates in words, Korean particles.

export const LANGS = ["en", "ko"];

/** Make a two-language string. */
export const t = (en, ko) => ({ en, ko });

/** Read a two-language string, or a plain one that a person typed. */
export function say(value, lang) {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") return String(value[lang] ?? value.en ?? "");
  return String(value);
}

const DAYS = {
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  ko: ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"],
};
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const parts = (iso) => iso.split("-").map(Number);
export const weekdayOf = (iso) => new Date(`${iso}T00:00:00Z`).getUTCDay();
export const isDate = (iso) => /^\d{4}-\d{2}-\d{2}$/.test(iso || "")
  && !Number.isNaN(Date.parse(iso)) && new Date(iso).toISOString().slice(0, 10) === iso;

export function addDays(iso, days) {
  const day = new Date(`${iso}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

/** "Monday 26 April" and "4월 26일 월요일". */
export function dayName(iso) {
  const [, month, day] = parts(iso);
  const weekday = weekdayOf(iso);
  return t(`${DAYS.en[weekday]} ${day} ${MONTHS[month - 1]}`, `${month}월 ${day}일 ${DAYS.ko[weekday]}`);
}

/** "Mon 26" and "26 (월)", for narrow places. */
export function dayShort(iso) {
  const day = parts(iso)[2];
  const weekday = weekdayOf(iso);
  return t(`${DAYS.en[weekday].slice(0, 3)} ${day}`, `${day}일 ${DAYS.ko[weekday][0]}`);
}

export const weekdayName = (weekday) => t(DAYS.en[weekday], DAYS.ko[weekday]);

/**
 * Add the Korean particle that fits the word's last sound.
 *
 * :param word: The word before the particle.
 * :param pair: "after a consonant/after a vowel", such as "은/는".
 */
export function josa(word, pair) {
  const [closed, open] = pair.split("/");
  const last = String(word).trim().slice(-1);
  const code = last.charCodeAt(0);
  let final = 0;
  if (code >= 0xac00 && code <= 0xd7a3) final = (code - 0xac00) % 28;
  else if (/[0-9]/.test(last)) final = "013678".includes(last) ? (last === "1" || last === "7" || last === "8" ? 8 : 1) : 0;
  // "로" follows a vowel and also a final ㄹ.
  if (open === "로" && final === 8) return `${word}로`;
  return `${word}${final ? closed : open}`;
}

export const daysCount = (n) => t(`${n} ${Number(n) === 1 ? "day" : "days"}`, `${n}일`);
