# Design

A model of a front desk, built by hand, with one morning going by in it. The visitor should
feel a room with a job in it, not an app with a chat.

**The room is the front page.** One wide picture, one short title on the bare part of the wall,
and one strong button on the paper below it. Everything a visitor reads or writes on is quiet:
plain paper, dark ink, no decoration behind words. Every thing in the picture has an empty place
under it, and its name plate goes there, never over the thing. Only the tool the next errand
needs and the new colleague have a white plate; the others are pale. Longer text is never set on
bare wood, only on paper. One wood runs from the picture to
the end of the page.

**Places never move.** The five tools, the pad and the door keep their position. An opened
tool lies on the desk to the left, where the errands were, and "Put it back" returns it. The
answer stays on the right, so an answer and its source are side by side. On a phone the tool
comes up as a sheet, and the claim being checked stays at its top.

**An opened tool is the thing itself, brought close.** The ledger is a screen in its cream
case. The binder is red cloth, rings and tabs. The schedule hangs from a wooden strip. The board
is cork with pinned slips and a photograph. The notebook is green cloth and a ruled page. No
tool is a white panel with a table in it. A tool that goes on below says so ("More below")
in a strip of its own, not over its words.

**The picture never says something else than the tool.** The screen, the week and the top slip in
the picture are written over with what the tools say now (`js/live.js`). The notebook's curved
pages cannot be, so they go out of focus once a line has changed. On the last page the papers
seen through the door keep their titles and have plain lines for words.

**The light tells how far the morning has got.** Three pictures of the same room lie on top of
each other: before sunrise with the lamp on, sunrise, morning. Finishing an errand or opening a
tool brings the next one up. Before sunrise is blue but clear, never gloomy: the sky is already
warm at the ridge and the lamp reaches the wall. The guest's porch is always in full morning. No words depend on it,
and titles keep 4.5:1 in all three.

**One colour has one meaning.** Vermilion is the seal's. No other control uses it (a struck
slip in the binder is red pen on paper, not a control). Pine green is for actions, and only
the step to take now is filled: the first errand, then the next step of the newest answer. Other
steps are pale or links, and an offer that repeats "Show me" is not drawn. The blue pencil circle and the focus ring mean "here". Lamp yellow means
"about this": the claim being checked, a tag, a lifted tool. Values are roles at the top of
`styles.css`, and so are the five text sizes.

**Two hands.** Things people wrote are in the pen face. Everything the page says is in the
sans. So a draft, a rule and a note look written, and an instruction does not. The pen face is
never used for small print or for figures.

**The seal stands on its button.** It lifts under the pointer and comes down when pressed, and
its print stays on the paper.

**The walk is visible.** A dashed pencil line goes from the pad to each tool in the order it
was opened, with numbers. It is drawn by real opens, not by an animation script. It runs once.
With reduced motion there is no movement, and the order is also written under the answer.

**The guest does not press.** No timer, no badge, no sighing. She is seen from behind, looking
at the hills. The door is always open.

**The neighbour is another house.** The Slow Walkers' club room has blue walls, pale ash and
one bulb in the evening. The same hand made it, and the seal and the type are the same.

**The end is one slip.** Outside, the same doorway is seen from the porch, with the desk and its
lamp still in it. Below lies a slip in two columns with what this visitor asked, changed and sealed, taken from
the desk's own log. It says so when there was nothing.

**Reading.** Body text is 17px, text contrast at least 4.5:1, targets at least 44px high.
Meaning never rests on colour alone: struck words are struck, a draft says "Draft", a seal has
its words beside it.

**Pictures** are rendered from the scenes in `art/` and never painted over. The things in the
room are real buttons: `art/room.py` writes their outlines to `js/room-map.js`, so the glow and
the click fit the object. A new object uses the materials in `art/kit.py`, rounded edges and
the same light. Wide and tall screens get their own camera, not a crop. Papers in a picture carry the site's
real data in the visitor's language, so scenes with papers are rendered once per language and only
that one is fetched (`js/lang.js`). Small marks that must
follow the language or the visitor (the seal's print, a tick) are SVG in the code.

**Words** are plain and short. The colleague says what a source says, not that it is true. No
number appears that was not counted from what the visitor did.
