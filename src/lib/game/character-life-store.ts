'use client';
import {useSyncExternalStore} from 'react';
import {decideWorker,decideYuesha,inspectCharacterRoom,newCharacterLife,recordWorkerStoryChapter,validCharacterLife,visitCharacter} from '../../core/character-life';
import type {CharacterId,CharacterLifeState,RoomObjectId,WorkerCharacterId,WorkerChoice,YueshaChoice} from '../../core/character-life';
import {characterLifeStorage} from './storage-service';
import {SAVE_KEY,parseSavedWorld} from '../moonwork/world-store';
import {withWorkshopSaveLock} from '../../../engine/src/workshop-save-transaction';
export const CHARACTER_LIFE_KEY='monster-apartment:character-life:v1';
export const CHARACTER_LIFE_EVENT='monster-apartment:character-life-change';
const UNAVAILABLE='__character-life-unavailable__';
type ReadResult={status:'ok'|'corrupt'|'unavailable';progress:CharacterLifeState};
export function decodeCharacterLife(raw:string|null):ReadResult{
  if(raw===UNAVAILABLE)return {status:'unavailable',progress:newCharacterLife()};
  if(raw===null)return {status:'ok',progress:newCharacterLife()};
  try{
    const value:unknown=JSON.parse(raw);
    return validCharacterLife(value)?{status:'ok',progress:value}:
      {status:'corrupt',progress:newCharacterLife()};
  }catch{return {status:'corrupt',progress:newCharacterLife()};}
}
export function readLifeSnapshot():string|null{
  if(typeof window==='undefined')return null;
  try{return window.localStorage.getItem(CHARACTER_LIFE_KEY);}
  catch{return UNAVAILABLE;}
}
function subscribe(onChange:()=>void):()=>void{
  const onStorage=(e:StorageEvent)=>{if(e.key===CHARACTER_LIFE_KEY||e.key===null)onChange();};
  window.addEventListener('storage',onStorage);
  window.addEventListener(CHARACTER_LIFE_EVENT,onChange);
  return ()=>{window.removeEventListener('storage',onStorage);window.removeEventListener(CHARACTER_LIFE_EVENT,onChange);};
}
export function useCharacterLife():ReadResult{
  const raw=useSyncExternalStore(subscribe,readLifeSnapshot,()=>null);
  return decodeCharacterLife(raw);
}
type Action=
  |{type:'visit';id:CharacterId}
  |{type:'yuesha-choice';choice:YueshaChoice}
  |{type:'worker-choice';id:WorkerCharacterId;choice:WorkerChoice}
  |{type:'inspect';id:CharacterId;item:RoomObjectId}
  |{type:'worker-chapter';id:WorkerCharacterId;chapter:1|2};
export type LifeActionStatus='applied'|'duplicate'|'corrupt'|'unavailable';
/** The lore record remains separate, but every mutation uses the existing
 * world lock so chapter eligibility and the latest lore are read together.
 * Never use a render snapshot or a missing-lock fallback for player writes. */
export async function commitCharacterLife(action:Action):Promise<LifeActionStatus>{
  if(typeof window==='undefined')return 'unavailable';
  const result=await withWorkshopSaveLock<LifeActionStatus>(navigator.locks,()=>{
    const snapshot=decodeCharacterLife(readLifeSnapshot());
    if(snapshot.status!=='ok')return snapshot.status;
    const previous=snapshot.progress;
    let next;
    if(action.type==='worker-chapter'){
      const workshop=parseSavedWorld(window.localStorage.getItem(SAVE_KEY));
      if(!workshop)return 'unavailable';
      next=recordWorkerStoryChapter(previous,action.id,workshop.completed,action.chapter);
    }else{
      next=action.type==='visit'?visitCharacter(previous,action.id):
        action.type==='yuesha-choice'?decideYuesha(previous,action.choice):
        action.type==='worker-choice'?decideWorker(previous,action.id,action.choice):
        inspectCharacterRoom(previous,action.id,action.item);
    }
    if(next===previous)return 'duplicate';
    if(!characterLifeStorage.writeRaw(JSON.stringify(next)))return 'unavailable';
    try{window.dispatchEvent(new Event(CHARACTER_LIFE_EVENT));}
    catch{/* A notification failure cannot undo a successful save. */}
    return 'applied';
  });
  return result.status==='ok'?result.value:'unavailable';
}
