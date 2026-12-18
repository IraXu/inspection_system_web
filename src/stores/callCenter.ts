import { defineStore } from 'pinia'
import dayjs from 'dayjs'

// ==========================================
// 呼叫中心（原型 Mock 数据与状态机）
// ==========================================

export type CallStatus = 'RINGING' | 'CONNECTED' | 'ENDED'

export type CallEndReason =
  | 'DEVICE_HANGUP'
  | 'RING_TIMEOUT'
  | 'DEVICE_OFFLINE'
  | 'NETWORK_INTERRUPTED'
  | 'CONNECT_FAILED'
  | 'AGENT_OFFLINE'
  | 'CALL_FAILED'

export interface CallDevice {
  id: string
  name: string
  deviceNo: string
  deviceType: string
  orgPathLabel: string
  online: boolean
  oneKeyCall: boolean
}

export interface CallRecord {
  id: string
  callNo: string
  deviceId: string
  deviceName: string
  deviceNo: string
  deviceType: string
  orgPath: string
  startedAt: string
  answeredAt?: string
  endedAt?: string
  status: CallStatus
  endReason?: CallEndReason
  agentName?: string
  durationSec: number
  startedAtMs: number
  answeredAtMs?: number
  endedAtMs?: number
  timeoutAtMs: number
}

export interface CallEventToast {
  id: number
  type: 'info' | 'warning' | 'error' | 'success'
  text: string
}

export const RING_TIMEOUT_SEC = 60
const RING_TIMEOUT_MS = RING_TIMEOUT_SEC * 1000

export const CALL_END_REASON_META: Record<CallEndReason, { label: string; color: string }> = {
  DEVICE_HANGUP: { label: '设备挂断', color: 'success' },
  RING_TIMEOUT: { label: '振铃超时', color: 'warning' },
  DEVICE_OFFLINE: { label: '设备离线', color: 'error' },
  NETWORK_INTERRUPTED: { label: '网络中断', color: 'error' },
  CONNECT_FAILED: { label: '接通失败', color: 'error' },
  AGENT_OFFLINE: { label: '坐席离线', color: 'warning' },
  CALL_FAILED: { label: '呼叫失败', color: 'default' },
}

export const CALL_END_REASON_OPTIONS = (Object.keys(CALL_END_REASON_META) as CallEndReason[]).map(key => ({
  value: key,
  label: CALL_END_REASON_META[key].label,
}))

const MOCK_DEVICES: CallDevice[] = [
  {
    id: 'dev-cc-01',
    name: '1F前台-半球摄像机',
    deviceNo: 'CAM-JN-1001',
    deviceType: '半球摄像机',
    orgPathLabel: '鹤梦信息大中华区 / 华东大区 / 南京市 / 江宁万达 / 1F前台',
    online: true,
    oneKeyCall: true,
  },
  {
    id: 'dev-cc-02',
    name: '2F母婴室-看护一体机',
    deviceNo: 'RC-JN-1002',
    deviceType: '房间监测一体机',
    orgPathLabel: '鹤梦信息大中华区 / 华东大区 / 南京市 / 江宁万达 / 2F母婴室',
    online: true,
    oneKeyCall: true,
  },
  {
    id: 'dev-cc-03',
    name: '3F主通道-枪型摄像机',
    deviceNo: 'CAM-JN-1003',
    deviceType: '枪型摄像机',
    orgPathLabel: '鹤梦信息大中华区 / 华东大区 / 南京市 / 江宁万达 / 3F主通道',
    online: true,
    oneKeyCall: true,
  },
  {
    id: 'dev-cc-04',
    name: '1F收银台-全景摄像机',
    deviceNo: 'CAM-GL-2001',
    deviceType: '全景摄像机',
    orgPathLabel: '鹤梦信息大中华区 / 华东大区 / 南京市 / 鼓楼万达 / 1F收银台',
    online: true,
    oneKeyCall: true,
  },
  {
    id: 'dev-cc-05',
    name: '2F仓库-半球摄像机',
    deviceNo: 'CAM-GL-2002',
    deviceType: '半球摄像机',
    orgPathLabel: '鹤梦信息大中华区 / 华东大区 / 南京市 / 鼓楼万达 / 2F仓库',
    online: true,
    oneKeyCall: true,
  },
  {
    id: 'dev-cc-06',
    name: '1F中庭-球型摄像机',
    deviceNo: 'CAM-QB-3001',
    deviceType: '球型摄像机',
    orgPathLabel: '鹤梦信息大中华区 / 华东大区 / 南京市 / 桥北万象城 / 1F中庭',
    online: true,
    oneKeyCall: true,
  },
  {
    id: 'dev-cc-07',
    name: '停车场出入口-枪型摄像机',
    deviceNo: 'CAM-QB-3002',
    deviceType: '枪型摄像机',
    orgPathLabel: '鹤梦信息大中华区 / 华东大区 / 南京市 / 桥北万象城 / 停车场出入口',
    online: true,
    oneKeyCall: true,
  },
  {
    id: 'dev-cc-08',
    name: '4F休息区-随身看护机',
    deviceNo: 'HM-P100-4001',
    deviceType: '随身看护机',
    orgPathLabel: '鹤梦信息大中华区 / 华东大区 / 南京市 / 新街口店 / 4F休息区',
    online: false,
    oneKeyCall: true,
  },
]

