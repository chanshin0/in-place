// What the club tells anyone: on its page, and through another site's agent. This is all
// that bridge/bridge-actions.js can see. Keep members' names out of it.
import { t } from "../../js/words.js";

export const TODAY = "2027-04-23";
export const NIGHTS = 2;
/** The arrival days the sheet has a column for. */
export const DAYS = ["2027-05-04", "2027-05-08", "2027-05-15"];

export const CLUB = {
  name: t("The Slow Walkers", "느린걸음 모임"),
  about: t("A small walking club. It goes at the pace of its slowest walker.", "작은 걷기 모임입니다. 가장 느린 분의 걸음에 맞춰 걷습니다."),
  meets: t("Tonight, Friday 23 April 2027, at seven, in the club room.", "오늘 저녁 7시, 2027년 4월 23일 금요일, 모임방."),
  planning: t("A two-night trip in May 2027. The day is decided at the meeting.", "2027년 5월에 두 밤 다녀오려고 합니다. 날은 모임에서 정합니다."),
  joining: t("Write your own name on the paper sheet on the wall. Nobody can do it for you, and no website can.", "벽에 붙인 종이에 이름을 직접 적으시면 됩니다. 다른 사람도, 웹사이트도 대신 적을 수 없습니다."),
  fiction: t("This club and its members are invented for a demonstration.", "이 모임과 회원은 시연을 위해 지어냈습니다."),
};
