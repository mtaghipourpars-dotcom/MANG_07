import json, os, subprocess, time, sqlite3
from pathlib import Path
from urllib.request import Request,build_opener,HTTPCookieProcessor
from urllib.error import HTTPError, URLError
from http.cookiejar import CookieJar
root=Path(__file__).resolve().parent
repo=root.parent/'MANG_07'
base='http://127.0.0.1:4397/api/total-demo'
env=dict(os.environ,PORT='4397',PVPT_HOST='127.0.0.1',PVPT_DATABASE_PATH=str(root/'workspace.sqlite'),PVPT_TOTAL_DEMO_DB=str(root/'total-demo.sqlite'))
opener=build_opener(HTTPCookieProcessor(CookieJar()))
trace=[]
def call(method,path,data=None,expected=200,label=''):
    req=Request(base+path,data=json.dumps(data,ensure_ascii=False).encode() if data is not None else None,method=method,headers={'Content-Type':'application/json'} if data is not None else {})
    try:
        with opener.open(req,timeout=5) as r: code=r.status; body=json.load(r)
    except HTTPError as e: code=e.code; body=json.load(e)
    trace.append(dict(step=label,method=method,path=path,request=data,http=code,response=body))
    assert code==expected,(label,code,body)
    return body
def action(id,revision,action,actor,reason,expected=200,**kw):
    return call('POST',f'/cases/{id}/actions',dict(revision=revision,action=action,actor=actor,reason=reason,**kw),expected,action)
with (root/'server.log').open('w') as log:
    p=subprocess.Popen(['node','server.js'],cwd=repo,env=env,stdout=log,stderr=subprocess.STDOUT)
    try:
        for i in range(100):
            try:
                with opener.open('http://127.0.0.1:4397/api/health',timeout=1) as r: health=json.load(r);break
            except (URLError,OSError):time.sleep(.1)
        else: raise RuntimeError('server not ready')
        id='S000325'; donor='S000349'
        detail=call('GET',f'/scenarios/{id}',label='scenario')
        rel=call('GET',f'/scenarios/{id}/relationships',label='relationships')
        assert rel['challenge']['id'] and len(rel['options'])==3
        for row in rel['options']: assert row['scenarioId'] in ('S000301','S000325','S000349')
        state=call('GET',f'/cases/{id}',label='initial'); assert state['revision']==0
        action(id,0,'APPROVE','DECIDER','آزمون منفی تصویب پیش از ارزیابی',403)
        reserve={'start_min':10,'end_min':20,'expires_at':30,'now':0,'owner':'OWNER-DEMO'}
        call('POST',f'/cases/{id}/reservations',reserve,403,'reserve-before-approval')
        for rev,ac,actor,reason in [
            (0,'REPORT','EXPERT','رخداد آموزشی در ایستگاه آزمون و اثر سه روزه بدون اقدام'),
            (1,'SCOPE','OWNER','بررسی FAT، ارسال، پذیرش و وصول به عنوان گره‌های متأثر'),
            (2,'ASSESS','ASSESSOR','جایگزین دو روز بازیابی و یک روز تأخیر باقی‌مانده دارد؛ انتقال موعد اهداکننده را نقض می‌کند')]:
            state=action(id,rev,ac,actor,reason)
        action(id,2,'APPROVE','DECIDER','آزمون منفی نسخه قدیمی',409)
        state=action(id,3,'APPROVE','DECIDER','تصویب آموزشی جایگزین؛ دو روز بازیابی، اثر مالی نامشخص')
        approved=state['approvedSnapshot']
        reserve['decision_revision']=4
        res=call('POST',f'/cases/{id}/reservations',reserve,201,'reserve-after-approval')
        assert res['status']=='RESERVED'
        state=action(id,4,'EXECUTE','OWNER','ثبت اجرای آموزشی مطابق گزینه مصوب')
        action(id,5,'OBSERVE','OWNER','آزمون منفی خودتأییدی',403,verifier='OWNER')
        state=action(id,5,'OBSERVE','OWNER','نتیجه مدل با پیش‌بینی مقایسه شد؛ یک روز تأخیر باقی ماند',verifier='DEMO-REVIEWER')
        assert state['remainingRiskStatus']=='LATE_REALIZED'
        state=action(id,6,'CLOSE','EXPERT','ثبت درس آموزشی و بستن پرونده با نمایش ریسک باقی‌مانده',lesson={'text':'گزینه جایگزین دو روز بازیافت؛ باقی‌ماندن یک روز تأخیر را جدا از بستن پرونده پایش کنید.','applicability':'فقط نمونه آموزشی FAT؛ نیازمند اهراز ظرفیت، کیفیت و موعد واقعی در پایلوت'})
        restored=call('GET',f'/cases/{id}',label='restore')
        assert restored==state and state['status']=='CLOSED' and state['revision']==7 and len(state['lessons'])==1 and state['approvedSnapshot']==approved
        state2=call('GET',f'/cases/{donor}',label='donor-initial')
        for rev,ac,actor in [(0,'REPORT','EXPERT'),(1,'SCOPE','OWNER'),(2,'ASSESS','ASSESSOR')]:
            state2=action(donor,rev,ac,actor,'شاخه مقایسه آموزشی انتقال ظرفیت')
        action(donor,3,'APPROVE','DECIDER','آزمون تصویب گزینه نقض موعد اهداکننده',403)
        state2=action(donor,3,'DECLINE','DECIDER','انتقال موعد سفارش اهداکننده را یک روز نقض می‌کند')
        state2=action(donor,4,'CLOSE','EXPERT','بستن شاخه رد گزینه')
        out={'commit':'f16823ef76f806bd2765d0f32e18d5f3810bfac8','case':id,'health':health,'steps':trace,'final':state,'blocked_alternative':state2,'status':'PASS'}
    finally:
        p.terminate();p.wait(timeout=15)
with sqlite3.connect(root/'workspace.sqlite') as db:
    out['sqlite']={'integrity':db.execute('pragma integrity_check').fetchall(),'fk_errors':db.execute('pragma foreign_key_check').fetchall(),'actions':db.execute('select count(*) from total_demo_actions').fetchone()[0],'lessons':db.execute('select count(*) from total_demo_lessons').fetchone()[0],'reservations':db.execute('select count(*) from total_demo_reservations').fetchone()[0]}
(root/'board-replay-evidence.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'case':id,'steps':len(trace),'status':state['status'],'revision':state['revision'],'risk':state['remainingRiskStatus'],'sqlite':out['sqlite'],'result':out['status']},ensure_ascii=False))
