"""LETTRES CIPRIO : police dessinée pour le site (aucune police existante copiée).
Chaque lettre = des traits d'épaisseur constante, comme les lignes d'un terrain ; angles coupés comme les coins d'un
maillot. Une coupure (« l'entaille ») détache les barres de leur montant. python dessiner.py <dossier de sortie>"""
import sys,math
from shapely.geometry import LineString,Polygon,box,Point
from shapely.ops import unary_union
from shapely import affinity
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
C="c"   # sommet à couper
# x : 0 gauche, 1 droite ; y : 0 bas, 1 haut (axe des traits). "b:" = barre à détacher du montant gauche
def T(*p):return list(p)
G={
"A":(1,[T((0,0),(0,1,C),(1,1,C),(1,0))],[((0,.36),(1,.36))]),
"B":(1,[T((0,.52),(0,1),(.94,1,C),(.94,.52)),T((0,.52),(0,0),(1,0,C),(1,.52,C),(.8,.52))],[((0,.52),(.94,.52))]),
"C":(.96,[T((1,.70),(1,1,C),(0,1,C),(0,0,C),(1,0,C),(1,.30))],[]),
"D":(1,[T((0,0),(0,1),(1,1,C),(1,0,C),(0,0),(0,.2))],[]),
"E":(.86,[T((1,1),(0,1),(0,0),(1,0))],[((0,.5),(.92,.5))]),
"F":(.84,[T((1,1),(0,1),(0,0))],[((0,.47),(.9,.47))]),
"G":(1,[T((1,.74),(1,1,C),(0,1,C),(0,0,C),(1,0,C),(1,.46),(.5,.46))],[]),
"H":(1,[T((0,0),(0,1)),T((1,0),(1,1))],[((0,.5),(1,.5))]),
"I":(0,[T((0,0),(0,1))],[]),
"J":(.86,[T((1,1),(1,0,C),(0,0,C),(0,.32))],[]),
"K":(.98,[T((0,0),(0,1)),T((1.02,1.05),(.44,.5),(1.02,-.05))],[((0,.5),(.6,.5))]),
"L":(.8,[T((0,1),(0,0),(1,0))],[]),
"M":(1.34,[T((0,0),(0,1),(.5,.38),(1,1),(1,0))],[]),
"N":(1.04,[T((0,0),(0,1),(1,0),(1,1))],[]),
"O":(1,[T((0,.5),(0,1,C),(1,1,C),(1,0,C),(0,0,C),(0,.5))],[]),
"P":(.98,[T((0,0),(0,1),(1,1,C),(1,.42,C),(.7,.42))],[((0,.42),(.8,.42))]),
"Q":(1,[T((0,.5),(0,1,C),(1,1,C),(1,0,C),(0,0,C),(0,.5)),T((.56,.34),(1.12,-.14))],[]),
"R":(1,[T((0,0),(0,1),(1,1,C),(1,.42,C),(.7,.42)),T((.55,.42),(1.02,-.08))],[((0,.42),(.8,.42))]),
"S":(.96,[T((1,.74),(1,1,C),(0,1,C),(0,.5,C),(1,.5,C),(1,0,C),(0,0,C),(0,.26))],[]),
"T":(.94,[T((-.04,1),(1.04,1)),T((.5,1),(.5,0))],[]),
"U":(1,[T((0,1),(0,0,C),(1,0,C),(1,1))],[]),
"V":(1.08,[T((-.03,1.06),(.5,-.02),(1.03,1.06))],[]),
"W":(1.6,[T((-.02,1.06),(.25,-.02),(.5,.8),(.75,-.02),(1.02,1.06))],[]),
"X":(1.04,[T((-.02,1.05),(1.02,-.05)),T((1.02,1.05),(-.02,-.05))],[]),
"Y":(1.04,[T((-.03,1.06),(.5,.42),(1.03,1.06)),T((.5,.42),(.5,0))],[]),
"Z":(.94,[T((0,1),(1,1),(0,0),(1,0))],[]),
"0":(.94,[T((0,.5),(0,1,C),(1,1,C),(1,0,C),(0,0,C),(0,.5))],[]),
"1":(.42,[T((0,.98),(1,1),(1,0))],[]),
"2":(.92,[T((0,.74),(0,1,C),(1,1,C),(1,.5,C),(0,.5,C),(0,0),(1,0))],[]),
"3":(.92,[T((0,1),(1,1,C),(1,0,C),(0,0))],[((.05,.5),(1,.5))]),
"4":(.98,[T((0,1),(0,.36),(1.12,.36)),T((.86,1),(.86,0))],[]),
"5":(.92,[T((1,1),(0,1),(0,.54),(1,.54,C),(1,0,C),(0,0,C),(0,.22))],[]),
"6":(.94,[T((1,1),(0,1,C),(0,0,C),(1,0,C),(1,.54,C),(0,.54))],[]),
"7":(.9,[T((0,1),(1,1),(.34,-.05))],[]),
"8":(.96,[T((0,.5),(0,1,C),(1,1,C),(1,0,C),(0,0,C),(0,.5))],[((0,.51),(1,.51))]),
"9":(.94,[T((0,0),(1,0,C),(1,1,C),(0,1,C),(0,.46,C),(1,.46))],[]),
"?":(.86,[T((0,.76),(0,1,C),(1,1,C),(1,.48,C),(.5,.48,C),(.5,.3))],[]),
"-":(.44,[T((-.1,.48),(1.1,.48))],[]),"–":(.8,[T((-.1,.48),(1.1,.48))],[]),"/":(.7,[T((-.05,-.1),(1.05,1.1))],[]),
"!":(0,[T((0,.34),(0,1))],[]),".":(0,[],[]),",":(0,[],[]),":":(0,[],[]),"'":(0,[T((0,.7),(0,1))],[]),"·":(0,[],[]),"%":(1.3,[T((.2,-.05),(.8,1.05))],[]),
"(":(.34,[T((1,1.05),(0,.82),(0,.18),(1,-.05))],[]),")":(.34,[T((0,1.05),(1,.82),(1,.18),(0,-.05))],[]),"+":(.7,[T((0,.5),(1,.5)),T((.5,.24),(.5,.76))],[]),
}
ACC={"É":"E'","È":"E`","Ê":"E^","Ë":"E:","À":"A`","Â":"A^","Ô":"O^","Û":"U^","Ù":"U`","Î":"I^","Ï":"I:","Ç":"C,"}
STY={
"bloc":   dict(nom="Ciprio Bloc",   w=150,H=700,L=400,c=95, ent=26,pente=0, appr=58),
"vitesse":dict(nom="Ciprio Vitesse",w=138,H=640,L=500,c=105,ent=30,pente=12,appr=46),
"tribune":dict(nom="Ciprio Tribune",w=128,H=760,L=236,c=62, ent=0, pente=0, appr=42),
"stade":  dict(nom="Ciprio Stade",  w=142,H=560,L=560,c=0,  ent=26,pente=0, appr=56,rond=150),
}
def coupe(P,c,fermable=True):
    """P en unités de police ; coupe les sommets marqués à c unités"""
    o=[]
    for i,p in enumerate(P):
        if len(p)==3 and c and 0<i<len(P)-1:
            for q in (P[i-1],P[i+1]):
                d=math.hypot(q[0]-p[0],q[1]-p[1]);k=min(c,d*.5)/d;o.append((p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k))
        else:o.append(p[:2])
    return o
