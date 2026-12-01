// story.js: the deck. Two scenes in one world (src/worlds/room.js), in the order of the HTML's sections: the engine
// travels between them and never cuts. Its look is the theme's (data-story-theme on <html>): the deck is painted with
// the kit's theme colours only, so it can be shown in any of the five.
import * as room from './worlds/room.js';
import cabinet from './scenes/cabinet.js';
import halving from './scenes/halving.js';

export const film = {
  title: 'Find it in ten looks',
  form: 'deck',
  worlds: { room },
  scenes: [cabinet, halving],
};
