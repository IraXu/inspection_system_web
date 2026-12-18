<script setup lang="ts">
import { computed, ref } from 'vue'
import dayjs from 'dayjs'
import {
  AudioOutlined, AudioMutedOutlined, VideoCameraOutlined,
  EnvironmentOutlined, InfoCircleOutlined,
} from '@antdv-next/icons'
import { useCallCenterStore, formatCallDuration, type CallRecord } from '@/stores/callCenter'

const props = defineProps<{ call: CallRecord }>()
const store = useCallCenterStore()

const micMuted = ref(false)
const feedError = ref(false)

const elapsedSec = computed(() => {
  const answered = props.call.answeredAtMs ?? store.nowMs
  const end = props.call.endedAtMs ?? store.nowMs
  const cur = Math.min(store.nowMs, end)
  return Math.max(0, Math.floor((cur - answered) / 1000))
})

const clock = computed(() => dayjs(store.nowMs).format('HH:mm:ss'))

const feedImage = computed(() => {
  const parts = props.call.orgPath.split(' / ')
  const place = parts.length >= 2 ? `${parts[parts.length - 2]}${parts[parts.length - 1]}` : props.call.deviceName
  const prompt = `真实安防监控摄像头画面，室内广角俯拍视角，${props.call.deviceType}拍摄效果，${place}，画面明亮自然，现代空间，画面中无人物面部特写，高清监控截图，16:9`
  return `https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=${encodeURIComponent(prompt)}&image_size=landscape_16_9`
})
</script>

<template>
  <div class="cs-root">
    <div class="cs-feed">
      <img
        v-if="!feedError"
        :src="feedImage"
        class="cs-feed-img"
        alt="呼叫者设备实时画面"
        @error="feedError = true"
      />
      <div v-else class="cs-feed-fallback">
        <VideoCameraOutlined />
        <span>实时画面</span>
      </div>
      <div class="cs-vignette"></div>

      <!-- 顶部：设备信息 + 通话状态 -->
      <div class="cs-topbar">
        <div class="cs-device">
          <span class="cs-device-badge"><VideoCameraOutlined /></span>
          <div class="cs-device-meta">
            <div class="cs-device-name">{{ call.deviceName }}</div>
            <div class="cs-device-org">
              <EnvironmentOutlined />
              <span>{{ call.orgPath }}</span>
            </div>
          </div>
        </div>
        <div class="cs-status">
          <div class="cs-status-text">
            <span class="cs-status-dot"></span>
            通话中
          </div>
          <div class="cs-timer">{{ formatCallDuration(elapsedSec) }}</div>
        </div>
      </div>

      <!-- 模拟摄像机 OSD -->
      <div class="cs-osd">
        <span class="cs-osd-name">{{ call.deviceName }} · {{ call.deviceNo }}</span>
        <span class="cs-osd-right">{{ clock }} · FHD</span>
      </div>

      <div class="cs-live-tag">
        <span class="cs-live-dot"></span>
        LIVE · 实时画面
      </div>

      <!-- 底部：仅麦克风开关（无挂断 / 拒接） -->
      <div class="cs-dock">
        <div class="cs-dock-pill">
          <button
            class="cs-mic-btn"
            :class="{ muted: micMuted }"
            type="button"
            :aria-label="micMuted ? '取消静音' : '静音'"
            @click="micMuted = !micMuted"
          >
            <component :is="micMuted ? AudioMutedOutlined : AudioOutlined" />
          </button>
          <div class="cs-mic-meta">
            <span class="cs-mic-label">{{ micMuted ? '麦克风已静音' : '语音已连接' }}</span>
            <div class="cs-wave" :class="{ muted: micMuted }">
              <i v-for="i in 5" :key="i" :style="{ animationDelay: `${(i - 1) * 0.12}s` }"></i>
            </div>
          </div>
        </div>
        <div class="cs-hangup-hint">
          <InfoCircleOutlined />
          <span>挂断由设备侧触发</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cs-root {
  height: 100%;
  min-height: 420px;
  border-radius: 12px;
  overflow: hidden;
  background: #0f172a;
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.12), 0 1px 3px rgba(0, 0, 0, 0.04);
}

.cs-feed {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #0f172a;
}

.cs-feed-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  animation: csFeedIn 0.6s ease-out both;
}

