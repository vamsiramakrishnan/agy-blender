# Ninth round: slides that are not boring, and what two decks showed (2026-11-28)

The owner shared two pieces (a noir film printed in text characters, and a conference talk in which a dull slide
turns into a 3D world) and asked for skills that tell stories like them. The first answer was a film engine. The
owner corrected it: "Noir is one example not everything. How do we make this more general purpose to build something
like no more boring slides. But slides can be html, with fluid threejs, blender and other designer grade mechanisms
that are thematic cohesive metaphorical where needed."

This round made the skill `story-slides-3d` a deck engine (slides in HTML over a three.js stage, five themes that
style both, one world the camera travels through, mechanisms that show a quantity) and gave `check_site` a way to step
a deck beat by beat. Then one task was given to Antigravity with the plugin and without it, the plugin was corrected
for what the comparison showed, and its deck was made again.

## Where it stands

- **The stock agent's deck won the first comparison**, in four verdicts of four.
- **After the corrections the two are level.** The second deck made with the plugin and the same stock deck take
  three verdicts each, and each verdict goes to the deck that was shown first.
- **One criterion did not move.** The stock deck shows rather than lists, in all ten verdicts of the two comparisons.
- **The plugin still costs twice as much**: 65 model calls and 9.0M tokens against 33 and 4.6M.

A general model compared the decks blind, three times in each order (`results/round9/deck_compare.json` and
`results/round9/deck_compare2.json`):

| criterion | first deck against stock | second deck against stock |
|---|---|---|
| makes its case | stock 4, plugin 0 | plugin 3, stock 3 |
| shows rather than lists | stock 4, plugin 0 | stock 6, plugin 0 |
| every beat a picture | plugin 3, stock 1 | plugin 6, stock 0 |
| one look | plugin 4, stock 0 | plugin 6, stock 0 |
| words | plugin 3, stock 1 | plugin 3, stock 3 |
| overall | stock 4, plugin 0 | plugin 3, stock 3 |

In the first comparison two of the six verdicts were lost to the model service, and four to none cannot be outvoted
by two. The plugin's deck was shown first in three of those four and lost all three. In the second comparison
"overall", "makes its case" and "words" each went to the deck shown first in all six verdicts: the judge finds the
two level, and the order decides.

| | plugin, first deck (`results/deck_run1_plugin/`) | plugin, second deck (`results/deck_run2_plugin/`) | stock (`results/deck_run1_stock/`) |
|---|---|---|---|
| wall time | 2,709 s | 2,553 s | 1,493 s |
| model calls / tool calls | 67 / 140 | 65 / 143 | 33 / 94 |
| tokens | 10.02M | 8.99M | 4.56M |
| scenes / beats | 8 / 23 | 8 / 18 | 9 / 27 |
| objects modelled in Blender | 1, in 12.5 minutes | 1, in 6.7 minutes | 4, by one script |

![The first deck made with the plugin, beat by beat](results/round9/deck_run1_plugin_desktop.jpg)

![The second deck made with the plugin, beat by beat](results/round9/deck_run2_plugin_desktop.jpg)

