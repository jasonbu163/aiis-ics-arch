/** 排班独立导航及页面权限，运行候选经显式采用后开放。 */
export const schedulingAdopted = import.meta.env?.VITE_SCHEDULING_ADOPTED === 'true'

export const schedulingModule = {
  name: 'scheduling',
  enabled: import.meta.env === undefined || schedulingAdopted,
  navigation: { titleKey: 'scheduling.title', icon: 'Calendar' },
  order: 65,
  routes: [
    {
      path: 'scheduling', name: 'Scheduling',
      redirect: { name: 'SchedulingCalendar' },
      meta: { titleKey: 'scheduling.title' }
    },
    {
      path: 'scheduling/calendar', name: 'SchedulingCalendar', component: () => import('./views/CalendarPage.vue'),
      meta: {
        titleKey: 'scheduling.calendar', parentTitleKey: 'scheduling.title', pageId: 'scheduling.calendar',
        navigation: { visible: true, order: 10, icon: 'Calendar' }
      }
    },
    {
      path: 'scheduling/records', name: 'SchedulingRecords', component: () => import('./views/RecordsPage.vue'),
      meta: {
        titleKey: 'scheduling.records', parentTitleKey: 'scheduling.title', pageId: 'scheduling.records',
        navigation: { visible: true, order: 20, icon: 'Document' }
      }
    },
    {
      path: 'scheduling/config', name: 'SchedulingConfig', component: () => import('./views/ConfigPage.vue'),
      meta: {
        titleKey: 'scheduling.config', parentTitleKey: 'scheduling.title', pageId: 'scheduling.config',
        navigation: { visible: true, order: 30, icon: 'Setting' }
      }
    }
  ]
}
