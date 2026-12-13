import {acceptPatronCommission,importPatronCore,acceptPremiumOrder,buyTownSupply,deliverResidentRequest} from '../../../engine/src/workshop-engine';
import {WORKSHOP_SAVE_KEY,WORKSHOP_CHANGE_EVENT,parseWorkshopSnapshot,transactWorkshopSave} from '../../../engine/src/workshop-save-transaction';
import type {WorkshopState} from '../../../engine/src/workshop-engine';
import {contractTarget,matchesContractTarget,type ContractTarget} from '../../../engine/src/workshop-runtime-contract';

export const SAVE_KEY=WORKSHOP_SAVE_KEY;
export const CHANGE_EVENT=WORKSHOP_CHANGE_EVENT;
export const parseSavedWorld=parseWorkshopSnapshot;
type SaveStorage=Pick<Storage,'getItem'|'setItem'>;
export type WorldAction='accept'|'import'|'premium'|'marketWater'|'marketFiber'|'marketCore'|'resident';
type DailyAction='marketWater'|'marketFiber'|'marketCore'|'resident';
export type WorldCommand=(
  |{type:DailyAction;expectedDay:number}
  |{type:'accept'|'import'|'premium';target:ContractTarget|null}
)&{expectedEpoch:string|undefined};
/** Bind the displayed offer; never create a new target after obtaining the lock. */
export function worldCommand(world:WorkshopState,action:WorldAction):WorldCommand{
  if(action==='accept'||action==='import'||action==='premium')
    return {type:action,target:contractTarget(action==='premium'?world.order:world.patron),expectedEpoch:world.deviceEpoch};
  return {type:action,expectedDay:world.day,expectedEpoch:world.deviceEpoch};
}
export type ActionStatus='applied'|'missing'|'corrupt'|'unsupported-version'|'unavailable'|'stale'|'blocked'|'pending'|'error';
/** One authoritative domain reducer shared by town, orders and warehouse. */
export function reduceWorldAction(world:WorkshopState,action:WorldAction):WorkshopState {
  return action==='accept'?acceptPatronCommission(world):
    action==='premium'?acceptPremiumOrder(world):
    action==='marketWater'?buyTownSupply(world,'water'):
    action==='marketFiber'?buyTownSupply(world,'fiber'):
    action==='marketCore'?buyTownSupply(world,'core'):
    action==='resident'?deliverResidentRequest(world):importPatronCore(world);
}
/** All market and contract actions use the same exclusive V2 save lock. */
export async function commitWorldAction(
  store:SaveStorage,command:WorldCommand,locks:LockManager|null|undefined,
  onApplied?:()=>void
):Promise<ActionStatus>{
  let stale=false;
  const status=await transactWorkshopSave(
    store,locks,world=>{
      stale=world.deviceEpoch!==command.expectedEpoch||('expectedDay' in command?world.day!==command.expectedDay:
        !matchesContractTarget(command.type==='premium'?world.order:world.patron,command.target));
      return stale?world:reduceWorldAction(world,command.type);
    },onApplied
  );
  return status==='unchanged'?(stale?'stale':'blocked'):
    status==='applied'||status==='missing'||status==='unavailable'||status==='corrupt'||
    status==='unsupported-version'||status==='pending'?status:status==='conflict'?'stale':'error';
}
