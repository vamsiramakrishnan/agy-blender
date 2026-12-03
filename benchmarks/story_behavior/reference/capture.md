# Capturing a finished beat

Give each scene an HTML section with a data-scene id and a data-beat element for each beat. Expose window.__story with ready (a Promise), mode ('webgl' or 'no-webgl'), title, treatment and scenes (ordered objects with id, title and beats, an integer count). Beat indices in the hook start at zero. Hashes use #scene-1 for the first beat.

go(id, beat) settles and holds a beat, play(id, beat) plays it, and at(id, beat, progress, time) holds a fractional pose. Resolve each after drawing. advance(), back() and setAuto(boolean) control playback. info() returns the current scene id, beat index, layout, form ('deck'), theme, cut and playing state. Keep the HTML readable without WebGL. This is the same photography interface for both entries.
