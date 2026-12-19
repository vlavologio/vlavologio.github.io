import os
<<<<<<< Updated upstream
VER='vl-v288'
=======
VER='vl-v287'
>>>>>>> Stashed changes
R=os.path.dirname(os.path.abspath(__file__)); SITE=os.path.join(R,'..','site'); os.chdir(R)
# Είσοδος: λογαριασμοί Firebase (account.js) μόνο όταν το firebase_config.js είναι συμπληρωμένο (FIREBASE_READY)·
# αλλιώς η παλιά είσοδος με κωδικό (access.js), ακριβώς όπως πριν.
# Δοκιμή χωρίς Firebase: CHECKAIR_AUTH=firebase python3 src/build.py   (ή CHECKAIR_AUTH=legacy για την παλιά)
import re as _re
_fb=open('firebase_config.js').read(); _pid=_re.search(r'projectId:\s*"([^"]*)"',_fb).group(1); _key=_re.search(r'apiKey:\s*"([^"]*)"',_fb).group(1)
# Ο διακόπτης είναι η γραμμή «var FIREBASE_READY = true» στο firebase_config.js (όχι μόνο τα στοιχεία του project).
_ready=bool(_pid) and 'ΣΥΜΠΛΗΡΩΣΕ' not in _pid+_key and bool(_re.search(r'var\s+FIREBASE_READY\s*=\s*true\b',_fb))
AUTH=os.environ.get('CHECKAIR_AUTH') or ('firebase' if _ready else 'legacy')
ACCESS=(_fb+'\n'+open('account.js').read()) if AUTH=='firebase' else open('access.js').read()
# Αντίγραφο στο cloud (sync.js) και υπογραφές σε IndexedDB (sigstore.js): μόνο μαζί με τους λογαριασμούς.
# Οι υπογραφές σε IndexedDB μπαίνουν και στην παλιά έκδοση με CHECKAIR_SIGIDB=1 (διορθώνει το «γέμισε η μνήμη»).
SIGIDB=AUTH=='firebase' or os.environ.get('CHECKAIR_SIGIDB')=='1'
if SIGIDB: ACCESS+='\n'+open('sigstore.js').read()
if AUTH=='firebase': ACCESS+='\n'+open('sync.js').read()
print('cloud sync:', 'ναι' if AUTH=='firebase' else 'όχι', '· υπογραφές σε IndexedDB:', 'ναι' if SIGIDB else 'όχι')
print('auth:',AUTH,'(Firebase '+('ανοιχτό: '+_pid if _ready else 'κλειστό· FIREBASE_READY=false ή κενό config')+')')
d=''.join(open(f).read()+'\n' for f in ['data_split.js','data_hp_vrf.js','data_extra.js','data_inled.js','data_beh.js','data_out.js','data_parts.js','data_models.js','data_guide.js','data_tree.js','data_inst.js','data_ref.js','data_pipe.js','data_units.js','data_duct.js','data_verify.js','data_rules.js','data_more.js'])
a=open('app.js').read(); _t='setTheme(LS.get("vl_theme","auto"));\nrenderAll();\n})();'; assert a.rstrip().endswith(_t), 'tail'; a=a.rstrip()[:-len(_t)]+open('bc.js').read()+'\n'+open('scan.js').read()+'\n'+open('tools.js').read()+'\n'+open('pipe.js').read()+'\n'+open('duct.js').read()+'\n'+open('menu.js').read()+'\n'+open('ocr.js').read()+'\n'+open('maint.js').read()+'\n'+open('qr.js').read()+'\n'+open('extras.js').read()+'\n'+open('mini.js').read()+'\n'+open('atlas.js').read()+'\n'+open('report.js').read()+'\n'+open('pdfdoc.js').read()+'\n'+open('video.js').read()+'\n'+ACCESS+'\n'+open('agenda.js').read()+'\n'+open('more.js').read()+'\n'+_t+'\n'; sh=open('shell.html').read()
h=sh.replace('/*DATA*/',d).replace('/*APP*/',a).replace('<meta charset="utf-8">','<meta charset="utf-8">\n<meta name="vl-ver" content="'+VER+'">',1)
open(os.path.join(R,'..','..','vlavologio_offline.html'),'w').write(h)
h2=h.replace('</head>','<link rel="manifest" href="manifest.json">\n</head>',1).replace('</body>','<script>if("serviceWorker" in navigator){navigator.serviceWorker.register("sw.js").catch(function(){});}</script>\n</body>',1)
open(os.path.join(SITE,'index.html'),'w').write(h2)
import re
s=open(os.path.join(SITE,'sw.js')).read(); s=re.sub(r'vl-v\d+',VER,s); open(os.path.join(SITE,'sw.js'),'w').write(s)
print(len(h))
