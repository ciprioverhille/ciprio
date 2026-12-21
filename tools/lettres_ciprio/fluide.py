"""LETTRES CIPRIO FLUIDES : police dessinée pour le site (aucune police existante copiée), grasse et en courbes continues.
Chaque lettre = un trait épais qui suit des arcs (ellipses un peu tendues) ; tous les coins sont adoucis.
python fluide.py <dossier de sortie>"""
import sys,math
from shapely.geometry import LineString,Polygon,box,Point
from shapely.ops import unary_union
from shapely import affinity
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
STY={ # fin = épaisseur des traits horizontaux par rapport aux verticaux ; w trait, H capitale, xh minuscule, L largeur capitale, l largeur minuscule (axes), n tension des courbes, jeu = coupure
"fluide":dict(nom="Ciprio Fluide",fin=0.78,w=150,H=720,xh=540,L=470,l=370,n=2.25,pente=0, jeu=0, bout=0,sb=62,r=16),
"elan":  dict(nom="Ciprio Elan",fin=0.76,  w=150,H=700,xh=530,L=500,l=400,n=2.35,pente=11,jeu=0, bout=0,sb=54,r=20),
"ample": dict(nom="Ciprio Ample",fin=0.72, w=152,H=660,xh=520,L=620,l=490,n=2.55,pente=0, jeu=0, bout=0,sb=60,r=18),
"ruban": dict(nom="Ciprio Ruban",fin=0.8, w=140,H=710,xh=540,L=500,l=400,n=2.2, pente=0, jeu=38,bout=1,sb=60,r=14),
}
def arc(x0,x1,y0,y1,a0,a1,n):
    cx,cy,rx,ry=(x0+x1)/2,(y0+y1)/2,(x1-x0)/2,(y1-y0)/2;N=max(8,int(abs(a1-a0)/2));o=[]
    for i in range(N+1):
        t=math.radians(a0+(a1-a0)*i/N);c,s=math.cos(t),math.sin(t);k=(abs(c)**n+abs(s)**n)**(-1/n);o.append((cx+rx*k*c,cy+ry*k*s))
    return o
