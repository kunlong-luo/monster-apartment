'use client';
import {useSyncExternalStore} from 'react';
import {equipEquipment,forgeEquipment,newCharacterCollection,validCharacterCollection} from '../../core/character-collection';
import type {CollectionState,GearId} from '../../core/character-collection';
import type {CharacterId} from '../../core/character-life';
import {SUMMON_COLLECTION_KEY,SUMMON_COLLECTION_EVENT,readSettledSummonKey,subscribeSummonStorage,withSummonSave,summonPairStatus} from './summon-transaction';

import {decodeDomainSave,writeDomainSaveLocked} from '../../../engine/src/workshop-save-transaction';

export const COLLECTION_KEY=SUMMON_COLLECTION_KEY;
const UNAVAILABLE='__collection-no-storage__';
export type CollectionStatus='ok'|'corrupt'|'unavailable';
export function decodeCollection(raw:string|null):{status:CollectionStatus;collection:CollectionState}{
  if(raw===UNAVAILABLE)return {status:'unavailable',collection:newCharacterCollection()};
  const decoded=decodeDomainSave(raw,1,validCharacterCollection);
  return decoded.status==='valid'?{status:'ok',collection:decoded.value}:
    {status:decoded.status==='confirmed-missing'?'ok':decoded.status==='unavailable'?'unavailable':'corrupt',collection:newCharacterCollection()};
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
export type CollectionResult={status:'applied'|'duplicate'|'corrupt'|'unavailable'|'pending'};
/** Cards are awarded only by the journaled gacha settlement. Forge/equip
 * read the latest collection after acquiring that same shared lock. */
export function commitCollection(action:CollectionAction):Promise<CollectionResult>{
  return withSummonSave<CollectionResult>(()=>{
    const raw=snapshot();
    const current=decodeCollection(raw);
    if(current.status!=='ok')return {status:current.status};
    if(summonPairStatus()!=='ok')return {status:'unavailable'};
    const s=current.collection;
    const next=action.type==='forge'?forgeEquipment(s,action.id):equipEquipment(s,action.character,action.id);
    if(next===s)return {status:'duplicate'};
    const write=writeDomainSaveLocked(window.localStorage,COLLECTION_KEY,raw,next,validCharacterCollection);
    if(write!=='applied')return {status:write==='unchanged'?'duplicate':write==='corrupt'?'corrupt':write==='pending'?'pending':'unavailable'};
    try{window.dispatchEvent(new Event(SUMMON_COLLECTION_EVENT));}
    catch{/* The committed save is authoritative. */}
    return {status:'applied'};
  },{status:'unavailable'},{status:'pending'});
}
