"""Map observed controls and physical DB objects to the active requirement groups."""
import json
from pathlib import Path
D=Path(__file__).resolve().parent
def read(name):return json.loads((D/name).read_text(encoding='utf-8'))
def write(name,value):(D/name).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

domain={
 'decisions':['R13','R14'],'projects':['R04','R15'],'portfolio':['R03','R04'],
 'issues':['R12','R15'],'solutions':['R13','R14'],'risk':['R12','R15','R17'],
 'interventions':['R13','R16'],'resources':['R04','R16'],'memory':['R14','R17','R25'],'sources':['R04','R21','R26']
}
pages=[]
for row in read('pages.json'):
    if row['viewport']!=[1536,1024]:continue
    name=row['view']
    route='/'
    ids=['R02','R09','R10','R11']
    if name.startswith('legacy/'):
        group=name.split('/')[1]
        ids+=['R05',*domain[group]]
    elif name=='main':ids+=['R01','R03','R04']
    elif name.startswith('sap-commitments'):
        route='/demo/sap-commitments/';ids+=['R34','R13','R18']
    else:
        route='/demo/total-system/';ids+=['R06','R07','R08','R14','R15','R16','R17','R18','R19','R20','R27']
    ids=list(dict.fromkeys(ids))
    elements=[dict(element_id=f"{name}:{i:03}", requirement_ids=ids, observed=e,
                   coverage='rendered; individual behavior requires specific acceptance test')
              for i,e in enumerate(row['elements'],1)]
    pages.append(dict(name=name,route=route,requirement_ids=ids,elements=elements,
                      observed_status=row['status'],data_binding='See active API contract and domain test references'))
write('ui-blueprint.json',pages)
def dbids(name):
    if name.startswith('educational_audit'):return ['R25','R32']
    if name.startswith('total_demo_reservation') or name.startswith('portfolio_'):return ['R14','R16','R23']
    if name.startswith('total_demo_'):return ['R14','R17','R21','R23','R25']
    if name.startswith('finance_'):return ['R18','R19','R20','R33']
    if name.startswith('gov_') or name.startswith('executive_'):return ['R21','R22','R24']
    if name.startswith('workspace') or name=='reference_datasets':return ['R23','R26','R28']
    return ['R24','R26','R27']
data=[]
for db in read('database.json'):
    for rec in db['objects']:
        ids=dbids(rec['name'])
        data.append(dict(database=db['name'],entity=rec['name'],kind=rec['type'],
                         requirement_ids=ids,fields=[dict(name=f[1],type=f[2],notnull=bool(f[3]),key=f[5],requirement_ids=ids) for f in rec.get('fields',[])],
                         count=rec.get('count'),foreign_keys=rec.get('fk',[]),indexes=rec.get('indexes',[])))
write('db-blueprint.json',data)
print(len(pages),sum(len(p['elements']) for p in pages),len(data),sum(len(x['fields']) for x in data))
