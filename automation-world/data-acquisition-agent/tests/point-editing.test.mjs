/** 点位编辑与测试反馈回归：真实 Vue 响应式 owner 配内存 IPC 替身。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ts = require('typescript'), vue = require('vue');
const clone = value => JSON.parse(JSON.stringify(value));
const source = readFileSync(new URL('../src/console/composables/useLocalAcquisitionConsole.ts', import.meta.url), 'utf8');
const compile = text => ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const compiled = compile(source);
function loadConsoleHelper(name) {
    const text = readFileSync(new URL(`../src/console/${name}.ts`, import.meta.url), 'utf8');
    const module = { exports: {} };
    new Function('exports', compile(text))(module.exports);
    return module.exports;
}
const time = loadConsoleHelper('time');
const sampleDetails = loadConsoleHelper('sampleDetails');
const tableWidths = loadConsoleHelper('tableWidths');
class LocalCommandError extends Error {
    constructor(code, currentEtag = null) { super(code); this.currentEtag = currentEtag; }
}
function initial() {
    const points = Array.from({length:6},(_,i)=>({id:'p'+i,plcId:'A',dbId:i<2?'DB71':'DB88',name:'Point_'+i,sourcePath:'field'+i,dataType:i===0||i===2?'BOOL':'INT',comment:'',groupId:'fast',enabled:true,address:{offset:i*2,bit:i===0||i===2?0:null,confirmed:true,origin:'inferred',reason:'fixture'}}));
    points.push({...clone(points[0]),id:'other',plcId:'B',dbId:'B-DB71'});
    return {etag:'e1',issues:[],active:null,loaded:null,used:null,previous:null,phase:'loaded',draft:{schemaVersion:1,plcs:[{id:'A',name:'A'},{id:'B',name:'B'}],dbs:[{id:'DB71',plcId:'A',number:71,name:'Alpha'},{id:'DB88',plcId:'A',number:88,name:'Beta'},{id:'B-DB71',plcId:'B',number:71,name:'Other'}],groups:[{id:'fast',plcId:'A',name:'Fast_500',intervalMs:500,enabled:true},{id:'slow',plcId:'A',name:'Slow_1000',intervalMs:1000,enabled:true}],points,sources:[],storage:{}}};
}
async function fixture(t) {
    const server={view:initial(),calls:[],previews:[],failSave:null,failConfirm:null,failReload:null,manualFailure:null,operations:[],diagnose:null,testConnection:null,readFacts:null};
    const service={bootstrap:{localStorage:true,origin:'fixture',manualPointAvailable:true},LocalCommandError,
        async localCall(command,request) {
            server.calls.push({command,request:clone(request??null)});
            if(command==='daa_preview_db_points') return server.previewDb(request);
            if(command==='daa_confirm_db_points') return server.confirmDb(request);
            if(command==='daa_get_configuration') {
                if(server.failReload) { const error=server.failReload;server.failReload=null;throw error; }
                return clone(server.view);
            }
            if(command==='daa_get_local_snapshot') return { operations: clone(server.operations) };
            if(command==='daa_diagnose_point' && server.diagnose) return server.diagnose();
            if(command==='daa_test_connection' && server.testConnection) return server.testConnection();
            if(command==='daa_save_draft') {
                if(server.failSave) { const error=server.failSave;server.failSave=null;throw error; }
                assert.equal(request.expectedEtag,server.view.etag);
                server.view.draft=clone(request.draft);server.view.etag='e'+(Number(server.view.etag.slice(1))+1);
                return clone(server.view);
            }
            throw Error('unexpected test IPC: '+command);
        },
        async addManualPoints(request) {
            server.calls.push({command:'daa_add_manual_points',request:clone(request)});
            assert.equal(request.expectedEtag,server.view.etag);
            const failure=server.manualFailure;
            if(failure && !failure.afterCommit) throw failure.error;
            const ids = server.view.draft.manualPointIds ??= [];
            const rows = request.rows.slice(0, failure?.commitCount ?? request.rows.length);
            for (const row of rows) {
                const id = 'manual-' + ids.length;
                ids.push(id);
                server.view.draft.points.push({
                    id, plcId:'A', dbId:request.dbId, name:row.name, dataType:row.dataType,
                    sourcePath:'__manual_' + id, groupId:null, enabled:false, comment:'',
                    address:{offset:row.byteOffset,bit:row.bitOffset ?? null,origin:'manual',confirmed:true}
                });
            }
            server.view.etag='e'+(Number(server.view.etag.slice(1))+1);
            if(failure) throw failure.error;
            return clone(server.view);
        },
        async previewPointNames(request) {
            server.previews.push(clone(request));assert.equal(request.expectedEtag,server.view.etag);
            return {canConfirm:true,rows:[],readiness:[],previewToken:'owned-token'};
        },
        async confirmPointNames(request) {
            if(server.failConfirm) { const error=server.failConfirm;server.failConfirm=null;throw error; }
            assert.equal(request.expectedEtag,server.view.etag);
            const {displayNames,uploadDecimalPlaces,...patch}=clone(request.patch);
            Object.assign(server.view.draft.points.find(p=>p.id===request.pointIds[0]),patch);
            if(displayNames) {
                const names=server.view.draft.pointDisplayNames??={};
                if(displayNames['zh-CN']||displayNames['en-US']) names[request.pointIds[0]]=displayNames;
                else delete names[request.pointIds[0]];
            }
            if(uploadDecimalPlaces!==undefined) {
                const settings=server.view.draft.pointUploadDecimalPlaces??={};
                if(uploadDecimalPlaces===null) delete settings[request.pointIds[0]];
                else settings[request.pointIds[0]]=uploadDecimalPlaces;
            }
            server.view.etag='e'+(Number(server.view.etag.slice(1))+1);
            return clone(server.view);
        }};
    const module={exports:{}};
    const imports=id=>{
        if(id==='vue') return {...vue,onMounted(){},onUnmounted(){}};
        if(id==='element-plus') return {ElMessageBox:{confirm:async()=>{if(server.cancelMove) throw Error("cancel")}}};
        if(id==='vue-i18n') return {useI18n:()=>({t:key=>key,te:()=>false})};
        if(id.endsWith('/services/localAcquisition')) return service;
        if(id.endsWith('/services/factsDelivery')) return {
            testFactsEndpoint(plcId, query) {
                server.calls.push({ command: 'daa_test_facts_endpoint', request: { plcId, ...clone(query) } });
                assert.ok(server.readFacts, 'expected a mocked GET response');
                return server.readFacts();
            },
        };
        if(id==='../time') return time;
        throw Error('unexpected test import: '+id);
    };
    new Function('require','module','exports','document',compiled)(imports,module,module.exports,{querySelector:()=>null});
    const scope=vue.effectScope();
    const local=scope.run(()=>module.exports.useLocalAcquisitionConsole());
    t.after(()=>{local.finishPointEdit();scope.stop();});
    await local.reload();await vue.nextTick();
    return {local,server,ownerModule:module.exports};
}
function mountLocalScript(t, fixture, path = 'app/plc/views/points/index.vue') {
    // 挂载真实SFC的setup/watch/lifecycle；使用无DOM宿主，不启动浏览器或原生应用。
    const sfc=require('vue/compiler-sfc');
    const text=readFileSync(new URL('../src/' + path,import.meta.url),'utf8');
    const {descriptor}=sfc.parse(text);
    const script=sfc.compileScript(descriptor,{id:path}).content;
    const code=compile(script);
    const module={exports:{}};
    new Function('require','module','exports',code)(id=>{
        if(id==='vue') return vue;
        if(id==='vue-i18n') return {useI18n:()=>({t:key=>key,te:()=>false})};
        if(id.endsWith('/composables/useLocalAcquisitionConsole')) return fixture.ownerModule;
        if(id.endsWith('/console/sampleDetails')) return sampleDetails;
        if(id.endsWith('/console/time')) return time;
        if(id.endsWith('/console/tableWidths')) return tableWidths;
        return {default:{}};
    },module,module.exports);
    const node=type=>({type,children:[],parent:null});
    const renderer=vue.createRenderer({
        createElement:node,createText:node,createComment:node,
        setText(){},setElementText(){},patchProp(){},
        insert(child,parent){child.parent=parent;parent.children.push(child);},
        remove(child){if(child.parent) child.parent.children=child.parent.children.filter(item=>item!==child);},
        parentNode:child=>child.parent,nextSibling:()=>null,
    });
    let state;
    const component=module.exports.default;
    const app=renderer.createApp({...component,setup(props,context){state=component.setup(props,context);return ()=>vue.h('div');}});
    app.provide(fixture.ownerModule.localConsoleKey,fixture.local);app.mount(node('root'));
    let mounted = true;
    function unmount() {
        if (mounted) app.unmount();
        mounted = false;
    }
    t.after(unmount);
    return { ...state, unmount };
}
test('search, DB and PLC selection replace scope without selecting another PLC or writing',async t=>{
    const {local}=await fixture(t);
    const before=clone(local.draft);
    local.selectedDb='DB71';local.query='field0';
    local.selectScope('filtered');assert.deepEqual([...local.selectedNameIds],['p0']);
    local.selectScope('db');assert.equal(local.query,'');assert.equal(local.selectedPoints.length,2);
    local.query='absent';local.selectScope('plc');
    assert.equal(local.selectedDb,'');assert.equal(local.query,'');assert.equal(local.hiddenSelection,0);
    assert.deepEqual([...local.selectedNameIds],['p0','p1','p2','p3','p4','p5']);
    local.query='field3';local.selectScope('filtered');assert.deepEqual([...local.selectedNameIds],['p3']);
    local.selectedPlc='B';assert.equal(local.selectedPoints.length,0);
    assert.deepEqual(clone(local.draft),before);
});
test('whole DB selection spans pages, blocks hidden rows, split groups and unconfirmed moves',async t=>{
    const {local,server}=await fixture(t);
    local.selectedDb='DB71';
    const base=local.draft.points[0];
    local.draft.points.push(...Array.from({length:776},(_,i)=>({...base,id:'extra'+i,enabled:false,groupId:null})));
    local.selectScope('db');
    assert.equal(local.selectedPoints.length,778);
    local.pointPageSize=10;local.pointPage=78;
    assert.equal(local.pagedPoints.length,8);
    local.toggleNamePoint('p1',false);
    await local.bulk('slow',true);
    assert.equal(local.error,'db_group_split');
    local.selectScope('db');local.query='no visible rows';
    assert.equal(local.hiddenSelection,778);
    await local.bulk('slow',true);await local.bulk(null,false);
    assert.equal(base.groupId,'fast');
    local.query='';server.cancelMove=true;
    await local.bulk('slow',true);
    assert.equal(base.groupId,'fast');
    server.cancelMove=false;
    await local.bulk('slow',true);
    assert.equal(local.selectedPoints.filter(p=>p.enabled && p.groupId==='slow').length,778);
    assert.equal(server.view.draft.points[0].groupId,'fast');
    assert.ok(local.draft.points.filter(p=>p.dbId!=='DB71').every(p=>p.groupId==='fast'));
    local.selectedDb='DB88';assert.equal(local.selectedPoints.length,0);
    local.selectScope('db');local.clearSelection();assert.equal(local.selectedPoints.length,0);
});
test('point names are edited independently and an absent address stays absent',async t=>{
    const f=await fixture(t), {local,server}=f, script=mountLocalScript(t,f);
    server.view.draft.points[0].address=null;
    local.draft.points[0].address=null;
    await script.editLocalPoint(local.draft.points[0]);
    script.pointEditorNames.value['zh-CN']=' 中文 ';
    script.pointEditorNames.value['en-US']=' English ';
    await new Promise(resolve=>setTimeout(resolve,220));
    const preview=server.previews.at(-1);
    assert.equal(preview.patch.address,null);
    assert.deepEqual(preview.patch.displayNames,{'zh-CN':' 中文 ','en-US':' English '});
    assert.equal('uploadDecimalPlaces' in preview.patch,false);
    assert.equal(server.view.draft.pointDisplayNames,undefined);
    assert.equal(await local.confirmNames(),true);
    assert.equal(server.view.draft.points[0].address,null);
    assert.equal(server.view.draft.points[0].comment,'');
    assert.deepEqual(server.view.draft.pointDisplayNames.p0,{'zh-CN':' 中文 ','en-US':' English '});
    assert.equal('displayNames' in server.view.draft.points[0],false);
});
for (const dataType of ['REAL', 'LREAL']) {
    test(`${dataType} upload places are initialized from the draft, confirmed, and cleared by unrestricted`,async t=>{
        const f=await fixture(t), {local,server}=f, script=mountLocalScript(t,f);
        server.view.draft.points[1].dataType=dataType;
        await local.reload();
        await script.editLocalPoint(local.draft.points[1]);
        assert.equal(script.pointEditorUploadPlaces.value,'unrestricted');
        script.pointEditorUploadPlaces.value=4;
        await new Promise(resolve=>setTimeout(resolve,220));
        assert.equal(server.previews.at(-1).patch.uploadDecimalPlaces,4);
        assert.equal(await local.confirmNames(),true);
        assert.equal(local.draft.pointUploadDecimalPlaces.p1,4);
        await script.editLocalPoint(local.draft.points[1]);
        assert.equal(script.pointEditorUploadPlaces.value,4);
        script.pointEditorUploadPlaces.value='unrestricted';
        await new Promise(resolve=>setTimeout(resolve,220));
        assert.equal(server.previews.at(-1).patch.uploadDecimalPlaces,null);
        assert.equal(await local.confirmNames(),true);
        assert.equal(local.draft.pointUploadDecimalPlaces.p1,undefined);
    });
}
test('overlong UTF-8 names cannot reuse a valid preview and cancellation does not save',async t=>{
    const f=await fixture(t), {local,server}=f, script=mountLocalScript(t,f);
    await script.editLocalPoint(local.draft.points[0]);
    await new Promise(resolve=>setTimeout(resolve,220));
    assert.equal(local.namePreview.canConfirm,true);
    script.pointEditorNames.value['zh-CN']='中'.repeat(86);
    assert.equal(script.displayNamesValid.value,false);
    assert.equal(local.namePreview,null);
    script.cancelLocalPoint();
    assert.equal(server.view.etag,'e1');
    assert.equal(server.view.draft.pointDisplayNames,undefined);
});
test('an unknown point commit requires reloading before further configuration operations',async t=>{
    const f=await fixture(t), {local,server}=f, script=mountLocalScript(t,f);
    await script.editLocalPoint(local.draft.points[0]);
    script.pointEditorNames.value['en-US']='ready';
    await new Promise(resolve=>setTimeout(resolve,220));
    server.failConfirm=new LocalCommandError('storage_pending');
    assert.equal(await local.confirmNames(),false);
    assert.equal(local.pointEditUnknown,true);
    script.cancelLocalPoint();
    assert.equal(await local.preparePointEdit('p0'),null);
    const calls=server.calls.length, previews=server.previews.length;
    local.selectedNameIds=['p0'];local.selectedDb='DB71';
    await local.previewNames();
    assert.equal(await local.confirmNames(),false);
    await local.save();await local.activate();await local.importSources(true);await local.infer(true);
    assert.equal(server.previews.length,previews);
    assert.equal(server.calls.length,calls);
    await local.loadHistory(); // 后续无关的读取错误不能覆盖未知提交状态。
    assert.equal(local.pointEditUnknown,true);
    server.failReload=new LocalCommandError('local_operation_failed');
    await local.reload();
    assert.equal(local.pointEditUnknown,true);
    const afterFailedReload=server.calls.length;
    await local.save();
    assert.equal(server.calls.length,afterFailedReload);
    await local.reload();
    assert.equal(local.pointEditUnknown,false);
    assert.ok(await local.preparePointEdit('p0'));
});
test('empty selection, invalid group, busy state and open editor cannot mutate groups',async t=>{
    const {local}=await fixture(t);const before=clone(local.draft);
    local.bulk('slow',true);assert.deepEqual(local.draft,before);
    local.selectedNameIds=['p0'];local.bulk('unknown',true);assert.deepEqual(local.draft,before);
    local.busy=true;local.bulk('slow',true);local.busy=false;
    local.editing=true;local.bulk('slow',true);local.editing=false;
    assert.deepEqual(local.draft,before);
});
test('save-and-edit preserves pending group edits and previews a point with the new ETag',async t=>{
    const {local,server}=await fixture(t);
    local.groups[0].intervalMs=750;local.selectedNameIds=['p0','p1'];await local.bulk('slow',true);
    const point=await local.preparePointEdit('p1');
    assert.equal(server.view.draft.groups[0].intervalMs,750);
    assert.equal(server.view.draft.points[0].groupId,'slow');
    assert.equal(local.dirty,false);assert.equal(local.editing,true);
    point.groupId='slow';local.stagePointEdit(point);
    await new Promise(resolve=>setTimeout(resolve,220));
    assert.equal(server.previews.at(-1).expectedEtag,'e2');
    assert.equal(server.previews.at(-1).patch.groupId,'slow');
    assert.equal(await local.confirmNames(),true);
    assert.equal(local.draft.points[1].groupId,'slow');
    assert.equal(local.draft.points[0].groupId,'slow');
    assert.equal(local.draft.groups[0].intervalMs,750);
    assert.equal(local.editing,false);assert.equal(local.dirty,false);
    const saves=server.calls.filter(c=>c.command==='daa_save_draft').length;
    assert.ok(await local.preparePointEdit('p2'));
    assert.equal(server.calls.filter(c=>c.command==='daa_save_draft').length,saves);
});
test('save conflict preserves pending input, clears busy and does not open an editor',async t=>{
    const {local,server}=await fixture(t);
    local.groups[0].name='Pending name';server.failSave=new LocalCommandError('draft_conflict','external-etag');
    assert.equal(await local.preparePointEdit('p0'),null);
    assert.equal(local.groups[0].name,'Pending name');assert.equal(local.dirty,true);
    assert.equal(local.busy,false);assert.equal(local.editing,false);
    assert.equal(local.conflictVersion,'external-etag');
    assert.equal(server.calls.filter(c=>c.command==='daa_get_configuration').length,1);
});
test('clean editor changes remain detached until confirmation and cancellation releases editing',async t=>{
    const {local,server}=await fixture(t);
    const before=clone(local.draft);const point=await local.preparePointEdit('p0');
    point.groupId='slow';point.enabled=false;
    assert.deepEqual(local.draft,before);
    local.finishPointEdit();assert.equal(local.editing,false);
    assert.equal(server.calls.filter(c=>c.command==='daa_save_draft').length,0);
    assert.ok(await local.preparePointEdit('p1'));
});
test('accepting reload clears stale editing and later saves clear checked IDs',async t=>{
    const {local}=await fixture(t);
    local.editing=true;await local.reload();await vue.nextTick();assert.equal(local.editing,false);
    local.selectedNameIds=['p0','other','missing'];local.groups[0].intervalMs=900;
    assert.equal(await local.save(),true);assert.equal(local.dirty,false);assert.equal(local.busy,false);
    assert.deepEqual(local.selectedNameIds,[]);
    assert.ok(await local.preparePointEdit('p0'));
});
test('saving preserves the all-DB scope and a valid single-DB filter',async t=>{
    const {local}=await fixture(t);
    assert.equal(local.selectedDb,'');
    local.selectedDb='DB88';local.groups[0].intervalMs=600;await local.save();
    assert.equal(local.selectedDb,'DB88');
    local.selectedDb='';local.groups[0].intervalMs=700;await local.save();
    assert.equal(local.selectedDb,'');
});
test('actual point dialog opens after pending draft save and can edit a group again after confirmation',async t=>{
    const f=await fixture(t),script=mountLocalScript(t,f);
    f.local.groups[0].intervalMs=750;
    await script.editLocalPoint(f.local.draft.points[0]);await vue.nextTick();
    assert.equal(script.pointEditor.value.id,'p0');assert.equal(f.local.editing,true);
    script.pointEditor.value.groupId='slow';
    await new Promise(resolve=>setTimeout(resolve,220));
    await script.applyLocalPoint();await vue.nextTick();
    assert.equal(script.pointEditor.value,null);assert.equal(f.local.editing,false);assert.equal(f.local.dirty,false);
    assert.equal(f.server.view.draft.points[0].groupId,'slow');
    assert.equal(f.server.view.draft.groups[0].intervalMs,750);
    await script.editLocalPoint(f.local.draft.points[1]);await vue.nextTick();
    assert.equal(script.pointEditor.value.id,'p1');assert.equal(f.local.editing,true);
    script.cancelLocalPoint();assert.equal(f.local.editing,false);
});
test('actual point dialog stays closed on save failure and releases state on reload',async t=>{
    const f=await fixture(t),script=mountLocalScript(t,f);
    f.local.groups[0].name='Unsaved group';f.server.failSave=new LocalCommandError('draft_conflict');
    await script.editLocalPoint(f.local.draft.points[0]);
    assert.equal(script.pointEditor.value,null);assert.equal(f.local.dirty,true);assert.equal(f.local.editing,false);
    assert.equal(f.local.groups[0].name,'Unsaved group');
    await f.local.reload();await vue.nextTick();
    await script.editLocalPoint(f.local.draft.points[0]);await vue.nextTick();
    assert.equal(f.local.editing,true);
    await f.local.reload();await vue.nextTick();
    assert.equal(script.pointEditor.value,null);assert.equal(f.local.editing,false);
});
test('new selection and save-and-edit translations have symmetric keys and placeholders',()=>{
    const zh=JSON.parse(readFileSync(new URL('../src/locales/zh-CN/common.json',import.meta.url),'utf8'));
    const en=JSON.parse(readFileSync(new URL('../src/locales/en-US/common.json',import.meta.url),'utf8'));
    for(const key of ['assignSelected','disableSelected','selectedGroupHint','saveAndEdit']) {
        assert.equal(typeof zh.local[key],'string');assert.equal(typeof en.local[key],'string');
        assert.deepEqual(zh.local[key].match(/\{[^}]+\}/g)||[],en.local[key].match(/\{[^}]+\}/g)||[]);
    }
});

async function diagnosisFixture(t) {
    const f = await fixture(t);
    f.server.view.active = 'active-1';
    await f.local.reload();
    return { ...f, script: mountLocalScript(t, f), point: f.local.draft.points[0] };
}
function pendingDiagnosis(operationId) {
    return { operationId, plcId: 'A', action: 'diagnose', phase: 'pending', reason: null, result: null };
}
function diagnosisReply(operation) {
    return { schemaVersion: 1, items: [operation] };
}
function completedDiagnosis(operation, point, value, quality = 'good', reason = null) {
    return {
        ...operation,
        phase: 'applied',
        result: {
            diagnosticId: operation.operationId,
            revision: 'active-1',
            points: { 71: { [point.id]: {
                definition: { ...point, address: { ...point.address, offset: 12 } },
                value, quality, reason, observedAt: '2026-11-10T03:26:36.345Z'
            } } }
        }
    };
}

test('point diagnosis uses the Rust REAL display text from the current result', async t => {
    const { local, server, script, point } = await diagnosisFixture(t);
    const op = pendingDiagnosis('op-real');
    server.diagnose = () => diagnosisReply(op);
    await script.startPointDiagnosis(point);
    const completed = completedDiagnosis(op, { ...point, dataType: 'REAL' }, 23.45669937133789);
    completed.result.realDisplayValue = '23.4567';
    server.operations = [completed];
    await local.refresh();
    assert.equal(script.pointDiagnosis.value.reading.value, '23.4567');
    assert.equal(completed.result.points[71][point.id].value, 23.45669937133789);
});

test('point diagnosis follows this click and renders false and zero from the active definition', async t => {
    const { local, server, script, point } = await diagnosisFixture(t);
    const op = pendingDiagnosis('op-a');
    server.diagnose = () => diagnosisReply(op);
    local.notice = 'pending';
    const started = script.startPointDiagnosis(point);
    assert.equal(script.pointDiagnosis.value.status, 'waiting');
    await script.startPointDiagnosis(point);
    await started;
    assert.equal(local.notice, '');
    assert.deepEqual(server.calls.filter(call => call.command === 'daa_diagnose_point'), [{
        command: 'daa_diagnose_point', request: { plcId: 'A', pointId: 'p0', expectedActiveRevision: 'active-1' }
    }]);

    const completed = completedDiagnosis(op, point, false);
    server.operations = [
        { ...completed, operationId: 'op-old' },
        { ...completed, plcId: 'B' },
        { ...completed, action: 'test' }
    ];
    await local.refresh();
    assert.equal(script.pointDiagnosis.value.status, 'waiting');
    server.operations = [completed];
    await local.refresh();
    const reading = script.pointDiagnosis.value.reading;
    assert.equal(script.pointDiagnosis.value.status, 'success');
    assert.deepEqual(reading, {
        value: 'false', address: 'DB71 / 12.0', dataType: 'BOOL', quality: 'good', observedAt: '2026-11-10T03:26:36.345Z'
    });
    assert.equal(time.formatBusinessTime(reading.observedAt), '2026-11-10 11:26:36');
    assert.equal(local.notice, '');

    script.closePointDiagnosis();
    const intPoint = local.draft.points[1];
    server.diagnose = () => diagnosisReply(completedDiagnosis(pendingDiagnosis('op-int'), intPoint, 0));
    await script.startPointDiagnosis(intPoint);
    assert.equal(script.pointDiagnosis.value.status, 'success');
    assert.equal(script.pointDiagnosis.value.reading.value, '0');
    assert.equal(script.pointDiagnosis.value.reading.address, 'DB71 / 12');
});

test('point diagnosis reports queue, connection, read, and missing-result failures', async t => {
    const { local, server, script, point } = await diagnosisFixture(t);
    const op = pendingDiagnosis('op-blocked');
    server.diagnose = () => diagnosisReply({ ...op, phase: 'blocked', reason: 'actor_busy_or_missing' });
    await script.startPointDiagnosis(point);
    assert.equal(script.pointDiagnosis.value.status, 'blocked');
    assert.equal(script.pointDiagnosis.value.reason, 'actor_busy_or_missing');
    script.closePointDiagnosis();

    const unconnected = pendingDiagnosis('op-unconnected');
    server.diagnose = () => diagnosisReply(unconnected);
    await script.startPointDiagnosis(point);
    server.operations = [{ ...unconnected, phase: 'failed', reason: 'connection_required' }];
    await local.refresh();
    assert.equal(script.pointDiagnosis.value.status, 'failed');
    assert.equal(script.pointDiagnosis.value.reason, 'connection_required');
    script.closePointDiagnosis();

    server.diagnose = () => diagnosisReply(completedDiagnosis(pendingDiagnosis('op-decode'), point, null, 'bad_decode', 'invalid_bool'));
    await script.startPointDiagnosis(point);
    assert.equal(script.pointDiagnosis.value.status, 'failed');
    assert.equal(script.pointDiagnosis.value.reason, 'invalid_bool');
    assert.equal(script.pointDiagnosis.value.reading.value, '—');
    script.closePointDiagnosis();

    server.diagnose = () => diagnosisReply(completedDiagnosis(pendingDiagnosis('op-other'), local.draft.points[1], 99));
    await script.startPointDiagnosis(point);
    assert.equal(script.pointDiagnosis.value.status, 'unavailable');
    assert.equal(script.pointDiagnosis.value.reading, null);
    script.closePointDiagnosis();

    server.diagnose = () => Promise.reject(new LocalCommandError('revision_conflict'));
    await script.startPointDiagnosis(point);
    assert.equal(script.pointDiagnosis.value.status, 'failed');
    assert.equal(script.pointDiagnosis.value.reason, 'revision_conflict');
});

test('point diagnosis has a deadline and drops late replies after close or unmount', async t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { local, server, script, point } = await diagnosisFixture(t);
    let returnFirst;
    server.diagnose = () => new Promise(resolve => { returnFirst = resolve; });
    const first = script.startPointDiagnosis(point);
    t.mock.timers.tick(14_999);
    assert.equal(script.pointDiagnosis.value.status, 'waiting');
    t.mock.timers.tick(1);
    assert.equal(script.pointDiagnosis.value.status, 'timeout');
    assert.equal(local.busy, false);
    script.closePointDiagnosis();

    const second = pendingDiagnosis('op-current');
    server.diagnose = () => diagnosisReply(second);
    await script.startPointDiagnosis(point);
    returnFirst(diagnosisReply(completedDiagnosis(pendingDiagnosis('op-late'), point, true)));
    await first;
    assert.equal(script.pointDiagnosis.value.operationId, second.operationId);
    assert.equal(script.pointDiagnosis.value.status, 'waiting');
    t.mock.timers.tick(15_000);
    assert.equal(script.pointDiagnosis.value.status, 'timeout');
    script.closePointDiagnosis();

    let returnThird;
    server.diagnose = () => new Promise(resolve => { returnThird = resolve; });
    const third = script.startPointDiagnosis(point);
    script.unmount();
    returnThird(diagnosisReply(completedDiagnosis(pendingDiagnosis('op-after-unmount'), point, false)));
    await third;
    t.mock.timers.tick(15_000);
    assert.equal(script.pointDiagnosis.value, null);
    assert.equal(server.calls.filter(call => call.command === 'daa_diagnose_point').length, 3);
});

test('connection test tracks the selected PLC and distinguishes reuse from a temporary failure', async t => {
    const f = await fixture(t);
    const { local, server } = f;
    server.view.active = 'active-1';
    await local.reload();
    const script = mountLocalScript(t, f, 'app/plc/views/diagnostics/index.vue');
    const op = { ...pendingDiagnosis('test-current'), action: 'test' };
    const testedAt = '2026-11-10T03:26:36.345Z';
    local.notice = 'pending';
    server.testConnection = () => diagnosisReply(op);
    await script.startConnectionTest(local.plcs[0]);
    assert.equal(script.connectionStatus.value, 'waiting');
    assert.equal(local.notice, '');
    assert.deepEqual(server.calls.find(call => call.command === 'daa_test_connection').request, {
        plcId: 'A', pointId: null, expectedActiveRevision: 'active-1',
    });
    const completed = {
        ...op, phase: 'applied',
        result: { testId: op.operationId, testedAt, success: true, connected: true, restorationPhase: 'applied', reason: null },
    };
    server.operations = [{ ...completed, operationId: 'test-old' }, { ...completed, plcId: 'B' }];
    await local.refresh();
    assert.equal(script.connectionStatus.value, 'waiting');
    server.operations = [completed];
    await local.refresh();
    assert.equal(script.connectionStatus.value, 'success');
    assert.equal(script.connectionResult.value.connected, true);
    assert.equal(time.formatBusinessTime(script.connectionResult.value.testedAt), '2026-11-10 11:26:36');
    script.closeConnectionTest();

    server.testConnection = () => diagnosisReply({
        ...completed, operationId: 'test-temporary',
        result: { ...completed.result, testId: 'test-temporary', success: false, connected: false, reason: 'connection_failed' },
    });
    await script.startConnectionTest(local.plcs[0]);
    assert.equal(script.connectionStatus.value, 'failed');
    assert.equal(script.connectionResult.value.connected, false);
    assert.equal(script.connectionDescription.value, 'plc.connectionTest.connectFailed');
    assert.equal(local.notice, '');
});

test('facts read reports HTTP results and IPC failure in the open test dialog', async t => {
    const f = await fixture(t);
    const { local, server } = f;
    const script = mountLocalScript(t, f, 'components/console/FactsDeliveryDialog.vue');
    const ok = { status: 200, result: { data: [] }, responseUtf8: '{"data":[]}', hasMore: true, nextCursor: 'next-cursor' };
    local.openFactsRead();
    let resolveRead;
    server.readFacts = () => new Promise(resolve => { resolveRead = resolve; });
    const pending = local.testFacts();
    assert.equal(local.busy, true);
    assert.equal(script.readStatus.value, null);
    resolveRead(ok);
    await pending;
    assert.equal(local.busy, false);
    assert.equal(script.readStatus.value, 200);
    assert.equal(local.factsReadPage, 1);

    server.readFacts = () => Promise.reject(new Error('transport_unknown'));
    await local.testFacts(true);
    assert.equal(local.factsReadError, 'transport_unknown');
    assert.equal(local.error, '');
    assert.equal(local.factsReadPage, 1);
    assert.equal(server.calls.at(-1).request.cursor, 'next-cursor');
    assert.equal(server.calls.at(-1).request.page, 2);

    server.readFacts = () => ({ status: 403, result: { errorCode: 'plc_facts.scope_rejected' }, gap: true });
    await local.testFacts();
    assert.equal(local.factsReadError, '');
    assert.equal(script.readStatus.value, 403);
    assert.equal(script.readErrorCode.value, 'plc_facts.scope_rejected');
    local.factsReadMode = 'latest';
    await vue.nextTick();
    assert.equal(script.readStatus.value, null);

    server.readFacts = () => new Promise(resolve => { resolveRead = resolve; });
    const closing = local.testFacts();
    local.deliveryDialog = null;
    resolveRead(ok);
    await closing;
    assert.equal(local.deliveryDialog, null);
    assert.equal(local.deliveryDetail, null);
});

test('PLC test and diagnosis translations have symmetric keys and timeout placeholders', () => {
    const zh = JSON.parse(readFileSync(new URL('../src/app/plc/locales/zh-CN.json', import.meta.url), 'utf8'));
    const en = JSON.parse(readFileSync(new URL('../src/app/plc/locales/en-US.json', import.meta.url), 'utf8'));
    for (const section of ['diagnosis', 'connectionTest']) {
        assert.deepEqual(Object.keys(zh[section]), Object.keys(en[section]));
        for (const key of Object.keys(zh[section])) {
            assert.ok(zh[section][key] && en[section][key], key);
            assert.deepEqual(zh[section][key].match(/\{[^}]+\}/g), en[section][key].match(/\{[^}]+\}/g));
        }
    }
});

const manualRows = [
    { name: 'ManualFlag', dataType: 'BOOL', byteOffset: 8, bitOffset: 1 },
    { name: 'ManualText', dataType: 'STRING[1]', byteOffset: 9 },
];

async function manualFixture(t) {
    const f = await fixture(t);
    Object.assign(f.server.view.draft.dbs[0], { complete: true, length: 8, sourceId: 's' });
    f.server.view.draft.sources = [{ id: 's', name: 'alpha.db' }];
    await f.local.reload();
    return f;
}

test('manual point entry uses the saved DB and sends one mixed batch without activation', async t => {
    const f = await manualFixture(t), { local, server } = f;
    const s = mountLocalScript(t, f);
    assert.equal(s.manualDb.value, undefined);
    local.selectedDb = 'DB71';
    assert.equal(s.manualDb.value.name, 'Alpha');
    s.openManualPoint();
    assert.equal(local.editing, true);
    assert.equal(s.manualScope.value.length, 8);
    s.cancelManualPoint();
    local.draft.dbs[0].length = 16;
    s.openManualPoint();
    assert.equal(s.manualEditor.value, false);
    assert.equal(await local.saveManualPoints({dbId:'DB71', rows:manualRows}), false);
    await local.save();
    s.openManualPoint();
    assert.equal(s.manualScope.value.length, 16);
    assert.equal(await local.saveManualPoints({dbId:'DB71', rows:manualRows}), true);
    assert.deepEqual(server.calls.filter(c => c.command === 'daa_add_manual_points'), [
        {command:'daa_add_manual_points',request:{dbId:'DB71',rows:manualRows,expectedEtag:'e2'}},
    ]);
    assert.deepEqual(local.draft.manualPointIds, ['manual-0','manual-1']);
    assert.equal(local.view.active, null);
    assert.ok(local.draft.points.filter(p => p.id.startsWith('manual-')).every(p => !p.enabled && p.groupId === null));
});

for (const [scenario, afterCommit, commitCount, expected, locked] of [
    ['committed', true, 2, 'manual_point_found', false],
    ['absent', false, 0, 'manual_point_absent', false],
    ['partial', true, 1, '', true],
]) {
    test('uncertain batch reload reconciles ' + scenario, async t => {
        const {local,server} = await manualFixture(t);
        local.selectedDb = 'DB71';
        server.manualFailure = {error:new Error('link_lost'),afterCommit,commitCount};
        const input = { dbId:'DB71', rows:manualRows };
        assert.equal(await local.saveManualPoints(input), false);
        assert.equal(local.mutationUnknown,true);
        assert.equal(local.draft.manualPointIds, undefined);
        await local.saveManualPoints(input);
        assert.equal(server.calls.filter(c=>c.command==='daa_add_manual_points').length,1);
        await local.reload();
        assert.equal(local.mutationUnknown,locked);
        assert.equal(local.notice,expected);
        if (locked) {
            assert.equal(local.error,'manual_point_mismatch');
            assert.deepEqual(local.manualPointDifferences,[2]);
            assert.equal(await local.saveManualPoints(input),false);
        }
    });
}

test('batch exposes authoritative row diagnostics and retains input for correction', async t => {
    const {local,server}=await manualFixture(t);
    local.selectedDb='DB71';
    const error = Object.assign(new LocalCommandError('manual_point_overlap'), {row:2, conflictRow:1});
    server.manualFailure={error,afterCommit:false};
    const input={dbId:'DB71',rows:manualRows};
    assert.equal(await local.saveManualPoints(input),false);
    assert.equal(local.manualPointRowError.row,2);
    assert.equal(local.manualPointRowError.conflictRow,1);
    assert.equal(local.mutationUnknown,false);
    assert.equal(local.draft.manualPointIds,undefined);
});

test('draft segment estimates join overlaps, preserve gaps and separate DBs', () => {
    const module = { exports: {} };
    new Function('exports', 'require', compile(readFileSync(new URL('../src/services/localAcquisition.ts', import.meta.url), 'utf8')))(module.exports, () => ({}));
    const { draftReads } = module.exports;
    const point = (offset, dataType = 'BOOL', dbId = 'one') => ({ enabled: true, groupId: 'g', dbId, dataType, address: {offset} });
    const group = { id: 'g' };
    const full = { ...group, uploadContract: 'plc-facts/v3' };
    const points = [point(0, 'STRING[198]'), point(199), point(200), point(202), point(202, 'LREAL', 'two')];
    assert.deepEqual(draftReads(points, group), {bytes: 210, segments: 4, limit: 32, exceeded: false});
    const spaced = Array.from({length:41}, (_, i) => point(i * 2));
    assert.equal(draftReads(spaced.slice(0, 33), group).exceeded, true);
    assert.equal(draftReads(spaced.slice(0, 40), full).exceeded, false);
    assert.equal(draftReads(spaced, full).exceeded, true);
    const compact = Array.from({length:25}, (_, i) => point(i * 256, 'STRING[254]'));
    assert.equal(draftReads(compact, full).exceeded, false);
    assert.equal(draftReads([...compact, point(6400)], full).exceeded, true);
    assert.equal(draftReads([point(0, 'UNKNOWN')], group), null);
});

test('DB review rejects stale responses, dirty drafts and missing evidence, and blocks retries after lost receipt',async t=>{
    const {local,server}=await fixture(t);
    local.selectedDb='DB71';
    let release;
    server.previewDb=()=>new Promise(resolve=>{release=resolve;});
    const preview=local.reviewDb('addresses');
    local.selectedDb='DB88';
    release({token:'old'});await preview;
    assert.equal(local.review,null);
    local.groups[0].intervalMs=600;
    await local.reviewDb('addresses');
    assert.equal(server.calls.filter(c=>c.command==='daa_preview_db_points').length,1);
    await local.reload();
    server.previewDb=input=>({token:input.action,rows:[],issues:[]});
    await local.reviewDb('addresses');
    assert.equal(local.review.token,'addresses');
    await local.confirmReview(false,'reference');await local.confirmReview(true,'   ');
    assert.ok(!server.calls.some(c=>c.command==='daa_confirm_db_points'));
    server.confirmDb=()=>{throw new Error('lost');};
    await local.confirmReview(true,'checked');
    assert.ok(local.mutationUnknown);assert.equal(local.review,null);
    await local.reviewDb('names');assert.equal(local.review,null);
    await local.reload();await local.reviewDb('names');
    server.confirmDb=req=>{
        assert.equal(req.input.dbId,'DB88');assert.equal(req.token,'names');
        return clone(server.view);
    };
    await local.confirmReview(false,'');
    assert.equal(local.notice,'saved');assert.equal(local.review,null);
});
