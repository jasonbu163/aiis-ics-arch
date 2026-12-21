// Hidden Tauri WebView, production IPC and GET only. No confirmation or POST scheduler.
async function run() {
  const invoke = window.__TAURI_INTERNALS__.invoke;
  let state = await invoke('load_local_configuration');
  async function save(resource, payload) {
    state = await invoke('change_local_configuration', {expectedRevision:state.revision,intent:{kind:'upsert',resource,id:null,payload}});
  }
  for (const {key,id,points} of fixtures) {
    const fields = points.map((p,i)=>({pointKey:'p'+i,name:'p'+i,dataType:typeof p.value,path:'/value',
      selector:{path:'/points',key:'/pointId',value:p.pointId},qualityPath:'/quality',acceptedQuality:['good']}));
    await save('httpSources',{sourceKey:key,name:key,url:base+'/acquisition-data/history/'+id,query:{fullSample:'true'},
      acquisitionHistoryId:id,intervalMs:60000,timeoutMs:10000,enabled:true,points:fields,responsePath:'/data',responseCondition:{path:'/code',equals:200}});
    const bodyTemplate={},bindings={};
    const parameterSchema=fields.map(({pointKey:name,dataType})=>{
      const parameterKey='body:'+name;
      bodyTemplate[name]=null;
      bindings[parameterKey]={kind:'fact',sourceKey:key,factName:name,value:null,valueRuleKey:null};
      return {name,parameterKey,location:'body',jsonPath:name,dataType,required:true};
    });
    await save('targetApis',{apiKey:key,name:key,httpMethod:'POST',path:'/unused',url:'http://127.0.0.1:1/unused',
      timeoutMs:1000,schemaSource:'manual',operationId:null,bodyTemplate,parameterSchema,idempotencySupported:false,enabled:true,receipt:{path:'/code',equals:200}});
    await save('mappings',{mappingKey:key,name:key,sourceKey:null,targetApiKey:key,bindings,intervalMs:60000,maxAgeMs:60000,enabled:true});
  }
  await invoke('sma_start_runtime',{side:'get'});
  let latest;
  for(let i=0;i<150;i++){
    latest=await invoke('sma_latest_sources');
    if(latest.length===fixtures.length && latest.every(s=>s.snapshot || s.lastErrorCode)) break;
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  await invoke('sma_stop_runtime',{side:'get'});
  const results=[];
  for(const f of fixtures){
    const s=latest.find(x=>x.sourceKey===f.key);
    if(!s?.snapshot) throw JSON.stringify(s);
    const mappingId=state.document.mappings.find(m=>m.mappingKey===f.key).id;
    const preview=await invoke('sma_preview_mapping',{mappingId,expectedRevision:state.revision});
    const src=preview.sources[0];
    if(!preview.request || src.version!==s.snapshot.version || src.sourceKey!==f.key) throw JSON.stringify(preview);
    const records=f.points.map((p,i)=>{
      const name='p'+i, point=src.points.find(x=>x.pointKey===name), a=point.acquisition;
      if(a.ingestContract!=='plc-facts/v3'||a.historyId!==f.id||a.pointId!==p.pointId||a.configRevision!==f.revision||
         a.dataType!==p.dataType||point.sampleId!==f.sample||point.quality!==p.quality|| Date.parse(point.observedAt)!==Date.parse(p.observedAt)||
         !Object.is(preview.request.body[name],p.value)|| (typeof p.value==='number'&&!Object.is(Number(a.numberText),p.value))) throw JSON.stringify({p,point,body:preview.request.body});
      return {index:f.indices[i],point};
    });
    results.push({kind:f.key,version:src.version,count:f.count,records});
    await invoke('sma_cancel_post',{token:preview.token});
  }
  return {passed:true,results};
}
if (typeof window === 'undefined') console.log('Use native.py dev|qa PATH_TO_LIVE_JSON');
else run().catch(e=>({error:String(e)})).then(x=>fetch('http://127.0.0.1:'+port,{method:'POST',body:JSON.stringify(x)}));
