// 已停用的工作台仍保留独立的数据合同，真实响应不要求诊断标记。
export interface Dashboard {
  DashboardStats: { todayProduction: number; pendingPlans: number; completedCoils: number; oee: number; energyConsumption: number }
  ProductionTrend: { days: string[]; actual: number[]; target: number[] }
  QualityDistribution: { grades: { name: string; value: number }[] }
  OEEAnalysis: { indicators: string[]; currentWeek: number[]; lastWeek: number[] }
  TemperatureTrend: { zones: string[]; hours: string[]; data: number[][] }
  EnergyConsumption: { hours: string[]; electricity: number[]; gas: number[] }
  DowntimeAnalysis: { reasons: string[]; duration: number[]; colors: string[] }
  ProductionStatus: {
    onlineCoil: { id: string; progress: number; status: string }
    readyCoil: { id: string; grade: string; weight: number }
    currentSpeed: number
    furnaceTemp: number
  }
  RecentPlans: { plans: { planNo: string; coilNo: string; grade: string; weight?: number; status: string }[] }
}
