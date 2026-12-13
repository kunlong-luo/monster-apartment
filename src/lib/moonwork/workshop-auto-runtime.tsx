'use client';
import {useEffect} from 'react';
import {simulateWorkshopAutoUntil,startWorkshopAuto,pauseWorkshopAuto,
  setWorkshopAutoDelivery} from '../../../engine/src/workshop-auto-production';
import {CHANGE_EVENT} from './world-store';
import {WORKSHOP_SAVE_LOCK,transactWorkshopSave} from '../../../engine/src/workshop-save-transaction';

export const WORKSHOP_AUTO_LOCK=WORKSHOP_SAVE_LOCK;
export type AutoCommandResult='enabled'|'paused'|'unavailable'|'missing'|'corrupt'|'unsupported-version'|'pending'|'stale'|'error';

function commandOutcome(result:string,accepted:boolean,enabled:boolean):AutoCommandResult{
  if(result==='applied'||result==='unchanged')
    return accepted?(enabled?'enabled':'paused'):'unavailable';
  return result==='missing'||result==='unavailable'||result==='corrupt'||result==='unsupported-version'||result==='pending'?result:
    result==='conflict'?'stale':'error';
}

/** Use the target that the player clicked, not a toggle of later state. */
export async function setWorkshopAutoEnabled(enabled:boolean,expectedEpoch:string|undefined):Promise<AutoCommandResult>{
  if(typeof navigator==='undefined'||!navigator.locks)return 'unavailable';
  let accepted=false,stale=false;
  const result=await transactWorkshopSave(
    window.localStorage,navigator.locks,world=>{
      if(world.deviceEpoch!==expectedEpoch){stale=true;return world;}
      const next=enabled?startWorkshopAuto(world,Date.now()):pauseWorkshopAuto(world);
      accepted=Boolean(next.auto?.enabled)===enabled;
      return next;
    },()=>window.dispatchEvent(new Event(CHANGE_EVENT))
  );
  return stale&&result==='unchanged'?'stale':commandOutcome(result,accepted,enabled);
}

/** A separate opt-in, serialized with production and manual world actions. */
export async function setWorkshopAutoContractEnabled(enabled:boolean,expectedEpoch:string|undefined):Promise<AutoCommandResult>{
  if(typeof navigator==='undefined'||!navigator.locks)return 'unavailable';
  let accepted=false,stale=false;
  const result=await transactWorkshopSave(
    window.localStorage,navigator.locks,world=>{
      if(world.deviceEpoch!==expectedEpoch){stale=true;return world;}
      const next=setWorkshopAutoDelivery(world,Date.now(),enabled);
      accepted=(!enabled||Boolean(next.auto?.enabled))&&
        (next.auto?.autoDeliver===true)===enabled;
      return next;
    },()=>window.dispatchEvent(new Event(CHANGE_EVENT))
  );
  return stale&&result==='unchanged'?'stale':commandOutcome(result,accepted,enabled);
}

/** Active on all seven routes, even when workshop Pixi is unmounted.
 * Web Locks elect one auto writer; a timer ONLY wakes timestamp simulation.
 * Without Web Locks, refuse to produce instead of risking double rewards. */
export function WorkshopAutoRuntime(){
  useEffect(()=>{
    if(!navigator.locks)return;
    let disposed=false,busy=false;
    const tick=()=>{
      if(disposed||busy||document.hidden)return;
      busy=true;
      void transactWorkshopSave(
        window.localStorage,navigator.locks,
        world=>disposed||document.hidden||!world.auto?.enabled
          ?world:simulateWorkshopAutoUntil(world,Date.now()),
        ()=>window.dispatchEvent(new Event(CHANGE_EVENT)),
        {ifAvailable:true}
      ).finally(()=>{busy=false;});
    };
    const interval=window.setInterval(tick,3000);
    window.addEventListener(CHANGE_EVENT,tick);
    window.addEventListener('pageshow',tick);
    window.addEventListener('focus',tick);
    const onVisibility=()=>{if(!document.hidden)tick();};
    document.addEventListener('visibilitychange',onVisibility);
    tick();
    return ()=>{
      disposed=true;window.clearInterval(interval);
      window.removeEventListener(CHANGE_EVENT,tick);
      window.removeEventListener('pageshow',tick);
      window.removeEventListener('focus',tick);
      document.removeEventListener('visibilitychange',onVisibility);
    };
  },[]);
  return null;
}
