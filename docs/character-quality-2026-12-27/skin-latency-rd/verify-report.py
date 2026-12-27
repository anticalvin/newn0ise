import sys,json,pathlib
b=json.loads(pathlib.Path(sys.argv[1]).read_text());a=json.loads(pathlib.Path(sys.argv[2]).read_text())
assert b['N']==a['N'] and b['rig']==a['rig']
for x,y in zip(b['rows'],a['rows']):
 assert x['label']==y['label'] and x['hash']==y['hash'] and y['stats']['nan']==0
 print(x['label'],x['elapsed'],'→',y['elapsed'],'ms',y['stats'].get('cacheHit'))
assert b['rapid']['hash']==a['rapid']['hash']
events=a['rapid']['events']; commits=[x for x in events if x['kind']=='commit'];assert len(commits)==1 and commits[0]['key']==a['rapid']['wanted']
assert a['rapid']['stats']['aborted']>=1 and a['rapid']['stats']['nan']==0
print('rapid latest',b['rapid']['lastRequested'],'→',a['rapid']['lastRequested'],'ms, hashes match; stale commits zero')
assert a['rows'][0]['stats']['cacheHit']==False
for idx in [1,2,3,5]: assert a['rows'][idx]['stats']['cacheHit']==True
for idx in [4,6]: assert a['rows'][idx]['stats']['cacheHit']==False
