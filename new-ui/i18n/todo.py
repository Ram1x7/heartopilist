import json,glob,importlib.util,sys
P='/tmp/claude-0/-home-user-heartopilist/b927939a-d5e0-588d-a647-a632f540b975/scratchpad/'
d=json.load(open(P+'i18n/strings.json',encoding='utf-8'))
done=set()
for f in sorted(glob.glob(P+'i18n/tr/b*.py')):
  sp=importlib.util.spec_from_file_location('m',f); m=importlib.util.module_from_spec(sp); sp.loader.exec_module(m); done|=set(m.TR)
skip=set('d9c51fa567 c8f5633849 aa35851299 d5f49e9e07 131856c2e3 0cc94e8118 1a0c20ecae 9d90763784 e70a7ef467 c77515ec1b 3bcb7a19af 4e5de28a4c fdfa9bd12b 3ebf238911 23bb00cd3d e9cafd2817 da8681aafb a3dbad037b e1450c1048 699e3457c2 c03297a77c c1e51f2029 0b4fe360c4 19bade580b 03f06247d9 611e2116b1 a2cacd210d baa0430926 6ebcdd1289 c9c27f2417 076513ffba'.split())
sk=lambda k: k[3:] if k.startswith('nu_') else k
todo=[(k,v) for k,v in d.items() if sk(k) not in done and sk(k) not in skip]
print('todo',len(todo))
n=int(sys.argv[1]) if len(sys.argv)>1 else 120
for i,(k,v) in enumerate(todo[:n]):
  ja=v['ja'].replace('\n','⏎'); ctx=v['ctx'] if len(v['ja'])<=5 else ''
  print(i,sk(k),ja,('‹'+ctx[:55]+'›') if ctx else '')
