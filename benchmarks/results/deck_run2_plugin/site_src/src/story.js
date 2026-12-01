// story.js: Straitjacket — Keep the evidence. Pass the address.
// Eight scenes across one continuous Evidence Bench world; the camera travels between stations.
import * as bench from './worlds/bench.js';
import intro from './scenes/intro.js';
import flood from './scenes/flood.js';
import needle from './scenes/needle.js';
import find from './scenes/find.js';
import anchor from './scenes/anchor.js';
import handoff from './scenes/handoff.js';
import honest from './scenes/honest.js';
import close from './scenes/close.js';

export const film = {
  title: 'Straitjacket — Keep the evidence. Pass the address.',
  form: 'deck',
  worlds: { bench },
  scenes: [intro, flood, needle, find, anchor, handoff, honest, close],
};
