// The five old tools, opened. Each can be read and changed by hand, with nobody's help.
// Everything a receipt can point at carries data-place, so the page can show it in place.
import { h } from "./dom.js";
import { say, t, dayName, dayShort, weekdayName } from "./words.js";
import { WEEK, VISITOR, STAFF, ROLES, POSTS, DAY_TAGS, TAG_NAMES, TODAY } from "./world.js";
import { PHOTOS, picture } from "./art.js";
import { S } from "./strings.js";

export class Sheets {
  /** :param app: gives desk, l(string), view (what is open and where) and redrawSheet(). */
  constructor(app) {
    this.app = app;
  }

  get desk() { return this.app.desk; }

  l(value) { return this.app.l(value); }

  draw(tool) {
    return this[tool]();
  }

  help(text) {
    return h("p", { class: "help" }, this.l(text));
  }

  // ---------------------------------------------------------------- ledger

  ledger() {
    const letters = ["A", "B", "C", "D", "E"];
    const rows = this.desk.state.ledger.map((line, i) => {
      const row = i + 2;
      const cell = (column) => {
        const place = `${column}${row}`;
        const props = { data: { place: `ledger:${place}` } };
        if (column === "A") return h("th", { scope: "row", ...props }, this.l(STAFF[line.who].name));
        if (column === "B") return h("td", props, this.l(STAFF[line.who].role));
        if (column === "E") return h("td", { class: "num", ...props }, String(line.given - line.used));
        const name = `${this.l(STAFF[line.who].name)}, ${this.l(S.ledgerCols[column])}`;
        return h("td", { class: "num", ...props }, h("input", {
          type: "number", min: 0, max: 60, step: 1, inputmode: "numeric", "aria-label": name,
          value: column === "C" ? line.given : line.used,
          data: { f: place },
          onchange: (event) => {
            if (!this.desk.setLedger(line.who, column, event.target.value)) event.target.value = column === "C" ? line.given : line.used;
          },
        }));
      };
      return h("tr", {}, h("td", { class: "rownum", "aria-hidden": "true" }, String(row)), letters.map(cell));
    });
    return [
      this.help(S.ledgerHelp),
      h("div", { class: "scroll", tabindex: "0", role: "region", "aria-label": this.l(S.sheetTable || t("Ledger table", "장부 표")) },
        h("table", { class: "ledger" },
          h("thead", {},
            h("tr", { class: "letters", "aria-hidden": "true" }, h("td", {}), letters.map((letter) => h("td", {}, letter))),
            h("tr", {}, h("td", { class: "rownum", "aria-hidden": "true" }, "1"), letters.map((letter) => h("th", { scope: "col" }, this.l(S.ledgerCols[letter]))))),
          h("tbody", {}, rows))),
    ];
  }

  // ---------------------------------------------------------------- binder

  binder() {
    const { view } = this.app;
    const who = STAFF[view.page] ? view.page : VISITOR;
    const slips = this.desk.state.binder.filter((slip) => slip.who === who);
    return [
      this.help(S.binderHelp),
      h("div", { class: "tabs", role: "group", "aria-label": this.l(S.who) }, Object.keys(STAFF).map((id) => h("button", {
        type: "button", class: "tab", "aria-pressed": String(id === who), data: { f: `tab-${id}` },
        onclick: () => { view.page = id; this.app.drawSheet(); },
      }, this.l(STAFF[id].name)))),
      h("ol", { class: "slips" }, slips.map((slip) => h("li", { class: `slip${slip.struck ? " struck" : ""}`, data: { place: `binder:${slip.id}` } },
        h("p", { class: "slip-line" },
          h("span", { class: "hand" }, this.l(dayName(slip.from))),
          h("span", {}, `${this.l(S.days)} `, h("b", {}, String(slip.days)))),
        slip.struck ? h("p", { class: "remark" }, h("span", { class: "tagged" }, this.l(S.struck)), slip.remark ? h("span", { class: "hand" }, ` ${this.l(slip.remark)}`) : "") : "",
        h("button", { type: "button", class: "quiet", data: { f: `strike-${slip.id}` }, onclick: () => this.desk.strikeSlip(slip.id) }, this.l(slip.struck ? S.restore : S.strike))))),
      who === VISITOR ? h("form", {
        class: "inline-form",
        onsubmit: (event) => { event.preventDefault(); this.desk.addSlip(new FormData(event.target).get("date")); },
      }, h("label", {}, this.l(S.addSlip), h("input", { type: "date", name: "date", required: true, min: TODAY, value: "2027-04-26", data: { f: "slip-date" } })), h("button", { class: "button" }, this.l(S.addSlipDo))) : "",
    ];
  }

