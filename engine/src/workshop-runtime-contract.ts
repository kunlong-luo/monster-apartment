import {validIndex} from './workshop-model';
import type {Craft,WorkerId,WorkshopOrder,PatronCommission,Machine,WorkshopState} from './workshop-model';

/** Transient quote of a plot, including any persisted equipment instance. */
export type PlotTarget=Readonly<{index:number;machine:Readonly<Machine>|null;deviceEpoch?:string;occupancy:number}>;
export function plotTarget(world:WorkshopState,index:number|null):PlotTarget|null{
  if(index===null||!validIndex(index))return null;
  const machine=world.tiles[index];
  return {index,machine:machine?{...machine}:null,deviceEpoch:world.deviceEpoch,
    occupancy:world.plotOccupancy?.[index]??0};
}
export function matchesPlotTarget(world:WorkshopState,target:PlotTarget|null,checkStored=false):boolean{
  if(!target||!validIndex(target.index)||target.deviceEpoch!==world.deviceEpoch||
    target.occupancy!==(world.plotOccupancy?.[target.index]??0))return false;
  const actual=world.tiles[target.index],expected=target.machine;
  if(!actual||!expected)return actual===null&&expected===null;
  return actual.instanceId===expected.instanceId&&actual.craft===expected.craft&&
    (actual.level??1)===(expected.level??1)&&
    actual.worker===expected.worker&&(!checkStored||actual.stored===expected.stored);
}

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
 * The quote carries existing save identity; all current DOM test IDs remain unchanged. */
export type WorkshopAction=
  |{type:'choose-worker';worker:WorkerId}
  |{type:'auto-assign'}
  |{type:'prepare-starter-line'}
  |{type:'choose-machine';machine:Craft}
  |{type:'select-plot';target:PlotTarget|null}
  |{type:'toggle-move';target:PlotTarget|null;cancel:boolean}
  |{type:'salvage';target:PlotTarget|null}
  |{type:'upgrade';target:PlotTarget|null}
  |{type:'shift';expectedDay:number}
  |{type:'reset';expectedRaw:string}
  |{type:'accept-patron';target:ContractTarget|null}
  |{type:'import-patron-core';target:ContractTarget|null};

export type WorkshopRuntimeController=Readonly<{
  // The rendered React snapshot supplies the epoch, not the later lock read.
  dispatch:(action:WorkshopAction,expectedEpoch:string|undefined)=>void;
  setPresentationMode:(mode:WorkshopPresentationMode)=>void;
  destroy:()=>void;
}>;