interface SeedRow {
  daysAgo: number
  time?: string
  minutesAgo?: number
  deviceId: string
  reason: CallEndReason
  agent?: string
  dur?: number
  answerDelay?: number
}

const SEED_ROWS: SeedRow[] = [
  { daysAgo: 0, minutesAgo: 420, deviceId: 'dev-cc-01', reason: 'DEVICE_HANGUP', agent: '建成', dur: 73 },
  { daysAgo: 0, minutesAgo: 355, deviceId: 'dev-cc-04', reason: 'RING_TIMEOUT' },
  { daysAgo: 0, minutesAgo: 290, deviceId: 'dev-cc-02', reason: 'DEVICE_HANGUP', agent: '王芳', dur: 42 },
  { daysAgo: 0, minutesAgo: 200, deviceId: 'dev-cc-06', reason: 'DEVICE_HANGUP', agent: '建成', dur: 128 },
  { daysAgo: 0, minutesAgo: 140, deviceId: 'dev-cc-05', reason: 'NETWORK_INTERRUPTED', agent: '陈晓', dur: 36 },
  { daysAgo: 0, minutesAgo: 90, deviceId: 'dev-cc-03', reason: 'DEVICE_OFFLINE', agent: '李建国', dur: 18 },
  { daysAgo: 0, minutesAgo: 45, deviceId: 'dev-cc-07', reason: 'CALL_FAILED' },
  { daysAgo: 1, time: '08:50:11', deviceId: 'dev-cc-01', reason: 'DEVICE_HANGUP', agent: '王芳', dur: 55 },
  { daysAgo: 1, time: '09:42:37', deviceId: 'dev-cc-02', reason: 'DEVICE_HANGUP', agent: '建成', dur: 95 },
  { daysAgo: 1, time: '12:18:45', deviceId: 'dev-cc-05', reason: 'RING_TIMEOUT' },
  { daysAgo: 1, time: '16:22:10', deviceId: 'dev-cc-06', reason: 'CONNECT_FAILED', agent: '陈晓' },
  { daysAgo: 1, time: '18:05:51', deviceId: 'dev-cc-04', reason: 'DEVICE_HANGUP', agent: '李建国', dur: 142 },
  { daysAgo: 2, time: '09:03:15', deviceId: 'dev-cc-03', reason: 'DEVICE_HANGUP', agent: '建成', dur: 61 },
  { daysAgo: 2, time: '10:33:28', deviceId: 'dev-cc-07', reason: 'DEVICE_HANGUP', agent: '王芳', dur: 88 },
  { daysAgo: 2, time: '14:59:02', deviceId: 'dev-cc-01', reason: 'AGENT_OFFLINE', agent: '陈晓', dur: 12 },
  { daysAgo: 3, time: '11:11:11', deviceId: 'dev-cc-02', reason: 'DEVICE_HANGUP', agent: '李建国', dur: 204 },
  { daysAgo: 3, time: '17:40:30', deviceId: 'dev-cc-06', reason: 'DEVICE_HANGUP', agent: '建成', dur: 47 },
  { daysAgo: 4, time: '08:25:09', deviceId: 'dev-cc-08', reason: 'CALL_FAILED' },
  { daysAgo: 5, time: '13:05:44', deviceId: 'dev-cc-04', reason: 'DEVICE_HANGUP', agent: '王芳', dur: 76 },
  { daysAgo: 6, time: '16:48:19', deviceId: 'dev-cc-05', reason: 'DEVICE_HANGUP', agent: '建成', dur: 33 },
]