  // ---------------------------------------------------------------- schedule and rules

  schedule() {
    const { schedule } = this.desk.state;
    const square = (date, post) => {
      const value = schedule[date][post];
      const options = ["", ...Object.keys(STAFF)].map((id) => h("option", { value: id, selected: id === value }, id ? this.l(STAFF[id].name) : this.l(S.empty)));
      const awayId = value.startsWith("away:") ? value.slice(5) : Object.keys(STAFF).includes(value) ? value : VISITOR;
      options.push(h("option", { value: `away:${awayId}`, selected: value.startsWith("away:") }, `${this.l(STAFF[awayId].name)} (${this.l(S.away)})`));
      return h("td", { data: { place: `schedule:${date}/${post}` }, class: value.startsWith("away:") ? "is-away" : value ? "" : "is-empty" },
        h("select", {
          "aria-label": `${this.l(dayName(date))}, ${this.l(POSTS[post])}`, data: { f: `${date}/${post}` },
          onchange: (event) => this.desk.setDuty(date, post, event.target.value),
        }, options),
        value.startsWith("away:") ? h("span", { class: "away-mark", "aria-hidden": "true" }, h("span", { class: "hand" }, this.l(STAFF[awayId].name)), h("b", {}, this.l(S.away))) : "");
    };
    return [
      this.help(S.scheduleHelp),
      h("div", { class: "scroll", tabindex: "0", role: "region", "aria-label": this.l(t("Schedule table", "근무표 표")) },
        h("table", { class: "week" },
          h("thead", {}, h("tr", {}, h("th", { scope: "col" }, this.l(S.day)), Object.keys(POSTS).map((post) => h("th", { scope: "col" }, this.l(POSTS[post]))))),
          h("tbody", {}, WEEK.map((date) => h("tr", {},
            h("th", { scope: "row" }, h("span", { class: "hand" }, this.l(dayShort(date))), (DAY_TAGS[date] || []).map((tag) => h("span", { class: "day-tag" }, this.l(TAG_NAMES[tag])))),
            Object.keys(POSTS).map((post) => square(date, post))))))),
      this.rules(),
    ];
  }

  rules() {
    const list = this.desk.rules.list();
    const { view } = this.app;
    return h("section", { class: "rules", data: { place: "schedule:rules" }, "aria-labelledby": "rules-title" },
      h("h3", { id: "rules-title", tabindex: "-1" }, this.l(S.rulesTitle)),
      h("ul", {}, list.map((rule) => h("li", { data: { place: `schedule:rule:${rule.id}` } },
        h("p", { class: "hand rule-line" }, this.l(this.desk.ruleWords(rule))),
        rule.reason ? h("p", { class: "hand" }, `“${this.l(rule.reason)}”`) : "",
        h("p", { class: "small" }, `${this.l(S.ruleBy)}: ${this.l(ROLES[rule.by])}`, rule.by === VISITOR
          ? h("button", { type: "button", class: "quiet", data: { f: `down-${rule.id}` }, onclick: (event) => this.desk.removeRule(rule.id, event) }, this.l(S.ruleDown))
          : h("span", {}, `. ${this.l(S.ruleNotYours)}`))))),
      h("details", { class: "new-rule", open: view.ruleDate !== undefined },
        h("summary", {}, this.l(S.ruleNew)),
        this.ruleForm(view.ruleDate || "2027-04-26")));
  }

