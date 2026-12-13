'use client';

/** Settings are not player transactions. The welcome screen only inspects
 * original save presence; never expose a business-key writer here.
 * All business writes use the shared workshop lock and domain adapters. */
function readRaw(key:string):string|null{
  if(typeof window==='undefined')return null;
  try{return window.localStorage.getItem(key);}
  catch{return null;}
}

function readOnly(key:string){
  return Object.freeze({readRaw:()=>readRaw(key)});
}
type PreferenceKey='monster-apartment:gothic-motion-reduced'|'monster-apartment:welcome-entered:v1';
function preference(key:PreferenceKey){
  return Object.freeze({
    readRaw:()=>readRaw(key),
    writeRaw(value:string):boolean{
      if(typeof window==='undefined')return false;
      try{window.localStorage.setItem(key,value);return true;}
      catch{return false;}
    },
  });
}

export const gothicMotionStorage=preference('monster-apartment:gothic-motion-reduced');
export const welcomeEnteredStorage=preference('monster-apartment:welcome-entered:v1');
export const characterLifeStorage=readOnly('monster-apartment:character-life:v1');
export const gachaStateStorage=readOnly('monster-apartment:gacha-v2');
export const collectionStorage=readOnly('monster-apartment:character-collection:v1');
export const workshopStorage=readOnly('monster-apartment:workshop-v2-lab');
