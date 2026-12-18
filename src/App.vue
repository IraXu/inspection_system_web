<script setup lang="ts">
import GlobalAnnouncement from '@/components/GlobalAnnouncement.vue'
import GlobalFloatingButtons from '@/components/GlobalFloatingButtons.vue'
import GlobalIncomingCall from '@/components/GlobalIncomingCall.vue'
import CallDemoConsole from '@/components/CallDemoConsole.vue'
</script>

<template>
  <router-view />
  <GlobalAnnouncement />
  <GlobalFloatingButtons />
  <GlobalIncomingCall />
  <CallDemoConsole />
</template>