const fmtDateTime = (ms: number) => dayjs(ms).format('YYYY-MM-DD HH:mm:ss')

const buildHistory = (): CallRecord[] => {
  const today = dayjs().startOf('day')
  const now = Date.now()
  return SEED_ROWS.map((row, idx) => {
    const startedAtMs = row.minutesAgo !== undefined
      ? now - row.minutesAgo * 60_000
      : (() => {
          const [hh, mm, ss] = (row.time ?? '00:00:00').split(':').map(Number)
          return today.subtract(row.daysAgo, 'day').hour(hh).minute(mm).second(ss).valueOf()
        })()
    const device = MOCK_DEVICES.find(d => d.id === row.deviceId) || MOCK_DEVICES[0]
    const record: CallRecord = {
      id: `seed-${idx + 1}`,
      callNo: `CC${dayjs(startedAtMs).format('YYYYMMDD')}-${String(idx + 1).padStart(3, '0')}`,
      deviceId: device.id,
      deviceName: device.name,
      deviceNo: device.deviceNo,
      deviceType: device.deviceType,
      orgPath: device.orgPathLabel,
      startedAt: fmtDateTime(startedAtMs),
      status: 'ENDED',
      endReason: row.reason,
      durationSec: 0,
      startedAtMs,
      timeoutAtMs: startedAtMs + RING_TIMEOUT_MS,
    }
    const noAnswer = row.reason === 'RING_TIMEOUT' || row.reason === 'CALL_FAILED'
    if (noAnswer) {
      const endedAtMs = startedAtMs + (row.reason === 'RING_TIMEOUT' ? RING_TIMEOUT_MS : 2000)
      record.endedAtMs = endedAtMs
      record.endedAt = fmtDateTime(endedAtMs)
    } else {
      const answeredAtMs = startedAtMs + (row.answerDelay ?? 6) * 1000
      const dur = row.dur ?? 0
      const endedAtMs = answeredAtMs + (dur > 0 ? dur * 1000 : 1500)
      record.answeredAtMs = answeredAtMs
      record.answeredAt = fmtDateTime(answeredAtMs)
      record.agentName = row.agent ?? '建成'
      record.durationSec = dur
      record.endedAtMs = endedAtMs
      record.endedAt = fmtDateTime(endedAtMs)
    }
    return record
  })
}

let ticker: ReturnType<typeof setInterval> | null = null
let eventSeq = 0

