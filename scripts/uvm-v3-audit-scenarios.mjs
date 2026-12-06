import assert from 'node:assert/strict';
import {createStore} from '../server/uvm-v3/store.mjs';
import {createDemoService} from '../server/uvm-v3/service.mjs';
import {PERSONAS} from '../server/uvm-v3/contract.mjs';
function summary(s){const p=s.performance('P-DEMO-01');return {PP:p.pp,EV:p.ev,AC:p.ac,CPI:p.cpi,EAC:p.eac,commitments:s.currentGraph().commitments.filter(x=>x.projectId==='P-DEMO-01').map(x=>({id:x.id,baseline:x.baselineFinish,forecast:x.forecastFinish,late:x.late}))}}
const db=createStore(),s=createDemoService(db),id='C-FAT-01',out={class:'DEMO_SYNTHETIC',base:'85f55aa4477b48cd148bc16e064a918477ed3e10',scenarios:[]};
const one={id:'A1-FAT',start:summary(s),steps:[],options:s.options(id).map(o=>({id:o.id,gate:o.feasibility.status,...o.economic,donor:o.feasibility.comparison?.donorImpact}))};
function act(who,action,extra={}){s.command({action,caseId:id,revision:s.trace(id).case.revision,expectedRevision:s.snapshot().revision,reason:'Independent demonstration simulation '+action,...extra},PERSONAS[who]);one.steps.push({who,action,state:s.trace(id).case.state,revision:s.trace(id).case.revision,...summary(s)})}
assert.equal(s.traceBy('issue','I-FAT-01')[0].case.id,s.traceBy('commitment','C1-CASH')[0].case.id);
act('EXPERT','REPORT');act('OWNER','SCOPE');act('ASSESSOR','ASSESS',{criteria:{completion:6,delivery:6,receipt:6,urgency:6,scope:6}});act('ASSESSOR','ADDITIONAL_INFO',{text:'Quality checked',approved:true,evidence:'AUD-Q'});act('FINANCE','ADDITIONAL_INFO',{text:'Finance checked',approved:true,evidence:'AUD-F'});
assert.throws(()=>act('OWNER','APPROVE',{solutionId:'S-TRANSFER',scoreException:'Audit'}));
act('OWNER','APPROVE',{solutionId:'S-ALTERNATE',scoreException:'Audit'});assert.throws(()=>act('EXPERT','EXECUTE'));
act('OWNER','RESERVE');act('EXPERT','EXECUTE');act('EXPERT','OBSERVE',{observation:{evidence:'AUD-OBS',remainingDelayDays:1,postings:[{id:'AUD-POST',projectId:'P-DEMO-01',wbsId:'WBS-01',orderId:'ORD-01',amount:2,date:'2026-12-01'}],confirmations:[{id:'AUD-CONF',operationId:'OP-01-FAT',quantity:100,date:'2026-12-01'}]}});act('FINANCE','VERIFY',{accepted:true,evidence:'AUD-VERIFY'});
act('EXPERT','LEARN',{lesson:{id:'AUD-LESSON',title:'آزمون جایگزین FAT',text:'دو روز بازیابی شد اما یک روز تأخیر باقی ماند.',applicability:'فقط در صورت تأیید ظرفیت و صلاحیت آزمون جایگزین.'}});act('OWNER','REVIEW_LESSON',{lessonId:'AUD-LESSON',accepted:true});act('OWNER','CLOSE');
one.lesson=s.trace(id).lessons[0];one.final=summary(s);out.scenarios.push(one);
const newIssue={id:'AUD-NEW',title:'توقف آموزشی تست پروژه سالم',projectId:'P-DEMO-03',operationId:'OP-03-FAT',resourceId:'R-FAT-ALT',delayDays:2};
const before=s.currentGraph().commitments.find(c=>c.id==='C3-CASH');
s.command({action:'REGISTER_ISSUE',issue:newIssue,caseId:'AUD-NEW-CASE',unit:'QUALITY',reason:'Audit bottom-up'},PERSONAS.EXPERT);
s.command({action:'OPEN_COMMITMENT',commitmentId:'C3-CASH',reason:'Audit top-down'},PERSONAS.OWNER);
out.scenarios.push({id:'A2-DUAL-ENTRY',before:before.forecastFinish,after:s.currentGraph().commitments.find(c=>c.id==='C3-CASH').forecastFinish,issueCase:s.traceBy('issue',newIssue.id)[0].case.id,commitmentCase:s.traceBy('commitment','C3-CASH')[0].case.id});
out.scenarios.push({id:'A3-ARCHIVED-KNOWLEDGE',historical:db.historicalLessons().map(l=>({id:l.id,scenario:l.legacy.scenario_id,decision:l.legacy.decision_revision,observation:l.legacy.observation_revision,close:l.legacy.close_revision,text:l.text,applicability:l.applicability,source:l.source_reference})),liveCount:s.snapshot().lessons.length});
db.close();console.log(JSON.stringify(out,null,2));
