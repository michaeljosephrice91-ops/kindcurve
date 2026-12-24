# Made-up charities with a known answer.
import numpy as np, pandas as pd
from steady_test import rows, verdict
def make(effect,trait_effect=0,n=3000,years=18,seed=0):
    r=np.random.default_rng(seed); tr=r.normal(np.log(.18),.55,n); size=r.normal(13.6,1.2,n); base=np.log(.18)+r.normal(0,.6,n)+trait_effect*(tr-np.log(.18))
    B=8; u=np.zeros((n,years+B)); u[:,0]=r.normal(0,.35,n)
    for t in range(1,years+B): u[:,t]=.9*u[:,t-1]+r.normal(0,.35*np.sqrt(1-.81),n)           # steadiness drifts slowly
    ls=tr[:,None]+u; sig=np.exp(ls); eps=r.normal(0,1,sig.shape)*sig
    ld=size[:,None]+.02*np.arange(years+B)+np.cumsum(eps*.5,1)+eps*.6
    past=np.stack([ls[:,t-6:t].mean(1) for t in range(B,years+B)],1)                           # charities adapt to recent experience
    plan=ld[:,B-1:-1]; lf=base[:,None]+effect*(past-np.log(.18))+r.normal(0,.2,(n,years))+plan  # budgets follow last year's income
    return pd.DataFrame(dict(uid=np.repeat(np.arange(n).astype(str),years),fy=np.tile(np.arange(2005,2005+years),n),don=np.exp(ld[:,B:]).ravel(),raise_=np.exp(lf).ravel(),leg=0.,trade=0.)).sort_values(["uid","fy"])
R=40
for label,eff,tre in (("nothing going on",0,0),("only a type of charity",0,.15),("small real effect (+5%)",.07,0),("real effect (+9%)",.12,0),("large real effect (+19%)",.25,0)):
    c={}; b=[]
    for s in range(R):
        v,A,B=verdict(rows(make(eff,tre,seed=s)),quiet=True); c[v]=c.get(v,0)+1; b.append((A[0],B[0]))
    m=np.mean(b,0); print(f"{label:26s} true {eff:.2f}  A finds {m[0]:+.3f}  B finds {m[1]:+.3f}  {c}")
