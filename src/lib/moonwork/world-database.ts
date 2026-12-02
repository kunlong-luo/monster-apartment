import Dexie from 'dexie';
import {validWorkshop} from '../../../engine/src/workshop-engine';
import type {WorkshopState} from '../../../engine/src/workshop-engine';
import {SAVE_KEY,parseSavedWorld} from './world-store';

/** Local-first backup. The existing synchronous V2 save remains the runtime
 * source of truth while Dexie provides a durable, indexed recovery copy. */
type SaveRecord={key:string;day:number;updatedAt:number;payload:WorkshopState};
let database:Dexie|null=null;
let writes:Promise<void>=Promise.resolve();

function openDatabase():Dexie|null{
  if(typeof window==='undefined'||!('indexedDB' in window))return null;
  if(!database){
    database=new Dexie('moonwork-local-v1');
    database.version(1).stores({saves:'key,day,updatedAt'});
  }
  return database;
}

export async function readWorkshopBackup():Promise<WorkshopState|null>{
  const db=openDatabase();
  if(!db)return null;
  try{
    const entry=await db.table<SaveRecord,string>('saves').get(SAVE_KEY);
    return entry&&validWorkshop(entry.payload)?entry.payload:null;
  }catch{
    // Private browsing and storage quota restrictions must not block the game.
    return null;
  }
}

/** Each mirror reads the authoritative save after its IndexedDB read/write
 * transaction becomes active, not when a tab queues the mirror. Transactions
 * on the same object store serialize across tabs, including same-day changes.
 * An invalid or missing primary must never replace the last valid backup. */
export function mirrorWorkshopSave():void{
  const db=openDatabase();
  if(!db)return;
  writes=writes.catch(()=>undefined).then(async()=>{
    const table=db.table<SaveRecord,string>('saves');
    await db.transaction('rw',table,async()=>{
      // A completed request ensures the native transaction has acquired its
      // turn; reading localStorage before that request could capture old data.
      await table.get(SAVE_KEY);
      const payload=parseSavedWorld(window.localStorage.getItem(SAVE_KEY));
      if(!payload)return;
      await table.put({key:SAVE_KEY,day:payload.day,updatedAt:Date.now(),payload});
    });
  });
  void writes.catch(()=>undefined);
}
