import re
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
t=open('index.tpl.html').read()
for k,f in [('CSS','style.css'),('ENGINE','engine.js'),('TILES','tiles.js'),('CONTENT','content.js'),('VIEW3D','view3d.js'),('APP','app.js')]:
    src=open(f).read().replace('</script','<\\/script')
    t=t.replace('/*%s*/'%k, src)
import sys
gh = True
t = t.replace('<!--FIREBASE-->', '<script src="firebase-config.js" onerror="void 0"></script>' if gh else '')
open(sys.argv[2] if len(sys.argv) > 2 else '../index.html','w').write(t)
print(len(t))