def dessins(s):
    w,H,X,L,l,n=(s[k] for k in ("w","H","xh","L","l","n"));h=w/2;v=h*s["fin"];b=v;t=H-v;m=H*.5;q=X-v;E=60;D=-.27*H;A=H+10
    a=lambda *z:arc(*z,n)
    G={}
    # chaque lettre : (montants, autres traits, points, bords gauche/droit : d droit, r rond, o oblique)
    def g(c,st,tr,bords,pts=(),clip=(0,None)):G[c]=(st,tr,pts,bords,clip)
    bol=lambda x,y0,y1:[(0,y1),(x*.45,y1)]+a(-x*.1,x,y0,y1,90,-90)+[(x*.45,y0),(0,y0)]
    g("A",[],[[(-.02*L-E*.35,-E),(L*.53,t+h*.1),(L*1.08+E*.35,-E)],[(L*.2,H*.235),(L*.86,H*.235)]],"oo",clip=(0,H))
    g("B",[[(0,0),(0,H)]],[bol(L*.86,m+h*.06,t),bol(L*.95,b,m+h*.06)],"dr")
    g("C",[],[a(0,L*1.06,b,t,44,316)],"rr");g("D",[[(0,0),(0,H)]],[bol(L*1.06,b,t)],"dr")
    g("E",[],[[(L*.82+h*.3,t),(0,t),(0,b),(L*.82+h*.3,b)],[(0,m),(L*.8,m)]],"dd");g("F",[],[[(L*.8+h*.3,t),(0,t),(0,0)],[(0,m-h*.1),(L*.76,m-h*.1)]],"dd")
    g("G",[],[a(0,L*1.08,b,t,44,356)+[(L*1.08,m-h*.35),(L*.6,m-h*.35)]],"rd");g("H",[[(0,0),(0,H)],[(L*.96,0),(L*.96,H)]],[[(0,m),(L*.96,m)]],"dd")
    g("I",[[(0,0),(0,H)]],[],"dd");g("J",[],[[(L*.74,H)]+a(0,L*.74,b,b+H*.52,0,-168)],"rd")
    g("K",[[(0,0),(0,H)]],[[(L*.9+E*.8,H+E),(L*.14,m*.86)],[(L*.4,m*1.12),(L*.96+E*.7,-E)]],"do",clip=(0,H))
    g("L",[],[[(0,H),(0,b),(L*.78,b)]],"dd");g("M",[],[[(0,0),(0,t),(L*.62,H*.27),(L*1.24,t),(L*1.24,0)]],"dd");g("N",[],[[(0,0),(0,t),(L*1.0,b),(L*1.0,H)]],"dd")
    g("O",[],[a(0,L*1.12,b,t,0,360)],"rr");g("P",[[(0,0),(0,H)]],[bol(L*.92,H*.40,t)],"dr")
    g("Q",[],[a(0,L*1.12,b,t,0,360),[(L*.66,H*.32),(L*1.16,-h*.35)]],"rr",clip=(-60,None))
    g("R",[[(0,0),(0,H)]],[bol(L*.92,H*.42,t),[(L*.46,H*.42),(L*.94+E*.6,-E)]],"do",clip=(0,H))
    g("S",[],[a(L*.02,L*.88,m,t,42,270)+a(0,L*.92,b,m,90,-138)[1:]],"rr")
    g("T",[[(L*.46,0),(L*.46,t)]],[[(-h*.6,t),(L*.92+h*.6,t)]],"oo");g("U",[],[[(0,H)]+a(0,L*.98,b,b+H*.72,180,360)+[(L*.98,H)]],"dd")
    g("V",[],[[(-.02*L-E*.35,H+E),(L*.52,b-h*.1),(L*1.06+E*.35,H+E)]],"oo",clip=(0,H))
    g("W",[],[[(-E*.25,H+E),(L*.4,b),(L*.8,H*.8),(L*1.2,b),(L*1.6+E*.25,H+E)]],"oo",clip=(0,H))
    g("X",[],[[(-E*.75,H+E),(L*.98+E*.75,-E)],[(L*.98+E*.75,H+E),(-E*.75,-E)]],"oo",clip=(0,H))
    g("Y",[],[[(-E*.65,H+E),(L*.5,H*.4),(L*1.0+E*.65,H+E)],[(L*.5,H*.42),(L*.5,0)]],"oo",clip=(0,H));g("Z",[],[[(0,t),(L*.88,t),(0,b),(L*.9,b)]],"oo")
    # minuscules
    ro=lambda:a(0,l,b,q,0,360);ha=X*.80
    arche=lambda x0,x1:a(x0,x1,q-ha,q,180,0)+[(x1,0)]
    crochet=lambda x:a(0.02*l,x,D+v,D+v+X*.62,0,-150)
    g("a",[[(l,0),(l,X)]],[ro()],"rd");g("b",[[(0,0),(0,A)]],[ro()],"dr");g("c",[],[a(0,l,b,q,46,314)],"rr");g("d",[[(l,0),(l,A)]],[ro()],"rd")
    g("e",[],[[(h*.8,X*.5-h*.1),(l,X*.5-h*.1)]+a(0,l,b,q,4,308)],"rr")
    g("f",[],[[(l*.16,0)]+a(l*.16,l*1.05,A-h-X*.62,A-h,180,82)],"oo");G["f"][1].append([(-h*.9,q),(l*.66,q)])
    g("g",[[(l,X),(l,D+v+X*.3)]],[ro(),crochet(l)],"rd",clip=(-999,None));g("h",[[(0,0),(0,A)]],[arche(0,l*.96)],"dd")
    g("i",[[(0,0),(0,X)]],[],"dd",pts=((0,X+w*.98),));g("j",[],[[(l*.38,X)]+a(-l*.5,l*.38,D+v,D+v+X*.6,0,-100)],"dd",pts=((l*.38,X+w*.98),),clip=(-999,None))
    g("k",[[(0,0),(0,A)]],[[(l*.88+E*.8,X+E),(l*.1,X*.42)],[(l*.36,X*.6),(l*.96+E*.7,-E)]],"do",clip=(0,None));G["k"]=(G["k"][0],G["k"][1],(),"do",("k",X))
    g("l",[[(0,0),(0,A)]],[],"dd");g("m",[[(0,0),(0,X)]],[arche(0,l*.9),arche(l*.9,l*1.8)],"dd");g("n",[[(0,0),(0,X)]],[arche(0,l*.96)],"dd")
    g("o",[],[a(0,l*1.03,b,q,0,360)],"rr");g("p",[[(0,D),(0,X)]],[ro()],"dr",clip=(-999,None));g("q",[[(l,D),(l,X)]],[ro()],"rd",clip=(-999,None))
    g("r",[[(0,0),(0,X)]],[a(0,l*1.08,q-ha,q,180,72)],"do");g("s",[],[a(l*.02,l*.84,X*.5,q,46,270)+a(0,l*.88,b,X*.5,90,-134)[1:]],"rr")
    g("t",[],[[(l*.12,H*.98)]+a(l*.12,l*.98,b,b+X*.7,180,282)],"oo");G["t"][1].append([(-h*.95,q),(l*.7,q)])
    g("u",[[(l*.96,0),(l*.96,X)]],[[(0,X)]+a(0,l*.96,b,b+ha,180,360)],"dd");g("v",[],[[(-E*.45,X+E),(l*.5,b-h*.1),(l+E*.45,X+E)]],"oo",clip=(0,X))
    g("w",[],[[(-E*.32,X+E),(l*.4,b),(l*.8,X*.84),(l*1.2,b),(l*1.6+E*.32,X+E)]],"oo",clip=(0,X));g("x",[],[[(-E*.8,X+E),(l*.96+E*.8,-E)],[(l*.96+E*.8,X+E),(-E*.8,-E)]],"oo",clip=(0,X))
    g("y",[[(l*.96,X),(l*.96,D+v+X*.3)]],[[(0,X)]+a(0,l*.96,b,b+ha,180,360),crochet(l*.96)],"dd",clip=(-999,None));g("z",[],[[(0,q),(l*.86,q),(0,b),(l*.88,b)]],"oo")
    # chiffres
    K=L*.92
    g("0",[],[a(0,K,b,t,0,360)],"rr");g("1",[[(K*.42,0),(K*.42,H)]],[[(-h*.2,H*.72),(K*.42,t)]],"od")
    g("2",[],[a(0,K*.94,H*.36,t,158,-38)+[(0,b),(K*.98,b)]],"oo");g("3",[],[a(0,K*.92,m,t,148,-90),a(0,K,b,m,90,-150)],"rr")
    g("4",[[(K*.74,0),(K*.74,H)]],[[(K*.70,t),(0,H*.3),(K*1.08,H*.3)]],"oo");g("5",[],[[(K*.9,t),(K*.12,t),(K*.07,H*.52)]+a(0,K,b,H*.64,138,-150)[4:]],"rr")
    six=[a(0,K,b,H*.62,0,360),a(0,K*1.9,H*.33-(t-H*.33),t,180,101)]
    g("6",[],six,"rr");g("7",[],[[(0,t),(K*.94,t),(K*.32-E*.3,-E)]],"oo",clip=(0,H));g("8",[],[a(K*.06,K*.94,m,t,0,360),a(0,K,b,m,0,360)],"rr")
    g("9",[],[[(K-x,H-y) for x,y in p] for p in six],"rr")
    g("?",[],[a(0,K*.9,H*.42,t,160,-62)+[(K*.46,H*.36),(K*.46,H*.27)]],"rr",pts=((K*.46,h),));g("!",[[(0,H*.3),(0,H)]],[],"dd",pts=((0,h),))
    g("-",[],[[(0,X*.5),(l*.55,X*.5)]],"oo");g("–",[],[[(0,X*.5),(l*1.1,X*.5)]],"oo");g(".",[],[],"dd",pts=((0,h),));g(":",[],[],"dd",pts=((0,h),(0,X*.78)));g("·",[],[],"dd",pts=((0,H*.4),))
    g(",",[],[[(h*.25,h),(-h*.35,-h*1.1)]],"dd",pts=((0,h),),clip=(-999,None));g("'",[[(0,H*.68),(0,H)]],[],"dd");g("/",[],[[(0,-E),(L*.62,H+E)]],"oo",clip=(-30,H+30))
    g("(",[],[a(0,L*.9,-40,H+40,128,232)],"dd",clip=(-999,None));g(")",[],[[(L*.4-x,y) for x,y in a(0,L*.9,-40,H+40,128,232)]],"dd",clip=(-999,None));g("+",[],[[(0,H*.42),(K*.8,H*.42)],[(K*.4,H*.16),(K*.4,H*.68)]],"oo")
    g("ı",[[(0,0),(0,X)]],[],"dd")
    return G
