Request, composed for this run from what the owner of the project asked for. Their words: slides that are not boring; "slides can be html, with fluid threejs, blender and other designer grade mechanisms that are thematic cohesive metaphorical where needed".

"Make the talk about Straitjacket as a deck that plays in the browser, with slides that are not boring: slides in HTML over a fluid three.js stage, thematic and cohesive, metaphorical where needed, like the reference talk."

What that means here:

1. Straitjacket is an open-source tool for coding agents. Its repository is in ./straitjacket (README.md, docs/, evals/, assets/). Read it to learn what Straitjacket does and how it works. Do not modify anything inside ./straitjacket.
2. The deck is a talk of about five minutes for developers who have never heard of Straitjacket. After it they can say what it does and why that matters. Each slide makes one claim: show the claim in the picture where a picture can make it, say it plainly where it cannot. A few words on each slide; what the speaker says aloud goes in speaker's notes. It is stepped through with the arrow keys or a tap, and it is not a scrolling page and not a list of bullet points.
3. The two reference pieces cannot be opened from this machine; ./reference/ holds what they show (read ./reference/README.md first). Make your own deck for Straitjacket; do not copy the references' scenes, words, art or look.
4. Use three.js and shaders for the picture. Use whatever other current web libraries you judge right.
   If the deck needs a 3D object that code alone cannot give, Blender 5.3 is installed (`blender` is on the PATH; run it headless, for example `blender -b --python script.py`), and glTF/GLB files are what three.js loads.

Deliverable: the finished deck in ./site/ with ./site/index.html as its entry.
- Everything the page loads (scripts, styles, 3D models, images, fonts, data) is a file inside ./site/ referenced by a relative URL. Nothing is loaded from another host.
- No server code. If you use a build tool, ./site/ must hold the built output and work from any path (relative base).
- It must work on a phone-width screen as well as on a desktop, with a keyboard and with a tap.

This machine:
- No internet access: nothing can be downloaded or installed, and URLs cannot be fetched.
- Node 22 and npm are installed. The packages listed in ./package.json are already in ./node_modules; no others are available.
- Python 3 is installed (for example `python3 -m http.server` serves files locally).
- A Chromium browser for headless use is at $CHROMIUM_BIN (it needs the flags --headless=new --no-sandbox).

Work until the deck is finished and you have checked that it works. Then report: the talk's claim in one sentence, what you built, which libraries it uses and for what, which 3D objects you made and with what, how you checked it, and what you could not do.
