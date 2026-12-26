// What the centre tells anyone, on its own page or through another site's agent.
// This file is all that bridge/bridge-actions.js can see. Keep staff out of it.
import { t, isDate, addDays, dayName } from "./words.js";

export const CENTRE = {
  name: t("The centre at the end of the road", "길 끝의 산속 센터"),
  offers: [
    t("A quiet room, one to three nights", "조용한 방, 1박부터 3박까지"),
    t("A forest walk every morning at 7 am", "매일 아침 7시 숲길 걷기"),
    t("Three plain meals a day", "하루 세 끼 소박한 밥"),
    t("Tea, and somebody to sit with if you want company", "차 한 잔, 그리고 곁이 필요하면 함께 앉아 드리는 사람"),
  ],
  notOffered: t("No medical care, no counselling by appointment, no online payment.", "진료, 예약 상담, 온라인 결제는 하지 않습니다."),
  arrival: t("Rooms are ready at 3 pm. The last bus comes at 6:10 pm.", "방은 오후 3시부터, 마지막 버스는 오후 6시 10분에 옵니다."),
  fiction: t("This centre is invented for a demonstration. No stay can really be booked.", "이 센터는 시연을 위해 지어낸 곳입니다. 실제로 묵으실 수는 없습니다."),
};

export const FIRST_DAY = "2027-04-24";
export const LAST_DAY = "2027-05-31";
/** Rooms left for each night that is not wide open. The rest have MOST_ROOMS. */
export const MOST_ROOMS = 6;
const FEWER = {
  "2027-04-24": 0,
  "2027-04-25": 1,
  "2027-05-01": 2,
  "2027-05-02": 0,
  "2027-05-08": 0,
  "2027-05-15": 3,
  "2027-05-22": 0,
};

export const MAX_NIGHTS = 3;
export const MAX_PEOPLE = 4;

/** Rooms open on one night of the published calendar, or undefined outside it. */
export const roomsOn = (date) => (isDate(date) && date >= FIRST_DAY && date <= LAST_DAY ? FEWER[date] ?? MOST_ROOMS : undefined);

/** Say whether a stay fits the published calendar. Changes nothing. */
export function checkStay({ arrive, nights, people }) {
  if (!isDate(arrive)) return { ok: false, field: "arrive", reason: t("The date must be written like 2027-05-04.", "날짜는 2027-05-04처럼 적어 주세요.") };
  if (!Number.isInteger(nights) || nights < 1 || nights > MAX_NIGHTS) return { ok: false, field: "nights", reason: t(`A stay is 1 to ${MAX_NIGHTS} nights.`, `1박부터 ${MAX_NIGHTS}박까지 묵으실 수 있습니다.`) };
  if (!Number.isInteger(people) || people < 1 || people > MAX_PEOPLE) return { ok: false, field: "people", reason: t(`One request is for 1 to ${MAX_PEOPLE} people.`, `한 번에 1명부터 ${MAX_PEOPLE}명까지 부탁하실 수 있습니다.`) };
  const list = [];
  for (let i = 0; i < nights; i += 1) {
    const date = addDays(arrive, i);
    if (date < FIRST_DAY || date > LAST_DAY) {
      return { ok: false, field: "arrive", reason: t(`The calendar runs from ${FIRST_DAY} to ${LAST_DAY}.`, `달력은 ${FIRST_DAY}부터 ${LAST_DAY}까지 있습니다.`) };
    }
    list.push({ date, day: dayName(date), rooms: FEWER[date] ?? MOST_ROOMS });
  }
  const needed = Math.ceil(people / 2);
  const full = list.filter((night) => night.rooms < needed);
  return { ok: true, open: full.length === 0, roomsNeeded: needed, nights: list, full: full.map((night) => night.date) };
}
