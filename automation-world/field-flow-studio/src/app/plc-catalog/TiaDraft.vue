<!-- 本机 TIA 文件预览与草稿。确认目录、绑定和节点执行各自独立。 -->
<script setup lang="ts">
import { ElTooltip } from "element-plus"
import {computed,onMounted,onUnmounted,ref} from 'vue'
import {invoke,isTauri} from '@tauri-apps/api/core'
import {useI18n} from 'vue-i18n'
import type {Point} from '../../services/caResources'
interface Block {number:number|null;review:boolean;theoretical:number;reserve:number|null;minimum:number;dependencies:string[];digest:string;source:string;db:{id:string;name:string;size_bytes:number;points:Point[]}}
interface Row {id:string;file:string;line:number;name:string;status:string;length?:number;count?:number;dependencies?:string[];options:Record<string,string>;error?:string}
interface Edit {selected:string[];choices:Record<string,string[]>;targets:Record<string,string>;numbers:Record<string,number|null>;reserves:Record<string,number|null>;shrink:string[];changes:Record<string,{byte:number;bit?:number|null;description:string}>;confirm:boolean}
interface Plan {token:string;edit:Edit;before:Block[];blocks:Block[];rows:Row[];blocked:boolean;error?:string;changed:boolean;bound:boolean;aliases:Record<string,string>|null;impact:unknown[];published:boolean;diff:unknown}
const emit=defineEmits<{changed:[]}>()
const {t,te}=useI18n()
const tr=(k:string)=>t('flow-editor.'+k)
const ipc=<T,>(request:object)=>invoke<T>('ca_tia',{request})
const names=ref<string[]>([]), alias=ref(''), error=ref(''), message=ref('')
const plan=ref<Plan>(),busy=ref(false),dirty=ref(false),review=ref(false)
const edits=ref<Edit>()
const active=computed(()=>plan.value?.rows.length===0)
const selected=computed(()=>plan.value?.blocks.find(b=>b.db.id===blockId.value)??plan.value?.blocks[0])
const blockId=ref(''),filter=ref('')
const prior=computed(()=>plan.value?.before.find(b=>b.db.id===selected.value?.db.id))
const points=computed(()=>selected.value?.db.points.filter(p=>[p.name,p.source_path,p.data_type].join(' ').toLowerCase().includes(filter.value.toLowerCase()))??[])
const diff=computed(()=>{
 const old=plan.value?.before.find(b=>b.db.id===selected.value?.db.id)
 const prior=new Map(old?.db.points.map(p=>[p.id,p]))
 const result:string[]=[]
 for(const p of selected.value?.db.points??[]){
  const prev=prior.get(p.id)
  if(!prev)result.push('+ '+p.source_path+' '+p.data_type)
  else if(JSON.stringify(prev)!==JSON.stringify(p))result.push(p.source_path+' '+prev.name+' '+prev.byte_offset+'.'+(prev.bit??'–')+' → '+p.name+' '+p.byte_offset+'.'+(p.bit??'–'))
  prior.delete(p.id)
 }
 for(const p of prior.values())result.push('− '+p.source_path+' '+p.data_type)
 return result
})
function explain(e:unknown){const k=String(e);return te('flow-editor.'+k)?tr(k):tr('tiaFailure')+' · '+k}
async function list(){names.value=await ipc<string[]>({action:'list'})}
onMounted(()=>{if(isTauri())void list().catch(e=>error.value=explain(e))})
function close(){
 const token=plan.value?.token
 plan.value=undefined;edits.value=undefined;review.value=false;message.value='';error.value='';filter.value='';blockId.value=''
 if(token)void ipc({action:'cancel',token}).catch(()=>{})
}
onUnmounted(close)
function change(){dirty.value=true;review.value=false;message.value=''}
async function run(action:'open'|'preview'|'commit',pick=false,confirm=false){
 if(busy.value)return
 busy.value=true;error.value='';message.value=''
 try{
  const token=plan.value?.token
  if(edits.value){for(const [id,list] of Object.entries(edits.value.choices))if(!list.length)delete edits.value.choices[id]}
  if(action==='commit'){
   await ipc({action,token,edit:edits.value})
   const published=edits.value?.confirm
   close();emit('changed');await list()
   message.value=tr(published?'tiaPublished':'tiaSaved')
   return
  }
  if(action==='preview'&&edits.value)edits.value.confirm=confirm
  const next=await ipc<Plan>({action,pick:action==='open'?pick:undefined,alias:action==='open'?alias.value:undefined,token,edit:edits.value})
  plan.value=next;edits.value=next.edit;dirty.value=false;review.value=false
  for(const r of next.rows)edits.value.choices[r.id]??=[]
 }catch(e){dirty.value=true;if(String(e)!=='user_cancelled')error.value=explain(e)}
 finally{busy.value=false}
}
function editPoint(p:Point,field:'byte'|'bit'|'description',event:Event){
 if(!edits.value)return
 const v=(event.target as HTMLInputElement).value
 const c=edits.value.changes[p.id]??={byte:p.byte_offset,bit:p.bit,description:p.description??''}
 if(field==='description')c.description=v
 else c[field]=v===''?-1:Number(v)
 change()
}
// 悬停时焦点可在按钮外。先关闭提示，保留当前对话框。
const pointHelp = ref<InstanceType<typeof ElTooltip>>()
function closePointHelp(event: KeyboardEvent) {
  if (event.key !== "Escape") return
  event.stopPropagation()
  pointHelp.value?.onClose(event, 0)
}
function listenForEscape() {
  window.addEventListener("keydown", closePointHelp, true)
}
function stopListening() {
  window.removeEventListener("keydown", closePointHelp, true)
}
onUnmounted(stopListening)
</script>
<template>
 <details class="tia">
  <summary>{{tr('tiaTitle')}}</summary>
  <p>{{ tr('tiaNotice') }}</p>
  <ElTooltip ref="pointHelp" @before-show="listenForEscape" @before-hide="stopListening" :trigger="['hover', 'focus']" popper-class="console-card-help-popper" :content="tr('tiaTip')" placement="top">
    <button type="button" class="point-help">{{ tr('tiaHelpLabel') }}</button>
  </ElTooltip>
  <p v-if="!isTauri()">{{tr('offline')}}</p>
  <fieldset :disabled="busy||!isTauri()" class="ca-fields">
   <p role="alert" v-if="error" class="ca-error">{{error}}</p>
   <p v-if="message" role="status">{{message}}</p>
   <div class="ca-actions">
    <label>{{tr('logicalId')}}<input list="tia-aliases" v-model.trim="alias" :disabled="!!plan" maxlength="100"></label>
    <datalist id="tia-aliases"><option v-for="name in names" :key="name">{{name}}</option></datalist>
    <template v-if="!plan">
     <button class="ca-primary" :disabled="!alias" @click="run('open',true)">{{tr('tiaPick')}}</button>
     <button :disabled="!names.includes(alias)" @click="run('open')">{{tr('tiaReopen')}}</button>
    </template>
    <button v-else @click="close">{{tr('cancel')}}</button>
   </div>
   <template v-if="plan&&edits">
    <div v-for="r in plan.rows" :key="r.id" class="tia-row">
     <div class="ca-actions">
      <label class="ca-check"><input type="checkbox" v-model="edits.selected" :value="r.id" @change="change">{{r.name}} · {{r.file}}:{{r.line}}</label>
      <strong>{{tr('tia_'+r.status)}}</strong>
      <span v-if="r.count">{{r.count}} {{tr('points')}} · {{r.length}} B</span>
      <label v-if="plan.before.length">{{tr('tiaTarget')}}<select v-model="edits.targets[r.id]" @change="change">
       <option value="">{{tr('select')}}</option><option v-for="b in plan.before" :key="b.db.id" :value="b.db.id">{{b.db.name}} · DB{{b.number??'—'}} · {{b.db.id.slice(0,8)}}</option>
      </select></label>
     </div>
     <p v-if="r.error" class="ca-error">{{r.error}}</p>
     <label v-for="(name,key) in r.options" :key="key"><input type="checkbox" v-model="edits.choices[r.id]" :value="key" @change="change">{{name}}</label>
     <button v-if="edits.choices[r.id].length" @click="edits.choices[r.id]=[];change()">{{tr('tiaReset')}}</button>
     <details v-if="r.dependencies?.length"><summary>{{tr('tiaDeps')}}</summary><p v-for="dep in r.dependencies" :key="dep">{{dep}}</p></details>
    </div>
    <p v-if="plan.error" class="ca-error">{{explain(plan.error)}}</p>
    <div v-if="selected" class="ca-actions">
     <label>DB<select v-model="blockId" @change="filter=''"><option value="" disabled>{{selected.db.name}}</option><option v-for="b in plan.blocks" :key="b.db.id" :value="b.db.id">{{b.db.name}} · DB{{b.number??'—'}} · {{b.db.id.slice(0,8)}}</option></select></label>
     <span>{{selected.db.points.length}} {{tr('points')}} · {{tr('tiaSizes')}} {{selected.theoretical}} / {{selected.minimum}} / {{selected.db.size_bytes}} B</span>
     <span v-if="prior">{{tr('catalogBefore')}} DB{{prior.number??'—'}} · {{prior.db.size_bytes}} B</span>
     <label v-if="active">{{tr('tiaReserve')}}<input type="number" min="1" max="65536" :value="selected.db.id in edits.reserves?edits.reserves[selected.db.id]:selected.reserve" @input="edits.reserves[selected.db.id]=($event.target as HTMLInputElement).value?Number(($event.target as HTMLInputElement).value):null;change()"></label>
     <label v-if="active" class="ca-check"><input type="checkbox" v-model="edits.shrink" :value="selected.db.id" @change="change">{{tr('tiaShrink')}}</label>
     <label v-if="active">{{tr('tiaNumber')}} <input type="number" min="1" max="65535" :value="selected.db.id in edits.numbers?edits.numbers[selected.db.id]:selected.number" @input="edits.numbers[selected.db.id]=($event.target as HTMLInputElement).value?Number(($event.target as HTMLInputElement).value):null;change()"></label>
    </div>
    <template v-if="selected">
     <p>{{tr('tiaLengthHelp')}}</p>
     <p v-if="selected.review" class="ca-error">{{tr('tiaReview')}}</p>
     <details><summary>{{tr('sourceMetadata')}}</summary><pre>{{JSON.stringify([selected.source,selected.digest,...selected.dependencies],null,2)}}</pre></details>
     <details v-if="diff.length"><summary>{{tr('tiaChanges')}} · {{diff.length}}</summary><pre>{{diff.join('\n')}}</pre></details>
     <label>{{tr('tiaSearch')}}<input v-model="filter"></label>
     <div class="ca-table-wrap tia-table">
      <table><thead><tr><th>{{tr('point')}}</th><th>{{tr('dataType')}}</th><th>{{tr('address')}}</th><th>{{tr('tiaDescription')}}</th></tr></thead>
       <tbody><tr v-for="p in points" :key="p.id">
        <td>{{p.source_path}}<br><small>{{p.name||'—'}}</small></td><td>{{p.data_type}}</td>
        <td v-if="active"><input :aria-label="tr('address')" type="number" min="0" max="65535" :value="edits.changes[p.id]?.byte??p.byte_offset" @input="editPoint(p,'byte',$event)">
         <input v-if="p.bit!==undefined" :aria-label="tr('tiaBit')" type="number" min="0" max="7" :value="edits.changes[p.id]?.bit??p.bit" @input="editPoint(p,'bit',$event)"></td>
        <td v-else>{{p.byte_offset}}{{p.bit===undefined?'':'.'+p.bit}}</td>
        <td><input v-if="active" :aria-label="tr('tiaDescription')" :value="edits.changes[p.id]?.description??p.description" @input="editPoint(p,'description',$event)"><span v-else>{{p.description}}</span></td>
       </tr></tbody>
      </table>
     </div>
    </template>
    <p>{{tr('tiaImpact')}}</p>
    <details v-if="plan.bound||plan.aliases||plan.impact.length"><summary>{{tr('tiaBindings')}} · {{plan.impact.length}}</summary><pre>{{JSON.stringify({bound:plan.bound,aliases:plan.aliases,flows:plan.impact,diff:plan.diff},null,2)}}</pre></details>
    <label v-if="edits.confirm&&!dirty&&!plan.blocked"><input type="checkbox" v-model="review">{{tr('tiaChecked')}}</label>
    <div class="ca-actions">
     <button @click="run('preview')">{{tr('tiaPreview')}}</button>
     <button v-if="active&&!plan.changed&&!dirty&&!plan.published&&!edits.confirm" @click="run('preview',false,true)">{{tr('tiaPublish')}}</button>
     <span v-if="plan.published&&!dirty">{{tr('tiaPublished')}}</span>
     <button class="ca-primary" :disabled="dirty||plan.blocked||(edits.confirm?!review:!plan.changed)" @click="run('commit')">{{tr(edits.confirm?'tiaConfirm':'tiaSave')}}</button>
    </div>
   </template>
  </fieldset>
 </details>
</template>
<style scoped>
.tia{overflow-wrap:anywhere}.tia fieldset{border:0;padding:8px 0;min-width:0}.tia-table{max-height:320px;overflow:auto}.tia-table input[type=number]{width:88px}.tia-row{padding:8px 0}.tia .ca-check{display:flex}.tia input[type=checkbox]{min-height:16px;width:16px}.tia-table th{position:sticky;top:0}.tia summary{font-weight:600}.tia pre{white-space:pre-wrap;max-height:200px;overflow:auto}

.point-help { color: inherit; background: transparent; border: 1px solid currentColor; border-radius: 6px; padding: 4px 8px; cursor: pointer; }
.point-help:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
</style>
