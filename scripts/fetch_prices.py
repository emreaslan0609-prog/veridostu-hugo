import json, urllib.request
from pathlib import Path
req=urllib.request.Request('https://agipicks.com/data/tools.json',headers={'User-Agent':'VeriDostu/1.0','Accept':'application/json'})
with urllib.request.urlopen(req,timeout=60) as r:
    data=json.load(r)
assert data['license']=='CC-BY-4.0' and len(data['tools'])>0
Path('exampleSite/data/prices.json').write_text(json.dumps(data,ensure_ascii=False),encoding='utf-8')
print('Price tools:',len(data['tools']))
