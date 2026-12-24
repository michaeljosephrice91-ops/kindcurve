"""
Does steadier donation income cost a charity less to raise?

Written and settled on 24 December 2026, before any real accounts were seen.
The first draft was thrown out because it missed effects planted in made-up
data; synth.py shows what this version catches and what it doesn't.

RULES, FIXED IN ADVANCE
  Who counts   England and Wales charities filing 12-month accounts, at least
               £100k of donations every year, whose fundraising is mostly
               donations (80%+ of donations plus trading).
  Steadiness   How much donations (legacies taken out) jump from year to year:
               the spread of yearly growth over five changes.
  Cost         Spending on raising funds (investment fees taken out) per £1 of
               donations over the FOLLOWING three years.
  Test A       Between charities. Are steadier ones cheaper afterwards, for the
               same size, growth, legacies, trading and year?
  Test B       Within a charity. When the same one gets steadier, does it get
               cheaper afterwards? This is the one that hints at cause.
  Verdict      SUPPORTED      A and B both say cheaper, beyond chance.
               PATTERN ONLY   only A does: steady charities are cheaper, but
                              becoming steadier doesn't make one cheaper.
               NOT SUPPORTED  A doesn't.

  Reading size Steadiness is judged from only five changes, so both tests
               understate it: on made-up data A finds about two thirds of the
               true effect and B about an eighth. Use B for yes or no, and A
               for how much. The made-up data had 18 years per charity. The
               real accounts have ten, which leaves B very little to go on.

TRIED ON 200 SETS OF 3,000 MADE-UP CHARITIES
  nothing going on             39 of 40 correctly not supported
  only a type of charity       39 of 40 correctly pattern only
  small effect  (+5% per doubling of unsteadiness)   30 of 40 caught
  medium effect (+9%)          40 of 40 caught
  large effect  (+19%)         40 of 40 caught
"""
import sys, zipfile
import numpy as np, pandas as pd

D="incomefromdonationsandlegacies"; L="incomefromlegacies"; T="incomefromothertradingactivities"
F="expenditureonraisingfunds"; V="expenditureoninvestment"
K=5; H=3; FLOOR=100_000

def load(path):
    if str(path).endswith(".zip"):
        z=zipfile.ZipFile(path); names=[n for n in z.namelist() if n.lower().endswith(".csv") and "flag" not in n.lower()]
        fh=z.open(max(names,key=lambda n:z.getinfo(n).file_size))
    else: fh=path
    want={"uid","fy","fys","fye","source",D,L,T,F,V}
    return pd.read_csv(fh,usecols=lambda c:c in want,dtype={"uid":str,"source":str},low_memory=False)

def panel(df):
    df=df[(df.source=="ccew")&df[D].notna()&df[F].notna()].copy()
    days=(pd.to_datetime(df.fye,errors="coerce")-pd.to_datetime(df.fys,errors="coerce")).dt.days+1
    df=df[days.between(350,380)]
    leg=df[L].fillna(0) if L in df else 0.; tr=df[T].fillna(0) if T in df else 0.; inv=df[V].fillna(0) if V in df else 0.
    df=df.assign(don=df[D]-leg,raise_=(df[F]-inv).clip(lower=0),leg=leg,trade=tr)
    return df.sort_values(["uid","fy"]).drop_duplicates(["uid","fy"],keep="last")[["uid","fy","don","raise_","leg","trade"]]

