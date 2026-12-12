'use client';

import {useMemo,useSyncExternalStore} from 'react';
import {GACHA_STATE_KEY,INITIAL_GACHA_STATE,validGachaState,selectGachaPool,executeSummon} from './gacha-engine';
import type {GachaState} from './gacha-engine';
import {readSettledSummonKey,subscribeSummonStorage} from '../game/summon-transaction';

export type GachaReadStatus='ok'|'corrupt'|'unavailable';
/** null is a confirmed new save; undefined is not a readable balance. */
export function decodeGachaSnapshot(raw:string|null|undefined):{state:GachaState;saveStatus:GachaReadStatus}{
  if(raw===undefined)return {state:INITIAL_GACHA_STATE,saveStatus:'unavailable'};
  if(raw===null)return {state:INITIAL_GACHA_STATE,saveStatus:'ok'};
  try{
    const parsed:unknown=JSON.parse(raw);
    if(validGachaState(parsed))return {state:parsed,saveStatus:'ok'};
  }catch{/* Invalid bytes are preserved; the fallback is not a balance. */}
  return {state:INITIAL_GACHA_STATE,saveStatus:'corrupt'};
}
function getSnapshot():string|null|undefined{
  if(typeof window==='undefined')return undefined;
  try{return readSettledSummonKey(GACHA_STATE_KEY);}
  catch{return undefined;}
}
export function useGacha(){
  const raw=useSyncExternalStore(subscribeSummonStorage,getSnapshot,()=>undefined);
  const {state,saveStatus}=useMemo(()=>decodeGachaSnapshot(raw),[raw]);
  return {
    state,saveStatus,activePoolId:state.activePoolId,
    setActivePoolId:(id:string)=>{void selectGachaPool(id);},
    summon:(count:1|10)=>executeSummon(count,state.activePoolId),
  };
}
