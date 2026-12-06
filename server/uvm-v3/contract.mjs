export const DATA_CLASS='DEMO_SYNTHETIC';
export const AS_OF='2026-12-01';
export const ROLES=Object.freeze(['EXPERT','OWNER','ASSESSOR','EXECUTIVE']);
export const ENTITY_NAMES=Object.freeze(['products','projects','wbs','orders','operations','confirmations','postings','resources','dependencies','commitments','issues','solutions','cases','events','reservations','lessons']);
export const DEMO_ACTORS=Object.freeze(Object.fromEntries(ROLES.map(role=>[role,{id:'DEMO-'+role,role,unit:'QUALITY',units:['QUALITY'],data_class:DATA_CLASS}])));

const persona=(id,role,unit)=>Object.freeze({id:'DEMO-'+id,role,unit,units:[unit],data_class:DATA_CLASS});
export const PERSONAS=Object.freeze({...DEMO_ACTORS,
 QUALITY_OWNER_SUCCESSOR:persona('QUALITY-OWNER-SUCCESSOR','OWNER','QUALITY'),
 PRODUCTION_ASSESSOR:persona('PRODUCTION-ASSESSOR','ASSESSOR','PRODUCTION'),
 PRODUCTION_ASSESSOR_SUCCESSOR:persona('PRODUCTION-ASSESSOR-SUCCESSOR','ASSESSOR','PRODUCTION'),
 PROCUREMENT_ASSESSOR:persona('PROCUREMENT-ASSESSOR','ASSESSOR','PROCUREMENT'),
 PROCUREMENT_ASSESSOR_SUCCESSOR:persona('PROCUREMENT-ASSESSOR-SUCCESSOR','ASSESSOR','PROCUREMENT'),
 ENGINEERING_ASSESSOR:persona('ENGINEERING-ASSESSOR','ASSESSOR','ENGINEERING'),
 FINANCE:{id:'DEMO-FINANCE',role:'ASSESSOR',unit:'FINANCE',units:['FINANCE','QUALITY'],data_class:DATA_CLASS}, COMMITTEE:{id:'DEMO-COMMITTEE',role:'EXECUTIVE',unit:'MANAGEMENT',data_class:DATA_CLASS}});