def forme(ch,s):
    w,H,L=s["w"],s["H"],s["L"];k,tr,ba=G[ch];X=k*L;hy=H-w
    f=lambda p:(p[0]*X,w/2+p[1]*hy,*p[2:])
    def trait(P):
        P=[f(p) for p in P]
        # bouts horizontaux/verticaux sur la ligne de base et de tête : prolongés d'une demi-épaisseur
        def pro(a,b):
            if a[1] in (w/2,w/2+hy) and a[0]==b[0]:return (a[0],a[1]+math.copysign(w/2,a[1]-b[1]))
            return a[:2]
        P[0]=pro(P[0],P[1]);P[-1]=pro(P[-1],P[-2])
        if s.get("rond"):
            r=s["rond"];q=[P[0][:2]]
            for i in range(1,len(P)-1):
                p=P[i]
                if len(p)<3:q.append(p[:2]);continue
                u,v=P[i-1],P[i+1];du=math.hypot(u[0]-p[0],u[1]-p[1]);dv=math.hypot(v[0]-p[0],v[1]-p[1]);m=min(r,du*.5,dv*.5)
                a=(p[0]+(u[0]-p[0])*m/du,p[1]+(u[1]-p[1])*m/du);b=(p[0]+(v[0]-p[0])*m/dv,p[1]+(v[1]-p[1])*m/dv)
                q+=[((1-t)**2*a[0]+2*t*(1-t)*(p[0]*.86+(a[0]+b[0])/2*.14)+t*t*b[0],(1-t)**2*a[1]+2*t*(1-t)*(p[1]*.86+(a[1]+b[1])/2*.14)+t*t*b[1]) for t in [j/10 for j in range(11)]]
            q.append(P[-1][:2]);P=q
        else:P=coupe(P,s["c"])
        return LineString(P).buffer(w/2,cap_style="flat",join_style="mitre",mitre_limit=6)
    base=unary_union([trait(t) for t in tr]) if tr else Polygon()
    for a,b in ba:
        a,b=f(a),f(b);e=0 if ch in "38" else s["ent"];bar=LineString([a,b]).buffer(w*.5,cap_style="flat")
        if e:
            # entaille en biais entre le montant gauche et la barre
            x=a[0]+w/2;coin=Polygon([(x-1,a[1]-w),(x+e,a[1]-w),(x+e+w*.5,a[1]+w),(x+w*.5-1,a[1]+w)])
            zone=box(x-1,a[1]-w*.5,x+w*1.6,a[1]+w*.5)
            base=unary_union([base,bar]).difference(coin.intersection(zone).intersection(box(x-1,-99,9999,9999)))
        else:base=unary_union([base,bar])
    pt=lambda x,y:box(x-w/2,y,x+w/2,y+w*.92)
    if ch in "?":base=unary_union([base,pt(X/2,0)])
    if ch=="!":base=unary_union([base,pt(0,0)])
    if ch==".":base=pt(0,0)
    if ch==",":base=Polygon([(-w/2,w*.92),(w/2,w*.92),(w/2,0),(0,-w*.55),(-w*.35,-w*.55),(-w*.1,0),(-w/2,0)])
    if ch==":":base=unary_union([pt(0,0),pt(0,H*.5)])
    if ch=="·":base=pt(0,H/2-w/2)
    if ch=="%":base=unary_union([base,box(-w*.4,H-w*1.6,w*1.1,H).difference(box(w*.1,H-w*1.1,w*.6,H-w*.5)),box(X-w*1.1,0,X+w*.4,w*1.6).difference(box(X-w*.6,w*.5,X-w*.1,w*1.1))])
    if ch in "ZNM27":base=base.intersection(box(-w/2,-99,X+w/2,H+99))      # pas de pointe qui dépasse
    if ch not in ",Q":base=base.intersection(box(-9999,0,9999,H))
    if ch=="Q":base=base.intersection(box(-9999,-w*.35,9999,H))
    return base,X
