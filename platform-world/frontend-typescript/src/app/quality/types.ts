/** 质量结果与字段配置。 */
export interface QualityField {
  name: string
  labels: Record<string, string>
  type: 'string' | 'number' | 'boolean' | 'link'
  unit: string | null
  linkText: string | null
  editable: boolean
  enabled: boolean
  visible: boolean
  isNullable: boolean
  order: number
  [key: string]: string | number | boolean | Record<string,string> | null
}
export interface QualityConfig { revision: number; definitions: QualityField[] }
export type QualityItems = Record<string, string | number | boolean | null>
export interface QualityInput {taskNo: string; targetKey?: string | null; items: QualityItems}
export interface QualityResult extends QualityInput {[key:string]:string|number|QualityItems|null|undefined; id: string; createdAt: string; updatedAt: string}
export interface SPCQuery {subgroupSize?:number; item?:string; grade?:string; startDate?:string; endDate?:string}
export interface QualityQuery { endInclusive?:boolean; taskNo?: string; targetKey?: string; createdFrom?: string; createdTo?: string; page?: number; pageSize?: number}

export interface SPCPoint {
  id:number
  coilNo:string
  grade?:string|null
  operator?:string|null
  value:string|number
  isNormal:boolean
  time?:string|null
}
export type SPCStats = Record<'cp'|'cpk'|'sigma'|'defectRate'|'mean'|'ucl'|'lcl'|'usl'|'lsl',number|string>
