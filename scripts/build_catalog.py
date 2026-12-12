import json
from pathlib import Path
root = Path(__file__).resolve().parents[1]
source = json.loads((root/'datasets/ai-toolbox.json').read_text())
translations = json.loads((root/'datasets/translations-tr.json').read_text())
seen = set()
for group in source:
    for term in group['list']:
        for tool in term['links']:
            url = tool['url']
            if url in seen:
                raise ValueError('Duplicate URL: '+url)
            seen.add(url)
            if url in translations:
                tool['description'] = translations[url]
                tool['search_tr'] += ' '+translations[url]
unknown = set(translations)-seen
if unknown:
    print('Archived translations:', len(unknown))
print(f'Translated: {len(seen & set(translations))}/{len(seen)}')
(root/'exampleSite/data/webstack.yml').write_text(json.dumps(source, ensure_ascii=False, indent=2)+'\n')
