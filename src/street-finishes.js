/** What street photographs show of ordinary downtown buildings: the general
 * type, the wall and its color, and the roof and porch of a house. A row only
 * corrects a random choice in street-specs.js. It is not a model of its own.
 * Sources and limits are in tests/street-references.md. */
import {random} from './geo.js';
import {shade} from './mesh.js';

const brick={white:0xe2ddd0,cream:0xd9c8a6,yellow:0xcdb06c,beige:0xc8ab80,tan:0xb79a75,lightgray:0xb5b1a8,
  gray:0x8c8880,darkgray:0x55524e,black:0x33302f,orange:0xb0623f,red:0x9c4f38,darkred:0x7c3f33,brown:0x775745,darkbrown:0x4f3b31};
const boards={white:0xe8e5dc,cream:0xe2d9bd,yellow:0xd9c48d,beige:0xcfc6b2,tan:0xc2a984,lightgray:0xc4c6c3,
  gray:0x9a9d9c,darkgray:0x5f6366,black:0x35373a,lightblue:0xb4c4cf,blue:0x6f8190,navy:0x3c4a60,sage:0xa9b39a,
  green:0x5f7a62,olive:0x85835f,brown:0x7d6350,darkbrown:0x54433a,orange:0xb87345,red:0x8f4b3e,darkred:0x6d352e,
  pink:0xd0a79b,purple:0x77677f};
/** A color word as a tint for that wall. Neighbors in one color differ a little. */
export const paint=(id,wall,color)=>shade((wall==='brick'?brick:boards)[color]??boards[color]??boards.beige,.96+.08*random(id^0x2c1d)());

export const finishes=new Map([
]);
