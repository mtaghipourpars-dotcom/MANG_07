// Deterministic educational portfolio overlay; never a live PARS operational extract.
import {readFileSync} from 'node:fs';
const root=new URL('../../data/',import.meta.url);
const read=name=>JSON.parse(readFileSync(new URL(name,root),'utf8'));
const SOURCE='data/reference-datasets.json';
const FIXTURE='data/product-project-fixture.json';
const F={THERMAL_GENERATORS:'THERMAL',HYDRO_GENERATORS:'HYDRO',WIND_TURBINES:'WIND',INDUSTRIAL_GENERATORS:'INDUSTRIAL',MOTORS:'MOTOR',BUSDuct:'BUSDUCT'};
// Six distinct executable routes, mapped to production stages and critical resource classes.
// (key, label, duration, physical weight, cost-budget share, resource suffix).
const stage=(key,title,titleEn,duration,weight,share,resources)=>({key,title,titleEn,duration,weight,share,resources});
const end=[stage('SHIP','بسته‌بندی و تحویل','Packing and delivery',3,10,5,[]),stage('CASH','تأیید اسناد و وصول','Invoice acceptance and collection',5,0,0,['CASH'])];
const routes={
 THERMAL:[stage('ENG','مهندسی و تأیید BOM','Engineering / BOM',3,10,5,['METHOD']),stage('SUPPLY','تأمین ورق و مس','Electrical steel and copper supply',7,15,35,['MATERIAL']),stage('MFG','ساخت استاتور و رتور','Stator and rotor manufacture',14,50,40,['MACHINE','SKILL']),stage('FAT','مونتاژ و آزمون نهایی','Assembly and FAT',4,15,15,['TEST','SKILL','METHOD']),...end],
 HYDRO:[stage('ENG','بررسی فنی و تأیید نقشه','Technical review and drawing release',4,10,5,['METHOD']),stage('SUPPLY','تأمین عایق و مس','Insulation and copper supply',5,15,35,['MATERIAL']),stage('MFG','سیم‌پیچی و بازسازی استاتور','Rewinding / stator rebuild',12,50,40,['MACHINE','SKILL']),stage('FAT','آزمون عایقی و الکتریکی','Insulation and electrical tests',5,15,15,['TEST','SKILL','METHOD']),...end],
 WIND:[stage('ENG','تأیید نقشه و تغییرات مهندسی','Drawing and engineering change release',3,10,5,['METHOD']),stage('SUPPLY','تدارک قطعات مجموعه','Component sourcing',8,15,35,['MATERIAL']),stage('MFG','ساخت یا مونتاژ مجموعه بادی','Wind component production / assembly',10,50,40,['MACHINE','SKILL']),stage('FAT','کنترل ابعادی و آزمون پذیرش','Dimensional / acceptance testing',3,15,15,['TEST','SKILL','METHOD']),...end],
 INDUSTRIAL:[stage('ENG','تأیید مشخصات مشتری','Customer specification release',3,10,5,['METHOD']),stage('SUPPLY','تأمین قطعات و مواد','Parts and material sourcing',6,15,35,['MATERIAL']),stage('MFG','سیم‌پیچی و مونتاژ','Winding and assembly',10,50,40,['MACHINE','SKILL']),stage('FAT','آزمون عملکردی','Functional test',4,15,15,['TEST','SKILL','METHOD']),...end],
 MOTOR:[stage('ENG','تأیید طراحی و معیار آزمون','Motor design / test criteria',3,10,5,['METHOD']),stage('SUPPLY','تأمین مس و بلبرینگ','Copper and bearing supply',5,15,35,['MATERIAL']),stage('MFG','سیم‌پیچی و بالانس رتور','Winding and rotor balancing',8,50,40,['MACHINE','SKILL']),stage('FAT','آزمون عایقی و عملکرد موتور','Motor insulation and performance test',3,15,15,['TEST','SKILL','METHOD']),...end],
 BUSDUCT:[stage('ENG','تأیید ابعاد و مسیر باس‌داکت','Busduct dimension / route release',3,10,5,['METHOD']),stage('SUPPLY','تأمین هادی و عایق','Conductor and insulation supply',5,15,35,['MATERIAL']),stage('MFG','ساخت بدنه و مونتاژ هادی','Enclosure fabrication and assembly',8,50,40,['MACHINE','SKILL']),stage('FAT','کنترل ابعادی و آزمون عایقی','Dimensional and insulation tests',2,15,15,['TEST','SKILL','METHOD']),...end]
};
const windVariants={
 'Hub & Nacelle':['تأمین قطعات هاب و ناسل','Hub / nacelle components','مونتاژ هاب و ناسل','Hub / nacelle assembly','بازرسی اتصال و آزمون پذیرش هاب و ناسل','Hub / nacelle connection and acceptance test'],
 'Blade':['تأمین رزین و تقویت‌کننده','Resin and reinforcement supply','ساخت پوسته و مونتاژ پره','Blade shell manufacture and assembly','کنترل هندسه و آزمون پذیرش پره','Blade geometry and acceptance check'],
 'Gearbox':['تأمین قطعات دنده و یاتاقان','Gear and bearing supply','مونتاژ و هم‌محوری گیربکس','Gearbox assembly and alignment','آزمون عملکرد گیربکس','Gearbox functional test'],
 'Tower':['تأمین ورق و فلنج','Plate and flange supply','ساخت و جوشکاری سکشن تاور','Tower section fabrication and welding','کنترل ابعاد و بازرسی جوش','Dimensional and weld inspection']
};
const routeFor=(kind,sub)=>{
 const variant=kind==='WIND'&&windVariants[sub];
 if(!variant)return routes[kind];
 return routes[kind].map(s=>{
  const k={SUPPLY:0,MFG:2,FAT:4}[s.key];return k===undefined?s:{...s,title:variant[k],titleEn:variant[k+1]};
 });
};
export const PORTFOLIO_PATTERNS=Object.freeze([...Object.entries(routes).map(([id,stages])=>({id,stages})),...Object.keys(windVariants).map(sub=>({id:'WIND-'+sub,stages:routeFor('WIND',sub)}))]);
const variant=[
 {stage:'SUPPLY',resource:'MATERIAL',issue:'عدم دسترسی قطعه در موعد نیاز',issueEn:'Component unavailable on required date',solution:'تأمین جایگزین با تأیید کیفیت',solutionEn:'Qualified alternate supplier'},
 {stage:'MFG',resource:'MACHINE',issue:'خرابی ماشین در مسیر بحرانی',issueEn:'Critical machine outage',solution:'تعمیر تسریع‌شده / ظرفیت جایگزین',solutionEn:'Expedited repair / alternate capacity'},
 {stage:'MFG',resource:'SKILL',issue:'کمبود نیروی دارای صلاحیت',issueEn:'Qualified skill shortage',solution:'جابجایی شیفت با نیروی دارای صلاحیت',solutionEn:'Reassign qualified shift'},
 {stage:'ENG',resource:'METHOD',issue:'تغییر مهندسی و توقف تأیید روش',issueEn:'Engineering change / approval hold',solution:'بازبینی و تأیید روش اصلاحی',solutionEn:'Approve revised method'},
 {stage:'CASH',resource:'CASH',issue:'محدودیت نقدینگی و تأخیر تکمیل اسناد وصول',issueEn:'Funding / collection documentation hold',solution:'تخصیص اعتبار و تکمیل مدارک',solutionEn:'Allocate funding and close documents'},
 {stage:'FAT',resource:'TEST',issue:'عدم دسترسی ایستگاه آزمون',issueEn:'Test station unavailable',solution:'بازبینی پنجره آزمون تأییدشده',solutionEn:'Qualified alternate test window'}
];
const safe=s=>String(s).replace(/[^A-Za-z0-9.-]+/g,'-');
const legacyVariant={'P-1405':0,'P-1398':5,'P-1412':3,'P-1401':2};
export function appendPortfolio(seed,demo){
 const refs=read('reference-datasets.json'),fixture=read('product-project-fixture.json');
 const productByModel=new Map();
 function mdl(model,family,ref,fa=model,en=model){
  const existing=seed.products.find(p=>p.name===model&&p.familyId===family);
  if(existing)return existing.id;
  const id='REF-PRODUCT-'+safe(family)+'-'+safe(model);
  if(!productByModel.has(id)){
   const row=demo({id,familyId:family,name:fa,nameEn:en,modelCode:model,referenceStatus:'REPOSITORY_REFERENCE_ONLY',source_reference:ref,scope:'DEMO_CATALOGUE_OVERLAY'});
   seed.products.push(row);productByModel.set(id,row);
  }
  return id;
 }
 const rows=[];
 const add=(row)=>rows.push(row);
 for(const p of refs.ceoProjects){
  const found=seed.products.find(x=>x.id===p.product_id);
  const id=found?.id??mdl(p.product_id==='PUB-IND-GEN-01'?'IND-GEN-01':p.product_id.replace('PUB-THERMAL-',''),p.family_id,SOURCE+'#ceoProjects/'+p.project_id,p.product_id);
  add({id:p.project_id,productId:id,family:p.family_id,name:p.project_name,nameEn:p.project_id+' training project',ref:SOURCE+'#ceoProjects/'+p.project_id,kind:'LEGACY_DEMO_PROJECT',referenceId:p.project_id,progress:p.progress/100});
 }
 for(const p of fixture.projects){
  const assignment=fixture.project_product_assignments.find(a=>a.project_id===p.project_id&&a.relationship_status==='DEMO_LINK');
  if(!assignment)throw Error('Fixture project missing explicit assignment: '+p.project_id);
  const product=seed.products.find(x=>x.id===assignment.product_id);
  add({id:p.project_id,productId:product.id,family:product.familyId,name:p.name,nameEn:p.project_id+' training project',ref:FIXTURE+'#projects/'+p.project_id,kind:'LEGACY_DEMO_PROJECT',referenceId:p.project_id});
 }
 for(const x of refs.company1404DetailedUnits){
  const model=x.serial.split('/')[0],ref=SOURCE+'#company1404DetailedUnits/'+x.group+'/'+x.row;
  const productId=mdl(model,x.family_id,ref);
  add({id:'P-REF-1404-'+x.group+'-'+String(x.row).padStart(2,'0'),productId,family:x.family_id,name:'بازنمایی آموزشی '+x.plant_fa+' · '+x.serial,nameEn:'Training overlay '+x.plant_en+' · '+x.serial,ref,kind:'HISTORICAL_UNIT_REFERENCE',referenceId:x.serial,referenceMonth:x.need_date});
 }
 for(const x of refs.company1404Busducts){
  const p=mdl('BUSD-'+safe(x.type_en),x.family_id,SOURCE+'#company1404Busducts/'+x.id,'باس‌داکت '+x.type_fa,'Busduct '+x.type_en);
  add({id:'P-REF-1404-'+x.id,productId:p,family:x.family_id,name:'بازنمایی آموزشی باس‌داکت '+x.plant_fa+' · '+x.id,nameEn:'Training overlay busduct '+x.plant_en+' · '+x.id,ref:SOURCE+'#company1404Busducts/'+x.id,kind:'HISTORICAL_BUSD_REFERENCE',referenceId:x.id,referenceMonth:x.delivery_date});
 }
 // Macro rows with detailed records have already been represented above. Wind line
 // tokens are distinct component work packages, NOT assertions about unique turbines.
 for(const [idx,x] of refs.company1404MacroPlan.entries()){
  const ref=SOURCE+'#company1404MacroPlan/'+idx;
  if(x.family_id==='WIND_TURBINES'){
   const p=mdl('WIND-'+safe(x.sub_en),x.family_id,ref,x.product_fa+' · '+x.sub_fa,x.product_en+' · '+x.sub_en);
   for(const [month,cell] of x.months.entries())for(const token of String(cell).split(/[،,]/).map(v=>v.trim()).filter(v=>v&&v!=='-')){
    add({id:'P-REF-1404-WIND-'+safe(x.sub_en)+'-'+token,productId:p,family:x.family_id,name:'بازنمایی آموزشی '+x.sub_fa+' · '+token,nameEn:'Training work package '+x.sub_en+' · '+token,ref,kind:'HISTORICAL_MACRO_COMPONENT',referenceId:x.sub_en+'/'+token,variant:x.sub_en,referenceMonth:'1404/'+String(month+1).padStart(2,'0')});
   }
  }else if(x.code!=='—'&&!seed.products.some(p=>p.name===x.code||p.modelCode===x.code)){
   // Do not silently merge MGG42-SA2 macro with MGG41-SA2 detailed serials.
   const p=mdl(x.code,x.family_id,ref);
   add({id:'P-REF-MODEL-'+safe(x.code),productId:p,family:x.family_id,name:'نمونه آموزشی مدل '+x.code+' (اختلاف کد مرجع)',nameEn:'Training model '+x.code+' (reference code discrepancy)',ref,kind:'MACRO_MODEL_ONLY_NOT_COUNTED_AS_HISTORICAL_UNIT',referenceId:x.code});
  }
 }
 // Preserve synthetic catalog items with no project mapping in legacy references.
 for(const p of seed.products.filter(p=>!seed.projects.some(project=>project.productId===p.id)&&!rows.some(row=>row.productId===p.id))){
  add({id:'P-PORTFOLIO-'+safe(p.id),productId:p.id,family:p.familyId,name:'پروژه آموزشی '+p.name,nameEn:'Training project '+(p.nameEn??p.id),ref:FIXTURE+'#products/'+p.id,kind:'CATALOGUE_DEMO_OVERLAY',referenceId:p.id});
 }
 // Different resource sets by family, shared across projects in that family, never
 // touching the anchor resources R-FAT, R-FAT-ALT, etc.
 const resourceSpecs={
  MACHINE:['MACHINE','ایستگاه ساخت','Manufacturing station',2,'SLOT','PRODUCTION'],
  TEST:['MACHINE','ایستگاه آزمون','Test station',2,'SLOT','QUALITY'],
  MATERIAL:['MATERIAL','قطعات و مواد راهبردی','Critical parts and materials',800,'KG','PROCUREMENT'],
  SKILL:['SKILL','تیم دارای صلاحیت','Qualified workforce',4,'PERSON','PRODUCTION'],
  METHOD:['METHOD','صلاحیت فرآیند / روش','Process / method qualification',3,'QUALIFICATION','ENGINEERING'],
  CASH:['CASH','اعتبار آموزشی','Training cash envelope',300,'M_TOMAN','FINANCE']
 };
 for(const [family,kind] of Object.entries(F))for(const [suffix,[type,name,nameEn,cap,unit,owner]] of Object.entries(resourceSpecs)){
  seed.resources.push(demo({id:`R-P-${kind}-${suffix}`,type,name:name+' '+kind,nameEn:nameEn+' '+kind,capacity:cap,available:cap,availableDay:0,unit,owner,qualityApproved:true,patternId:kind,familyId:family}));
 }
 for(const [i,x] of rows.entries()){
  const kind=F[x.family], route=routeFor(kind,x.variant);if(!route)throw Error('No route for '+x.family);
  const isFirst=rows.findIndex(r=>r.family===x.family)===i;
  const seededIssue=isFirst||i%5===0;
  // Rotate all operational patterns across the case bank; ensure the affected
  // operation has not already earned 100% completion in the synthetic actuals.
  const v=seededIssue?variant[legacyVariant[x.id]??((seed.cases.length-1)%variant.length)]:null;
  const issueIndex=v?route.findIndex(s=>s.key===v.stage):-1;
  const issueThreshold=v&&v.stage!=='CASH'?route.slice(0,issueIndex+1).reduce((n,s)=>n+s.weight,0)/100-.02:1;
  // Integer synthetic cost shares reconcile exactly; physical work and cost budget are independent.
  const bac=100+10*(i%11),base=5*(i%6),planned=.65+(i%3)*.1,actual=Math.min(issueThreshold,x.progress??([.45,.6,.75,.85,.95,1][i%6]));
  const source=demo({id:x.id,productId:x.productId,name:x.name,nameEn:x.nameEn,bac,currency:'M_TOMAN',unit:'QUALITY',baselineId:'BASE-'+x.id+'-1',confirmationsComplete:true,postingsComplete:true,date:'2026-12-01',scope:'DEMO_TRAINING_ONLY',patternId:kind,referenceId:x.referenceId,referenceKind:x.kind,referenceMonth:x.referenceMonth??null,referenceProgress:x.progress??null,referenceSource:x.ref,referenceStatus:'REPOSITORY_REFERENCE_ONLY',patternVariant:x.variant??null,source_reference:'server/uvm-v3/portfolio.mjs'});
  seed.projects.push(source);
  const resourceId=suffix=>`R-P-${kind}-${suffix}`;
  const ids={},finish={},start={};let day=base;
  const part=(fraction,weightBefore,stageWeight)=>stageWeight===0?0:Math.max(0,Math.min(1,(fraction*100-weightBefore)/stageWeight));
  let cumulative=0,ev=0;
  for(const s of route){
   const wbsId='WBS-'+x.id+'-'+s.key,orderId='ORD-'+x.id+'-'+s.key,id='OP-'+x.id+'-'+s.key;
   seed.wbs.push(demo({id:wbsId,projectId:x.id,name:s.title,nameEn:s.titleEn}));
   seed.orders.push(demo({id:orderId,projectId:x.id,wbsId,name:s.title,nameEn:s.titleEn}));
   const f=part(actual,cumulative,s.weight),p=part(planned,cumulative,s.weight);
   const budget=bac*s.share/100;
   seed.operations.push(demo({id,projectId:x.id,wbsId,orderId,title:s.title,titleEn:s.titleEn,duration:s.duration,startDay:s.key==='ENG'?base:0,plannedQty:100,weight:s.weight,budget,plannedFraction:p,earnedMethod:'PERCENT',resourceIds:s.resources.map(resourceId),patternId:kind}));
   seed.confirmations.push(demo({id:'CONF-'+id,operationId:id,quantity:100*f,date:'2026-12-01',verified:true}));
   ev+=budget*f;cumulative+=s.weight;
   if(Object.keys(ids).length){const prev=Object.values(ids).at(-1);seed.dependencies.push(demo({id:'DEP-'+prev+'-'+id,from:prev,to:id,fromId:prev,toId:id}));}
   ids[s.key]=id;start[s.key]=day;day+=s.duration;finish[s.key]=day;
  }
  const ac=Math.round(ev*[.9,1,1.2,1.05][i%4]*100)/100;
  seed.postings.push(demo({id:'POST-'+x.id,projectId:x.id,wbsId:'WBS-'+x.id+'-MFG',orderId:'ORD-'+x.id+'-MFG',amount:ac,date:'2026-12-01',currency:'M_TOMAN',kind:'SOURCE',verified:true}));
  const commits=[['COMP','FAT','COMPLETION'],['DEL','SHIP','DELIVERY'],['CASH','CASH','COLLECTION']];
  for(const [suffix,key,type] of commits){
   const legacyC=refs.ceoCommitments.filter(c=>c.project_id===x.id&&(c.type==='MILESTONE_PAYMENT'?'COLLECTION':'DELIVERY')===type);
   const fixtureC=fixture.commitments.filter(c=>c.project_id===x.id&&(c.type==='PROJECT_MILESTONE'?'COMPLETION':'DELIVERY')===type);
   const legacyCash=type==='COLLECTION'?refs.ceoCashStages.filter(c=>c.project_id===x.id):[];
   const originalRefs=[
    ...legacyC.map(c=>({id:c.commitment_id,referenceSource:SOURCE+'#ceoCommitments/'+c.commitment_id})),
    ...fixtureC.map(c=>({id:c.commitment_id,referenceSource:FIXTURE+'#commitments/'+c.commitment_id})),
    ...legacyCash.map(c=>({id:c.stage_id,referenceSource:SOURCE+'#ceoCashStages/'+c.stage_id}))
   ];
   seed.commitments.push(demo({id:'C-'+x.id+'-'+suffix,projectId:x.id,operationId:ids[key],type,dueDay:finish[key]+(isFirst?0:i%3),referenceLinks:originalRefs,...(type==='COLLECTION'?{amount:bac*.4,principal:bac*.4,annualRate:.3}:{})}));
  }
  // Ensure each family has a representative, while leaving healthy portfolio rows.
  if(seededIssue){
   const issueId='I-'+x.id,caseId='CASE-'+x.id,delay=3+i%6;
   seed.issues.push(demo({id:issueId,resourceId:resourceId(v.resource),operationId:ids[v.stage],delayDays:delay,title:v.issue,titleEn:v.issueEn,projectId:x.id,description:'انحراف ساختگی برای آزمون الگوی '+kind,owner:resourceSpecs[v.resource][5],unit:'QUALITY',patternId:kind,referenceLinks:refs.ceoIssues.filter(i=>i.project_id===x.id).map(i=>({id:i.id,referenceSource:SOURCE+'#ceoIssues/'+i.id}))}));
   const affected=commits.filter(([,key])=>route.findIndex(s=>s.key===key)>=route.findIndex(s=>s.key===v.stage)).map(([suffix])=>'C-'+x.id+'-'+suffix);
   const etc=Math.max(0,bac-ac)+8;
   const options=[
    {id:'S-'+x.id+'-LOCAL',title:v.solution,titleEn:v.solutionEn,recoveryDays:delay-1,cost:2,qualified:true,cashAvailable:true,etcWithout:etc,etcWith:etc-5},
    {id:'S-'+x.id+'-UNQUAL',title:'گزینه سریع بدون صلاحیت تأییدشده',titleEn:'Fast unqualified alternative',recoveryDays:delay,cost:1,qualified:false,cashAvailable:true,etcWithout:etc,etcWith:etc-6},
    {id:'S-'+x.id+'-FUND',title:'راهکار در انتظار تأیید اعتبار',titleEn:'Awaiting funding approval',recoveryDays:delay,cost:3,qualified:true,cashAvailable:null,etcWithout:etc,etcWith:etc-5}
   ].map(o=>demo({...o,issueId,resourceId:resourceId(v.resource),start:start[v.stage],end:start[v.stage]+1,quantity:1,unit:resourceSpecs[v.resource][4]}));
   seed.solutions.push(...options);
   seed.cases.push(demo({id:caseId,issueId,commitmentIds:affected,solutionIds:options.map(o=>o.id),state:'DRAFT',revision:0,level:2,unit:'QUALITY',selectedSolutionId:null,patternId:kind}));
  }
 }
 return seed;
}
