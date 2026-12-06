'use client';

import Link from 'next/link';
import {ChevronRight} from 'lucide-react';
import {ReliableImage as Image} from './reliable-image';
import {CHARACTER_IDS,CHARACTER_PROFILES} from '@/core/character-life';
import {HEROINE_FACE_ART} from '@/components/summon/heroine-portrait-assets';

const LOBBY_ROOM_LABELS={yuesha:'契约会客室',brook:'潮汐之室',fern:'春芽之室',cinder:'余烬之室'} as const;

/**
 * Reference-design left rail: links to the four existing resident rooms.
 * Visual content only; no duplicate resident/store state.
 */
export function GothicLobbyResidents(){
  return (
    <aside className="gothic-lobby__reference-roster" data-testid="gothic-design-roster"
      aria-label="公寓住客">
      <span className="gothic-lobby__reference-roster-title">公寓住客</span>
      {CHARACTER_IDS.map(id=>
        <Link href={id==='yuesha'?'/apartment/?visit=yuesha':'/characters/?visit='+id} key={id}
          className={'gothic-lobby__reference-resident'+(id==='yuesha'?' gothic-lobby__reference-resident--active':'')}
          data-testid={'gothic-resident-'+id}
          aria-label={'拜访'+CHARACTER_PROFILES[id].name+'的私人房间'}>
          <Image src={HEROINE_FACE_ART[id]} alt="" width={52} height={52}
            sizes="52px" loading="eager" className="gothic-lobby__reference-avatar"/>
          <span><strong>{CHARACTER_PROFILES[id].name}</strong><small>{LOBBY_ROOM_LABELS[id]}</small></span>
          <ChevronRight aria-hidden="true" size={15} strokeWidth={1.5}/>
        </Link>)}
    </aside>
  );
}