def glyphe(ch,s):
    w,H=s["w"],s["H"];a=ACC.get(ch)
    if a:
        g,X=forme(a[0],s);x=X/2;y=H+w*.3;h=w*.72;m=a[1]
        if m in "'`":
            q=Polygon([(x-w*.45,y),(x+w*.25,y),(x+w*.95,y+h),(x+w*.05,y+h)]);q=q if m=="'" else affinity.scale(q,-1,1,origin=(x,0))
        elif m=="^":q=Polygon([(x-w*1.05,y),(x-w*.3,y+h),(x+w*.3,y+h),(x+w*1.05,y),(x+w*.35,y),(x,y+h*.45),(x-w*.35,y)])
        elif m==":":q=unary_union([box(x-w*.95,y,x-w*.2,y+h),box(x+w*.2,y,x+w*.95,y+h)])
        else:q=Polygon([(x-w*.15,1),(x+w*.35,1),(x+w*.15,-w*.75),(x-w*.55,-w*.75)])
        g=unary_union([g,q])
    else:g,X=forme(ch,s)
    x0,_,x1,_=g.bounds;ap=s["appr"]*(.5 if ch in "VWXYT7/" else .7 if ch in "TL.,'-" else 1)
    if ch=="J":ap*=.8
    if s["pente"]:                                 # penchée autour de la mi-hauteur : l'espacement reste celui de la lettre droite
        t=math.tan(math.radians(s["pente"]));g=affinity.affine_transform(g,[1,t,0,1,-t*H/2,0])
    return affinity.translate(g,ap-x0,0),round(x1-x0+2*ap)