ACC={k:v for k,v in zip("ÉÈÊËÀÂÔÛÙÎÏÇéèêëàâôûùîïç",["E'","E`","E^","E:","A`","A^","O^","U^","U`","I^","I:","C,","e'","e`","e^","e:","a`","a^","o^","u^","u`","ı^","ı:","c,"])}
def lisse(g,r):   # adoucit tous les coins, dehors comme dedans
    return g.buffer(-r,quad_segs=24).buffer(2*r,quad_segs=24).buffer(-r,quad_segs=24)
def glyphe(ch,s,G):
    w,H,X=s["w"],s["H"],s["xh"];ac=ACC.get(ch);c0=ac[0] if ac else ch;st,tr,pts,bo,cl=G[c0]
    cap="round" if s["bout"] else "flat"
    def tr_(p,mont=False):
        p=list(p);c=s["fin"]
        if s["bout"]:            # bouts ronds : raccourcir les traits verticaux pour garder la hauteur
            for i,j in ((0,1),(-1,-2)):
                (xa,ya),(xb,yb)=p[i],p[j]
                if abs(xa-xb)<2 and abs(ya-yb)>w*1.05 and ya in (0,H,X,H+10,-.27*H):p[i]=(xa,ya+math.copysign(w/2*c,yb-ya))
        # plume plus fine à l'horizontale : on trace dans un espace étiré en hauteur, puis on revient
        q=affinity.scale(LineString(p),1,1/c,origin=(0,0)).buffer(w/2,cap_style=cap,join_style="round",quad_segs=32)
        return affinity.scale(q,1,c,origin=(0,0))
    M=[tr_(p,True) for p in st];R=[tr_(p) for p in tr]
    if s["jeu"] and M and R and c0 in "abdgpqhnmruBDPR":
        z=unary_union(M).buffer(s["jeu"],quad_segs=24);R=[r.difference(z) for r in R];R=[max(r.geoms,key=lambda q:q.area) if r.geom_type=="MultiPolygon" else r for r in R]
    g=unary_union(M+R)
    if cl[0]=="k":g=g.intersection(unary_union([box(-9e3,0,9e3,cl[1]),M[0]]))
    elif cl[0]!=-999:g=g.intersection(box(-9e3,cl[0] if cl[0] else 0,9e3,cl[1] or 9e3))
    g=lisse(g,s["r"])
    x0,_,x1,_=g.bounds
    if pts:g=unary_union([g]+[Point(p).buffer(w*.56,quad_segs=32) for p in pts])
    if ac:
        k=w*.34;x=(x0+x1)/2 if c0 not in "a" else (x0+x1)/2-w*.1;y=(H if ac[0].isupper() else X)+w*.36+k;m=ac[1];L=lambda p:LineString(p).buffer(k,cap_style="round",join_style="round",quad_segs=24)
        if m=="'":q=L([(x-w*.12,y),(x+w*.42,y+w*.42)])
        elif m=="`":q=L([(x+w*.12,y),(x-w*.42,y+w*.42)])
        elif m=="^":q=L([(x-w*.55,y),(x,y+w*.42),(x+w*.55,y)])
        elif m==":":q=unary_union([Point(x-w*.6,y+w*.1).buffer(w*.4,quad_segs=24),Point(x+w*.6,y+w*.1).buffer(w*.4,quad_segs=24)])
        else:q=L([(x+w*.15,-w*.05),(x+w*.02,-w*.55),(x-w*.35,-w*.62)])
        g=unary_union([g,q])
    x0,_,x1,_=g.bounds if c0 not in "ıI" or not ac else g.bounds
    if c0=="j":x0=s["l"]*.38-w*.62
    f={"d":1,"r":.62,"o":.22};sb=s["sb"];gau,dro=f[bo[0]]*sb,f[bo[1]]*sb
    if s["pente"]:
        t_=math.tan(math.radians(s["pente"]));g=affinity.affine_transform(g,[1,t_,0,1,-t_*(X if ch.islower() else H)/2,0])
    return affinity.translate(g,gau-x0,0),round(x1-x0+gau+dro)
