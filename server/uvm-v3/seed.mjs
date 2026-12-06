import {readFileSync} from 'node:fs';
import {appendPortfolio} from './portfolio.mjs';

const seedFixture = new URL('../../data/product-project-fixture.json', import.meta.url);
export const DEMO_DATE = '2026-12-01';
export const SEED_VERSION = 'pvpt-uvm-v3-seed-2';
const source = 'server/uvm-v3/seed.mjs';
export const demo = (row) => ({
  data_class: 'DEMO_SYNTHETIC', source_system: 'PVPT_DEMO', source_reference: source,
  source_owner: 'PVPT Demo Dataset', as_of: DEMO_DATE, confidence: null,
  quality_status: 'TEST_FIXTURE', snapshot_id:SEED_VERSION, ...row
});

export function makeSeed() {
  // Published catalogue items are republished unchanged as catalogue records only.
  // All project assignments, amounts, operations and outcomes below are fictional.
  const fixture = JSON.parse(readFileSync(seedFixture, 'utf8'));
  const products = fixture.products.map(p => ({
    ...demo({id:p.product_id, familyId:p.family_id, name:p.name}),
    data_class:p.data_class, source_system:p.data_class === 'PUBLIC_VERIFIED' ? 'PUBLIC_WEB' : 'PVPT_DEMO',
    source_reference:p.source_reference ?? 'data/product-project-fixture.json', as_of:p.as_of ?? DEMO_DATE,
    quality_status:p.data_class === 'PUBLIC_VERIFIED' ? 'CATALOGUE_ONLY' : 'TEST_FIXTURE'
  }));
  const project = (n, productId, name, bac) => demo({
    id:`P-DEMO-${n}`,productId,name,bac,currency:'M_TOMAN', unit:'PRODUCTION',
    baselineId:`BASE-${n}-1`, confirmationsComplete:true,postingsComplete:true,
    date:DEMO_DATE,scope:'DEMO_TRAINING_ONLY'
  });
  const projects = [
    project('01','PUB-THERMAL-MGG72-SH2','پروژه آموزشی ژنراتور حرارتی — مداخله FAT',100),
    project('02','PUB-HYDRO-MGH61-SA32','پروژه آموزشی ژنراتور برق‌آبی — تعارض منبع',80),
    project('03','PUB-WIND-MWT2.5-103-G-I','پروژه آموزشی بادی — مسیر سالم',60)
  ];
  const wbs = [], orders = [], operations=[], confirmations=[], postings=[], dependencies=[], commitments=[];
  const res=(id,type,name,capacity,unit,owner)=>demo({id,type,name,capacity,available:capacity,availableDay:0,unit,owner,qualityApproved:true});
  const resources=[
    res('R-FAT','MACHINE','ایستگاه آزمون مشترک (آموزشی)',1,'SLOT','QUALITY'),
    res('R-FAT-ALT','MACHINE','ایستگاه جایگزین آزمون (آموزشی)',1,'SLOT','QUALITY'),
    res('R-WIND','MACHINE','تجهیزات سیم‌پیچی (آموزشی)',2,'SLOT','PRODUCTION'),
    res('R-COPPER','MATERIAL','مس سیم‌پیچی (آموزشی)',100,'KG','PROCUREMENT'),
    res('R-QA','SKILL','تیم آزمون تخصصی (آموزشی)',3,'PERSON','QUALITY'),
    res('R-METHOD','METHOD','صلاحیت روش آزمون (آموزشی)',1,'QUALIFICATION','QUALITY'),
    res('R-CASH','CASH','بودجه نقدی نمونه (آموزشی)',20,'M_TOMAN','FINANCE')
  ];
  const op=(n, suffix, title, duration, weight, budget, actualFraction, resourceIds) => {
    const projectId=`P-DEMO-${n}`,wbsId=`WBS-${n}`,orderId=`ORD-${n}`,id=`OP-${n}-${suffix}`;
    operations.push(demo({id,projectId,wbsId,orderId,title,duration,plannedQty:100,weight,budget,plannedFraction:actualFraction,earnedMethod:'PERCENT',resourceIds}));
    confirmations.push(demo({id:`CONF-${n}-${suffix}`,operationId:id,quantity:100*actualFraction,date:DEMO_DATE,verified:true}));
    return id;
  };
  for(const n of ['01','02','03']){
    wbs.push(demo({id:`WBS-${n}`,projectId:`P-DEMO-${n}`,name:'ساخت و تحویل آموزشی'}));
    orders.push(demo({id:`ORD-${n}`,projectId:`P-DEMO-${n}`,wbsId:`WBS-${n}`,name:'اردر آموزشی'}));
  }
  const chain=(ids)=>{
    for(let i=1;i<ids.length;i++)dependencies.push(demo({id:`DEP-${ids[i-1]}-${ids[i]}`,from:ids[i-1],to:ids[i],fromId:ids[i-1],toId:ids[i]}));
  };
  const commitment=(n,suffix,opId,type,dueDay,extra={})=>commitments.push(demo({
    id:`C${Number(n)}-${suffix}`,projectId:`P-DEMO-${n}`,operationId:opId,type,dueDay,...extra
  }));
  const posting=(n,amount)=>postings.push(demo({id:`POST-${n}-BASE`,projectId:`P-DEMO-${n}`,wbsId:`WBS-${n}`,orderId:`ORD-${n}`,amount,date:DEMO_DATE,currency:'M_TOMAN',kind:'SOURCE',verified:true}));
  // Golden 1: manufacture physical weight 80, budget 80; remaining four stages 5 each.
  const m1=op('01','MFG','ساخت',16,80,80,1,['R-WIND','R-COPPER']);
  const f1=op('01','FAT','آزمون کارخانه',4,5,5,0,['R-FAT','R-QA','R-METHOD']);
  const s1=op('01','SEND','ارسال',4,5,5,0,[]);
  const a1=op('01','ACCEPT','پذیرش مشتری',4,5,5,0,[]);
  const c1=op('01','CASH','وصول',4,5,5,0,['R-CASH']);
  chain([m1,f1,s1,a1,c1]);posting('01',95);
  commitment('01','COMP',f1,'COMPLETION',20);commitment('01','DEL',s1,'DELIVERY',24);
  commitment('01','ACCEPT',a1,'DELIVERY',28);commitment('01','CASH',c1,'COLLECTION',32,{amount:40,principal:40,annualRate:0.30});
  // Donor project has the next FAT window; the transplant option explicitly affects its due day.
  const m2=op('02','MFG','ساخت',20,60,40,1,['R-WIND']);
  const f2=op('02','FAT','آزمون/آمادگی تحویل',4,20,20,0,['R-FAT','R-QA']);
  const c2=op('02','CASH','وصول',8,20,20,0,['R-CASH']);chain([m2,f2,c2]);posting('02',45);
  commitment('02','COMP',f2,'COMPLETION',24);commitment('02','DEL',f2,'DELIVERY',24);
  commitment('02','CASH',c2,'COLLECTION',32,{amount:30,annualRate:0.30});
  // Healthy example: physical and earned weights differ, and no issue or case is preloaded.
  const m3=op('03','MFG','مونتاژ',10,50,20,1,['R-WIND']);
  const f3=op('03','FAT','آزمون مستقل',5,30,30,0,['R-FAT-ALT']);
  const c3=op('03','CASH','وصول',5,20,10,0,['R-CASH']);chain([m3,f3,c3]);posting('03',18);
  commitment('03','COMP',f3,'COMPLETION',15);commitment('03','DEL',f3,'DELIVERY',15);
  commitment('03','CASH',c3,'COLLECTION',20,{amount:25,annualRate:0.30});

  const issues=[demo({id:'I-FAT-01',resourceId:'R-FAT',operationId:f1,delayDays:3,title:'توقف فرضی ایستگاه مشترک FAT',projectId:'P-DEMO-01',description:'ورودی آموزشی قابل تغییر: مدت توقف سه روز',owner:'QUALITY'})];
  const option=(id,title,recoveryDays,cost,extra={})=>demo({id,issueId:'I-FAT-01',title,recoveryDays,cost,qualified:true,cashAvailable:true,...extra});
  const solutions=[
    option('S-EXPEDITE','تسریع تعمیر',1,1,{resourceId:'R-FAT',start:16,end:18,quantity:1,etcWithout:24,etcWith:22}),
    option('S-ALTERNATE','آزمون جایگزین',2,2,{resourceId:'R-FAT-ALT',start:20,end:21,quantity:1,etcWithout:24,etcWith:19}),
    option('S-TRANSFER','انتقال ظرفیت پروژه دیگر',3,3,{resourceId:'R-FAT',start:20,end:24,quantity:1,etcWithout:24,etcWith:17,donorCommitmentId:'C2-DEL',donorDelayDays:1})
  ];
  const cases=[demo({id:'C-FAT-01',issueId:'I-FAT-01',commitmentIds:['C1-COMP','C1-DEL','C1-ACCEPT','C1-CASH'],solutionIds:solutions.map(x=>x.id),state:'DRAFT',revision:0,level:2,unit:'QUALITY',selectedSolutionId:null})];
  const seeded=appendPortfolio({products,projects,wbs,orders,operations,confirmations,postings,resources,dependencies,commitments,issues,solutions,cases,events:[],reservations:[],lessons:[]},demo);
  // Explicit extra educational commitment; no historical contract/actual data changed.
  // Baseline OP-P-1395-FAT completes day 43; illustrative deadline is day 42.
  seeded.commitments.push(demo({id:'C-TOPDOWN-01',title:'نمونه آموزشی تعهد در معرض خطر بدون چالش',projectId:'P-1395',operationId:'OP-P-1395-FAT',type:'COMPLETION',dueDay:42,source_reference:'WP01 synthetic top-down demonstration; not a real contract'}));
  return seeded;
}
