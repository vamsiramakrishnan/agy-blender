import * as desk from './worlds/desk.js';
import flood from './scenes/flood.js';
import trap from './scenes/trap.js';
import separate from './scenes/separate.js';
import retrieve from './scenes/retrieve.js';
import anchors from './scenes/anchors.js';
import handoff from './scenes/handoff.js';
import measure from './scenes/measure.js';
import start from './scenes/start.js';

export const film = {
  title: 'Straitjacket',
  form: 'deck',
  worlds: { desk },
  scenes: [flood, trap, separate, retrieve, anchors, handoff, measure, start],
};