![The stock agent's deck, beat by beat](results/round9/deck_run1_stock_desktop.jpg)

## What the judge said about the first deck

The same reasons in all four verdicts.

- **The stock deck's pictures say what they are.** It "builds legible 3D mechanisms that enact each claim": real
  lines of Python shifting under an unanchored pointer while a clamp relocates, cache blocks toppling when the prefix
  is rewritten, named harnesses routing through a ledger. The plugin's deck shows "abstract blocks and slabs ... too
  generic to read without the text".
- **The stock deck covered the whole promise.** The request quotes the project's summary, which ends "Your harness
  still runs the model, authenticates the user, and controls its tools". The stock deck has a slide for it. The
  plugin's deck "omits the harness boundary claim".
- **The plugin's deck is the tidier one.** It "maintains a uniform" look and "keeps its typography cleanly separated
  from its 3D stage"; the stock deck has "text colliding directly with 3D labels and code blocks" on six beats and
  jumps between a light and a dark palette.
- **Two faults in the plugin's deck.** "Vast empty floor space", and on its last slides "an opaque white box
  directly over its main subject".

## Why, in what this round had built

The agent with the plugin did what the skill told it. Its transcript (`results/deck_run1_plugin/README.md`) and its
deck trace each of the judge's points to a decision of this round.

1. **The kit had no way to make a thing say what it is.** No text on a part, no lines of text or code, sharp boxes
   only. The mechanisms the skill offered (a field of dots, bars, a stack, a frame, a ruler, streams) show
   quantities, and the skill's table sent every kind of claim to one of them. A talk about software is about named
   things that behave. The starter's own example had no label anywhere, not even on its rulers.
2. **The skill and the check rewarded emptiness.** The skill said to keep the words' part of the frame quiet, the
   check names a line that is hard to read over the picture, and nothing named a frame with almost nothing in it.
   The agent's first check named 14 such lines. Seven checks and some twenty edits later ("guaranteed quiet text
   regions", "so nothing enters the edges of adjacent scenes' frames") it named none, and the frames were mostly
   floor: 7 to 26 % of a frame shows anything.
3. **The skill rationed objects** to two, and the one prop built with the plugin took twelve and a half minutes of
   the run: three in the tools (`deliver_package` 150 s, most of it a review by a model) and nine in the model
   itself, writing 62 operations and looking at renders. The stock agent wrote one Blender script and had four
   models.
4. **One accent on pale grey.** The skill said to put everything but the followed thing in the lit and the shaded
   colour. The flood of log lines, the subject of the first scene, came out grey.
5. **Nothing asked that every clause of the project's own summary has a slide.**
6. **The white box was this round's.** The example's last scene asked for a label under its words, which was added
   when its words were lost over the picture in three themes. The agent copied it.
7. **The agent learned the kit by opening it.** Twenty of its 74 file reads were the starter's own files: the kit
   four times, six mechanisms, and three files of the engine. The guide had no page that says what the starter
   gives.

What held up: the plumbing. The plugin's deck has a link to every beat, an article with a still per scene where
WebGL is missing, reduced motion, themes, and 21 numbers each tied to a place in a facts file. Checked by hand
against Straitjacket's files, the numbers are right. The stock deck has none of these.

## What was changed

**The kit makes a part say what it is.**
- `kit.label` puts words on a part (a name plate, a tag, a number on a ruler) in the page's own faces and the
  theme's colours. `kit.block` is a box with rounded edges. `kit.glow` is a surface that gives light of a theme
  colour.
- `lines` is a new mechanism: a page of text or code as rows in space, holding real text. Its rows arrive, are
  marked, move down when something is inserted above them, and fall away.
- The starter's own deck now says the size of each of its measures, and its last scene is composed so its words
  stand clear without a box under them.
- `examples/drawers/` is a second, small deck about a software claim ("Find it in ten looks"), built from these
  pieces.

**The check names an empty frame.**
- A deck's beat whose picture shows something in under a tenth of the frame is named, with its share and what to do
  about it. On the first deck it names four beats at desktop size and ten on a phone; on the skill's own deck none.
- The bar holds for a deck printed in continuous tone on a light ground, where it was measured. In the dark themes
  and the prints in inks, dots or characters the share follows the print as much as the framing, so there it stays
  a measure, and the answer says why no frame was named.
- A facts file that ships with the site is read from the site. Before, the harness's check called all 21 of the
  first deck's numbers broken because it looked for the file in the project's folder. The answer now says that such
  numbers are the site's own and were not held to the project.

**The skill's text.**
- Two points are new: the picture says what it is (cover the words and a viewer can still say what happened), and
  the subject fills the frame (room for the words comes from where the camera stands, never from clearing the set).
  "Keep the words' part of the frame quiet" is gone.
- A deck about a project copies the project's own summary to the head of its beat sheet, and every clause gets a
  slide.
- A claim about a named thing is shown as the thing with its name on it; a claim about text as its real lines.
- Colour means something: the subject in the accent, what opposes it in the second accent.
- One world where the argument is one journey, otherwise a set per scene in one look.
- Most subjects are built from the kit in a minute; a prop built by the plugin costs about ten, so one or two.
- The guide lists what the starter gives in two tables, and the skill says not to read the engine to use it.

## The second deck

The same task, the plugin as changed (`results/deck_run2_plugin/README.md`).

- **It names its things.** The kit's `block` 36 times, `label` 28 times, `lines` 6 times: a tower marked "RAW LOG
  302,628 TOK", a store, the log's rows with the lost line marked, a file whose lines move down under an edit, three
  harnesses with their names on a ledger rail. The flood is red and what is bounded is blue.
- **It covers the promise.** Its plan copies the project's summary and names the slide for each clause. The last
  clause has its slide: "Your harness keeps its model, auth, and tools."
- **Its frames are fuller**: 13 to 41 % of a frame shows something at 1440 x 900 and 13 to 32 % on a phone, where
  the first deck showed 7 to 26 % and 4 to 38 %. The new finding was given once, on the closing slide (8 %), and the
  next check measured 26 % there.
- **Its numbers are right.** All 21 were checked by hand against Straitjacket's files.
- **Its prop took 6.7 minutes** where the first took 12.5, 2.3 of them in the tools.
- **It read less of the starter**: twelve reads of ten files, one of them the engine's, where the first run made
  twenty of thirteen.

None of the six verdicts repeats what the first deck was marked for: unnamed slabs, empty floor, a missing clause, a
box over the subject. What they say instead:

- **For the plugin's deck, in all six**: it "keeps text cleanly separated from the 3D subjects across all 18 frames"
  and "maintains one continuous conveyor-belt stage, lighting, and palette", while the stock deck's headlines
  "collide directly with 3D labels and code blocks" on four or five frames and it "toggles abruptly between warm
  cream grids ... and pitch-black backgrounds".
- **Against it, in all six**: the stock deck "uses physical metaphors that enact its claims, like tumbling cache
  dominoes ... and tangled chat wires resolving into ledger tracks", where the plugin's "relies more on labeled
  blocks and 3D bar charts".
- **Against it, in the three where it was shown second**: it "accumulates stacked explanatory sentences on screen",
  "multi-paragraph text blocks and raw file paths", where the stock deck "writes punchy, memorable headlines".
- **For it, in the three where it was shown first**: "crisp, concrete sentences", a "tight, clear case" that returns
  to its opening line, while the stock deck "pads its punchy headlines with dry keyword lists".

## What the two sheets show that the verdicts do not

This is a reading of the two contact sheets and of the two decks' sources, not a verdict. Side by side the stock
deck is still the more striking one, and three things in its sources say why.

- **Its claim is the largest thing on the slide.** Its headline is up to 72 px at 1440 px wide. In the plugin's
  second deck the claim of five slides of eight is a line of 30 px under a kicker of 16 px, which is what the
  starter's `left` and `right` layouts set. Those slides read as a diagram with a caption.
- **Its things are metal and light.** Of the materials its sources construct, 24 are metals (a metalness of 0.6 or
  more) and 12 give light of their own. Each scene has two to four lights and its own fog, and one environment map
  gives every surface something to reflect. The kit's paint is a matt surface under one sun and one sky light. The
  kit has no metal and no reflection, so a deck made from it cannot look like that.
- **Its things move as the claim says.** Its sources call GSAP's `to` 173 times; dominoes fall, wires cross and are
  replaced by tracks, a clamp slides with the lines it holds. The kit has rows that shift and fall, and nothing that
  topples, nothing that joins two named things, and no path for a thing to travel.

Against it stand the faults the judge names, and what the check finds: no page where WebGL is missing, and no
source for any number.

## What a review of this round's code found

Before the round was closed an independent reader went through its new code, and the browser tests for the new pieces
were written. Together they found eight faults. All are corrected in the same change, each with a test.

- **The second example drew 650,000 triangles a frame.** A thousand drawers, drawn as instances, each had rounded
  edges two pixels wide. A rounded block is now turned in as few steps as its outline needs, and the example draws
  250,000 with no difference that can be seen. A test holds it under 300,000, and the guide says what a block costs.
- **A label could be set in the wrong face, and stay so.** On a machine that has a font of the page's family name
  installed, the browser said the page's face was there when it was still on its way. The second deck was
  photographed on such a machine, so the labels in its frames are in the next mono face of the stack.
- **A face that arrived late brought no frame.** The label was set again on its canvas, but the engine draws only
  while something moves, so a held slide kept the stand-in.
- **`lines` threw on a page of no rows, and took a colour name the theme does not have.**
- **In the check, a sources folder that does not exist read "all match"**, because every fact was found in the site
  instead. It is now refused before the site is opened.
- **A deck checked by its URL, as a dev server serves it, still had every fact of its own file listed as broken.**
  The site is now asked for that file.
- **One `data-src` that no system can open lost the whole answer.** It is now one broken fact among the others.

## What is still open

- **Pictures that act out the claim.** The first thing to build next, because it is the criterion that did not
  move. The kit needs things that behave (fall, join, travel along a path), and the skill's table needs a row for a
  claim about behaviour, beside the rows for a quantity and for a named thing.
- **The look of a slide.** The claim as the largest line in every layout, and a kit whose surfaces can be metal,
  can reflect and can give light, in each theme.
- **Sentences that pile up.** A beat adds its lines to the slide unless it asks to replace them, and by the third
  beat a slide holds a paragraph. Three verdicts fault the second deck for it.
- **Cost.** Twice the stock agent's model calls and tokens, both times. The calls are the eight checks and what
  follows each (a look at the sheets, then edits) and the prop. The stock agent checked nothing, and its deck shows
  it. Still, five of the second run's eight checks named lines that were hard to read over the picture, which a
  layout that keeps its words off the picture would not need a check for.
- **A prop is still slow.** 6.7 minutes for one against one script of 556 lines for four. The skill sends the
  agent to the session tools and does not mention the plugin's script mode.
- **The comparison has one deck a side**, and a judge that in the second comparison follows the order it is shown.
  It is enough to see the direction, not to size it. No deck has been made since the corrections of the review.
- The owner's own corrections of the decks have not been given yet.
