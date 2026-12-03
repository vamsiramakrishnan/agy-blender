# What gets rebuilt?

A program has a parser, a formatter and a command-line executable. The executable depends on the parser. The formatter is independent. A change to the parser should rebuild the parser and the executable while the formatter's previous build remains usable. Show why that boundary matters to someone waiting for the build.

Build a six-beat HTML and three.js deck for a reader new to the subject. Put the finished static site in ./site/index.html. All assets must load locally from a relative base. Support arrow keys and touch, desktop and phone, and reduced motion. The six settled pictures should tell the story in order. You decide how to stage them. Follow the shared capture interface in ./reference/capture.md.
