import type {Craft,WorkerId,WorkshopOrder,PatronCommission} from './workshop-model';

/** Transient identity of the exact quoted contract, not a new save field. */
export type ContractTarget=Readonly<Pick<WorkshopOrder,'due'|'cores'|'reward'>>;
export function contractTarget(order:WorkshopOrder|PatronCommission|null|undefined):ContractTarget|null{
  return order?{due:order.due,cores:order.cores,reward:order.reward}:null;
}
export function matchesContractTarget(order:WorkshopOrder|PatronCommission|null|undefined,target:ContractTarget|null):boolean{
  return Boolean(order&&target&&order.due===target.due&&order.cores===target.cores&&order.reward===target.reward);
}

/** The Pixi runtime publishes immutable UI-selection snapshots to React.
 * No DOM dataset serialization, parsing or mirrored mutable toolbar.
 * Bundled IIFE and React use this type-only contract independently. */
export type WorkshopSelectionSnapshot=Readonly<{
  worker:WorkerId|null;
  machine:Craft|null;
  movingFrom:number|null;
  selectedPlot:number|null;
}>;

/** Purely transient: never saved to V2 workshop JSON. */
export type WorkshopPresentationMode='cinematic'|'grid';
export type WorkshopSelectionListener=
  (selection:WorkshopSelectionSnapshot)=>void;
/** Exhaustive React → game command protocol. The Pixi stage retains
 * pointer-based plot selection and calls the same runtime state machine.
 * Saved WorkshopState and all current DOM test IDs remain unchanged. */
export type WorkshopAction=
  |{type:'choose-worker';worker:WorkerId}
  |{type:'auto-assign'}
  |{type:'prepare-starter-line'}
  |{type:'choose-machine';machine:Craft}
  |{type:'select-plot';index:number}
  |{type:'toggle-move'}
  |{type:'salvage'}
  |{type:'upgrade'}
  |{type:'shift';expectedDay:number}
  |{type:'reset';expectedRaw:string}
  |{type:'accept-patron';target:ContractTarget|null}
  |{type:'import-patron-core';target:ContractTarget|null};

export type WorkshopRuntimeController=Readonly<{
  dispatch:(action:WorkshopAction)=>void;
  setPresentationMode:(mode:WorkshopPresentationMode)=>void;
  destroy:()=>void;
}>;