def rows(p):
    """Every stretch of six years (steadiness) followed by three (cost)."""
    W=K+1+H; p=p.reset_index(drop=True); n=len(p)
    if n<W: return pd.DataFrame()
    u=pd.factorize(p.uid)[0]; fy=p.fy.to_numpy(int); sw=np.lib.stride_tricks.sliding_window_view
    ok=(u[W-1:]==u[:n-W+1])&(fy[W-1:]-fy[:n-W+1]==W-1)
    d,r,l,t=(sw(p[c].to_numpy(float),W)[ok] for c in ("don","raise_","leg","trade")); u0=u[:n-W+1][ok]; y0=fy[:n-W+1][ok]
    a=slice(0,K+1); b=slice(K+1,W)
    keep=(d.min(1)>=FLOOR)&(r[:,b]>0).all(1)&((d+l).sum(1)/np.maximum((d+l+t).sum(1),1)>=.8)
    d,r,l,t,u0,y0=(x[keep] for x in (d,r,l,t,u0,y0)); ld=np.log(d); g=np.diff(ld[:,a],axis=1); e=g-g.mean(1,keepdims=True)
    cost=np.log(r[:,b]).mean(1)-ld[:,b].mean(1); v=g.std(1,ddof=1)
    odd,even=np.abs(np.diff(g,axis=1))[:,[0,2]].mean(1),np.abs(np.diff(g,axis=1))[:,[1,3]].mean(1)
    q=pd.DataFrame(dict(u=u0,y=y0,v=np.log(np.maximum(v,.005)),v1=np.log(np.maximum(odd,.005)),v2=np.log(np.maximum(even,.005)),cost=cost,size=ld[:,a].mean(1),
        grow=g.mean(1),after=ld[:,b].mean(1)-ld[:,a].mean(1),leg=l[:,a].sum(1)/(d+l)[:,a].sum(1),trade=t[:,a].sum(1)/(d+l+t)[:,a].sum(1)))
    return q[(q.cost>np.log(.005))&(q.cost<np.log(2))]

CTRL=["size","grow","after","leg","trade"]
def fit(q,within):
    q=q.copy(); cols=["cost","v"]+CTRL; yrs=pd.get_dummies(q.y,drop_first=True).to_numpy(float); X=q[cols].to_numpy(float)
    M=np.c_[X,yrs]; g=pd.factorize(q.u)[0]; N=g.max()+1; cnt=np.bincount(g)
    if within:
        sums=np.zeros((N,M.shape[1])); np.add.at(sums,g,M); M=M-(sums/cnt[:,None])[g]
        use=cnt[g]>1; M=M[use]; g=pd.factorize(g[use])[0]; N=g.max()+1
    else: M=np.c_[M,np.ones(len(M))]
    y=M[:,0]; Z=M[:,1:]; Z=Z[:,Z.std(0)+np.abs(Z).max(0)*0>0] if within else Z
    inv=np.linalg.pinv(Z.T@Z); b=inv@Z.T@y; e=y-Z@b; s=np.zeros((N,Z.shape[1])); np.add.at(s,g,Z*e[:,None])
    se=np.sqrt(np.maximum(np.diag(inv@(s.T@s)@inv),0)*N/(N-1)); return b[0],se[0],len(y),N

def verdict(q,quiet=False):
    A,B=fit(q,False),fit(q,True); lo=lambda x:x[0]-1.96*x[1]>0
    res="SUPPORTED" if lo(A) and lo(B) else "PATTERN ONLY" if lo(A) else "NOT SUPPORTED"
    if not quiet:
        lv=q.groupby("u").v.mean(); a,z=lv.quantile([.1,.9]); mid=float(np.exp(q.groupby("u").cost.mean().median()))
        print(f"{q.u.nunique():,} charities, {len(q):,} stretches. Typical cost of raising £1: {mid*100:.1f}p")
        print(f"Steadiest tenth: donations move {np.exp(a)*100:.0f}% a year. Unsteadiest tenth: {np.exp(z)*100:.0f}%")
        for n,x in (("A between charities",A),("B within a charity",B)):
            f=lambda k:(np.exp(k*np.log(2))-1)*100
            print(f"  {n:20s} twice as unsteady = {f(x[0]):+.1f}% cost (95%: {f(x[0]-1.96*x[1]):+.1f} to {f(x[0]+1.96*x[1]):+.1f})")
            cs,cu=mid*np.exp(x[0]*(a-z)/2),mid*np.exp(x[0]*(z-a)/2)
            print(f"  {'':20s} steadiest v unsteadiest: {cs*100:.1f}p v {cu*100:.1f}p, so {(1-cs)/(1-cu):.3f}x gets through")
        print("  VERDICT:",res)
    return res,A,B

if __name__=="__main__": verdict(rows(panel(load(sys.argv[1]))))
