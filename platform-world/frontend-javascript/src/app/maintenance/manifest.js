/** 维保台账、字段与类型管理入口，保留原停机链接及授权键。 */
const recordPage = () => import('./views/RecordsPage.vue')

export const maintenanceModule = {
  name: 'maintenance',
  enabled: true,
  navigation: { titleKey: 'maintenance.title', icon: 'Notebook' },
  order: 90,
  routes: [
    {
      path: 'auxiliary/stop', name: 'AuxiliaryStop', component: recordPage, props: { kind: 'stop-records' },
      meta: {
        titleKey: 'maintenance.stop', pageId: 'auxiliary.stop', parentTitleKey: 'maintenance.title',
        navigation: { visible: true, order: 10, icon: 'VideoPause' }
      }
    },
    {
      path: 'maintenance/faults', name: 'MaintenanceFaults', component: recordPage, props: { kind: 'fault-logs' },
      meta: {
        titleKey: 'maintenance.fault', pageId: 'maintenance.fault', parentTitleKey: 'maintenance.title',
        navigation: { visible: true, order: 20, icon: 'Warning' }
      }
    },
    {
      path: 'maintenance/log', name: 'MaintenanceLog', component: recordPage, props: { kind: 'maintenance-logs' },
      meta: {
        titleKey: 'maintenance.log.title', pageId: 'maintenance.log', parentTitleKey: 'maintenance.title',
        navigation: { visible: true, order: 30, icon: 'Document' }
      }
    },
    {
      path: 'maintenance/fields', name: 'MaintenanceFields', component: () => import('./views/FieldsPage.vue'),
      meta: {
        titleKey: 'maintenance.fields', pageId: 'maintenance.fields', parentTitleKey: 'maintenance.title', requiresAdmin: true,
        navigation: { visible: true, order: 40, icon: 'Setting' }
      }
    },
    {
      path: 'maintenance/types', name: 'MaintenanceTypes', component: () => import('./views/TypesPage.vue'),
      meta: {
        titleKey: 'maintenance.types.title', pageId: 'maintenance.types', parentTitleKey: 'maintenance.title', requiresAdmin: true,
        navigation: { visible: true, order: 50, icon: 'Setting' }
      }
    }
  ]
}
