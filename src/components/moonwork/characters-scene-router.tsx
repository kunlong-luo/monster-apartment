'use client';
import {useSyncExternalStore} from 'react';
import {useSearchParams} from 'next/navigation';
import {isWorkerCharacterId} from '@/core/character-life';
import {CharacterGalleryScene} from './character-gallery-scene';
import {GothicSummonScreen} from '@/components/summon/gothic-summon-screen';

/** Summoning and the established private-room gallery share /characters/.
 * The hash is a view selector, never an eighth top-level navigation route. */
function currentView(){return window.location.hash==='#summon-screen'?'summon':'gallery';}
function subscribe(cb:()=>void){
  window.addEventListener('hashchange',cb);
  return ()=>window.removeEventListener('hashchange',cb);
}
export function CharactersSceneRouter(){
  const params=useSearchParams();
  const hashView=useSyncExternalStore(subscribe,currentView,()=> 'gallery');
  // App Router uses pushState for same-route navigations, which does NOT
  // dispatch hashchange. The search-param hook observes that navigation,
  // allowing a featured card to open its existing private suite reliably.
  const target=params.get('visit');
  const routeVisitor=isWorkerCharacterId(target)?target:undefined;
  const view=routeVisitor?'gallery':hashView;
  // The gallery reads its route visitor directly from the URL; otherwise a
  // cached scene can keep showing the previous resident after in-app routing.
  return view==='summon'?<GothicSummonScreen/>:<CharacterGalleryScene routeVisitor={routeVisitor}/>;
}
