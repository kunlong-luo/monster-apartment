import Dexie from 'dexie';
import {validWorkshop} from '../../../engine/src/workshop-engine';
import type {WorkshopState} from '../../../engine/src/workshop-engine';
import {SAVE_KEY,parseSavedWorld} from './world-store';

/** Local-first backup. The existing synchronous V2 save remains the runtime
 * source of truth while Dexie provides a durable, indexed recovery copy. */
type SaveRecord={key:string;day:number;updatedAt:number;payload:WorkshopState};
let database:Dexie|null=null;
// Only a transient retry flag, never another economic snapshot.
let mirrorRequested=false;
let mirrorRunning:Promise<void>|null=null;

function openDatabase():Dexie|null{
  if(typeof window==='undefined'||!('indexedDB' in window))return null;
  if(!database){
    database=new Dexie('moonwork-local-v1');
    database.version(1).stores({saves:'key,day,updatedAt'});
  }
  return database;
}

export type WorkshopBackupRead=
  |{status:'valid';world:WorkshopState}
  |{status:'missing'|'invalid'|'unavailable'};

/** A failed read is not evidence of an empty database. Only a successful
 * lookup of an absent record may authorize first-game initialization. */
export async function readWorkshopBackup():Promise<WorkshopBackupRead>{
  try{
    const db=openDatabase();
    if(!db)return {status:'unavailable'};
    const entry=await db.table<SaveRecord,string>('saves').get(SAVE_KEY);
    if(entry===undefined)return {status:'missing'};
    return entry&&validWorkshop(entry.payload)
      ?{status:'valid',world:entry.payload}
      :{status:'invalid'};
  }catch{
    // Keep existing valid primary gameplay independent of backup access.
    // With no primary, fail closed rather than overwrite unseen progress.
    return {status:'unavailable'};
  }
}

/** Each mirror reads the authoritative save after its IndexedDB read/write
 * transaction becomes active, not when a tab queues the mirror. Transactions
 * on the same object store serialize across tabs, including same-day changes.
 * An invalid or missing primary must never replace the last valid backup. */
export function mirrorWorkshopSave():void{
  mirrorRequested=true;
  retryWorkshopMirror();
}

/** Retry on a later valid change or lifecycle wake, even if the primary
 * bytes did not change. Never spin on denied storage or replay a trade. */
export function retryWorkshopMirror():void{
  if(!mirrorRequested||mirrorRunning)return;
  // Defer the loop until mirrorRunning is assigned, including a synchronous
  // database-construction failure. Coalesce duplicate requests while active.
  mirrorRunning=Promise.resolve().then(async()=>{
    while(mirrorRequested){
      mirrorRequested=false;
      try{
        const db=openDatabase();
        if(!db){mirrorRequested=true;return;}
        const table=db.table<SaveRecord,string>('saves');
        await db.transaction('rw',table,async()=>{
          // The completed request acquires this native transaction's turn.
          const prior=await table.get(SAVE_KEY);
          const payload=parseSavedWorld(window.localStorage.getItem(SAVE_KEY));
          if(!payload)return;
          if(prior&&validWorkshop(prior.payload)&&JSON.stringify(prior.payload)===JSON.stringify(payload))return;
          await table.put({key:SAVE_KEY,day:payload.day,updatedAt:Date.now(),payload});
        });
      }catch{
        // Retain the last valid backup. The next notification/resume can
        // retry using fresh primary bytes, not a captured failed payload.
        mirrorRequested=true;
        return;
      }
    }
  }).finally(()=>{mirrorRunning=null;});
}
