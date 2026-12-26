# Design

A front desk in morning light: misty celadon wall, pine desk, white paper, dark ink. The
visitor should feel a room with a job in it, not an app with a chat.

**Places never move.** The five tools, the pad and the door keep their position. An opened
tool lies on the desk to the left, where the errands were, and "Put it back" returns it. The
answer stays on the right, so an answer and its source are side by side. On a phone the tool
comes up as a sheet, and the claim being checked stays at its top.

**One colour has one meaning.** Vermilion is the seal's. No other control uses it (a struck
slip in the binder is red pen on paper, not a control). Pine green is for actions, one filled
button per area. The blue pencil circle and the focus ring mean "here". Lamp yellow means
"about this": the claim being checked, a tag, the role a matter belongs to. Values are roles
at the top of `styles.css`.

**Two hands.** Things people wrote are in the pen face. Everything the page says is in the
sans. So a draft, a rule and a note look written, and an instruction does not. The pen face is
never used for small print or for figures.

**The walk is visible.** A dashed pencil line goes from the pad to each tool in the order it
was opened, with numbers. It is drawn by real opens, not by an animation script. It runs once.
With reduced motion there is no movement, and the order is also written under the answer.

**The guest does not press.** No timer, no badge, no sighing. The door is always open.

**Reading.** Body text is 18px (17px on a phone), text contrast at least 4.5:1, targets at
least 44px high. Meaning never rests on colour alone: struck words are struck, a draft says
"Draft", a seal has its words beside it.

**Drawings** are SVG in `js/art.js`: flat shapes, one light from the upper right, no outlines
except pencil. A new one uses the same palette.

**Words** are plain and short. The colleague says what a source says, not that it is true. No
number appears that was not counted from what the visitor did.
