'use client';
import {useSyncExternalStore} from 'react';
import {equipEquipment,forgeEquipment,newCharacterCollection,validCharacterCollection} from '../../core/character-collection';
import type {CollectionState,GearId} from '../../core/character-collection';
import type {CharacterId} from '../../core/character-life';
import {SUMMON_COLLECTION_KEY,SUMMON_COLLECTION_EVENT,readSettledSummonKey,subscribeSummonStorage,withSummonSave,summonPairStatus} from './summon-transaction';

export const COLLECTION_KEY=SUMMON_COLLECTION_KEY;
const UNAVAILABLE='__collection-no-storage__';
export type CollectionStatus='ok'|'corrupt'|'unavailable';
export function decodeCollection(raw:string|null):{status:CollectionStatus;collection:CollectionState}{
  if(raw===UNAVAILABLE)return {status:'unavailable',collection:newCharacterCollection()};
  if(raw===null)return {status:'ok',collection:newCharacterCollection()};
  try{
    const val:unknown=JSON.parse(raw);
    return validCharacterCollection(val)?{status:'ok',collection:val}:
      {status:'corrupt',collection:newCharacterCollection()};
  }catch{return {status:'corrupt',collection:newCharacterCollection()};}
}
function snapshot():string|null{
  if(typeof window==='undefined')return null;
  try{return readSettledSummonKey(COLLECTION_KEY);}
  catch{return UNAVAILABLE;}
}
export function useCharacterCollection(){
  return decodeCollection(useSyncExternalStore(subscribeSummonStorage,snapshot,()=>null));
}
export type CollectionAction=
  |{type:'forge';id:GearId}
  |{type:'equip';character:CharacterId;id:GearId};
export type CollectionResult={status:'applied'|'duplicate'|'corrupt'|'unavailable'};
/** Cards are awarded only by the journaled gacha settlement. Forge/equip
 * read the latest collection after acquiring that same shared lock. */
export function commitCollection(action:CollectionAction):Promise<CollectionResult>{
  return withSummonSave<CollectionResult>(()=>{
    const current=decodeCollection(snapshot());
    if(current.status!=='ok')return {status:current.status};
    if(summonPairStatus()!=='ok')return {status:'unavailable'};
    const s=current.collection;
    const next=action.type==='forge'?forgeEquipment(s,action.id):equipEquipment(s,action.character,action.id);
    if(next===s)return {status:'duplicate'};
    if(!validCharacterCollection(next))return {status:'unavailable'};
    try{window.localStorage.setItem(COLLECTION_KEY,JSON.stringify(next));}
    catch{return {status:'unavailable'};}
    try{window.dispatchEvent(new Event(SUMMON_COLLECTION_EVENT));}
    catch{/* The committed save is authoritative. */}
    return {status:'applied'};
  },{status:'unavailable'});
}
