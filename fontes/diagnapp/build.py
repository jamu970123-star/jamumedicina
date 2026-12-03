import json, sys, unicodedata, re, glob
R='/home/user/jamumedicina/'
def n(s): return re.sub(r'[^a-z0-9 ]',' ',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode()).split()
def lerlista(f):
    g={};d={}
    for l in open(f,encoding='utf8'):
        l=l.rstrip('\n')
        if not l: continue
        gr,k,t=l.split('|'); assert k not in d,k; d[k]=t; g.setdefault(gr,[]).append(k)
    return d,g
S,SG=lerlista('sintomas.txt'); F,FG=lerlista('fatores.txt')
REG={'N','NE','CO','SE','S','AFR','ASI','LAT','EUR','MED','*'}; RACA={'BR','NG','PD','AM','IN'}
prot=json.load(open(R+'data/protocolos.json'))['itens']
tit=[(p['titulo'],set(n(p['titulo']))) for p in prot if p.get('esp')]
MAN={'Pneumonia adquirida na comunidade':'Pneumonia adquirida na comunidade','Síndrome coronariana aguda':'Síndrome coronariana aguda','AVC isquêmico':'AVC isquêmico agudo'}
def ligar(nome):
    if nome in MAN: return MAN[nome]
    a=set(n(nome.split('(')[0].split('/')[0]))-{'de','da','do','e','a','o','aguda','agudo','por'}
    best=None;bs=0
    for t,ws in tit:
        if not a: break
        c=len(a&ws)/len(a)
        if c>bs and c>=0.99: best,bs=t,c
    return best
def kv(s,valid,nome,campo,errs):
    o={}
    for p in filter(None,s.split(',')):
        k,v=p.split(':'); v=float(v)
        if v==0: continue
        if k not in valid: errs.append((nome,campo,k)); continue
        o[k]=v if v!=int(v) else int(v)
    return o
C=[];errs=[]
for f in sorted(glob.glob('cond*.txt')):
    for l in open(f,encoding='utf8'):
        l=l.rstrip('\n')
        if not l: continue
        x=l.split('|')
        if len(x)!=10: errs.append(('campos',len(x),l[:60])); continue
        nome,cid,idade,sexo,s,fa,rg,rc,al,ex=x
        a,b=map(float,idade.split('-'))
        c={'nome':nome,'cid':cid,'idade':[a,b],'s':kv(s,S,nome,'s',errs),'alarme':al,'exames':ex}
        if sexo!='-': c['sexo']=sexo
        fv=kv(fa,F,nome,'f',errs); rv=kv(rg,REG,nome,'r',errs); cv=kv(rc,RACA,nome,'raca',errs)
        if fv: c['f']=fv
        if rv: c['r']=rv
        if cv: c['raca']=cv
        d=ligar(nome)
        if d: c['doenca']=d
        C.append(c)
nomes=[c['nome'] for c in C]; dup={x for x in nomes if nomes.count(x)>1}
print('condicoes',len(C),'sintomas',len(S),'fatores',len(F),'erros',errs,'dup',dup)
print('ligadas',sum('doenca' in c for c in C))
usados={k for c in C for k in c['s']}; print('sintomas sem uso',[k for k in S if k not in usados])
for c in C:
    if 'doenca' in c and n(c['doenca'])[:1]!=n(c['nome'])[:1]: print('  ?',c['nome'],'->',c['doenca'])
if '-w' in sys.argv and not errs:
    out={'versao':'2026.12.03','fonte':'Base de regras de diagnóstico diferencial elaborada a partir de livros-texto de clínica médica, pediatria, ginecologia/obstetrícia e semiologia, com ajuste epidemiológico por idade, sexo, raça/etnia e região do Brasil (boletins do Ministério da Saúde). Ferramenta de apoio ao raciocínio clínico — não estabelece diagnóstico.',
         'sintomas':S,'grupos_sintomas':SG,'fatores':F,'grupos_fatores':FG,'condicoes':C}
    json.dump(out,open(R+'data/diagnapp.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
    print('gravado')
