<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { message } from 'antdv-next'
import {
  ExperimentOutlined, PhoneFilled, PhoneOutlined, DisconnectOutlined,
  ClockCircleOutlined, TeamOutlined, ExclamationCircleOutlined, ReloadOutlined,
  DownOutlined,
} from '@antdv-next/icons'
import { useCallCenterStore } from '@/stores/callCenter'

const store = useCallCenterStore()

const selectedDeviceId = ref<string>(store.devices.find(d => d.oneKeyCall && d.online)?.id ?? store.devices[0]?.id ?? '')

const deviceOptions = computed(() => store.devices.map(d => ({
  value: d.id,
  label: `${d.name}${d.online ? '' : '（离线）'}`,
})))

watch(() => store.devices, devs => {
  if (!devs.some(d => d.id === selectedDeviceId.value)) {
    selectedDeviceId.value = devs[0]?.id ?? ''
  }
})

const emitCall = () => {
  const res = store.simulateDeviceCall(selectedDeviceId.value)
  if (!res.ok) {
    if (res.reason === 'busy') message.warning('该设备正在呼叫或通话中，请选择其他设备')
    else if (res.reason === 'offline') { /* store 已统一提示「设备离线，呼叫失败」 */ }
    else if (res.reason === 'no_capability') message.warning('该设备不支持一键呼叫')
    else message.warning('设备不存在')
  }
}

const hasAnyCall = computed(() => !!store.activeCall || store.ringingCalls.length > 0)
const hasRinging = computed(() => store.ringingCalls.length > 0)

const onHangup = () => { if (!store.hangupByDevice()) message.info('当前没有可挂断的呼叫') }
const onOffline = () => { if (!store.simulateDeviceOffline()) message.info('当前没有可模拟离线的呼叫') }
const onTimeout = () => { if (!store.simulateTimeout()) message.info('当前没有振铃中的来电') }
const onOtherAnswer = () => { if (!store.simulateOtherAgentAnswer()) message.info('当前没有振铃中的来电') }
const onNetwork = () => { if (!store.simulateNetworkInterrupt()) message.info('当前没有正在进行的通话') }

const onReset = () => {
  store.resetDemo()
  message.success('演示数据已重置')
}

const open = () => store.setDemoOpen(true)
const close = () => store.setDemoOpen(false)
</script>