def police(cle,sortie):
    s=STY[cle];fb=FontBuilder(1000,isTTF=True);noms=[".notdef","space","nbsp"];cm={32:"space",160:"nbsp",0x202f:"nbsp"};gl={};mt={}
    v=TTGlyphPen(None).glyph()
    for n in noms:gl[n]=v;mt[n]=(round(s["L"]*.62),0)
    for ch in list(G)+list(ACC):
        n=f"u{ord(ch):04X}";g,av=glyphe(ch,s);pen=TTGlyphPen(None)
        for P in ([g] if g.geom_type=="Polygon" else [p for p in g.geoms if p.geom_type=="Polygon"]):
            P=P.simplify(.4)
            for r,sens in [(P.exterior,False)]+[(i,True) for i in P.interiors]:
                c=[(round(x),round(y)) for x,y in list(r.coords)[:-1]]
                if r.is_ccw!=sens:c=c[::-1]
                pen.moveTo(c[0]);[pen.lineTo(q) for q in c[1:]];pen.closePath()
        noms.append(n);gl[n]=pen.glyph();mt[n]=(av,0);cm[ord(ch)]=n
        if ch.lower()!=ch and len(ch.lower())==1:cm[ord(ch.lower())]=n
    cm[0x2019]=cm[ord("'")]
    fb.setupGlyphOrder(noms);fb.setupCharacterMap(cm);fb.setupGlyf(gl)
    fb.setupHorizontalMetrics({n:(mt[n][0],fb.font["glyf"][n].xMin if hasattr(fb.font["glyf"][n],"xMin") else 0) for n in noms})
    fb.setupHorizontalHeader(ascent=900,descent=-200);fb.setupNameTable(dict(familyName=s["nom"],styleName="Regular",copyright="Ciprio"));fb.setupOS2(sTypoAscender=900,sTypoDescender=-200,usWinAscent=1000,usWinDescent=250,sCapHeight=s["H"],usWeightClass=800);fb.setupPost()
    # crénage simple des paires ouvertes
    paires={("A","V"):-.12,("V","A"):-.12,("A","T"):-.1,("T","A"):-.1,("L","T"):-.5,("L","V"):-.4,("A","Y"):-.12,("Y","A"):-.12,("P","A"):-.1,("T","O"):-.1,("V","O"):-.15,("O","V"):-.15,("F","A"):-.3}
    if True:
        regles="\n".join(f"pos u{ord(a):04X} u{ord(b):04X} {round(k*s['w']*.6)};" for (a,b),k in paires.items())
        from fontTools.feaLib.builder import addOpenTypeFeaturesFromString as f;f(fb.font,"feature kern {\n"+regles+"\n} kern;")
    fb.font.flavor="woff";fb.save(f"{sortie}/{cle}.woff")
if __name__=="__main__":
    for k in STY:police(k,sys.argv[1]);print(k)
