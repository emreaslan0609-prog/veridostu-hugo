import json, urllib.request
from pathlib import Path
req=urllib.request.Request('https://agipicks.com/data/tools.json',headers={'User-Agent':'VeriDostu/1.0','Accept':'application/json'})
with urllib.request.urlopen(req,timeout=60) as r:
    data=json.load(r)
assert data['license']=='CC-BY-4.0' and len(data['tools'])>0
# Daily reference rates, not card settlement rates.
try:
    with urllib.request.urlopen('https://api.frankfurter.dev/v2/rates?base=TRY',timeout=30) as r:
        fx=json.load(r)
    rates={x['quote']:x for x in fx if x.get('rate',0)>0}
except Exception as e:
    print('FX unavailable:',e)
    rates={}
names={'paid plans (entry price, plan name not shown)':'Ücretli planlar (başlangıç fiyatı, plan adı belirtilmemiş)','free':'Ücretsiz','free plan':'Ücretsiz plan','enterprise':'Kurumsal','custom':'Özel fiyat','paid plans':'Ücretli planlar','free trial':'Ücretsiz deneme','contact sales':'Satış ekibiyle iletişime geçin'}
units={'from, per month billed yearly':'Yıllık ödemede aylık başlangıç fiyatı','per month billed yearly':'Yıllık ödemede aylık fiyat','per month':'Aylık','per year':'Yıllık','per user per month':'Kullanıcı başına aylık','per seat per month':'Kullanıcı başına aylık','one-time':'Tek seferlik','custom pricing':'Özel fiyatlandırma','contact sales':'Satış ekibiyle iletişime geçin','free':'Ücretsiz','from':'Başlangıç fiyatı','freemium':'Ücretsiz ve ücretli planlar','paid':'Ücretli'}
def tr(v,d):
    return d.get(str(v).strip().lower(),v) if v else ''
for t in data['tools']:
    currency=str(t.get('currency') or '').upper()
    rate=rates.get(currency)
    t['fxDate']=rate['date'] if rate else ''
    t['pricingModelTr']=tr(t.get('pricingModel'),units)
    for p in t.get('plans') or []:
        p['nameTr']=tr(p.get('name'),names)
        p['unitTr']=tr(p.get('unit'),units)
        for field in ('monthly','annualPerMonth'):
            v=p.get(field)
            p[field+'Try']=round(float(v)/rate['rate'],2) if rate and isinstance(v,(int,float)) and not isinstance(v,bool) else (v if currency=='TRY' and isinstance(v,(int,float)) else None)
Path('exampleSite/data/prices.json').write_text(json.dumps(data,ensure_ascii=False),encoding='utf-8')
print('Price tools:',len(data['tools']))