export const useCallCenterStore = defineStore('callCenter', {
  state: () => ({
    agent: { name: '建成', role: '值班坐席', online: true },
    devices: MOCK_DEVICES.map(d => ({ ...d })),
    calls: buildHistory(),
    activeCallId: null as string | null,
    nowMs: Date.now(),
    lastToast: null as CallEventToast | null,
    demoOpen: false,
    seq: 0,
  }),

  getters: {
    ringingCalls: (state): CallRecord[] =>
      state.calls.filter(c => c.status === 'RINGING').sort((a, b) => a.startedAtMs - b.startedAtMs),
    activeCall: (state): CallRecord | null => {
      if (!state.activeCallId) return null
      return state.calls.find(c => c.id === state.activeCallId && c.status === 'CONNECTED') ?? null
    },
    endedCalls: (state): CallRecord[] =>
      state.calls
        .filter(c => c.status === 'ENDED')
        .sort((a, b) => (b.endedAtMs ?? b.startedAtMs) - (a.endedAtMs ?? a.startedAtMs)),
  },

  actions: {
    setToast(type: CallEventToast['type'], text: string) {
      this.lastToast = { id: ++eventSeq, type, text }
    },

    setDemoOpen(open: boolean) {
      this.demoOpen = open
    },

    startTicker() {
      if (ticker) return
      this.nowMs = Date.now()
      ticker = setInterval(() => this.tick(), 500)
    },

    stopTicker() {
      if (ticker) {
        clearInterval(ticker)
        ticker = null
      }
    },

    tick() {
      this.nowMs = Date.now()
      for (const c of this.calls) {
        if (c.status === 'RINGING' && this.nowMs >= c.timeoutAtMs) {
          this.endCall(c, 'RING_TIMEOUT')
        }
      }
    },

    /** 模拟设备侧用户按下「一键呼叫」按键 */
    simulateDeviceCall(deviceId?: string): { ok: boolean; reason?: 'not_found' | 'no_capability' | 'offline' | 'busy'; call?: CallRecord } {
      const eligible = this.devices.filter(d => d.oneKeyCall && d.online)
      const device = deviceId
        ? this.devices.find(d => d.id === deviceId)
        : eligible[Math.floor(Math.random() * eligible.length)]
      if (!device) return { ok: false, reason: 'not_found' }
      if (!device.oneKeyCall) return { ok: false, reason: 'no_capability' }

      const busy = this.calls.some(c => c.deviceId === device.id && (c.status === 'RINGING' || c.status === 'CONNECTED'))
      if (busy) return { ok: false, reason: 'busy' }

      const now = Date.now()
      this.seq += 1
      const record: CallRecord = {
        id: `call-${now}-${this.seq}`,
        callNo: `CC${dayjs(now).format('YYYYMMDD')}-${String(9000 + this.seq).padStart(4, '0')}`,
        deviceId: device.id,
        deviceName: device.name,
        deviceNo: device.deviceNo,
        deviceType: device.deviceType,
        orgPath: device.orgPathLabel,
        startedAt: fmtDateTime(now),
        status: 'RINGING',
        durationSec: 0,
        startedAtMs: now,
        timeoutAtMs: now + RING_TIMEOUT_MS,
      }

      if (!device.online) {
        record.status = 'ENDED'
        record.endReason = 'CALL_FAILED'
        record.endedAtMs = now + 1500
        record.endedAt = fmtDateTime(record.endedAtMs)
        this.calls.unshift(record)
        this.nowMs = now
        this.setToast('error', '设备离线，呼叫失败')
        return { ok: false, reason: 'offline', call: record }
      }

      this.calls.unshift(record)
      this.nowMs = now
      return { ok: true, call: record }
    },

    /** 坐席点击「立即接通」（原子抢占，仅一名坐席成功） */
    answerCall(callId: string): { ok: boolean; reason?: 'not_found' | 'ended' | 'already_answered' | 'busy'; call?: CallRecord } {
      const call = this.calls.find(c => c.id === callId)
      if (!call) return { ok: false, reason: 'not_found' }
      if (call.status === 'ENDED') return { ok: false, reason: 'ended' }
      if (call.status === 'CONNECTED') return { ok: false, reason: 'already_answered' }
      if (this.activeCallId) return { ok: false, reason: 'busy' }

      const now = Date.now()
      call.status = 'CONNECTED'
      call.answeredAtMs = now
      call.answeredAt = fmtDateTime(now)
      call.agentName = this.agent.name
      this.activeCallId = call.id
      this.nowMs = now
      return { ok: true, call }
    },

    /** 结束呼叫（幂等；仅记录首个结束原因） */
    endCall(call: CallRecord, reason: CallEndReason, silent = false) {
      if (call.status === 'ENDED') return
      const wasActive = this.activeCallId === call.id
      const wasRinging = call.status === 'RINGING'
      const now = Date.now()
      call.status = 'ENDED'
      call.endReason = reason
      call.endedAtMs = now
      call.endedAt = fmtDateTime(now)
      if (call.answeredAtMs) {
        call.durationSec = Math.max(0, Math.round((now - call.answeredAtMs) / 1000))
      }
      if (wasActive) this.activeCallId = null
      this.nowMs = now
      if (silent) return

      if (wasActive) {
        const toastMap: Record<CallEndReason, { type: CallEventToast['type']; text: string }> = {
          DEVICE_HANGUP: { type: 'info', text: '对方已挂断' },
          DEVICE_OFFLINE: { type: 'warning', text: '设备已离线，通话已结束' },
          NETWORK_INTERRUPTED: { type: 'warning', text: '网络异常，通话已结束' },
          AGENT_OFFLINE: { type: 'warning', text: '坐席已离线，通话已结束' },
          CONNECT_FAILED: { type: 'error', text: '接通失败，设备可能已离线' },
          RING_TIMEOUT: { type: 'warning', text: '通话已结束' },
          CALL_FAILED: { type: 'warning', text: '呼叫失败' },
        }
        const t = toastMap[reason]
        this.setToast(t.type, t.text)
      } else if (wasRinging) {
        this.setToast(reason === 'DEVICE_HANGUP' ? 'info' : 'warning', '来电已结束')
      }
    },

    /** 设备侧用户按下按键挂断 */
    hangupByDevice(callId?: string): boolean {
      const target = callId
        ? this.calls.find(c => c.id === callId)
        : (this.activeCall ?? this.ringingCalls[0])
      if (!target || (target.status !== 'RINGING' && target.status !== 'CONNECTED')) return false
      this.endCall(target, 'DEVICE_HANGUP')
      return true
    },

    /** 模拟设备离线（振铃或通话中） */
    simulateDeviceOffline(callId?: string): boolean {
      const target = callId
        ? this.calls.find(c => c.id === callId)
        : (this.activeCall ?? this.ringingCalls[0])
      if (!target || (target.status !== 'RINGING' && target.status !== 'CONNECTED')) return false
      this.endCall(target, 'DEVICE_OFFLINE')
      return true
    },

    /** 模拟振铃超时 */
    simulateTimeout(callId?: string): boolean {
      const target = callId ? this.calls.find(c => c.id === callId) : this.ringingCalls[0]
      if (!target || target.status !== 'RINGING') return false
      this.endCall(target, 'RING_TIMEOUT')
      return true
    },

    /** 模拟通话中网络中断 */
    simulateNetworkInterrupt(): boolean {
      const target = this.activeCall
      if (!target) return false
      this.endCall(target, 'NETWORK_INTERRUPTED')
      return true
    },

    /** 模拟其他坐席抢先接听 */
    simulateOtherAgentAnswer(callId?: string): boolean {
      const target = callId ? this.calls.find(c => c.id === callId) : this.ringingCalls[0]
      if (!target || target.status !== 'RINGING') return false
      const now = Date.now()
      target.status = 'CONNECTED'
      target.answeredAtMs = now
      target.answeredAt = fmtDateTime(now)
      target.agentName = '王芳'
      this.nowMs = now
      this.setToast('warning', '已被其他坐席接听')
      const targetId = target.id
      // 其他坐席的通话在几秒后由设备侧挂断，仅用于生成完整呼叫记录（不对当前坐席提示）
      setTimeout(() => {
        const call = this.calls.find(c => c.id === targetId)
        if (call && call.status === 'CONNECTED' && call.agentName !== this.agent.name) {
          this.endCall(call, 'DEVICE_HANGUP', true)
        }
      }, 4000)
      return true
    },

    resetDemo() {
      this.activeCallId = null
      this.calls = buildHistory()
      this.devices = MOCK_DEVICES.map(d => ({ ...d }))
      this.seq = 0
      this.nowMs = Date.now()
      this.lastToast = null
    },
  },
})

/** 通话时长 / 计时格式化：mm:ss（超过 1 小时显示 h:mm:ss） */
export function formatCallDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  const m = Math.floor(s / 60)
  const r = s % 60
  if (m >= 60) {
    return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(r).padStart(2, '0')}`
  }
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
}

/** 倒计时格式化：mm:ss */
export function formatCountdown(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

/** 与呼叫相关的提示文案 */
export function answerFailText(reason?: string): string {
  switch (reason) {
    case 'already_answered':
      return '已被其他坐席接听'
    case 'ended':
      return '来电已结束'
    case 'busy':
      return '当前正在通话中'
    case 'not_found':
      return '来电已结束'
    default:
      return '接通失败，请稍后重试'
  }
}
