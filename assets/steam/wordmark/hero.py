# Library Hero（遊戲庫的大圖）：使用者的海景拉遠一點，左右順著岸邊與霧往外延伸、底邊補一小截。
# Steam 只露出圖的 15%–74% 那一截（下面被 PLAY 那一排蓋住、寬視窗左右自己補糊），
# 所以船放在橫 46%、船底在 72% 以內，左下角留給標誌。海、船、石拱是原圖，只有延伸的邊是鏡像加糊。
# 用法：python3 assets/steam/wordmark/hero.py   → ../library/library_hero_3840x1240.png
import os
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
src = Image.open(os.path.join(HERE, '..', 'source', 'sea-highview_1671x941.png')).convert('RGB')
S=np.array(src).astype(float); SH,SW=S.shape[:2]
def far(w,boat=.46,hull=.72):
    h=round(w*1240/3840); x0=round(boat*w-652); y0=round(817-hull*h)
    L,R=max(0,x0),max(0,w-x0-SW); B=max(0,y0+h-SH)
    a=np.pad(S[y0:],((0,0),(L,R),(0,0)),mode='reflect')
    a=np.concatenate([a,a[::-1][1:B+1]],0)[:h] if B else a[:h]
    im=Image.fromarray(a.round().clip(0,255).astype('uint8'))
    # 延伸的地方：越往外越糊、越融進霧裡（Steam 在寬視窗本來就把兩邊接成糊的）
    X=np.arange(w); t=np.zeros(w)
    if L: t=np.maximum(t,np.clip((L+90-X)/(L+90),0,1))
    if R: t=np.maximum(t,np.clip((X-(w-R-50))/(R+50),0,1))
    t=t*t*(3-2*t)
    out=np.array(im).astype(float)
    for rad,lo,hi in ((6,.05,.3),(18,.25,.6),(45,.5,.95)):
        b=np.array(im.filter(ImageFilter.GaussianBlur(rad))).astype(float); k=np.clip((t-lo)/(hi-lo),0,1)[None,:,None]; out=out*(1-k)+b*k
    fog=np.array([176,160,148.]); k=(t*.35)[None,:,None]; out=out*(1-k)+fog*k
    if B:
        q=np.clip((np.arange(h)-(h-B-14))/(B+14),0,1); q=q*q*(3-2*q)
        b=np.array(Image.fromarray(out.round().clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(7))).astype(float); k=np.clip(q*3,0,1)[:,None,None]; out=out*(1-k)+b*k
        k=(q*.5)[:,None,None]; out=out*(1-k)+np.array([44,44,48.])*k
    print(w,h,'x0',x0,'y0',y0,'延左',L,'延右',R,'延下',B)
    return Image.fromarray(out.round().clip(0,255).astype('uint8')).resize((3840,1240),Image.LANCZOS)


if __name__ == '__main__':
    far(2060).save(os.path.join(HERE, '..', 'library', 'library_hero_3840x1240.png'))
