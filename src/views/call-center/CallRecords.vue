<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'antdv-next'
import dayjs, { type Dayjs } from 'dayjs'
import {
  SearchOutlined, ReloadOutlined, PhoneOutlined, PhoneFilled,
  EnvironmentOutlined, DownloadOutlined,
} from '@antdv-next/icons'
import {
  useCallCenterStore, CALL_END_REASON_META, CALL_END_REASON_OPTIONS,
  formatCallDuration, type CallRecord, type CallEndReason,
} from '@/stores/callCenter'

const store = useCallCenterStore()
const router = useRouter()

// ========== 筛选条件 ==========
interface Filters {
  dateRange: [Dayjs, Dayjs] | null
  deviceKeyword: string
  org: string | undefined
  agent: string | undefined
  reason: CallEndReason | undefined
}

const defaultRange = (): [Dayjs, Dayjs] => [
  dayjs().subtract(6, 'day').startOf('day'),
  dayjs().endOf('day'),
]

const filters = reactive<Filters>({
  dateRange: defaultRange(),
  deviceKeyword: '',
  org: undefined,
  agent: undefined,
  reason: undefined,
})
const applied = reactive<Filters>({
  dateRange: defaultRange(),
  deviceKeyword: '',
  org: undefined,
  agent: undefined,
  reason: undefined,
})

const orgOptions = computed(() => {
  const set = new Set<string>()
  store.endedCalls.forEach(c => set.add(c.orgPath))
  return Array.from(set).map(v => ({ value: v, label: v }))
})

const agentOptions = computed(() => {
  const set = new Set<string>()
  store.endedCalls.forEach(c => { if (c.agentName) set.add(c.agentName) })
  return Array.from(set).map(v => ({ value: v, label: v }))
})

const pagination = reactive({
  current: 1,
  pageSize: 10,
  showSizeChanger: true,
  showTotal: (t: number) => `共 ${t} 条`,
})

const applyFilters = () => {
  applied.dateRange = filters.dateRange ? [filters.dateRange[0], filters.dateRange[1]] : null
  applied.deviceKeyword = filters.deviceKeyword
  applied.org = filters.org
  applied.agent = filters.agent
  applied.reason = filters.reason
  pagination.current = 1
}

const resetFilters = () => {
  filters.dateRange = defaultRange()
  filters.deviceKeyword = ''
  filters.org = undefined
  filters.agent = undefined
  filters.reason = undefined
  applyFilters()
}

const filtered = computed(() => store.endedCalls.filter(c => {
  if (applied.dateRange && applied.dateRange.length === 2) {
    const start = applied.dateRange[0].startOf('day').valueOf()
    const end = applied.dateRange[1].endOf('day').valueOf()
    if (c.startedAtMs < start || c.startedAtMs > end) return false
  }
  const kw = applied.deviceKeyword.trim().toLowerCase()
  if (kw) {
    if (!c.deviceName.toLowerCase().includes(kw) && !c.deviceNo.toLowerCase().includes(kw)) return false
  }
  if (applied.org && c.orgPath !== applied.org) return false
  if (applied.agent && c.agentName !== applied.agent) return false
  if (applied.reason && c.endReason !== applied.reason) return false
  return true
}))

// ========== 表格列 ==========
const columns = [
  { title: '呼叫时间', dataIndex: 'startedAt', key: 'startedAt', width: 170, align: 'center' as const },
  { title: '设备名称', dataIndex: 'deviceName', key: 'deviceName', width: 200, align: 'center' as const },
  { title: '所属组织', dataIndex: 'orgPath', key: 'orgPath', width: 280, align: 'center' as const, ellipsis: true },
  { title: '结束原因', dataIndex: 'endReason', key: 'endReason', width: 120, align: 'center' as const },
  { title: '接听坐席', dataIndex: 'agentName', key: 'agentName', width: 100, align: 'center' as const },
  { title: '通话时长', dataIndex: 'durationSec', key: 'durationSec', width: 100, align: 'center' as const },
  { title: '操作', key: 'action', width: 88, align: 'center' as const },
]

const reasonMeta = (reason?: CallEndReason) =>
  reason ? CALL_END_REASON_META[reason] : { label: '—', color: 'default' }

// ========== 详情抽屉 ==========
const detailVisible = ref(false)
const detailRecord = ref<CallRecord | null>(null)
const openDetail = (record: CallRecord) => {
  detailRecord.value = record
  detailVisible.value = true
}

