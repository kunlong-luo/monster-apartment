'use client';

import {useMemo,useSyncExternalStore} from 'react';
import {GACHA_STATE_KEY,INITIAL_GACHA_STATE,validGachaState,selectGachaPool,executeSummon} from './gacha-engine';
import type {GachaState} from './gacha-engine';
import {readSettledSummonKey,subscribeSummonStorage} from '../game/summon-transaction';

const INITIAL_RAW=JSON.stringify(INITIAL_GACHA_STATE);
function getSnapshot():string{
  if(typeof window==='undefined')return INITIAL_RAW;
  try{return readSettledSummonKey(GACHA_STATE_KEY)??INITIAL_RAW;}
  catch{return INITIAL_RAW;}
}
export function useGacha(){
  const raw=useSyncExternalStore(subscribeSummonStorage,getSnapshot,()=>INITIAL_RAW);
  const state=useMemo<GachaState>(()=>{
    try{
      const parsed:unknown=JSON.parse(raw);
      if(validGachaState(parsed))return parsed;
    }catch{/* Corrupt reads cannot authorize mutations. */}
    return INITIAL_GACHA_STATE;
  },[raw]);
  return {
    state,activePoolId:state.activePoolId,
    setActivePoolId:(id:string)=>{void selectGachaPool(id);},
    summon:(count:1|10)=>executeSummon(count,state.activePoolId),
  };
}