def police(cle,sortie):
    s=STY[cle];G=dessins(s);U=2;fb=FontBuilder(1000*U,isTTF=True);noms=[".notdef","space","nbsp"];cm={32:"space",160:"nbsp",0x202f:"nbsp"};v=TTGlyphPen(None).glyph();gl={n:v for n in noms};mt={n:(round(s["l"]*.62)*U,0) for n in noms}
    for ch in list(G)+list(ACC):
        n=f"u{ord(ch):04X}";g,av=glyphe(ch,s,G);pen=TTGlyphPen(None)
        for P in ([g] if g.geom_type=="Polygon" else list(g.geoms)):
            P=P.simplify(.18)
            for r,sens in [(P.exterior,False)]+[(i,True) for i in P.interiors]:
                c=[(round(x*U),round(y*U)) for x,y in list(r.coords)[:-1]]
                if r.is_ccw!=sens:c=c[::-1]
                pen.moveTo(c[0]);[pen.lineTo(q) for q in c[1:]];pen.closePath()
        noms.append(n);gl[n]=pen.glyph();mt[n]=(av*U,0);cm[ord(ch)]=n
    cm[0x2019]=cm[ord("'")]
    fb.setupGlyphOrder(noms);fb.setupCharacterMap(cm);fb.setupGlyf(gl);T=fb.font["glyf"]
    fb.setupHorizontalMetrics({n:(mt[n][0],getattr(T[n],"xMin",0) or 0) for n in noms})
    fb.setupHorizontalHeader(ascent=900*U,descent=-230*U);fb.setupNameTable(dict(familyName=s["nom"],styleName="Regular",copyright="Ciprio"));fb.setupOS2(sTypoAscender=900*U,sTypoDescender=-230*U,usWinAscent=1050*U,usWinDescent=300*U,sCapHeight=s["H"]*U,sxHeight=s["xh"]*U,usWeightClass=800);fb.setupPost()
    w=s["w"]*U;P={}
    for a,b,k in (("VWY","aeoqcdgsuéèêàâôçnrmp",-.38),("T","aeoqcdgsuéèêàâôçnrmpvwy",-.55),("AÀÂ","VWYTvwy",-.4),("VWYT","AÀÂ",-.42),("L","VWYT",-.5),("P","AÀa.,",-.3),("F","Aa.,",-.25),("rvwy",".,aeoéèê",-.16),("KR","oeéèêcvwyu",-.12),("O","VWYTAX",-.12),("k","oeéèêcdqg",-.16)):
        for x in a:
            for y in b:P[(x,y)]=round(k*w)
    from fontTools.feaLib.builder import addOpenTypeFeaturesFromString as fe
    fe(fb.font,"feature kern {\n"+"\n".join(f"pos u{ord(x):04X} u{ord(y):04X} {k};" for (x,y),k in P.items())+"\n} kern;")
    fb.font.flavor="woff";fb.save(f"{sortie}/{cle}.woff")
if __name__=="__main__":
    for k in STY:police(k,sys.argv[1]);print(k)
