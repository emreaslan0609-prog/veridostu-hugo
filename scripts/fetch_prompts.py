import csv, io, json, urllib.request, datetime
from pathlib import Path
url='https://raw.githubusercontent.com/f/prompts.chat/main/prompts.csv'
with urllib.request.urlopen(url,timeout=60) as r:
    raw=r.read().decode('utf-8-sig')
csv.field_size_limit(16 * 1024 * 1024)
rows=list(csv.DictReader(io.StringIO(raw)))
assert rows and {'act','prompt','for_devs','type','contributor'} <= rows[0].keys()
items=[]
for row in rows:
    if not row['act'] or not row['prompt']: continue
    items.append(dict(title=row['act'],prompt=row['prompt'],developer=row['for_devs'].upper()=='TRUE',type=row['type'],contributor=row['contributor']))
Path('exampleSite/data/prompts.json').write_text(json.dumps(dict(updated=datetime.date.today().isoformat(),items=items),ensure_ascii=False),encoding='utf-8')
print('Prompts:',len(items))
