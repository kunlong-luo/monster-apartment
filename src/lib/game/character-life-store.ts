'use client';
import {useSyncExternalStore} from 'react';
import {decideWorker,decideYuesha,inspectCharacterRoom,newCharacterLife,recordWorkerStoryChapter,validCharacterLife,visitCharacter} from '../../core/character-life';
import type {CharacterId,CharacterLifeState,RoomObjectId,WorkerCharacterId,WorkerChoice,YueshaChoice} from '../../core/character-life';
import {SAVE_KEY,parseSavedWorld} from '../moonwork/world-store';
import {withWorkshopSaveLock,subscribeSaveNotifications,decodeDomainSave,writeDomainSaveLocked} from '../../../engine/src/workshop-save-transaction';
export const CHARACTER_LIFE_KEY='monster-apartment:character-life:v1';
export const CHARACTER_LIFE_EVENT='monster-apartment:character-life-change';
const UNAVAILABLE='__character-life-unavailable__';
type ReadResult={status:'ok'|'corrupt'|'unavailable';progress:CharacterLifeState};
export function decodeCharacterLife(raw:string|null):ReadResult{
  if(raw===UNAVAILABLE)return {status:'unavailable',progress:newCharacterLife()};
  const decoded=decodeDomainSave(raw,1,validCharacterLife);
  return decoded.status==='valid'?{status:'ok',progress:decoded.value}:
    {status:decoded.status==='confirmed-missing'?'ok':decoded.status==='unavailable'?'unavailable':'corrupt',progress:newCharacterLife()};
}
export function readLifeSnapshot():string|null{
  if(typeof window==='undefined')return null;
  try{return window.localStorage.getItem(CHARACTER_LIFE_KEY);}
  catch{return UNAVAILABLE;}
}
function subscribe(onChange:()=>void):()=>void{
  return subscribeSaveNotifications([CHARACTER_LIFE_KEY],[CHARACTER_LIFE_EVENT],onChange);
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
export type LifeActionStatus='applied'|'duplicate'|'corrupt'|'unavailable'|'pending';
/** The lore record remains separate, but every mutation uses the existing
 * world lock so chapter eligibility and the latest lore are read together.
 * Never use a render snapshot or a missing-lock fallback for player writes. */
export async function commitCharacterLife(action:Action):Promise<LifeActionStatus>{
  if(typeof window==='undefined')return 'unavailable';
  const result=await withWorkshopSaveLock<LifeActionStatus>(navigator.locks,()=>{
    const raw=readLifeSnapshot();
    const snapshot=decodeCharacterLife(raw);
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
    const write=writeDomainSaveLocked(window.localStorage,CHARACTER_LIFE_KEY,raw,next,validCharacterLife);
    if(write!=='applied')return write==='unchanged'?'duplicate':write==='corrupt'?'corrupt':write==='pending'?'pending':'unavailable';
    try{window.dispatchEvent(new Event(CHARACTER_LIFE_EVENT));}
    catch{/* A notification failure cannot undo a successful save. */}
    return 'applied';
  });
  return result.status==='ok'?result.value:'unavailable';
}
