import json, urllib.request, datetime
from pathlib import Path
from decimal import Decimal
url='https://openrouter.ai/api/v1/models'
req=urllib.request.Request(url,headers={'User-Agent':'VeriDostu/1.0','Accept':'application/json'})
with urllib.request.urlopen(req,timeout=60) as response:
    data=json.load(response)['data']
assert isinstance(data,list) and len(data)>0
def price(v):
    try:
        d=Decimal(str(v))
        return float(d*1000000) if d.is_finite() and d>=0 else None
    except Exception:
        return None
models=[]
for m in data:
    p=m.get('pricing') or {}
    a=m.get('architecture') or {}
    i,o=price(p.get('prompt')),price(p.get('completion'))
    models.append(dict(id=m['id'],name=m.get('name',m['id']),provider=m['id'].split('/')[0],context=m.get('context_length'),input_price=i,output_price=o,free=i==0 and o==0 and m['id'].endswith(':free'),inputs=a.get('input_modalities') or [],outputs=a.get('output_modalities') or []))
path=Path('exampleSite/data/models.json')
path.parent.mkdir(parents=True,exist_ok=True)
path.write_text(json.dumps(dict(updated=datetime.datetime.now(datetime.timezone.utc).isoformat(),models=models),ensure_ascii=False))
print('Models:',len(models))
