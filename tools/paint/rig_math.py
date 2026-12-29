"""离线画笔的数值运算。只用原有的数组和图像模块。"""
import numpy as np
from PIL import Image

def njit(**kw): return lambda f:f

def zoom(a, scale, order=1):
    h,w=np.rint(np.array(a.shape)*scale).astype(int)
    if order==3:
        return np.asarray(Image.fromarray(a.astype('f')).resize((w,h),Image.Resampling.BICUBIC))
    for n in (w,h):
        x=np.linspace(0,a.shape[1]-1,n)
        i=x.astype(int)
        a=(a[:,i]+(a[:,np.minimum(i+1,a.shape[1]-1)]-a[:,i])*(x-i)).T
    return a.astype('f')

def gaussian_filter(a,sigma,order=(0,0)):
    if sigma<=0:return a
    r=int(4*sigma+.5)
    x=np.arange(-r,r+1)
    k=np.exp(-.5*(x/sigma)**2)
    k/=k.sum()
    for d in order:
        b=np.pad(a,((r,r),(0,0)),mode='symmetric')
        a=sum(float(v)*b[i:i+len(a)] for i,v in enumerate(k*x/sigma**2 if d else k)).T
    return a

def shift(a,delta,order=1):
    for d in delta:
        x=np.arange(len(a))-d
        i=np.clip(x,0,len(a)-1).astype(int)
        a=((a[i]+(a[np.minimum(i+1,len(a)-1)]-a[i])*(x-i)[:,None])*((x>=0)&(x<=len(a)-1))[:,None]).T
    return a

def distance_transform_edt(m):
    y,x=np.where(m)
    b=np.zeros(m.shape)
    if len(y):
        a=np.where(m,1e6,0.)
        for _ in range(2):
            v=np.arange(a.shape[1])
            a=np.stack([(row+(v[:,None]-v)**2).min(1) for row in a]).T
        b=np.sqrt(a)
    return b

class coo_matrix:
    def __init__(self,data,shape):self.data=data
    def tocsc(self):return self.data

def spsolve(matrix,b):
    # 用共轭梯度求和原画笔一样的离散泊松方程
    v,(i,j)=matrix
    x=np.zeros_like(b)
    r=b.copy()
    p=r.copy()
    s=(r*r).sum()
    for _ in range(400):
        if s<1e-10:break
        q=np.bincount(i,v*p[j],minlength=len(b))
        k=s/(p*q).sum()
        x+=k*p
        r-=k*q
        t=(r*r).sum()
        p=r+t/s*p
        s=t
    return x

class cKDTree:
    def __init__(self,q):self.q=q
    def query(self,p):
        return None,np.concatenate([((b[:,None]-self.q)**2).sum(2).argmin(1) for b in np.array_split(p,len(p)//256+1)]) if len(p) else np.array([],int)
