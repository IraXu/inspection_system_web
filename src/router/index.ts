import { createRouter, createWebHashHistory } from 'vue-router'

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    // 数据大屏：独立全屏页面（不套用后台布局）
    { path: '/screen', name: 'ScreenDashboard', component: () => import('@/views/screen/ScreenDashboard.vue'), meta: { title: '智能数据大屏' } },
    {
      path: '/',
      component: () => import('@/layouts/AdminLayout.vue'),
      redirect: '/workbench',
      children: [
        { path: 'workbench', name: 'Workbench', component: () => import('@/views/Workbench.vue'), meta: { title: '工作台' } },
        // 呼叫中心
        { path: 'call-center', redirect: '/call-center/workbench' },
        { path: 'call-center/workbench', name: 'CallCenterWorkbench', component: () => import('@/views/call-center/CallWorkbench.vue'), meta: { title: '呼叫工作台' } },
        { path: 'call-center/records', name: 'CallCenterRecords', component: () => import('@/views/call-center/CallRecords.vue'), meta: { title: '呼叫记录' } },
        { path: 'inspection/templates', name: 'InspectionTemplate', component: () => import('@/views/InspectionTemplate.vue'), meta: { title: '巡检模板' } },
        { path: 'inspection/items', name: 'InspectionItemLibrary', component: () => import('@/views/InspectionItemLibrary.vue'), meta: { title: '基础问题库' } },
        { path: 'inspection/plan-config', name: 'InspectionPlanConfig', component: () => import('@/views/InspectionPlanConfig.vue'), meta: { title: '巡检计划配置' } },
        { path: 'inspection/task-list', name: 'InspectionTaskList', component: () => import('@/views/InspectionTaskList.vue'), meta: { title: '巡检任务清单' } },
        // 日常巡检
        { path: 'inspection/online', name: 'InspectionStoreList', component: () => import('@/views/InspectionStoreList.vue'), meta: { title: '在线巡检' } },
        { path: 'inspection/online/execute', name: 'InspectionExecution', component: () => import('@/views/InspectionExecution.vue'), meta: { title: '在线巡检执行' } },
        { path: 'inspection/spot-check', name: 'SpotCheckStoreList', component: () => import('@/views/SpotCheckStoreList.vue'), meta: { title: '视频点检' } },
        { path: 'inspection/spot-check/execute', name: 'SpotCheckExecution', component: () => import('@/views/SpotCheckExecution.vue'), meta: { title: '视频点检执行' } },
        // 视频点检记录
        { path: 'inspection/spot-check-records', name: 'VideoSpotCheckRecords', component: () => import('@/views/VideoSpotCheckRecords.vue'), meta: { title: '视频点检记录' } },
        // 待办事项
        { path: 'inspection/todos', name: 'TodoPage', component: () => import('@/views/TodoPage.vue'), meta: { title: '待办事项' } },
        // AI巡检
        { path: 'inspection/ai/tasks', name: 'AIInspectionTask', component: () => import('@/views/ai-inspection/AIInspectionTask.vue'), meta: { title: 'AI巡检任务' } },
        { path: 'inspection/ai/results', name: 'AIAnalysisResult', component: () => import('@/views/ai-inspection/AIAnalysisResult.vue'), meta: { title: 'AI分析结果' } },
        // 视频广场
        { path: 'video-square', name: 'VideoSquare', component: () => import('@/views/video-square/VideoSquare.vue'), meta: { title: '视频广场' } },
        // 告警中心
        { path: 'alert-center', name: 'AlertCenter', component: () => import('@/views/alert-center/index.vue'), meta: { title: '告警中心' } },
        { path: 'alert-center/sms-config', name: 'AlertSmsConfig', component: () => import('@/views/alert-center/SmsConfig.vue'), meta: { title: '短信通知配置' } },
        // 设备管理
        { path: 'device/management', name: 'DeviceManagement', component: () => import('@/views/device-management/index.vue'), meta: { title: '设备管理' } },
        { path: 'device/maintenance', name: 'DeviceMaintenance', component: () => import('@/views/device-management/Maintenance.vue'), meta: { title: '设备维护' } },
        { path: 'device/service-mall', name: 'ServiceMall', component: () => import('@/views/device-management/ServiceMall.vue'), meta: { title: '智能服务商城' } },
        { path: 'device/service-records', name: 'ServiceRecords', component: () => import('@/views/system-management/UnderConstruction.vue'), meta: { title: '服务开通记录' } },
        { path: 'device/install-records', name: 'InstallRecords', component: () => import('@/views/device-management/InstallRecords.vue'), meta: { title: '设备装维记录' } },
        // GPS 定位与养老看护
        { path: 'gps/location', name: 'GpsDeviceLocation', component: () => import('@/views/gps-location/DeviceMap.vue'), meta: { title: '定位监控' } },
        { path: 'gps/geofence', name: 'GpsGeofenceConfig', component: () => import('@/views/gps-location/GeofenceConfig.vue'), meta: { title: '电子围栏' } },
        { path: 'gps/photos', name: 'GpsPhotoRecords', component: () => import('@/views/gps-location/PhotoRecords.vue'), meta: { title: '拍照上报记录' } },
        // 云广播
        { path: 'cloud-broadcast/realtime', name: 'RealTimeBroadcast', component: () => import('@/views/cloud-broadcast/RealTimeBroadcast.vue'), meta: { title: '实时广播' } },
        { path: 'cloud-broadcast/scheduled', name: 'ScheduledBroadcast', component: () => import('@/views/cloud-broadcast/ScheduledBroadcast.vue'), meta: { title: '定时广播' } },
        { path: 'cloud-broadcast/event', name: 'EventBroadcast', component: () => import('@/views/cloud-broadcast/EventBroadcast.vue'), meta: { title: '事件广播' } },
        { path: 'cloud-broadcast/records', name: 'BroadcastRecords', component: () => import('@/views/cloud-broadcast/BroadcastRecords.vue'), meta: { title: '广播记录' } },
        { path: 'cloud-broadcast/media', name: 'MediaLibrary', component: () => import('@/views/cloud-broadcast/MediaLibrary.vue'), meta: { title: '媒体资源库' } },
        // 能耗管理
        { path: 'energy/overview', name: 'EnergyOverview', component: () => import('@/views/energy-management/EnergyOverview.vue'), meta: { title: '能耗概览' } },
        { path: 'energy/alerts', name: 'EnergyAlerts', component: () => import('@/views/energy-management/EnergyAlerts.vue'), meta: { title: '异常告警' } },
        { path: 'energy/control', name: 'EnergyControl', component: () => import('@/views/energy-management/EnergyControl.vue'), meta: { title: '远程管控' } },
        { path: 'energy/plan', name: 'PowerPlan', component: () => import('@/views/energy-management/PowerPlan.vue'), meta: { title: '用电计划' } },
        // 人流统计
        { path: 'traffic/overview', name: 'TrafficOverview', component: () => import('@/views/traffic-statistics/TrafficOverview.vue'), meta: { title: '统计概览' } },
        { path: 'traffic/realtime', name: 'RealtimeTraffic', component: () => import('@/views/traffic-statistics/RealtimeTraffic.vue'), meta: { title: '实时统计' } },
        { path: 'traffic/records', name: 'TrafficRecords', component: () => import('@/views/traffic-statistics/TrafficRecords.vue'), meta: { title: '统计明细' } },
        // 系统管理
        { path: 'system/organization', name: 'OrganizationStructure', component: () => import('@/views/system-management/UnderConstruction.vue'), meta: { title: '组织架构' } },
        { path: 'system/members', name: 'EnterpriseMembers', component: () => import('@/views/system-management/EnterpriseMembers.vue'), meta: { title: '企业成员' } },
        { path: 'system/roles', name: 'RoleManagement', component: () => import('@/views/system-management/UnderConstruction.vue'), meta: { title: '角色管理' } },
        { path: 'system/logs', name: 'SystemLogs', component: () => import('@/views/system-management/UnderConstruction.vue'), meta: { title: '系统日志' } },
        { path: 'system/enterprise-center', name: 'EnterpriseCenter', component: () => import('@/views/system-management/EnterpriseCenter.vue'), meta: { title: '企业中心' } },
        { path: 'system/brand-settings', name: 'BrandSettings', component: () => import('@/views/system-management/BrandSettings.vue'), meta: { title: '品牌设置' } },
        { path: 'system/nav-management', name: 'NavManagement', component: () => import('@/views/nav-management/index.vue'), meta: { title: '导航管理' } },
      ],
    },
  ],
})

export default router
