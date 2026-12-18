<script setup lang="ts">
import { computed, ref, watch, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'antdv-next'
import {
  PhoneFilled, PhoneOutlined, VideoCameraOutlined, EnvironmentOutlined,
  ClockCircleOutlined, HistoryOutlined, ExperimentOutlined, RightOutlined,
} from '@antdv-next/icons'
import CallStage from '@/components/CallStage.vue'
import {
  useCallCenterStore, RING_TIMEOUT_SEC, answerFailText, formatCountdown,
  type CallRecord,
} from '@/stores/callCenter'

const store = useCallCenterStore()
const router = useRouter()

const activeCall = computed(() => store.activeCall)
const ringingCalls = computed(() => store.ringingCalls)

const selectedId = ref<string | null>(null)
const focusCall = computed<CallRecord | null>(() => {
  const list = ringingCalls.value
  if (!list.length) return null
  return list.find(c => c.id === selectedId.value) ?? list[0]
})
const focusIndex = computed(() => {
  if (!focusCall.value) return 0
  const idx = ringingCalls.value.findIndex(c => c.id === focusCall.value?.id)
  return idx < 0 ? 0 : idx
})

watch(() => ringingCalls.value.map(c => c.id).join(','), () => {
  if (selectedId.value && !ringingCalls.value.some(c => c.id === selectedId.value)) {
    selectedId.value = null
  }
})

const answeringId = ref<string | null>(null)
let answerTimer: ReturnType<typeof setTimeout> | null = null

const handleAnswer = (call: CallRecord) => {
  if (answeringId.value || activeCall.value) return
  answeringId.value = call.id
  answerTimer = setTimeout(() => {
    const res = store.answerCall(call.id)
    answeringId.value = null
    if (!res.ok) message.warning(answerFailText(res.reason))
  }, 450)
}

onUnmounted(() => {
  if (answerTimer) clearTimeout(answerTimer)
})

const remaining = (call: CallRecord) =>
  Math.max(0, Math.min(RING_TIMEOUT_SEC, Math.ceil((call.timeoutAtMs - store.nowMs) / 1000)))

const pct = (call: CallRecord) => Math.max(0, Math.min(100, (remaining(call) / RING_TIMEOUT_SEC) * 100))

const openDemo = () => store.setDemoOpen(true)
const goRecords = () => router.push('/call-center/records')
</script>

<template>
  <div class="cc-page">
    <!-- 页面头部 -->
    <header class="cc-head">
      <div class="cc-head-left">
        <h1 class="cc-title">呼叫工作台</h1>
        <p class="cc-sub">设备侧一键呼入后，坐席在此接通并查看现场画面 · 双向语音沟通</p>
      </div>
      <div class="cc-head-right">
        <div class="cc-agent" title="当前值班坐席">
          <div class="cc-agent-avatar">
            {{ store.agent.name.slice(0, 1) }}
            <span class="cc-agent-online-dot"></span>
          </div>
          <div class="cc-agent-info">
            <div class="cc-agent-line">
              <span class="cc-agent-name">{{ store.agent.name }}</span>
              <span class="cc-agent-role">{{ store.agent.role }}</span>
            </div>
            <span class="cc-agent-state"><i></i>在线 · 可接听</span>
          </div>
        </div>
        <a-button @click="goRecords">
          <template #icon><HistoryOutlined /></template>
          呼叫记录
        </a-button>
      </div>
    </header>

    <div class="cc-main">
      <!-- 左侧：实时来电 -->
      <aside class="cc-side">
        <div class="cc-side-head">
          <span class="cc-side-title">实时来电</span>
          <span class="cc-side-count" :class="{ active: !activeCall && ringingCalls.length > 0 }">
            {{ activeCall ? '通话中' : ringingCalls.length ? `${ringingCalls.length} 路等待` : '暂无' }}
          </span>
        </div>

        <!-- 通话中：不展示新来电 -->
        <div v-if="activeCall" class="cc-side-busy">
          <div class="cc-busy-icon"><PhoneFilled /></div>
          <div class="cc-busy-title">正在通话中</div>
          <div class="cc-busy-desc">
            通话期间不再接收新来电提醒<br />
            其余来电将由其他在线坐席承接
          </div>
          <div class="cc-busy-device">{{ activeCall.deviceName }}</div>
        </div>

        <template v-else>
          <div v-if="ringingCalls.length" class="cc-list">
            <div
              v-for="c in ringingCalls"
              :key="c.id"
              class="cc-item"
              :class="{ selected: focusCall?.id === c.id, urgent: remaining(c) <= 10 }"
              @click="selectedId = c.id"
            >
              <div class="cc-item-top">
                <span class="cc-item-icon"><VideoCameraOutlined /></span>
                <div class="cc-item-main">
                  <div class="cc-item-name">{{ c.deviceName }}</div>
                  <div class="cc-item-org" :title="c.orgPath">{{ c.orgPath }}</div>
                </div>
                <div class="cc-item-timer">
                  <span class="num">{{ formatCountdown(remaining(c)) }}</span>
                  <span class="lbl">剩余</span>
                </div>
              </div>
              <div class="cc-item-bottom">
                <span class="cc-item-time"><ClockCircleOutlined /> {{ c.startedAt.slice(11) }} 呼入</span>
                <a-button
                  class="cc-item-answer"
                  type="primary"
                  size="small"
                  :loading="answeringId === c.id"
                  @click.stop="handleAnswer(c)"
                >
                  {{ answeringId === c.id ? '接通中' : '立即接通' }}
                </a-button>
              </div>
              <div class="cc-item-progress">
                <i :style="{ width: `${pct(c)}%` }"></i>
              </div>
            </div>
          </div>

          <div v-else class="cc-side-empty">
            <div class="cc-empty-icon"><PhoneOutlined /></div>
            <div class="cc-empty-title">暂无来电</div>
            <div class="cc-empty-desc">设备侧按下「一键呼叫」后<br />来电会出现在这里</div>
          </div>

          <div class="cc-side-foot">
            <a-button size="small" type="dashed" block @click="openDemo">
              <template #icon><ExperimentOutlined /></template>
              设备模拟器（原型演示）
            </a-button>
          </div>
        </template>
      </aside>

      <!-- 右侧：通话舞台 / 来电 / 待机 -->
      <section class="cc-stage">
        <CallStage v-if="activeCall" :key="activeCall.id" :call="activeCall" />

        <!-- 来电态：与项目一致的白底 + 浅蓝渐变头部 + 主色蓝操作 -->
        <div v-else-if="focusCall" class="cc-ring">
          <div class="cc-ring-head">
            <div class="cc-ring-head-title">
              <i class="dot"></i>
              来电提醒
            </div>
            <div class="cc-ring-head-meta">
              呼叫时间 {{ focusCall.startedAt.slice(11) }} · {{ focusCall.deviceNo }}
            </div>
          </div>

          <div class="cc-ring-body">
            <div class="cc-ring-timer">
              <div class="cc-ring-timer-label">等待接听</div>
              <div class="cc-ring-timer-num" :class="{ urgent: remaining(focusCall) <= 10 }">
                {{ formatCountdown(remaining(focusCall)) }}
              </div>
              <div class="cc-ring-timer-track">
                <i :class="{ urgent: remaining(focusCall) <= 10 }" :style="{ width: `${pct(focusCall)}%` }"></i>
              </div>
              <div class="cc-ring-timer-tip">无人接听将自动结束</div>
            </div>

            <div class="cc-ring-info">
              <div class="cc-ring-device">{{ focusCall.deviceName }}</div>
              <div class="cc-ring-org">
                <EnvironmentOutlined />
                <span>{{ focusCall.orgPath }}</span>
              </div>
              <div class="cc-ring-meta">
                <span>设备编号：{{ focusCall.deviceNo }}</span>
                <span>呼叫时间：{{ focusCall.startedAt.slice(11) }}</span>
                <span v-if="ringingCalls.length > 1">
                  队列：第 {{ focusIndex + 1 }} / {{ ringingCalls.length }} 路
                </span>
              </div>

              <a-button
                type="primary"
                size="large"
                class="cc-ring-answer"
                :loading="answeringId === focusCall.id"
                @click="handleAnswer(focusCall)"
              >
                <template #icon><PhoneFilled /></template>
                {{ answeringId === focusCall.id ? '正在接通…' : '立即接通' }}
              </a-button>

              <div class="cc-ring-notes">
                <span>首个接通的坐席建立通话，其余坐席自动提示「已被接听」</span>
                <span>挂断由设备侧触发，坐席端仅可接听</span>
              </div>
            </div>
          </div>

          <div v-if="ringingCalls.length > 1" class="cc-queue">
            <span class="cc-queue-label">等待队列</span>
            <div class="cc-queue-list">
              <button
                v-for="(c, i) in ringingCalls"
                :key="c.id"
                class="cc-queue-item"
                :class="{ active: c.id === focusCall.id }"
                type="button"
                @click="selectedId = c.id"
              >
                <span class="idx">{{ i + 1 }}</span>
                <span class="name">{{ c.deviceName }}</span>
                <span class="time">{{ formatCountdown(remaining(c)) }}</span>
              </button>
            </div>
          </div>
        </div>

        <!-- 待机态 -->
        <div v-else class="cc-idle">
          <div class="cc-idle-icon"><PhoneOutlined /></div>
          <div class="cc-idle-title">等待设备呼叫</div>
          <div class="cc-idle-desc">
            设备侧用户按下「一键呼叫」按键，来电会在这里与任意页面同步弹出
          </div>
          <div class="cc-idle-steps">
            <div class="step"><span class="num">1</span><span>来电弹出</span></div>
            <RightOutlined class="arrow" />
            <div class="step"><span class="num">2</span><span>立即接通</span></div>
            <RightOutlined class="arrow" />
            <div class="step"><span class="num">3</span><span>查看画面并语音沟通</span></div>
          </div>
          <div class="cc-idle-tip">挂断由设备侧触发 · 接通后坐席端仅可开关麦克风</div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.cc-page {
  padding: 8px 12px 12px;
  height: calc(100vh - 64px);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  color: #1e293b;
}

/* ========== 头部 ========== */
.cc-head {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 2px 4px 12px;
}
.cc-head-left { min-width: 0; }
.cc-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #1e293b;
  line-height: 1.4;
}
.cc-sub {
  margin: 2px 0 0;
  font-size: 12px;
  color: #94a3b8;
}
.cc-head-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}
.cc-agent {
  display: flex;
  align-items: center;
  gap: 9px;
  height: 46px;
  padding: 0 14px 0 6px;
  background: #fff;
  border: 1px solid #bae0ff;
  border-radius: 23px;
  box-shadow: 0 2px 10px rgba(22, 119, 255, 0.12);
  flex-shrink: 0;
}
.cc-agent-avatar {
  position: relative;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #1677ff;
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  box-shadow: 0 2px 6px rgba(22, 119, 255, 0.28);
}
.cc-agent-online-dot {
  position: absolute;
  right: -1px;
  bottom: -1px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #52c41a;
  border: 2px solid #fff;
  box-sizing: border-box;
}
.cc-agent-info {
  display: flex;
  flex-direction: column;
  gap: 3px;
  line-height: 1.1;
}
.cc-agent-line { display: flex; align-items: center; gap: 6px; }
.cc-agent-name { font-size: 13px; font-weight: 600; color: #1e293b; }
.cc-agent-role { font-size: 11px; font-weight: 400; color: #94a3b8; }
.cc-agent-state {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 17px;
  padding: 0 6px;
  border-radius: 9px;
  background: #f6ffed;
  border: 1px solid #b7eb8f;
  color: #389e0d;
  font-size: 11px;
  font-weight: 500;
  width: fit-content;
  white-space: nowrap;
}
.cc-agent-state i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #52c41a;
}

/* ========== 主布局 ========== */
.cc-main {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: 12px;
}

/* ========== 左侧实时来电 ========== */
.cc-side {
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: #fff;
  border: 1px solid #eef1f5;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02);
  overflow: hidden;
}

.cc-side-head {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  background: linear-gradient(135deg, #f0f5ff 0%, #f7fbff 100%);
  border-bottom: 1px solid #e6edf7;
}
.cc-side-title {
  font-size: 14px;
  font-weight: 600;
  color: #1e293b;
}
.cc-side-count {
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 12px;
  color: #64748b;
  background: #fff;
  border: 1px solid #e6edf7;
  font-variant-numeric: tabular-nums;
}
.cc-side-count.active {
  color: #1677ff;
  background: #e6f4ff;
  border-color: #bae0ff;
  font-weight: 500;
}

.cc-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cc-item {
  position: relative;
  padding: 10px 10px 12px;
  border-radius: 8px;
  border: 1px solid #eef1f5;
  background: #fff;
  cursor: pointer;
  transition: all 0.2s;
  overflow: hidden;
}
.cc-item:hover {
  border-color: #b3d8ff;
  box-shadow: 0 2px 8px rgba(22, 119, 255, 0.06);
}
.cc-item.selected {
  border-color: #91caff;
  background: #f0f7ff;
  box-shadow: 0 2px 8px rgba(22, 119, 255, 0.1);
}

.cc-item-top {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.cc-item-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  color: #1677ff;
  background: #e6f4ff;
}
.cc-item-main { flex: 1; min-width: 0; }
.cc-item-name {
  font-size: 13px;
  font-weight: 600;
  color: #1e293b;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cc-item-org {
  margin-top: 2px;
  font-size: 11px;
  color: #94a3b8;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cc-item-timer {
  flex-shrink: 0;
  text-align: right;
  margin-top: 1px;
}
.cc-item-timer .num {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: #1677ff;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}
.cc-item-timer .lbl {
  display: block;
  margin-top: 2px;
  font-size: 10px;
  color: #94a3b8;
}
.cc-item.urgent .cc-item-timer .num { color: #f5222d; }

.cc-item-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 9px;
}
.cc-item-time {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: #94a3b8;
  font-variant-numeric: tabular-nums;
}
.cc-item-time :deep(.anticon) { font-size: 11px; }
.cc-item-answer {
  height: 28px;
  padding: 0 12px;
  font-size: 12px;
  border-radius: 6px;
  box-shadow: none;
}

.cc-item-progress {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  background: #e6f4ff;
}
.cc-item-progress i {
  display: block;
  height: 100%;
  background: #1677ff;
  transition: width 0.5s linear, background 0.3s;
}
.cc-item.urgent .cc-item-progress i { background: #ff4d4f; }

/* 左侧空态 */
.cc-side-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 16px 24px;
  text-align: center;
}
.cc-empty-icon {
  width: 56px;
  height: 56px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: #1677ff;
  background: linear-gradient(135deg, #f0f5ff 0%, #e6f4ff 100%);
  border: 1px solid #d6e4ff;
}
.cc-empty-title {
  margin-top: 14px;
  font-size: 14px;
  font-weight: 600;
  color: #1e293b;
}
.cc-empty-desc {
  margin-top: 5px;
  font-size: 12px;
  color: #94a3b8;
  line-height: 1.7;
}

.cc-side-foot {
  flex-shrink: 0;
  padding: 10px 12px 12px;
  border-top: 1px solid #f0f4f8;
}
.cc-side-foot :deep(.ant-btn) {
  font-size: 12px;
  color: #64748b;
  border-color: #d9e2ef;
}

/* 左侧通话中 */
.cc-side-busy {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px;
  text-align: center;
}
.cc-busy-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  color: #1677ff;
  background: #e6f4ff;
  margin-bottom: 12px;
}
.cc-busy-title { font-size: 14px; font-weight: 600; color: #1e293b; }
.cc-busy-desc {
  margin-top: 6px;
  font-size: 12px;
  color: #94a3b8;
  line-height: 1.7;
}
.cc-busy-device {
  margin-top: 12px;
  max-width: 100%;
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid #e6edf7;
  background: #f7f9fc;
  font-size: 12px;
  color: #475569;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ========== 右侧舞台 ========== */
.cc-stage {
  min-width: 0;
  min-height: 0;
  display: flex;
}
.cc-stage > :deep(.cs-root) { flex: 1; }

/* 待机态 */
.cc-idle {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px 24px;
  text-align: center;
  background: #fff;
  border: 1px solid #eef1f5;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02);
}
.cc-idle-icon {
  width: 72px;
  height: 72px;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30px;
  color: #1677ff;
  background: linear-gradient(135deg, #f0f5ff 0%, #e6f4ff 100%);
  border: 1px solid #d6e4ff;
}
.cc-idle-title {
  margin-top: 18px;
  font-size: 18px;
  font-weight: 600;
  color: #1e293b;
}
.cc-idle-desc {
  margin-top: 8px;
  max-width: 420px;
  font-size: 13px;
  line-height: 1.7;
  color: #94a3b8;
}
.cc-idle-steps {
  margin-top: 24px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
}
.cc-idle-steps .step {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  border-radius: 8px;
  background: #f8fafc;
  border: 1px solid #eef1f5;
  font-size: 13px;
  color: #475569;
}
.cc-idle-steps .num {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #1677ff;
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.cc-idle-steps .arrow {
  font-size: 11px;
  color: #cbd5e1;
}
.cc-idle-tip {
  margin-top: 18px;
  font-size: 12px;
  color: #94a3b8;
}

/* 来电态 */
.cc-ring {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid #d6e4ff;
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(22, 119, 255, 0.08), 0 1px 3px rgba(0, 0, 0, 0.04);
  overflow: hidden;
}
.cc-ring-head {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 18px;
  background: linear-gradient(135deg, #f0f5ff 0%, #e6f4ff 100%);
  border-bottom: 1px solid #d6e4ff;
}
.cc-ring-head-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: #1677ff;
}
.cc-ring-head-title .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #ff4d4f;
  animation: ccBlink 1.3s ease-in-out infinite;
}
@keyframes ccBlink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}
.cc-ring-head-meta {
  font-size: 12px;
  color: #64748b;
  font-variant-numeric: tabular-nums;
}

.cc-ring-body {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: clamp(32px, 6vw, 72px);
  padding: 28px 32px 20px;
}

.cc-ring-timer { flex-shrink: 0; text-align: center; }
.cc-ring-timer-label {
  font-size: 13px;
  color: #64748b;
  margin-bottom: 8px;
}
.cc-ring-timer-num {
  font-size: clamp(50px, 6vw, 66px);
  font-weight: 600;
  color: #1677ff;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  letter-spacing: 1px;
}
.cc-ring-timer-num.urgent { color: #f5222d; }
.cc-ring-timer-track {
  width: 180px;
  height: 6px;
  margin: 16px auto 10px;
  border-radius: 999px;
  background: #e6f4ff;
  overflow: hidden;
}
.cc-ring-timer-track i {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: #1677ff;
  transition: width 0.5s linear;
}
.cc-ring-timer-track i.urgent { background: #ff4d4f; }
.cc-ring-timer-tip {
  font-size: 12px;
  color: #94a3b8;
}

.cc-ring-info { max-width: 460px; min-width: 0; }
.cc-ring-device {
  font-size: 22px;
  font-weight: 600;
  color: #1e293b;
  line-height: 1.4;
}
.cc-ring-org {
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  color: #64748b;
}
.cc-ring-org :deep(.anticon) { font-size: 12px; flex-shrink: 0; }
.cc-ring-meta {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  font-size: 12px;
  color: #94a3b8;
  font-variant-numeric: tabular-nums;
}
.cc-ring-answer {
  margin-top: 20px;
  height: 44px;
  padding: 0 28px;
  font-size: 15px;
  font-weight: 500;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(22, 119, 255, 0.25);
}
.cc-ring-notes {
  margin-top: 14px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: #94a3b8;
  line-height: 1.6;
}

.cc-queue {
  flex-shrink: 0;
  border-top: 1px solid #eef1f5;
  background: #fafcff;
  padding: 10px 18px 12px;
  display: flex;
  align-items: center;
  gap: 12px;
}
.cc-queue-label {
  font-size: 12px;
  color: #94a3b8;
  flex-shrink: 0;
}
.cc-queue-list {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  flex: 1;
  padding-bottom: 1px;
}
.cc-queue-item {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 30px;
  padding: 0 10px;
  border-radius: 6px;
  border: 1px solid #e6edf7;
  background: #fff;
  color: #64748b;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.18s;
}
.cc-queue-item:hover { border-color: #b3d8ff; color: #1677ff; }
.cc-queue-item.active {
  border-color: #1677ff;
  background: #e6f4ff;
  color: #1677ff;
  font-weight: 500;
}
.cc-queue-item .idx {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #f0f2f5;
  color: #64748b;
  font-size: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.cc-queue-item.active .idx { background: #1677ff; color: #fff; }
.cc-queue-item .time {
  font-variant-numeric: tabular-nums;
  color: #94a3b8;
}
.cc-queue-item.active .time { color: #1677ff; }

/* ========== 响应式 ========== */
@media (max-width: 1080px) {
  .cc-main { grid-template-columns: 280px minmax(0, 1fr); }
  .cc-ring-device { font-size: 20px; }
}
@media (max-width: 860px) {
  .cc-page { height: auto; min-height: calc(100vh - 64px); }
  .cc-head { flex-wrap: wrap; }
  .cc-main { grid-template-columns: 1fr; }
  .cc-side { max-height: 380px; }
  .cc-stage { min-height: 500px; }
}
</style>
