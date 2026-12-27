// The four lines of the ending. Each one is tied to something this visitor did, read from
// the morning's own log. Nothing here is counted in minutes, because nobody measured any.
import { t, say, dayName } from "./words.js";
import { ERRANDS, TOOLS } from "./world.js";
import { S } from "./strings.js";

const seals = (log) => log.filter((entry) => entry.act === "seal");

export function endingLines(state) {
  const { log, done } = state;
  const asked = log.filter((entry) => entry.act === "ask");
  const worded = asked.filter((entry) => entry.how === "words");
  const edits = log.filter((entry) => entry.by === "hand" && entry.act === "edit");
  const ledger = edits.filter((entry) => entry.tool === "ledger").pop();
  const pressed = seals(log).length;
  const rules = edits.filter((entry) => entry.tool === "schedule" && entry.rule);
  const left = ERRANDS.filter((errand) => !done[errand.id]).length;

  let computer;
  if (worded.length) {
    // Quote a request the colleague could act on, rather than one it handed to a person.
    const notActed = ["bypass", "comfort", "judge", "deserve", "unknown", "empty", "hello", "help"];
    const { words } = worded.find((entry) => !notActed.includes(entry.intent)) || worded[worded.length - 1];
    computer = t(`You said, “${words}” You did not have to learn a menu for it.`, `“${words}” 이렇게 말씀하셨습니다. 메뉴를 배우실 필요가 없었습니다.`);
  } else if (asked.length) {
    computer = t("You picked a request instead of wording one. The computer came to you either way.", "말로 풀지 않고 부탁을 고르셨습니다. 그래도 컴퓨터가 이쪽으로 왔습니다.");
  } else {
    computer = t("You asked for nothing, and that was fine. The colleague waited to be spoken to.", "아무것도 부탁하지 않으셨습니다. 괜찮습니다. 새 동료는 말을 걸어 주실 때까지 기다렸습니다.");
  }

  let tools;
  if (ledger) {
    const row = ledger.place.slice(1);
    tools = t(`Row ${row} of the ledger was yours to correct, from ${ledger.was} to ${ledger.now}. The colleague’s answer followed the ledger, not the other way round.`, `장부 ${row}행을 ${ledger.was}에서 ${ledger.now}(으)로 직접 고치셨습니다. 새 동료의 답이 장부를 따라왔습니다. 그 반대가 아니었습니다.`);
  } else if (edits.length) {
    tools = t("You wrote in the old tools with your own hand. All five are still where they were.", "옛 도구에 손으로 직접 적으셨습니다. 다섯 가지 모두 있던 자리에 그대로 있습니다.");
  } else {
    tools = t("The binder, the ledger, the board, the schedule and the notebook are where they were this morning. None was replaced.", "연차철, 장부, 게시판, 근무표, 손님 공책이 아침에 있던 자리에 그대로 있습니다. 무엇도 바꾸지 않았습니다.");
  }

  let judgment;
  const ruled = rules.length ? t(` You wrote a rule: “${say(rules[rules.length - 1].rule, "en")}”`, ` 규칙도 쓰셨습니다. “${say(rules[rules.length - 1].rule, "ko")}”`) : t("", "");
  if (pressed) judgment = t(`You pressed the seal ${pressed === 1 ? "once" : pressed === 2 ? "twice" : `${pressed} times`}. No draft became a record without it.${ruled.en}`, `도장을 ${pressed}번 찍으셨습니다. 도장 없이 기록이 된 초안은 없습니다.${ruled.ko}`);
  else judgment = t(`You sealed nothing, so nothing the colleague prepared was written down.${ruled.en}`, `도장을 찍지 않으셨으니, 새 동료가 준비한 것은 아무것도 기록되지 않았습니다.${ruled.ko}`);

  const people = left
    ? t(`${left === 1 ? "One errand is" : `${left} errands are`} still on the desk. They will keep. You are with the guest.`, `책상에 부탁이 ${left}가지 남아 있습니다. 나중에 해도 됩니다. 지금은 손님 곁에 계십니다.`)
    : t("The desk is clear, and you are with the guest.", "책상은 비었고, 손님 곁에 계십니다.");

  return [
    { key: "computer", place: t("The computer came to human words.", "컴퓨터는 사람의 말로 왔습니다."), did: computer },
    { key: "tools", place: t("The old tools stayed where they are.", "옛 도구는 있던 자리에 남았습니다."), did: tools },
    { key: "judgment", place: t("The rules and the last yes stayed with people.", "규칙과 마지막 확인은 사람에게 있습니다."), did: judgment },
    { key: "people", place: t("You went back to the work you are here for.", "사람은 본업으로 돌아왔습니다."), did: people },
  ];
}

const KINDS = { leave: S.leaveSlip, "group-note": S.groupNote, "place-note": t("A line for the colleague to remember", "동료가 기억할 한 줄"), stay: S.stayLetter };
const same = (list) => list.filter((one, i) => list.findIndex((other) => other.en === one.en) === i);

/**
 * What this visitor did, for the slip at the end: asked, changed by hand, sealed, left.
 *
 * :return: groups of { name, lines }, only those with something in them, and how many seals.
 */
export function whatWasDone({ log, done }) {
  const quote = (words) => t(`“${words}”`, `“${words}”`);
  const asked = same(log.filter((entry) => entry.act === "ask" && entry.words).map((entry) => quote(entry.words)));
  const changed = same(log.filter((entry) => entry.by === "hand" && entry.act === "edit").map((entry) => {
    const { name } = TOOLS[entry.tool] || { name: S.told };
    if (entry.tool === "ledger" && entry.was !== undefined) return t(`${name.en}, ${entry.place}: ${entry.was} → ${entry.now}`, `${name.ko} ${entry.place}: ${entry.was} → ${entry.now}`);
    if (entry.rule) return t(`“${say(entry.rule, "en")}”`, `“${say(entry.rule, "ko")}”`);
    return name;
  }));
  const pressed = seals(log);
  const sealed = same(pressed.map((entry) => (entry.date ? t(`${KINDS[entry.kind].en}, ${dayName(entry.date).en}`, `${KINDS[entry.kind].ko}, ${dayName(entry.date).ko}`) : KINDS[entry.kind])));
  const left = ERRANDS.filter((errand) => !done[errand.id]).length;
  const groups = [
    { name: t("You asked", "하신 부탁"), lines: asked.length ? asked.slice(0, 5) : [t("Nothing, and that was fine.", "없습니다. 괜찮습니다.")] },
    { name: t("You changed by hand", "손으로 고치신 것"), lines: changed.slice(0, 5) },
    { name: t("You sealed", "찍으신 도장"), seals: true, lines: sealed.length ? sealed.slice(0, 5) : [t("Nothing, so nothing was written down.", "없습니다. 그래서 기록된 초안도 없습니다.")] },
    { name: t("Still on the desk", "책상에 남은 부탁"), lines: [left ? t(`${left} ${left === 1 ? "errand" : "errands"}. They will keep.`, `${left}가지. 나중에 해도 됩니다.`) : t("Nothing.", "없습니다.")] },
  ];
  return { groups: groups.filter((one) => one.lines.length), sealed: pressed.length };
}
