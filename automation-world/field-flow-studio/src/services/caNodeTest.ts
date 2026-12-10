/** 单节点测试预览、一次性确认及审计记录 IPC。 */
import { invoke } from '@tauri-apps/api/core'
import type { Document, FlowNode, Literal } from './caFlow'
export interface Intent {flow_id:string; revision:number; node:FlowNode; document:Document; real:boolean; timeout_ms:number; inputs:Record<string,Literal>; sample:Literal|null; fake_outcome:string|null}
export interface TestResult {
  id:string; status:string; mode:'simulate'|'fake'|'real'; node_id:string; flow_id:string;
  revision?:number; version_source?:'saved'|'based_on_revision'|'unsaved';
  started_at?:string; elapsed_ms?:number; output?:Record<string,unknown>; actual_io?:boolean;
  target?: Record<string,unknown>; inputs?:Record<string,Literal>; sample?:Literal; error?:string;
}
export interface Preview {token:string; mode:string; target?:Record<string,unknown>; side_effect:boolean; confirmation_required:boolean; inputs:Record<string,Literal>; sample?:Literal; timeout_ms:number}
export function formatTestTime(startedAt?: string) {
  return startedAt?.replace(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})(?:\.\d+)?\+08:00$/, '$1 $2') ?? '—'
}
export const previewTest = (intent:Intent) => invoke<Preview>('ca_node_test_preview',{intent})
export const runTest = (token:string,confirmed:boolean) => invoke<TestResult>('ca_node_test_run',{token,confirmed})
export const listTests = () => invoke<TestResult[]>('ca_node_test_list')