  ruleForm(date) {
    const when = [
      [`date:${date}`, dayName(date)],
      ...WEEK.filter((day) => day !== date).map((day) => [`date:${day}`, dayName(day)]),
      ...Object.keys(TAG_NAMES).map((tag) => [`tag:${tag}`, t(`Any day ${TAG_NAMES[tag].en}`, TAG_NAMES[tag].ko)]),
      ...[1, 2, 3, 4, 5, 6, 0].map((n) => [`weekday:${n}`, t(`Every ${weekdayName(n).en}`, `${weekdayName(n).ko}마다`)]),
    ];
    const field = (label, control) => h("label", {}, this.l(label), control);
    const form = h("form", { class: "rule-form", onsubmit: (event) => event.preventDefault() },
      field(S.ruleWho, h("select", { name: "who", data: { f: "rule-who" } }, h("option", { value: VISITOR }, this.l(STAFF[VISITOR].role)), h("option", { value: "everyone" }, this.l(S.ruleEveryone)), Object.keys(STAFF).filter((id) => id !== VISITOR).map((id) => h("option", { value: id }, this.l(STAFF[id].role))))),
      field(S.ruleVerdict, h("select", { name: "verdict", data: { f: "rule-verdict" } }, h("option", { value: "hold" }, this.l(S.ruleHold)), h("option", { value: "allow" }, this.l(S.ruleAllow)))),
      field(S.ruleWhen, h("select", { name: "when", data: { f: "rule-when" } }, when.map(([value, name]) => h("option", { value }, this.l(name))))),
      field(S.ruleReason, h("input", { name: "reason", maxlength: 120, data: { f: "rule-reason" } })),
      h("button", {
        type: "button", class: "button seal", data: { f: "rule-seal" },
        // The press on this button is the seal: the rule book takes no rule without it.
        onclick: (event) => {
          const said = new FormData(form);
          const [kind, value] = String(said.get("when")).split(":");
          const made = this.desk.writeRule({ who: said.get("who"), verdict: said.get("verdict"), when: { [kind]: kind === "weekday" ? Number(value) : value }, reason: said.get("reason") }, event);
          if (made.ok) this.app.pointAt("schedule", `rule:${made.rule.id}`);
        },
      }, this.l(S.ruleSeal)));
    return form;
  }

  // ---------------------------------------------------------------- board

  board() {
    const { view } = this.app;
    const posts = [...this.desk.state.board].reverse();
    return [
      this.help(S.boardHelp),
      h("ul", { class: "posts" }, posts.map((post) => {
        const open = view.page === post.id;
        return h("li", { class: open ? "open" : "", data: { place: `board:${post.id}` } },
          h("button", {
            type: "button", class: "post-title", "aria-expanded": String(open), data: { f: `post-${post.id}` },
            onclick: () => { view.page = open ? "" : post.id; if (!open) this.desk.opened("hand", "board", post.id); this.app.drawSheet(); },
          }, h("span", { class: "post-no" }, `${post.id.slice(1)} · `, h("time", { datetime: post.date }, post.date.slice(0, 7).replace("-", "."))), h("span", { class: "post-name" }, this.l(post.title))),
          open ? h("div", { class: "post-body" },
            h("p", {}, this.l(post.body)),
            PHOTOS[post.art] ? h("figure", {}, picture(PHOTOS[post.art], "photo"),
              h("label", {}, this.l(S.boardCaption), h("textarea", { rows: 2, maxlength: 300, class: "hand", value: this.l(post.caption), data: { f: `cap-${post.id}` }, onchange: (event) => this.desk.setCaption(post.id, event.target.value) })))
              : h("p", { class: "small" }, this.l(S.boardNoPhoto))) : "");
      })),
    ];
  }

  // ---------------------------------------------------------------- guest notebook

  guestbook() {
    const { view } = this.app;
    const pages = Object.keys(this.desk.state.guestbook).sort();
    const date = pages.includes(view.page) ? view.page : pages[0];
    const lines = this.desk.state.guestbook[date];
    return [
      this.help(S.guestHelp),
      h("div", { class: "tabs", role: "group", "aria-label": this.l(S.day) }, pages.map((day) => h("button", {
        type: "button", class: "tab", "aria-pressed": String(day === date), data: { f: `page-${day}` },
        onclick: () => { view.page = day; this.app.drawSheet(); },
      }, this.l(dayShort(day))))),
      h("h3", { class: "hand page-day" }, this.l(dayName(date))),
      lines.length ? h("ol", { class: "lines" }, lines.map((line) => h("li", { class: line.kind === "note" ? "pinned" : "", data: { place: `guestbook:${date}/${line.id}` } },
        line.kind === "note"
          ? h("div", {}, h("p", { class: "small" }, `${this.l(S.pinned)} ${this.l(ROLES[line.by])}`), h("ul", { class: "hand" }, line.lines.map((part) => h("li", {}, this.l(part)))))
          : h("span", { class: "hand" }, this.l(line.text)),
        h("button", { type: "button", class: "quiet", "aria-label": `${this.l(S.remove)}: ${this.l(line.text)}`, data: { f: `rm-${line.id}` }, onclick: () => this.desk.removeGuestLine(date, line.id) }, this.l(S.remove)))))
        : h("p", {}, this.l(S.noLines)),
      h("form", {
        class: "inline-form",
        onsubmit: (event) => { event.preventDefault(); this.desk.addGuestLine(date, new FormData(event.target).get("line")); },
      }, h("label", {}, this.l(S.addLine), h("input", { name: "line", maxlength: 300, required: true, autocomplete: "off", data: { f: "line" } })), h("button", { class: "button" }, this.l(S.save))),
    ];
  }
}
