'use client';

import {create} from 'zustand';
import {newWorkshop,validWorkshop} from '../../../engine/src/workshop-engine';
import type {WorkshopState} from '../../../engine/src/workshop-engine';
import type {WorkshopSelectionSnapshot} from '../../../engine/src/workshop-runtime-contract';
import {CHANGE_EVENT,SAVE_KEY,parseSavedWorld} from './world-store';
import {withWorkshopSaveLock,subscribeSaveNotifications,beginWorkshopDeviceEpoch,writeDomainSaveLocked} from '../../../engine/src/workshop-save-transaction';
import {mirrorWorkshopSave,readWorkshopBackup,retryWorkshopMirror} from './world-database';

export const EMPTY_SELECTION:WorkshopSelectionSnapshot={
  worker:null,machine:null,movingFrom:null,selectedPlot:null,
};
type State={
  world:WorkshopState|null;
  raw:string|null;
  initialized:boolean;
  selection:WorkshopSelectionSnapshot;
  setSelection:(next:WorkshopSelectionSnapshot)=>void;
  syncFromStorage:()=>void;
};

export const useMoonworkState=create<State>((set,get)=>({
  world:null,raw:null,initialized:false,selection:EMPTY_SELECTION,
  setSelection:(next)=>set(state=>{
    const prev=state.selection;
    return prev.worker===next.worker&&prev.machine===next.machine&&
      prev.movingFrom===next.movingFrom&&prev.selectedPlot===next.selectedPlot
      ?state:{selection:next};
  }),
  syncFromStorage:()=>{
    let raw:string|null=null;
    try{raw=window.localStorage.getItem(SAVE_KEY);}catch{/* unavailable */}
    if(raw===get().raw&&get().initialized)return;
    const world=parseSavedWorld(raw);
    set({raw,world,initialized:true});
    if(world)mirrorWorkshopSave();
  },
}));

let listeners=0;
let detach:(()=>void)|null=null;
/** One event bridge for the Next UI and the Pixi runtime. */
export function connectMoonworkState(){
  if(listeners++===0){
    const sync=()=>{
      useMoonworkState.getState().syncFromStorage();
      // A previous backup failure must not be hidden by raw-byte dedup.
      if(useMoonworkState.getState().world)retryWorkshopMirror();
    };
    detach=subscribeSaveNotifications([SAVE_KEY],[CHANGE_EVENT],sync);
    sync();
  }
  return ()=>{
    listeners=Math.max(0,listeners-1);
    if(listeners===0){detach?.();detach=null;}
  };
}

let bootPromise:Promise<WorkshopState|null>|null=null;
/** Legacy save wins. A corrupt save is preserved; only a missing save may be
 * restored from IndexedDB or initialized. Never silently wipe V2 progress. */
export function ensureWorkshopWorld():Promise<WorkshopState|null>{
  if(bootPromise)return bootPromise;
  bootPromise=(async()=>{
    let raw:string|null;
    try{raw=window.localStorage.getItem(SAVE_KEY);}
    catch{return null;}
    if(raw!==null)return parseSavedWorld(raw);
    const backup=await readWorkshopBackup();
    // Initial recovery is a write too; serialize it against every open tab.
    const result=await withWorkshopSaveLock(navigator.locks,()=>{
      const latest=window.localStorage.getItem(SAVE_KEY);
      if(latest!==null)return parseSavedWorld(latest);
      if(backup.status!=='valid'&&backup.status!=='missing')return null;
      const world=beginWorkshopDeviceEpoch(backup.status==='valid'?backup.world:newWorkshop());
      const status=writeDomainSaveLocked(window.localStorage,SAVE_KEY,null,world,validWorkshop);
      if(status!=='applied')return null;
      try{window.dispatchEvent(new Event(CHANGE_EVENT));}
      catch{/* Observers cannot undo a successful initialization. */}
      return world;
    });
    return result.status==='ok'?result.value:null;
  })().finally(()=>{bootPromise=null;});
  return bootPromise;
}
