<script setup lang="ts">
import { ref, reactive, computed, nextTick, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import qrcode from 'qrcode-generator'
import { QrcodeOutlined, ReadOutlined, CloseOutlined, CustomerServiceOutlined, WechatOutlined, MobileOutlined, AppleOutlined, AndroidOutlined } from '@ant-design/icons-vue'

const route = useRoute()
// 首页（工作台）常驻显示，其他页面向右隐藏仅漏出一半
const isHome = computed(() => route.path === '/' || route.path === '/workbench')

// 用户使用手册：使用相对路径，构建部署到任意子路径也能正确加载
const MANUAL_URL = 'manual/manual.html'
const openManual = () => {
  if (MANUAL_URL) window.open(MANUAL_URL, '_blank', 'noopener')
}

// App 介绍与下载页：使用相对路径，构建部署到任意子路径也能正确加载
const APP_INTRO_URL = 'app-intro/index.html'
const openAppIntro = () => {
  if (APP_INTRO_URL) window.open(APP_INTRO_URL, '_blank', 'noopener')
}

// 小程序落地链接（用于生成二维码与复制链接），替换为实际小程序链接即可
const MINIPROGRAM_LINK = 'https://www.grushome.com/'
// 下载页绝对地址，扫码后直接定位到下载区（#download）
const getAppIntroLink = () => `${new URL(APP_INTRO_URL, window.location.href).href}#download`

// 用内联 SVG 生成真实可扫描的二维码
const buildQrSvg = (text: string, label: string) => {
  const qr = qrcode(0, 'M')
  qr.addData(text)
  qr.make()
  const count = qr.getModuleCount()
  const quiet = 2
  const size = count + quiet * 2
  let path = ''
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (qr.isDark(r, c)) path += `M${c + quiet},${r + quiet}h1v1h-1z`
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="${label}"><rect width="${size}" height="${size}" fill="transparent"/><path d="${path}" fill="#111827"/></svg>`
}

const miniQrSvg = computed(() => buildQrSvg(MINIPROGRAM_LINK, '装维小程序二维码'))
const appQrSvg = computed(() => buildQrSvg(getAppIntroLink(), '移动端 App 下载二维码'))
const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)

// ====== 展开状态：与生产一致，点击主按钮展开 / 收起（展开后主按钮变为关闭图标） ======
const expanded = ref(false)
const qrBtnRef = ref<HTMLElement | null>(null)
const cardRef = ref<HTMLElement | null>(null)

// ====== 二维码卡片：hover 预览 + click 固定，兼容触屏 ======
const cardOpen = ref(false)
const cardPinned = ref(false)
let showTimer: ReturnType<typeof setTimeout> | null = null
let hideTimer: ReturnType<typeof setTimeout> | null = null

const clearTimers = () => {
  if (showTimer) { clearTimeout(showTimer); showTimer = null }
  if (hideTimer) { clearTimeout(hideTimer); hideTimer = null }
}
const scheduleShow = () => {
  if (hideTimer) { clearTimeout(hideTimer); hideTimer = null }
  if (cardOpen.value) return
  showTimer = setTimeout(() => {
    cardOpen.value = true
    nextTick(updatePosition)
  }, 120)
}
const scheduleHide = () => {
  if (showTimer) { clearTimeout(showTimer); showTimer = null }
  if (cardPinned.value) return
  hideTimer = setTimeout(() => { cardOpen.value = false }, 220)
}
const closeCard = () => {
  clearTimers()
  cardPinned.value = false
  cardOpen.value = false
}
const toggleExpanded = () => {
  expanded.value = !expanded.value
  if (!expanded.value) closeCard()
}
const onQrEnter = (e: MouseEvent) => {
  qrBtnRef.value = e.currentTarget as HTMLElement
  updatePosition()
  scheduleShow()
}
const onQrLeave = () => scheduleHide()
const onQrClick = (e: MouseEvent) => {
  if (isMobile) {
    openAppIntro()
    return
  }
  qrBtnRef.value = e.currentTarget as HTMLElement
  updatePosition()
  if (cardPinned.value) {
    closeCard()
  } else {
    clearTimers()
    cardPinned.value = true
    cardOpen.value = true
    nextTick(updatePosition)
  }
}

// 卡片位于二维码按钮左侧，垂直居中并限制在视口内
const cardStyle = reactive({ top: '0px', right: '0px' })
function updatePosition() {
  if (!qrBtnRef.value) return
  const rect = qrBtnRef.value.getBoundingClientRect()
  const height = cardRef.value?.offsetHeight || 320
  const center = rect.top + rect.height / 2
  const top = Math.min(
    Math.max(center, height / 2 + 12),
    window.innerHeight - height / 2 - 12,
  )
  cardStyle.top = `${top}px`
  cardStyle.right = `${window.innerWidth - rect.left + 14}px`
}

// ====== 复制链接 ======
const copied = ref(false)
let copyTimer: ReturnType<typeof setTimeout> | null = null
const fallbackCopy = (text: string) => {
  const el = document.createElement('textarea')
  el.value = text
  el.style.position = 'fixed'
  el.style.opacity = '0'
  document.body.appendChild(el)
  el.select()
  document.execCommand('copy')
  document.body.removeChild(el)
}
const copyLink = async () => {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(MINIPROGRAM_LINK)
    } else {
      fallbackCopy(MINIPROGRAM_LINK)
    }
  } catch {
    fallbackCopy(MINIPROGRAM_LINK)
  }
  copied.value = true
  if (copyTimer) clearTimeout(copyTimer)
  copyTimer = setTimeout(() => { copied.value = false }, 1600)
}

// ====== 全局事件：点击外部 / ESC 关闭 ======
const onDocMouseDown = (e: MouseEvent) => {
  if (!cardOpen.value) return
  const target = e.target as Node | null
  if (!target) return
  if (cardRef.value?.contains(target) || qrBtnRef.value?.contains(target)) return
  closeCard()
}
const onKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    if (cardOpen.value) closeCard()
    else if (expanded.value) expanded.value = false
  }
}

const onCardEnter = () => {
  if (hideTimer) { clearTimeout(hideTimer); hideTimer = null }
}
const onCardLeave = () => scheduleHide()

onMounted(() => {
  window.addEventListener('scroll', updatePosition, true)
  window.addEventListener('resize', updatePosition)
  document.addEventListener('mousedown', onDocMouseDown)
  document.addEventListener('keydown', onKeydown)
})
onUnmounted(() => {
  window.removeEventListener('scroll', updatePosition, true)
  window.removeEventListener('resize', updatePosition)
  document.removeEventListener('mousedown', onDocMouseDown)
  document.removeEventListener('keydown', onKeydown)
  clearTimers()
  if (copyTimer) clearTimeout(copyTimer)
})
</script>

<template>
  <!-- 右下角悬浮按钮组：结构与线上保持一致，二维码 / 使用手册 / 主开关 -->
  <div
    class="fb-dock"
    :class="{ 'fb-hidden': !isHome, 'fb-open': expanded || cardOpen }"
    :style="{ insetInlineEnd: '24px', bottom: '120px' }"
  >
    <Transition name="fb-stack">
      <div v-show="expanded" class="fb-stack">
        <button
          type="button"
          class="fb-btn fb-btn-top"
          aria-label="二维码"
          @mouseenter="onQrEnter"
          @mouseleave="onQrLeave"
          @click="onQrClick"
        >
          <QrcodeOutlined />
        </button>
        <button type="button" class="fb-btn fb-btn-bottom" aria-label="使用手册" @click="openManual">
          <ReadOutlined />
        </button>
      </div>
    </Transition>

    <button
      type="button"
      class="fb-btn fb-main"
      :class="{ 'is-open': expanded }"
      :aria-expanded="expanded"
      :aria-label="expanded ? '收起' : '更多'"
      @click="toggleExpanded"
    >
      <CloseOutlined v-if="expanded" class="fb-main-close" />
      <CustomerServiceOutlined v-else />
    </button>
  </div>

  <!-- 小程序二维码卡片 -->
  <Teleport to="body">
    <Transition name="fb-card">
      <div
        v-if="cardOpen"
        ref="cardRef"
        class="fb-card-wrap"
        :style="{ top: cardStyle.top, right: cardStyle.right }"
        @mouseenter="onCardEnter"
        @mouseleave="onCardLeave"
      >
        <div class="fb-card" role="dialog" aria-label="获取客户端">
          <!-- 小程序与移动端 App 同级并列展示 -->
          <div class="fb-client">
            <div class="fb-client-title">装维小程序</div>
            <div class="fb-code-stage">
              <div class="fb-code" v-html="miniQrSvg" />
              <span class="fb-code-badge fb-badge-wechat"><WechatOutlined /></span>
            </div>
            <p class="fb-client-tip">打开微信扫一扫</p>
            <button type="button" class="fb-link" @click="copyLink">
              {{ copied ? '已复制' : '复制链接' }}
            </button>
          </div>

          <span class="fb-card-divider" />

          <div class="fb-client">
            <div class="fb-client-title">移动端 App</div>
            <a class="fb-code-stage fb-code-stage-link" @click="openAppIntro">
              <div class="fb-code" v-html="appQrSvg" />
              <span class="fb-code-badge fb-badge-app"><MobileOutlined /></span>
            </a>
            <p class="fb-client-platform" aria-label="支持 iOS 与 Android">
              <AppleOutlined />
              <AndroidOutlined />
            </p>
            <a class="fb-link" @click="openAppIntro">前往APP官网</a>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style>
/* ====== 悬浮按钮组 ====== */
.fb-dock {
  position: fixed;
  z-index: 1090;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.fb-btn {
  width: 46px;
  height: 46px;
  padding: 0;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 21px;
  color: #1f2329;
  background: transparent;
  cursor: pointer;
  transition: color 0.2s ease, background 0.2s ease, transform 0.2s ease;
}
.fb-btn:hover {
  color: #1677ff;
}
.fb-btn:active {
  transform: scale(0.94);
}
.fb-btn:focus-visible {
  outline: 2px solid #1677ff;
  outline-offset: -3px;
}

/* 二维码 + 使用手册：合并的白色圆角卡片组 */
.fb-stack {
  display: flex;
  flex-direction: column;
  border-radius: 15px;
  overflow: hidden;
  background: linear-gradient(180deg, #ffffff 0%, #f7f9fc 100%);
  border: 1px solid rgba(15, 23, 42, 0.07);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    0 2px 6px rgba(15, 23, 42, 0.06),
    0 12px 26px -10px rgba(15, 23, 42, 0.2);
}
.fb-btn-top:hover,
.fb-btn-bottom:hover {
  background: linear-gradient(180deg, #f5f9ff 0%, #eaf3ff 100%);
}
.fb-btn-bottom {
  border-top: 1px solid #edf0f4;
}

/* 主开关：独立白色圆角按钮，展开时显示关闭图标 */
.fb-main {
  border-radius: 15px;
  background: linear-gradient(180deg, #ffffff 0%, #f7f9fc 100%);
  border: 1px solid rgba(15, 23, 42, 0.07);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    0 2px 6px rgba(15, 23, 42, 0.06),
    0 12px 26px -10px rgba(15, 23, 42, 0.2);
}
.fb-main:hover {
  transform: translateY(-2px);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    0 4px 10px rgba(15, 23, 42, 0.08),
    0 16px 30px -10px rgba(15, 23, 42, 0.24);
}
.fb-main:active {
  transform: scale(0.94);
}
.fb-main.is-open {
  color: #1f2329;
}
.fb-main-close {
  font-size: 18px;
}

/* 非首页：向右隐藏，仅漏出一半 */
.fb-hidden {
  transition: transform 0.3s ease, opacity 0.3s ease;
}
.fb-hidden:not(:hover):not(.fb-open) {
  transform: translateX(calc(100% - 12px));
  opacity: 0.7;
}
.fb-hidden:hover,
.fb-hidden.fb-open {
  transform: translateX(0);
  opacity: 1;
}

/* ====== 二维码卡片 ====== */
.fb-card-wrap {
  position: fixed;
  z-index: 1100;
  transform: translateY(-50%);
}

.fb-card {
  width: 396px;
  padding: 18px 8px 14px;
  border-radius: 20px;
  background: linear-gradient(180deg, #ffffff 0%, #fbfcff 100%);
  border: 1px solid rgba(15, 23, 42, 0.05);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    0 4px 12px rgba(15, 23, 42, 0.06),
    0 20px 44px -16px rgba(15, 23, 42, 0.28);
  display: flex;
  align-items: stretch;
}

.fb-client {
  flex: 1;
  min-width: 0;
  padding: 0 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.fb-client-title {
  font-size: 15px;
  font-weight: 600;
  color: #141414;
  letter-spacing: 0.2px;
}
.fb-card-divider {
  width: 1px;
  margin: 4px 0;
  background: linear-gradient(180deg, transparent, #e9edf3 18%, #e9edf3 82%, transparent);
}

/* 圆形码盘：外圈柔光 + 圆形白底 + 平台角标 */
.fb-code-stage {
  position: relative;
  width: 148px;
  height: 148px;
  margin: 12px 0 9px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at 50% 38%, #ffffff 52%, #f0f6ff 100%);
  box-shadow:
    inset 0 0 0 1px rgba(22, 119, 255, 0.06),
    0 0 0 6px rgba(22, 119, 255, 0.035),
    0 14px 28px -14px rgba(15, 47, 110, 0.3);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.fb-code-stage-link {
  cursor: pointer;
  text-decoration: none;
}
.fb-code-stage-link:hover {
  transform: translateY(-2px);
  box-shadow:
    inset 0 0 0 1px rgba(22, 119, 255, 0.12),
    0 0 0 6px rgba(22, 119, 255, 0.055),
    0 18px 32px -14px rgba(15, 47, 110, 0.36);
}
.fb-code {
  width: 110px;
  height: 110px;
}
.fb-code svg {
  display: block;
  width: 100%;
  height: 100%;
}
.fb-code-badge {
  position: absolute;
  right: 6px;
  bottom: 8px;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  color: #fff;
  border: 3px solid #fff;
  box-sizing: border-box;
}
.fb-badge-wechat {
  background: linear-gradient(135deg, #3ddc84 0%, #07c160 100%);
  box-shadow: 0 4px 10px rgba(7, 193, 96, 0.3);
}
.fb-badge-app {
  background: linear-gradient(135deg, #4096ff 0%, #1677ff 100%);
  box-shadow: 0 4px 10px rgba(22, 119, 255, 0.3);
}

.fb-client-tip {
  margin: 0 0 9px;
  font-size: 12px;
  color: #8c8c8c;
}
.fb-client-platform {
  margin: 0 0 9px;
  height: 18px;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 16px;
  color: #8c8c8c;
}

.fb-link {
  padding: 0;
  border: none;
  background: transparent;
  font-size: 12px;
  font-family: inherit;
  color: #1677ff;
  cursor: pointer;
  text-decoration: none;
  transition: color 0.2s ease;
}
.fb-link:hover {
  color: #4096ff;
}

/* ====== 过渡动画 ====== */
.fb-stack-enter-active,
.fb-stack-leave-active {
  transition: opacity 0.18s ease, transform 0.22s cubic-bezier(0.34, 1.3, 0.64, 1);
  transform-origin: right bottom;
}
.fb-stack-enter-from,
.fb-stack-leave-to {
  opacity: 0;
  transform: translateY(10px) scale(0.92);
}

.fb-card-enter-active {
  transition: opacity 0.16s ease, transform 0.22s cubic-bezier(0.34, 1.3, 0.64, 1);
}
.fb-card-leave-active {
  transition: opacity 0.12s ease, transform 0.14s ease;
}
.fb-card-enter-from {
  opacity: 0;
  transform: translateY(-50%) translateX(10px) scale(0.96);
}
.fb-card-leave-to {
  opacity: 0;
  transform: translateY(-50%) translateX(4px) scale(0.98);
}

@media (max-width: 768px) {
  .fb-dock {
    bottom: 84px !important;
    inset-inline-end: 14px !important;
  }
}
</style>
