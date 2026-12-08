<template>
  <RouterLink :to="link" class="bt-row">
    <div class="bt-row-time" :class="{ live: isLive }">
      <template v-if="isLive"><b>Live</b><span><i class="bt-live-dot"></i></span></template>
      <template v-else><b>{{ time }}</b><span>{{ day }}</span></template>
    </div>
    <div class="bt-fixture">
      <div class="bt-fixture-teams">
        <span class="bt-team"><TeamLogo :src="home.logo" :name="home.name" size="xs" /><b>{{ home.name }}</b></span>
        <span class="vs">v</span>
        <span class="bt-team"><TeamLogo :src="away.logo" :name="away.name" size="xs" /><b>{{ away.name }}</b></span>
      </div>
      <div class="bt-fixture-meta">
        <span>{{ league }}</span>
        <span v-if="p.tipsterId?.name">by {{ p.tipsterId.name }}</span>
      </div>
    </div>
    <div class="bt-pick">
      <div class="bt-pick-label">
        <template v-if="!p.locked">
          <span v-if="p.isPremium" class="bt-chip premium">Premium</span>
          <span v-else-if="p.aiControlled" class="bt-chip ai">AI pick</span>
          <span v-else>Tip</span>
        </template>
        <span v-if="status === 'won' || status === 'lost'" :class="['bt-chip', status]">{{ status === 'won' ? 'Won' : 'Lost' }}</span>
      </div>
      <div class="bt-pick-value" :class="{ 'is-locked': p.locked }"><LockedPick v-if="p.locked" /><template v-else>{{ p.prediction }}</template></div>
    </div>
    <div class="bt-odds" :class="status">
      <b>{{ p.locked ? '—' : formatOdds(p.odds) }}</b>
      <small v-if="!p.locked && p.confidence">{{ Math.round(p.confidence) }}% conf.</small>
      <small v-else-if="p.locked">locked</small>
    </div>
    <button v-if="canAdd" type="button" class="bt-add" :class="{ on: inSlip }" :aria-pressed="inSlip" :aria-label="inSlip ? 'Remove from bet slip' : 'Add to bet slip'" @click.prevent.stop="slip.toggle(legFromPrediction(p))">
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path v-if="inSlip" d="m2.5 7.5 3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path v-else d="M7 2v10M2 7h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
    </button>
    <span v-else class="bt-add-space" aria-hidden="true"></span>
  </RouterLink>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import TeamLogo from './TeamLogo.vue';
import LockedPick from './LockedPick.vue';
import { formatOdds } from '../utils/formatters';
import { legFromPrediction, useSlip } from '../stores/slip';

const props = defineProps<{ p: any }>();
const m = computed(() => props.p?.matchId || {});
const g = computed(() => props.p?.gameId || null);
const home = computed(() => g.value ? { name: g.value.home?.name, logo: g.value.home?.logo } : { name: m.value.homeTeamId?.name || props.p?.fixture?.split(' vs ')[0] || 'Home', logo: m.value.homeTeamId?.logo });
const away = computed(() => g.value ? { name: g.value.away?.name, logo: g.value.away?.logo } : { name: m.value.awayTeamId?.name || props.p?.fixture?.split(' vs ')[1] || 'Away', logo: m.value.awayTeamId?.logo });
const kickoff = computed(() => g.value?.kickoff || m.value.kickoff || props.p?.publishedAt);
const isLive = computed(() => (g.value?.status || m.value.status) === 'live');
const status = computed(() => props.p?.status);
const league = computed(() => props.p?.league || m.value.leagueId?.name || g.value?.league || 'Football');
const time = computed(() => { const d = new Date(kickoff.value); return Number.isNaN(d.getTime()) ? '—' : d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false }); });
const day = computed(() => {
  const d = new Date(kickoff.value); if (Number.isNaN(d.getTime())) return '';
  const today = new Date(); const diff = Math.round((new Date(d.toDateString()).getTime() - new Date(today.toDateString()).getTime()) / 86400000);
  return diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : diff === -1 ? 'Yesterday' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
});
const slip = useSlip();
const inSlip = computed(() => slip.has(String(props.p?._id)));
// Only open picks can go on a slip: published, visible to this member, and not yet kicked off.
const canAdd = computed(() => props.p?.status === 'published' && !props.p?.locked && Number(props.p?.odds) > 1 && (!kickoff.value || new Date(kickoff.value).getTime() > Date.now()));
const link = computed(() => props.p?.tipsterId ? `/tipster-predictions/${props.p._id}` : `/predictions/${props.p._id}`);
</script>
