<script setup lang="ts">
import { computed, ref, watch, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { message } from 'antdv-next'
import {
  PhoneFilled, EnvironmentOutlined, LoadingOutlined, VideoCameraOutlined,
} from '@antdv-next/icons'
import CallStage from '@/components/CallStage.vue'
import {
  useCallCenterStore, RING_TIMEOUT_SEC, answerFailText, formatCountdown, type CallRecord,
} from '@/stores/callCenter'

const store = useCallCenterStore()
const route = useRoute()

const isWorkbench = computed(() => route.path.startsWith('/call-center/workbench'))

const ringingCalls = computed(() => store.ringingCalls)
const showRingingOverlay = computed(() =>
  !isWorkbench.value && !store.activeCall && ringingCalls.value.length > 0,
)
const showCallOverlay = computed(() => !isWorkbench.value && !!store.activeCall)

const answeringId = ref<string | null>(null)

const remaining = (call: CallRecord) =>
  Math.max(0, Math.min(RING_TIMEOUT_SEC, Math.ceil((call.timeoutAtMs - store.nowMs) / 1000)))

const pct = (call: CallRecord) => Math.max(0, Math.min(100, (remaining(call) / RING_TIMEOUT_SEC) * 100))

let answerTimer: ReturnType<typeof setTimeout> | null = null
const handleAnswer = (call: CallRecord) => {
  if (answeringId.value) return
  answeringId.value = call.id
  answerTimer = setTimeout(() => {
    const res = store.answerCall(call.id)
    answeringId.value = null
    if (!res.ok) message.warning(answerFailText(res.reason))
  }, 450)
}

// 全局事件提示（振铃超时 / 被其他坐席接听 / 对方挂断 / 设备离线等）
watch(() => store.lastToast, t => {
  if (!t) return
  if (t.type === 'info') message.info(t.text)
  else if (t.type === 'warning') message.warning(t.text)
  else if (t.type === 'error') message.error(t.text)
  else message.success(t.text)
})

onMounted(() => store.startTicker())
onUnmounted(() => {
  if (answerTimer) clearTimeout(answerTimer)
  store.stopTicker()
})
</script>

<template>
  <Teleport to="body">
    <Transition name="cc-notice">
      <div v-if="showRingingOverlay" class="gin-layer">
        <!-- 单路来电 -->
        <div v-if="ringingCalls.length === 1" class="gin-card gin-single">
          <div class="gin-top">
            <div class="gin-eyebrow">
              <i class="gin-dot"></i>
              <span>一键呼叫 · 来电</span>
            </div>
            <div class="gin-count" :class="{ urgent: remaining(ringingCalls[0]) <= 10 }">
              {{ formatCountdown(remaining(ringingCalls[0])) }}
            </div>
          </div>

          <div class="gin-device">
            <div class="gin-name">{{ ringingCalls[0].deviceName }}</div>
            <div class="gin-org">
              <EnvironmentOutlined />
              <span>{{ ringingCalls[0].orgPath }}</span>
            </div>
            <div class="gin-meta">
              <span>{{ ringingCalls[0].deviceNo }}</span>
              <i></i>
              <span>{{ ringingCalls[0].startedAt.slice(11) }} 呼入</span>
            </div>
          </div>

          <button
            class="gin-answer"
            type="button"
            :disabled="!!answeringId"
            @click="handleAnswer(ringingCalls[0])"
          >
            <LoadingOutlined v-if="answeringId === ringingCalls[0].id" spin />
            <PhoneFilled v-else />
            <span>{{ answeringId === ringingCalls[0].id ? '正在接通…' : '立即接通' }}</span>
          </button>
          <div class="gin-foot">挂断由设备侧触发 · 首个接通者建立通话</div>
          <div class="gin-progress">
            <i
              :class="{ urgent: remaining(ringingCalls[0]) <= 10 }"
              :style="{ width: `${pct(ringingCalls[0])}%` }"
            ></i>
          </div>
        </div>

        <!-- 多路来电：直接平铺队列，按呼叫时间逐路接通 -->
        <div v-else class="gin-card gin-multi">
          <div class="gin-top">
            <div class="gin-eyebrow">
              <i class="gin-dot"></i>
              <span>一键呼叫 · 来电</span>
            </div>
            <div class="gin-total">{{ ringingCalls.length }} 路等待</div>
          </div>

          <div class="gin-list">
            <div
              v-for="(c, i) in ringingCalls"
              :key="c.id"
              class="gin-row"
              :class="{ first: i === 0, urgent: remaining(c) <= 10 }"
            >
              <span class="gin-row-icon"><VideoCameraOutlined /></span>
              <div class="gin-row-main">
                <div class="gin-row-title">
                  <span class="gin-row-name">{{ c.deviceName }}</span>
                  <span v-if="i === 0" class="gin-oldest">等待最久</span>
                </div>
                <div class="gin-row-org" :title="c.orgPath">{{ c.orgPath }}</div>
                <div class="gin-row-meta">{{ c.startedAt.slice(11) }} 呼入</div>
              </div>
              <div class="gin-row-side">
                <div class="gin-row-time">{{ formatCountdown(remaining(c)) }}</div>
                <button
                  class="gin-row-btn"
                  type="button"
                  :disabled="!!answeringId"
                  @click="handleAnswer(c)"
                >
                  {{ answeringId === c.id ? '接通中…' : '接通' }}
                </button>
              </div>
              <div class="gin-row-progress"><i :style="{ width: `${pct(c)}%` }"></i></div>
            </div>
          </div>
          <div class="gin-foot gin-foot-multi">按呼叫时间由早到晚排列 · 接通后其余提醒自动撤销</div>
        </div>
      </div>
    </Transition>
  </Teleport>

  <!-- 其他页面接听后的全局通话视图（工作台页面由工作台自身展示通话台） -->
  <Teleport to="body">
    <Transition name="cc-fade">
      <div v-if="showCallOverlay && store.activeCall" class="gin-mask">
        <div class="gin-call-panel">
          <CallStage :key="store.activeCall.id" :call="store.activeCall" />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.gin-layer {
  position: fixed;
  top: 62px;
  right: 16px;
  z-index: 3000;
  width: 372px;
  max-width: calc(100vw - 32px);
}

.gin-card {
  overflow: hidden;
  background: #fff;
  border: 1px solid #d6e4ff;
  border-radius: 12px;
  box-shadow:
    0 10px 36px rgba(15, 47, 110, 0.18),
    0 2px 6px rgba(15, 47, 110, 0.08);
}

.gin-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 16px;
  background: linear-gradient(135deg, #f0f5ff 0%, #e6f4ff 100%);
  border-bottom: 1px solid #d6e4ff;
}
.gin-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 14px;
  font-weight: 600;
  color: #1677ff;
}
.gin-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #ff4d4f;
  animation: ginPulse 1.3s ease-in-out infinite;
}
@keyframes ginPulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}
.gin-count {
  font-size: 18px;
  font-weight: 600;
  color: #1677ff;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
.gin-count.urgent { color: #f5222d; }
.gin-total {
  padding: 1px 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  color: #1677ff;
  background: #fff;
  border: 1px solid #bae0ff;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* 单路布局 */
.gin-single .gin-device { padding: 14px 16px 0; }
.gin-name {
  font-size: 16px;
  font-weight: 600;
  line-height: 1.4;
  color: #1e293b;
  word-break: break-word;
}
.gin-org {
  margin-top: 6px;
  display: flex;
  align-items: flex-start;
  gap: 5px;
  font-size: 12px;
  line-height: 1.5;
  color: #64748b;
}
.gin-org :deep(.anticon) { font-size: 12px; margin-top: 2px; flex-shrink: 0; }
.gin-org span {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.gin-meta {
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #94a3b8;
  font-variant-numeric: tabular-nums;
}
.gin-meta i {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: #cbd5e1;
}

.gin-answer {
  margin: 14px 16px 0;
  width: calc(100% - 32px);
  height: 40px;
  border: none;
  border-radius: 8px;
  background: #1677ff;
  color: #fff;
  font-size: 14px;
  font-weight: 500;
  letter-spacing: 0.3px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  transition: background 0.18s;
  box-shadow: 0 4px 12px rgba(22, 119, 255, 0.25);
}
.gin-answer:hover:not(:disabled) { background: #4096ff; }
.gin-answer:disabled { cursor: not-allowed; opacity: 0.8; }

.gin-foot {
  padding: 10px 16px 12px;
  text-align: center;
  font-size: 12px;
  color: #94a3b8;
}
.gin-progress {
  height: 3px;
  background: #e6f4ff;
}
.gin-progress i {
  display: block;
  height: 100%;
  background: #1677ff;
  transition: width 0.5s linear, background 0.3s;
}
.gin-progress i.urgent { background: #ff4d4f; }

/* 多路布局 */
.gin-list {
  max-height: min(340px, 52vh);
  overflow-y: auto;
}
.gin-row {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 16px 14px;
}
.gin-row + .gin-row { border-top: 1px solid #f0f4f8; }
.gin-row-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  color: #1677ff;
  background: #e6f4ff;
}
.gin-row-main { flex: 1; min-width: 0; }
.gin-row-title { display: flex; align-items: center; gap: 6px; min-width: 0; }
.gin-row-name {
  font-size: 13px;
  font-weight: 600;
  color: #1e293b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.gin-oldest {
  flex-shrink: 0;
  padding: 1px 5px;
  border-radius: 4px;
  font-size: 10px;
  color: #fa8c16;
  background: #fff7e6;
  border: 1px solid #ffe7ba;
  line-height: 1.3;
}
.gin-row-org {
  margin-top: 3px;
  font-size: 11px;
  color: #94a3b8;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.gin-row-meta {
  margin-top: 4px;
  font-size: 11px;
  color: #94a3b8;
  font-variant-numeric: tabular-nums;
}

.gin-row-side {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}
.gin-row-time {
  font-size: 14px;
  font-weight: 600;
  color: #1677ff;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}
.gin-row.urgent .gin-row-time { color: #f5222d; }
.gin-row-btn {
  height: 26px;
  min-width: 54px;
  padding: 0 12px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  border: 1px solid #91caff;
  background: #e6f4ff;
  color: #1677ff;
  transition: all 0.18s;
}
.gin-row-btn:hover:not(:disabled) {
  background: #1677ff;
  border-color: #1677ff;
  color: #fff;
}
.gin-row.first .gin-row-btn {
  background: #1677ff;
  border-color: #1677ff;
  color: #fff;
}
.gin-row.first .gin-row-btn:hover:not(:disabled) { background: #4096ff; border-color: #4096ff; }
.gin-row-btn:disabled { opacity: 0.6; cursor: not-allowed; }

.gin-row-progress {
  position: absolute;
  left: 16px;
  right: 16px;
  bottom: 0;
  height: 2px;
  background: #e6f4ff;
  overflow: hidden;
}
.gin-row-progress i {
  display: block;
  height: 100%;
  background: #1677ff;
  transition: width 0.5s linear;
}
.gin-row.urgent .gin-row-progress i { background: #ff4d4f; }

.gin-foot-multi {
  border-top: 1px solid #f0f4f8;
  padding: 9px 16px 11px;
  text-align: center;
  font-size: 11px;
  color: #94a3b8;
}

/* 全局通话遮罩 */
.gin-mask {
  position: fixed;
  inset: 0;
  z-index: 2500;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(0, 0, 0, 0.45);
}
.gin-call-panel {
  width: min(920px, 100%);
  height: min(600px, 80vh);
  min-height: 460px;
}

.cc-notice-enter-active {
  transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease;
}
.cc-notice-leave-active {
  transition: transform 0.18s ease, opacity 0.16s ease;
}
.cc-notice-enter-from,
.cc-notice-leave-to {
  opacity: 0;
  transform: translateY(-10px) scale(0.985);
}

.cc-fade-enter-active,
.cc-fade-leave-active { transition: opacity 0.2s ease; }
.cc-fade-enter-from,
.cc-fade-leave-to { opacity: 0; }

@media (max-width: 768px) {
  .gin-layer { top: 56px; right: 12px; width: calc(100vw - 24px); }
  .gin-mask { padding: 12px; }
  .gin-call-panel { min-height: 380px; height: 72vh; }
}
</style>
