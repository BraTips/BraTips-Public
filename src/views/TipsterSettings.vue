<template>
  <div class="tx-page">
    <TdHead eyebrow="Account" title="Profile settings" text="Your tipster identity, bio and expertise. Your login email stays the same." />
    <form class="tx-card" @submit.prevent="save">
      <h2>Public profile</h2><p class="tx-sub">These details appear on your public tipster page.</p>
      <div class="tx-grid2">
        <label class="tx-field"><span>Display name</span><input v-model="form.username" maxlength="60" required /></label>
        <label class="tx-field"><span>Country</span><input v-model="form.country" maxlength="80" placeholder="Ghana" /></label>
        <label class="tx-field tx-full"><span>Bio <em>{{ form.bio.length }}/600</em></span><textarea v-model="form.bio" maxlength="600" placeholder="What do you specialise in and how do you analyse games? Football, basketball, hockey, tennis, UFC…"></textarea></label>
        <label class="tx-field"><span>Expertise</span><input v-model="form.expertise" placeholder="Corners, BTTS, NBA totals" /></label>
        <label class="tx-field"><span>Profile photo URL</span><input v-model="form.profilePhoto" placeholder="https://…" /></label>
        <label class="tx-field tx-full"><span>Social links</span><input v-model="form.socialLinks" placeholder="Instagram, X, Telegram. Separate links with commas" /></label>
      </div>
      <div class="tx-foot"><small>Profile updates are public. Use accurate information that helps members understand your style.</small><button class="btn" :disabled="saving"><BrandedLoader v-if="saving" label="Saving" /><template v-else>Save profile →</template></button></div>
      <div v-if="message" :class="['tx-note', messageType]" style="margin-top:12px">{{ message }}</div>
    </form>
  </div>
</template>
<script setup lang="ts">
import { onMounted,reactive,ref } from 'vue'; import { api } from '../services/api'
import TdHead from '../components/TdHead.vue'; import BrandedLoader from '../components/BrandedLoader.vue'; import { useAuth } from '../stores/auth'
const auth=useAuth(), saving=ref(false), message=ref(''), messageType=ref<'success'|'error'>('success'); const form=reactive({username:'',country:'',bio:'',expertise:'',profilePhoto:'',socialLinks:''});
function fill(profile:any){form.username=profile?.username||'';form.country=profile?.country||'';form.bio=profile?.bio||'';form.expertise=Array.isArray(profile?.expertise)?profile.expertise.join(', '):(profile?.expertise||'');form.profilePhoto=profile?.profilePhoto||'';form.socialLinks=Array.isArray(profile?.socialLinks)?profile.socialLinks.join(', '):(profile?.socialLinks||'')}
async function load(){try{fill((await api.get('/me/tipster')).data.profile)}catch{message.value='Unable to load your profile.';messageType.value='error'}}
async function save(){saving.value=true;message.value='';try{const d=await api.patch('/me/tipster/profile',{username:form.username,country:form.country,bio:form.bio,expertise:form.expertise.split(',').map(x=>x.trim()).filter(Boolean),profilePhoto:form.profilePhoto,socialLinks:form.socialLinks.split(',').map(x=>x.trim()).filter(Boolean)});fill(d.data); if (auth.user) auth.user.username=d.data.username; message.value=d.message||'Profile updated successfully.';messageType.value='success'}catch(e:any){message.value=e?.message||'Unable to update your profile.';messageType.value='error'}finally{saving.value=false}} onMounted(load)
</script>
