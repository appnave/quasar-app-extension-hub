<template>
  <div ref="pageElement" class="hub-chat-page" :class="pageClass" :style="pageStyle">
    <qas-chat v-bind="chatProps" v-on="chatEvents" />
  </div>
</template>

<script setup>
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
// Import explícito: o auto-import do Asteroid não alcança arquivos em node_modules.
import { QasChat, useOverlayNavigation } from 'asteroid'

import useChatSession from '../composables/use-chat-session.js'
import { CHAT_ROUTE_NAME } from '../routes.js'

defineOptions({ name: 'HubChatPage' })

// globals
const isOverlay = inject('isOverlay', false)

// composables
const route = useRoute()
const router = useRouter()
const { getNormalizedRoute } = useOverlayNavigation()

const { chatProps, chatEvents, loadChats, openChat } = useChatSession({
  onChatChange: replaceChatInUrl
})

// refs
const pageElement = ref(null)
const pageHeight = ref(0)

// computeds
const routeChatId = computed(() => route.params.chatId || '')

const pageClass = computed(() => ({
  'hub-chat-page--overlay': isOverlay
}))

// Em página cheia, usa a altura que o QLayout calcula para o q-page (desconta o cabeçalho, quando existe).
const pageStyle = computed(() => !isOverlay && pageHeight.value ? { height: `${pageHeight.value}px` } : {})

// watchers
watch(routeChatId, id => openChat(id))

// hooks
onMounted(() => {
  loadChats()
  openChat(routeChatId.value)

  if (!isOverlay) {
    measurePageHeight()
    window.addEventListener('resize', onResize)
  }
})

onBeforeUnmount(() => window.removeEventListener('resize', onResize))

// functions
function measurePageHeight () {
  const page = pageElement.value?.parentElement

  if (!page?.classList.contains('q-page')) return

  pageHeight.value = parseFloat(getComputedStyle(page).minHeight) || 0
}

// O QLayout atualiza o min-height do q-page depois do resize.
function onResize () {
  requestAnimationFrame(measurePageHeight)
}

// Mantém o id da conversa na URL (e o overlay, quando aberto nele).
function replaceChatInUrl (chatId) {
  if (route.name !== CHAT_ROUTE_NAME) return

  router.replace(getNormalizedRoute({
    name: CHAT_ROUTE_NAME,
    params: { chatId: chatId || undefined },
    query: route.query
  }))
}
</script>

<style lang="scss">
.hub-chat-page {
  // O QasChat ocupa 100% da altura do pai.
  height: calc(100dvh - var(--hub-chat-page-offset, 48px));
  min-height: 480px;

  &--overlay {
    --hub-chat-page-offset: 72px;
  }
}
</style>