const detailReason = computed(() =>
  detailRecord.value ? reasonMeta(detailRecord.value.endReason) : { label: '—', color: 'default' },
)

// ========== 导出 ==========
const EXPORT_LIMIT = 10000
const exporting = ref(false)

const csvEscape = (value: unknown): string => {
  const text = value === null || value === undefined ? '' : String(value)
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

const handleExport = () => {
  if (exporting.value) return
  const list = filtered.value
  if (!list.length) {
    message.warning('暂无可导出记录')
    return
  }
  if (list.length > EXPORT_LIMIT) {
    message.warning('导出数据量过大，请缩小筛选范围后重试')
    return
  }
  exporting.value = true
  window.setTimeout(() => {
    try {
      const header = [
        '呼叫编号', '呼叫时间', '设备名称', '设备编号', '设备类型', '所属组织',
        '结束原因', '接听坐席', '接听时间', '挂断时间', '通话时长', '呼叫状态',
      ]
      const rows = list.map(c => [
        c.callNo,
        c.startedAt,
        c.deviceName,
        c.deviceNo,
        c.deviceType,
        c.orgPath,
        reasonMeta(c.endReason).label,
        c.agentName || '—',
        c.answeredAt || '—',
        c.endedAt || '—',
        c.answeredAtMs ? formatCallDuration(c.durationSec) : '—',
        '已结束',
      ])
      const csv = '\uFEFF' + [header, ...rows].map(row => row.map(csvEscape).join(',')).join('\r\n')
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `呼叫记录_${dayjs().format('YYYYMMDD-HHmmss')}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      message.success(`已导出 ${list.length} 条记录`)
    } catch {
      message.error('导出失败，请重试')
    } finally {
      exporting.value = false
    }
  }, 300)
}

const goWorkbench = () => router.push('/call-center/workbench')
</script>

<template>
  <div class="cr-page">
    <!-- 页面头部 -->
    <header class="cr-head">
      <div>
        <h1 class="cr-title">呼叫记录</h1>
        <p class="cr-sub">查看设备侧一键呼叫的发起、接听与结束结果，按条件筛选复盘</p>
      </div>
      <a-button @click="goWorkbench">
        <template #icon><PhoneOutlined /></template>
        返回工作台
      </a-button>
    </header>

    <div class="cr-card">
      <!-- 筛选栏 -->
      <div class="cr-filters">
        <a-range-picker
          v-model:value="filters.dateRange"
          :placeholder="['开始日期', '结束日期']"
          style="width: 236px"
        />
        <a-input
          v-model:value="filters.deviceKeyword"
          placeholder="设备名称 / 编号"
          allow-clear
          style="width: 184px"
          @press-enter="applyFilters"
        >
          <template #prefix><SearchOutlined /></template>
        </a-input>
        <a-select
          v-model:value="filters.org"
          :options="orgOptions"
          placeholder="所属组织"
          allow-clear
          style="width: 238px"
          :popup-match-select-width="false"
        />
        <a-select
          v-model:value="filters.agent"
          :options="agentOptions"
          placeholder="接听坐席"
          allow-clear
          style="width: 132px"
        />
        <a-select
          v-model:value="filters.reason"
          :options="CALL_END_REASON_OPTIONS"
          placeholder="结束原因"
          allow-clear
          style="width: 132px"
        />
        <a-button type="primary" @click="applyFilters">
          <template #icon><SearchOutlined /></template>
          查询
        </a-button>
        <a-button @click="resetFilters">
          <template #icon><ReloadOutlined /></template>
          重置
        </a-button>
        <a-tooltip :title="filtered.length === 0 ? '暂无可导出记录' : ''">
          <span class="cr-export-wrap">
            <a-button :loading="exporting" :disabled="filtered.length === 0" @click="handleExport">
              <template #icon><DownloadOutlined /></template>
              {{ exporting ? '导出中…' : '导出' }}
            </a-button>
          </span>
        </a-tooltip>
      </div>

      <!-- 记录表格 -->
      <a-table
        class="cr-table"
        :columns="columns"
        :data-source="filtered"
        :pagination="pagination"
        :scroll="{ x: 1040 }"
        :locale="{ emptyText: '暂无符合条件的呼叫记录，可调整筛选条件后重试' }"
        row-key="id"
        size="middle"
        :custom-row="(record: CallRecord) => ({ onClick: () => openDetail(record), style: { cursor: 'pointer' } })"
        @change="(p: any) => (pagination.current = p.current)"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'startedAt'">
            <span class="cr-time-text">{{ record.startedAt }}</span>
          </template>
          <template v-else-if="column.key === 'deviceName'">
            <div class="cr-dev">
              <div class="cr-dev-name" :title="record.deviceName">{{ record.deviceName }}</div>
              <div class="cr-dev-no">{{ record.deviceNo }}</div>
            </div>
          </template>
          <template v-else-if="column.key === 'orgPath'">
            <a-tooltip :title="record.orgPath">
              <span class="cr-ellipsis">{{ record.orgPath }}</span>
            </a-tooltip>
          </template>
          <template v-else-if="column.key === 'endReason'">
            <a-tag :color="reasonMeta(record.endReason).color">{{ reasonMeta(record.endReason).label }}</a-tag>
          </template>
          <template v-else-if="column.key === 'agentName'">
            <span :class="{ 'cr-muted': !record.agentName }">{{ record.agentName || '—' }}</span>
          </template>
          <template v-else-if="column.key === 'durationSec'">
            <span class="cr-duration">
              {{ record.answeredAtMs ? formatCallDuration(record.durationSec) : '—' }}
            </span>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" class="cr-detail-link" @click.stop="openDetail(record)">详情</a-button>
          </template>
        </template>
      </a-table>

      <div class="cr-footnote">呼叫记录仅包含呼叫状态与结束原因，不包含通话录音与录像内容</div>
    </div>

    <!-- 呼叫详情抽屉 -->
    <a-drawer
      v-model:open="detailVisible"
      placement="right"
      :size="540"
      title="呼叫详情"
      v-if="detailRecord"
      :styles="{ body: { padding: '16px 20px 20px', background: '#f7f9fc' } }"
    >
      <div class="cr-detail">
        <!-- 概览条（沿用项目概览卡风格） -->
        <div class="cr-d-overview">
          <div class="cr-d-ov-icon"><PhoneFilled /></div>
          <div class="cr-d-ov-main">
            <div class="cr-d-ov-top">
              <span class="cr-d-ov-name">{{ detailRecord.deviceName }}</span>
              <a-tag :color="detailReason.color">{{ detailReason.label }}</a-tag>
            </div>
            <div class="cr-d-ov-org">
              <EnvironmentOutlined />
              <span>{{ detailRecord.orgPath }}</span>
            </div>
            <div class="cr-d-ov-no">呼叫编号：{{ detailRecord.callNo }}</div>
          </div>
          <div class="cr-d-ov-dur">
            <span class="lbl">通话时长</span>
            <span class="val" :class="{ none: !detailRecord.answeredAtMs }">
              {{ detailRecord.answeredAtMs ? formatCallDuration(detailRecord.durationSec) : '未接通' }}
            </span>
          </div>
        </div>

        <!-- 流程节点 -->
        <div class="cr-d-card">
          <div class="cr-d-card-title">呼叫过程</div>
          <div class="cr-d-steps">
            <div class="cr-d-step done">
              <span class="cr-d-step-dot"></span>
              <div class="cr-d-step-label">呼叫发起</div>
              <div class="cr-d-step-time">{{ detailRecord.startedAt.slice(11) }}</div>
            </div>
            <div class="cr-d-step" :class="detailRecord.answeredAtMs ? 'done' : 'skipped'">
              <span class="cr-d-step-dot"></span>
              <div class="cr-d-step-label">{{ detailRecord.answeredAtMs ? '坐席接通' : '未接通' }}</div>
              <div class="cr-d-step-time">{{ detailRecord.answeredAt ? detailRecord.answeredAt.slice(11) : '—' }}</div>
            </div>
            <div class="cr-d-step done">
              <span class="cr-d-step-dot"></span>
              <div class="cr-d-step-label">呼叫结束</div>
              <div class="cr-d-step-time">{{ detailRecord.endedAt ? detailRecord.endedAt.slice(11) : '—' }}</div>
            </div>
          </div>
        </div>

        <!-- 详细信息 -->
        <div class="cr-d-card">
          <div class="cr-d-card-title">详细信息</div>
          <div class="cr-d-grid">
            <div class="cr-d-item">
              <span class="cr-d-label">呼叫编号</span>
              <span class="cr-d-value">{{ detailRecord.callNo }}</span>
            </div>
            <div class="cr-d-item">
              <span class="cr-d-label">设备编号</span>
              <span class="cr-d-value">{{ detailRecord.deviceNo }}</span>
            </div>
            <div class="cr-d-item">
              <span class="cr-d-label">设备名称</span>
              <span class="cr-d-value">{{ detailRecord.deviceName }}</span>
            </div>
            <div class="cr-d-item">
              <span class="cr-d-label">设备类型</span>
              <span class="cr-d-value">{{ detailRecord.deviceType }}</span>
            </div>
            <div class="cr-d-item full">
              <span class="cr-d-label">所属组织</span>
              <span class="cr-d-value">{{ detailRecord.orgPath }}</span>
            </div>
            <div class="cr-d-item">
              <span class="cr-d-label">发起时间</span>
              <span class="cr-d-value">{{ detailRecord.startedAt }}</span>
            </div>
            <div class="cr-d-item">
              <span class="cr-d-label">接听坐席</span>
              <span class="cr-d-value" :class="{ 'cr-muted': !detailRecord.agentName }">
                {{ detailRecord.agentName || '—' }}
              </span>
            </div>
            <div class="cr-d-item">
              <span class="cr-d-label">接听时间</span>
              <span class="cr-d-value" :class="{ 'cr-muted': !detailRecord.answeredAt }">
                {{ detailRecord.answeredAt || '—' }}
              </span>
            </div>
            <div class="cr-d-item">
              <span class="cr-d-label">挂断时间</span>
              <span class="cr-d-value">{{ detailRecord.endedAt || '—' }}</span>
            </div>
            <div class="cr-d-item">
              <span class="cr-d-label">通话时长</span>
              <span class="cr-d-value cr-d-duration">
                {{ detailRecord.answeredAtMs ? formatCallDuration(detailRecord.durationSec) : '—' }}
              </span>
            </div>
            <div class="cr-d-item">
              <span class="cr-d-label">呼叫状态</span>
              <span class="cr-d-value">已结束</span>
            </div>
            <div class="cr-d-item">
              <span class="cr-d-label">结束原因</span>
              <span class="cr-d-value">
                <a-tag :color="detailReason.color">{{ detailReason.label }}</a-tag>
              </span>
            </div>
          </div>
        </div>

        <div class="cr-d-note">挂断仅可由设备侧触发；坐席端仅可接听，无拒接 / 挂断操作</div>
      </div>
    </a-drawer>
  </div>
</template>

<style scoped>
.cr-page {
  padding: 8px 12px 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  color: #1e293b;
}

/* ========== 头部 ========== */
.cr-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 2px 4px 0;
}
.cr-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #1e293b;
  line-height: 1.4;
}
.cr-sub {
  margin: 2px 0 0;
  font-size: 12px;
  color: #94a3b8;
}

/* ========== 卡片 ========== */
.cr-card {
  background: #fff;
  border: 1px solid #eef1f5;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02);
  padding: 16px 20px 14px;
}

.cr-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}
.cr-export-wrap {
  margin-left: auto;
  display: inline-block;
}

/* ========== 表格 ========== */
.cr-table :deep(.ant-table) { font-size: 13px; }
.cr-table :deep(.ant-table-thead > tr > th) {
  background: #fafbfc;
  font-weight: 600;
  color: #64748b;
  font-size: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid #eef1f5;
}
.cr-table :deep(.ant-table-thead > tr > th::before) { display: none; }
.cr-table :deep(.ant-table-tbody > tr > td) {
  padding: 12px 16px;
  border-bottom: 1px solid #f8fafc;
  color: #475569;
}
.cr-table :deep(.ant-table-tbody > tr:hover > td) { background: #fafcff !important; }
.cr-table :deep(.ant-table-tbody > tr:last-child > td) { border-bottom: none; }
.cr-table :deep(.ant-pagination) { margin: 16px 0 0 !important; }

.cr-time-text {
  font-size: 12.5px;
  color: #475569;
  font-variant-numeric: tabular-nums;
}
.cr-dev { display: flex; flex-direction: column; align-items: center; gap: 2px; min-width: 0; }
.cr-dev-name {
  max-width: 100%;
  font-size: 13px;
  font-weight: 500;
  color: #1e293b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cr-dev-no {
  font-size: 11px;
  color: #94a3b8;
  font-variant-numeric: tabular-nums;
}
.cr-ellipsis {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
  font-size: 12.5px;
  color: #64748b;
}
.cr-muted { color: #cbd5e1; }
.cr-duration {
  font-variant-numeric: tabular-nums;
  color: #475569;
  font-size: 12.5px;
}
.cr-detail-link { padding: 0 4px; font-size: 13px; }

.cr-footnote {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid #f0f4f8;
  font-size: 12px;
  color: #94a3b8;
}

/* ========== 详情抽屉内容 ========== */
.cr-detail {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.cr-d-overview {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 18px;
  background: linear-gradient(100deg, #eef5ff 0%, #f7fbff 55%, #ffffff 100%);
  border: 1px solid #d6e8ff;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02);
}
.cr-d-ov-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 10px;
  background: #1677ff;
  color: #fff;
  font-size: 19px;
  flex-shrink: 0;
  box-shadow: 0 4px 10px rgba(22, 119, 255, 0.25);
}
.cr-d-ov-main { flex: 1; min-width: 0; }
.cr-d-ov-top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.cr-d-ov-name { font-size: 16px; font-weight: 600; color: #1e293b; line-height: 1.4; }
.cr-d-ov-org {
  margin-top: 5px;
  display: flex;
  align-items: flex-start;
  gap: 4px;
  font-size: 12px;
  line-height: 1.5;
  color: #64748b;
}
.cr-d-ov-org :deep(.anticon) { font-size: 11px; margin-top: 2px; flex-shrink: 0; }
.cr-d-ov-no {
  margin-top: 5px;
  font-size: 12px;
  color: #94a3b8;
  font-variant-numeric: tabular-nums;
}
.cr-d-ov-dur { flex-shrink: 0; text-align: right; }
.cr-d-ov-dur .lbl { display: block; font-size: 12px; color: #94a3b8; }
.cr-d-ov-dur .val {
  display: block;
  margin-top: 2px;
  font-size: 24px;
  font-weight: 700;
  color: #1e293b;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}
.cr-d-ov-dur .val.none { font-size: 18px; color: #94a3b8; font-weight: 600; }

.cr-d-card {
  padding: 14px 16px 16px;
  background: #fff;
  border: 1px solid #eef1f5;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02);
}
.cr-d-card-title {
  font-size: 14px;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 14px;
}

.cr-d-steps {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  position: relative;
  padding: 0 2px;
}
.cr-d-steps::before {
  content: '';
  position: absolute;
  top: 9px;
  left: 34px;
  right: 34px;
  height: 1px;
  background: #e6edf7;
}
.cr-d-step {
  position: relative;
  z-index: 1;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}
.cr-d-step-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #fff;
  border: 2px solid #cbd5e1;
  margin-top: 4px;
  box-sizing: border-box;
}
.cr-d-step.done .cr-d-step-dot {
  background: #1677ff;
  border-color: #1677ff;
  box-shadow: 0 0 0 3px rgba(22, 119, 255, 0.14);
}
.cr-d-step.skipped .cr-d-step-dot {
  background: #fff;
  border-color: #fa8c16;
}
.cr-d-step-label {
  margin-top: 9px;
  font-size: 12px;
  font-weight: 500;
  color: #334155;
}
.cr-d-step.skipped .cr-d-step-label { color: #d46b08; }
.cr-d-step-time {
  margin-top: 2px;
  font-size: 11px;
  color: #94a3b8;
  font-variant-numeric: tabular-nums;
}

.cr-d-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px 18px;
}
.cr-d-item { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.cr-d-item.full { grid-column: 1 / -1; }
.cr-d-label { font-size: 12px; color: #94a3b8; }
.cr-d-value {
  font-size: 13px;
  color: #1e293b;
  word-break: break-all;
  line-height: 1.55;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}
.cr-d-duration { font-variant-numeric: tabular-nums; font-weight: 500; }

.cr-d-note {
  padding: 10px 12px;
  border-radius: 8px;
  background: #f0f5ff;
  border: 1px solid #e6edf7;
  font-size: 12px;
  color: #64748b;
  line-height: 1.6;
}

@media (max-width: 768px) {
  .cr-head { flex-wrap: wrap; align-items: flex-start; }
  .cr-d-grid { grid-template-columns: 1fr; }
  .cr-d-overview { flex-wrap: wrap; }
  .cr-d-ov-dur { text-align: left; }
}
</style>
