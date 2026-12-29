import {isCharacter} from './characters.js';

export const NAME_LIMIT=20;
export const blankProfile=Object.freeze({name:'',character:''});
export const cleanName=text=>text.normalize('NFC').replace(/^ +| +$/g,'').replace(/ +/g,' ');

// Keep the same nickname rules in the public world and in friend rooms.
// IDs come from the server. A name is a display label only.
export function validName(name){
  return typeof name==='string'&&(name===''||
    name.length<=NAME_LIMIT*2&&Array.from(name).length<=NAME_LIMIT&&
    /^[\p{L}\p{N}][\p{L}\p{N}\p{M} ._’'-]*$/u.test(name)&&
    !/\p{Default_Ignorable_Code_Point}|  | $/u.test(name))
}
export function validProfile(p){
  return !!p&&typeof p==='object'&&!Array.isArray(p)&&
    Object.keys(p).length===2&&validName(p.name)&&(p.character===''||isCharacter(p.character))
}
export function playerProfile(settings){
  return {name:validName(settings.nickname)?settings.nickname:'',
    character:isCharacter(settings.character)?settings.character:''}
}