<template>
  <!-- 收起态入口 -->
  <Transition name="cdc-fade">
    <button v-if="!store.demoOpen" class="cdc-entry" type="button" @click="open">
      <ExperimentOutlined />
      <span>原型演示 · 设备模拟器</span>
      <span v-if="store.ringingCalls.length" class="cdc-entry-dot">{{ store.ringingCalls.length }}</span>
    </button>
  </Transition>

  <!-- 展开态面板 -->
  <Transition name="cdc-slide">
    <div v-if="store.demoOpen" class="cdc-panel">
      <div class="cdc-head">
        <div class="cdc-head-left">
          <span class="cdc-head-icon"><ExperimentOutlined /></span>
          <div>
            <div class="cdc-title">设备模拟器</div>
            <div class="cdc-sub">原型演示 · 模拟设备侧行为</div>
          </div>
        </div>
        <a-button type="text" size="small" class="cdc-collapse" aria-label="收起设备模拟器" @click="close">
          <DownOutlined />
        </a-button>
      </div>

      <div class="cdc-body">
        <div class="cdc-label">模拟设备发起一键呼叫</div>
        <div class="cdc-call-row">
          <a-select
            v-model:value="selectedDeviceId"
            :options="deviceOptions"
            size="small"
            style="flex: 1; min-width: 0"
            :popup-match-select-width="false"
            :dropdown-style="{ zIndex: 4500 }"
          />
          <a-button type="primary" size="small" @click="emitCall">
            <template #icon><PhoneFilled /></template>
            发起呼叫
          </a-button>
        </div>

        <div class="cdc-divider"></div>

        <div class="cdc-label">模拟设备侧 / 异常场景</div>
        <div class="cdc-actions">
          <a-button size="small" block :disabled="!hasAnyCall" @click="onHangup">
            <template #icon><PhoneOutlined /></template>
            设备挂断
          </a-button>
          <a-button size="small" block :disabled="!hasAnyCall" @click="onOffline">
            <template #icon><DisconnectOutlined /></template>
            设备离线
          </a-button>
          <a-button size="small" block :disabled="!hasRinging" @click="onTimeout">
            <template #icon><ClockCircleOutlined /></template>
            振铃超时
          </a-button>
          <a-button size="small" block :disabled="!hasRinging" @click="onOtherAnswer">
            <template #icon><TeamOutlined /></template>
            其他坐席接听
          </a-button>
          <a-button class="wide" size="small" block :disabled="!store.activeCall" @click="onNetwork">
            <template #icon><ExclamationCircleOutlined /></template>
            通话中网络中断
          </a-button>
        </div>

        <div class="cdc-status">
          <span class="cdc-status-dot" :class="{ active: hasAnyCall }"></span>
          <span v-if="store.activeCall">通话中 · {{ store.activeCall.deviceName }}</span>
          <span v-else-if="store.ringingCalls.length">振铃中 {{ store.ringingCalls.length }} 路 · 等待接听</span>
          <span v-else>当前无进行中的呼叫</span>
        </div>

        <a-button size="small" type="dashed" block class="cdc-reset" @click="onReset">
          <template #icon><ReloadOutlined /></template>
          重置演示数据
        </a-button>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.cdc-entry {
  position: fixed;
  left: 20px;
  bottom: 20px;
  z-index: 4000;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 36px;
  padding: 0 14px;
  border-radius: 18px;
  border: 1px solid #d6e4ff;
  background: #fff;
  color: #334155;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  box-shadow: 0 2px 12px rgba(15, 47, 110, 0.12);
  transition: all 0.18s;
}
.cdc-entry:hover {
  color: #1677ff;
  border-color: #91caff;
  box-shadow: 0 4px 16px rgba(22, 119, 255, 0.16);
}
.cdc-entry :deep(.anticon) { font-size: 13px; color: #1677ff; }
.cdc-entry-dot {
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: #ff4d4f;
  color: #fff;
  font-size: 10px;
  line-height: 16px;
  text-align: center;
}

.cdc-panel {
  position: fixed;
  left: 20px;
  bottom: 20px;
  z-index: 4000;
  width: 338px;
  max-width: calc(100vw - 24px);
  border-radius: 12px;
  background: #fff;
  border: 1px solid #eef1f5;
  box-shadow: 0 8px 28px rgba(15, 47, 110, 0.16), 0 1px 3px rgba(0, 0, 0, 0.04);
  overflow: hidden;
}

.cdc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  background: linear-gradient(135deg, #f0f5ff 0%, #f7fbff 100%);
  border-bottom: 1px solid #e6edf7;
}
.cdc-head-left { display: flex; align-items: center; gap: 9px; }
.cdc-head-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  color: #fff;
  background: #1677ff;
  box-shadow: 0 4px 10px rgba(22, 119, 255, 0.25);
}
.cdc-title { font-size: 14px; font-weight: 600; color: #1e293b; line-height: 1.3; }
.cdc-sub { margin-top: 1px; font-size: 11px; color: #94a3b8; }

.cdc-body { padding: 12px 14px 14px; }

.cdc-label {
  font-size: 12px;
  font-weight: 500;
  color: #64748b;
  margin-bottom: 7px;
}
.cdc-call-row { display: flex; gap: 8px; align-items: center; }

.cdc-divider { height: 1px; background: #f0f4f8; margin: 12px 0; }

.cdc-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.cdc-actions :deep(.ant-btn) {
  font-size: 12px;
  color: #475569;
}
.cdc-actions .wide { grid-column: 1 / -1; }

.cdc-status {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 11px;
  padding: 7px 10px;
  border-radius: 6px;
  background: #f7f9fc;
  border: 1px solid #eef1f5;
  font-size: 12px;
  color: #64748b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cdc-status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #cbd5e1;
  flex-shrink: 0;
}
.cdc-status-dot.active {
  background: #1677ff;
  animation: cdcPulse 1.4s ease-in-out infinite;
}
@keyframes cdcPulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}

.cdc-reset { margin-top: 10px; font-size: 12px; }

.cdc-fade-enter-active,
.cdc-fade-leave-active { transition: all 0.2s ease; }
.cdc-fade-enter-from,
.cdc-fade-leave-to { opacity: 0; transform: translateY(6px); }

.cdc-slide-enter-active,
.cdc-slide-leave-active { transition: all 0.24s cubic-bezier(0.22, 1, 0.36, 1); }
.cdc-slide-enter-from,
.cdc-slide-leave-to { opacity: 0; transform: translateY(12px) scale(0.97); }

@media (max-width: 768px) {
  .cdc-entry, .cdc-panel { left: 12px; bottom: 12px; }
  .cdc-panel { width: calc(100vw - 24px); }
}
</style>