@keyframes csFeedIn {
  from { opacity: 0; transform: scale(1.03); }
  to { opacity: 1; transform: scale(1); }
}

.cs-feed-fallback {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 13px;
  letter-spacing: 1px;
}
.cs-feed-fallback .anticon {
  font-size: 46px;
  opacity: 0.65;
}

.cs-vignette {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(180deg, rgba(12, 18, 32, 0.72) 0%, rgba(12, 18, 32, 0) 30%, rgba(12, 18, 32, 0) 60%, rgba(12, 18, 32, 0.78) 100%);
}

/* 顶部信息 */
.cs-topbar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 3;
  padding: 18px 20px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.cs-device {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.cs-device-badge {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 17px;
  color: #fff;
  background: rgba(255, 255, 255, 0.16);
  border: 1px solid rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(8px);
}

.cs-device-meta { min-width: 0; }
.cs-device-name {
  font-size: 15px;
  font-weight: 600;
  color: #fff;
  letter-spacing: 0.2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cs-device-org {
  margin-top: 2px;
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.72);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cs-device-org span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cs-device-org :deep(.anticon) { flex-shrink: 0; font-size: 11px; }

.cs-status {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.cs-status-text {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 500;
  color: #fff;
  letter-spacing: 0.2px;
}
.cs-status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #52c41a;
  box-shadow: 0 0 0 3px rgba(82, 196, 26, 0.22);
}
.cs-timer {
  font-size: 20px;
  font-weight: 600;
  color: #fff;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.5px;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
}

/* 模拟摄像机 OSD */
.cs-osd {
  position: absolute;
  z-index: 2;
  top: 84px;
  left: 20px;
  right: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 11px;
  letter-spacing: 0.3px;
  color: rgba(255, 255, 255, 0.6);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.5);
  pointer-events: none;
}
.cs-osd-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cs-osd-right { flex-shrink: 0; }

.cs-live-tag {
  position: absolute;
  z-index: 3;
  left: 20px;
  bottom: 96px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.6px;
  color: rgba(255, 255, 255, 0.88);
  background: rgba(15, 23, 42, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(8px);
}
.cs-live-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #ff4d4f;
  animation: csBlink 1.3s ease-in-out infinite;
}
@keyframes csBlink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}

/* 底部控制区 */
.cs-dock {
  position: absolute;
  z-index: 4;
  left: 0;
  right: 0;
  bottom: 20px;
  display: flex;
  justify-content: center;
  padding: 0 20px;
}

.cs-dock-pill {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 18px 6px 6px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
  backdrop-filter: blur(14px);
}

.cs-mic-btn {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: #fff;
  background: #1677ff;
  transition: all 0.18s;
  padding: 0;
}
.cs-mic-btn:hover { background: #4096ff; }
.cs-mic-btn.muted { background: #ff4d4f; }
.cs-mic-btn.muted:hover { background: #ff7875; }

.cs-mic-meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-right: 6px;
}
.cs-mic-label {
  font-size: 12px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.92);
  line-height: 1;
  white-space: nowrap;
}

.cs-wave {
  display: flex;
  align-items: flex-end;
  gap: 3px;
  height: 11px;
}
.cs-wave i {
  display: block;
  width: 2.5px;
  height: 4px;
  border-radius: 2px;
  background: #91caff;
  animation: csWave 0.9s ease-in-out infinite alternate;
}
.cs-wave i:nth-child(2) { animation-duration: 0.7s; }
.cs-wave i:nth-child(3) { animation-duration: 1.1s; }
.cs-wave i:nth-child(4) { animation-duration: 0.8s; }
.cs-wave i:nth-child(5) { animation-duration: 1s; }
.cs-wave.muted i { animation: none; height: 3px; background: rgba(255, 255, 255, 0.25); }
@keyframes csWave {
  from { height: 3px; opacity: 0.55; }
  to { height: 11px; opacity: 1; }
}

.cs-hangup-hint {
  position: absolute;
  right: 20px;
  bottom: 8px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.55);
  pointer-events: none;
}

@media (max-width: 768px) {
  .cs-topbar { padding: 14px; }
  .cs-osd { top: 78px; left: 14px; right: 14px; }
  .cs-device-name { font-size: 14px; }
  .cs-timer { font-size: 17px; }
  .cs-hangup-hint { display: none; }
  .cs-live-tag { left: 14px; bottom: 88px; }
}
</style>
