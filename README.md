# In Place

**Re-place, not replace.** One morning at the front desk of an invented mountain centre.

A guest is waiting outside. Five errands are on the desk, and so are the old tools: a paper
leave binder, a spreadsheet ledger, a notice board, a wall schedule and a guest notebook. You
can do the errands by hand. Or you can ask the new colleague in your own words and watch
which tools it opens, in place, before it answers. Then you go out to the guest.

![The front desk](docs/desk.png)

## Why

In an office, working at the computer looks like the job, so AI looks like a replacement. At
a centre deep in the mountains, the computer is nobody's real job. The job is keeping a good
place ready, meeting people and helping them recover. There, a person's work and the work
made by operating computers come apart, and you can see what AI is for: putting four things
back in place.

| In place | On this site |
|---|---|
| The computer comes to human words | Ask in English or Korean, or pick a card. Wording a request is optional |
| Old tools stay as the source of truth | All five open and can be edited by hand. Each answer names the tool, the row and the value, and shows the spot |
| Rules and the last yes stay with people | People write the rules and press the seal. Code enforces both |
| People go back to their own work | It ends with you beside the guest, not with a finished list |

The centre of it is a disagreement. The ledger says Yeoul has 10 leave days. Yeoul remembers
11. The colleague does not argue. It shows the cell, and says the ledger is typed from paper
slips it cannot read. You open the binder, find the struck-out slip, correct the ledger, and
the answer changes.

[why.html](why.html) has the idea, the objections it keeps and the reading behind it.

Everyone and everything here is invented. The author leads AI work at a meditation and healing
centre deep in the mountains in Korea, and this grew from that experience. That centre's own
system is in beta, and this site claims no results from it. No time saved is shown, because
nobody measured any.

## Run it

It is a static site with relative paths. It works under any folder.


Or open it now: <https://chanshin0.github.io/in-place/>.

```
python3 -m http.server 8000
```

Open <http://localhost:8000/>. No build, no install, no account.

**With no key**, a small word list does the listening. The page says so. It is ordinary code
(`js/interpreter.js`), handles all five errands, and nothing leaves the browser.

**With your own model key**, open "Connect your own AI model". The agent network then runs in
your browser through the official runtime. Before each message the page shows where it goes,
to which model and what is in it, and waits for you. The key goes only to the provider you
chose.

## The agent network

`in_place_desk.hocon` is the source and `in_place_desk.network.json` is the built file.

| Agent | Job | Can use |
|---|---|---|
| `front_colleague` | Listens, delegates, answers | The two below, public facts, open dates |
| `records_reader` | Reads the old tools and says where it is written | 7 reads |
| `draft_preparer` | Prepares papers, and holds one out for the seal | 1 read, 3 drafts, `ask_for_seal` |

What the instructions ask for, the code also holds:

- **Receipts** are collected by the page when a tool is read (`TurnReceipts`). A model cannot
  write one.
- **Drafts** change no tool. `ask_for_seal` is the only action that can make a record, and it
  needs a pass that only the visitor's own press on the seal creates.
- **Rules** are checked again at the moment of the press. No action can write, change or
  remove one. Two people's rules that disagree stop the seal.
- **The paper binder** has no action. The colleague cannot read it and says so.

## How other sites ask this desk

Other sites' agents reach a window, not the room.

| Action | Effect |
|---|---|
| `centre_facts` | What the centre offers |
| `check_open_dates` | Whether a stay fits the published calendar |
| `request_stay` | Opens this centre's own window, where the traveller signs a letter. It then waits at the desk for a person's seal |

`bridge/bridge-actions.js` imports the public facts and nothing else, so staff, leave, the
ledger and the rules are out of reach. A test follows its imports to check that. [Try it live
as a neighbour](neighbours.html), without a key.

To call it from your network:

```
"tools": ["https://<this site>/in_place_desk"]
```

and add its origin to your `allowed_peers`. Any origin may ask, as any passer-by may. In a
browser that separates storage by site, a letter reaches the desk only in the same browser:
there is no server.

**A real neighbour.** [The Slow Walkers](walking-club/) is a second site in this repository,
with its own manifest, network and bridge. Its organiser asks this desk for a room and leaves
a letter, with or without a model, and the letter waits here for a seal.

## Take the shared part

[`shared/in-place/`](shared/in-place/README.md) is one dependency-free file for any agentic
site: source receipts, human rules and a human seal, with a schema and tests. This site runs
on it, and so does the second site, [walking-club/](walking-club/), with its own rules and seal.

## Limits

- The staff, leave and rules shown are invented and are plain files on a public site. The peer
  boundary shows how to draw the line. It is not a vault. Real records need a server and a
  login behind the same actions.
- The seal tells a person from a script, not one person from another.
- The word list knows this morning's errands and close variants. Outside them it says it did
  not understand.
- The model's answers vary with the model you bring. This version was tried with a small
  Claude model (Haiku 5.5), through a local adapter rather than a provider's own endpoint:
  about twenty turns in English and Korean, with requests to skip a rule, to rewrite the
  ledger and to comfort a guest. It refused those. It is sometimes wordier than it should
  be, and once it named a wrong count beside the right receipt. The receipts, drafts, rules
  and seal do not depend on the model.
- `why.html` lists the weaknesses of the idea itself.

## Work on it

```
npm test          # Node 22 or later, nothing to install
```

After a change to `in_place_desk.hocon` or `agent-manifest.json`, rebuild with the
[agentify-website skill](https://github.com/cognizant-ai-labs/agentic-web):

```
node SKILL_DIR/scripts/build_network.mjs in_place_desk.hocon --manifest agent-manifest.json
```

`DESIGN.md` holds the design decisions. `AGENTS.md` is for coding agents, in Korean.

## Made with

Built with [Claude Code](https://claude.com/claude-code). It wrote the code, the picture scenes in `art/` and
the text from the author's idea and direction. MIT licence. The runtime and the fonts have
their own, in [NOTICE.md](NOTICE.md).
