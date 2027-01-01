"""Build the static site in local east, south metres relative to the LM."""
import os
os.environ['GDAL_PAM_ENABLED'] = 'NO'
from pathlib import Path
import gzip
import json
from PIL import Image
from scipy import ndimage as nd
import scipy
from raster import Raster, np

out = Path('public/assets')
R = 1737400
lat, lon = .67416, 23.47314
degree = R*np.pi/180
east = degree*np.cos(np.radians(lat))


class Product:
    def __init__(self, pattern, meridian, parallel, step):
        self.src = r = Raster(next(Path('data/raw').glob(pattern)))
        u, dx, a, v, b, dy = r.t
        assert '1737400' in r.proj and a == b == 0
        assert np.allclose([dx,dy], [step,-step])
        self.null = r.nodata
        if pattern.endswith('JP2'):
            assert (u,v) == (0,45)
            self.null = -32768
            sx = sy = 1
        else:
            assert f'"central_meridian",{meridian}]' in r.proj
            assert f'"standard_parallel_1",{parallel}]' in r.proj
            sx, sy = degree*np.cos(np.radians(parallel)), degree
        self.origin = np.array([((lon-meridian)*sx-u)/dx, (lat*sy-v)/dy])
        self.pitch = np.array([dx*east/sx,-dy*degree/sy])

    def sample(self, x, z):
        # Use cell centres. Never interpolate invalid values.
        u,v = (self.origin[i]-.5 + axis/self.pitch[i] for i,axis in enumerate((x,z)))
        i,j = int(np.floor(u.min())), int(np.floor(v.min()))
        a = self.src.read(i,j,int(u.max())-i+2,int(v.max())-j+2)
        assert np.isfinite(a).all() and not (a == self.null).any(), (i,j,a.shape)
        return nd.map_coordinates(a,np.broadcast_arrays(v-j,u-i),order=1)

    def footprint(self):
        for dz in [-768,0,768]:
            a = self.src.read(0,int(self.origin[1]+dz/self.pitch[1]),self.src.shape[0],1)[0]
            print(dz, ((np.flatnonzero(a!=self.null)[[0,-1]]+.5-self.origin[0])*self.pitch[0]).round(1))


dtm = Product('*DTM*TIF',180,1,2)
hib = Product('*HIB*TIF',23.5,.6,.4)
hia = Product('*HIA*TIF',23.4,1,1.3)
lola = Product('*JP2',0,0,1/512)


def registration():
    # Match the east-west slope signature, allowing opposite illumination.
    for cx,cz in [(60,0),(540,100),(430,-170),(-320,-100),(800,220)]:
        z,x = np.mgrid[-128:128,-128:128]
        x,z = x+cx,z+cz
        grade = np.gradient(dtm.sample(x,z),axis=1)
        for r,sign in [(hib,-1),(hia,1)]:
            p = r.sample(x,z)*sign
            p = nd.gaussian_filter(p,2)-nd.gaussian_filter(p,12)
            g = grade-nd.gaussian_filter(grade,12)
            corr = np.fft.ifft2(np.fft.fft2(p)*np.fft.fft2(g).conj()).real
            corr /= np.linalg.norm(g)*np.linalg.norm(p)
            delta = (np.array(np.unravel_index(corr.argmax(),corr.shape))+128)%256-128
            print(cx,cz, sign,delta[::-1],round(corr.max(),3))
            expected = (0,0) if r is hib else (23,-2)
            assert corr.max() > .35 and np.linalg.norm(delta-expected) <= 2

# Grid coordinates in nominal metres, anchored on a real DTM sample.
origin = (np.floor(dtm.origin)+.5-dtm.origin)*dtm.pitch
scale = dtm.pitch/2
sun = [10.7,88.8]
levels = [
    (-1024,-768,1024,768,2),
    (-3072,-2048,3072,2048,8),
    (-16384,-16384,16384,16384,64),
    (-61440,-40960,16384,19456,256)
]


def smooth(t):
    t = np.clip(t,0,1)
    return t*t*(3-2*t)


def heights():
    # Keep one small LOLA window in memory for all four levels.
    lo = lola.src.read(10960,21980,1360,1060)
    assert not (lo == lola.null).any()
    lo *= .5
    def regional(x,z):
        u,v = lola.origin-[10960.5,21980.5]
        return nd.map_coordinates(lo,np.broadcast_arrays(v+z/lola.pitch[1],u+x/lola.pitch[0]),
                                  order=1,cval=np.nan)

    data, masks = [], []
    for k,(left,top,right,bottom,step) in enumerate(levels):
        x = origin[0]+np.arange(left,right+1,step)[None,:]*scale[0]
        z = origin[1]+np.arange(top,bottom+1,step)[:,None]
        h = regional(x,z)
        assert np.isfinite(h).all()
        if k < 2:
            valid = (x[0]>=-2880)&(x[0]<=1080)
            xx = x[:,valid]
            d = dtm.sample(xx,z)
            # Fit the surrounding soil only, discarding the local stage spike.
            distance = np.hypot(xx-2,z-1)
            plane = np.stack(np.broadcast_arrays(xx,z,np.ones_like(d)),axis=-1)
            if k == 0:
                band = (distance>=6)&(distance<=10)
                ground = np.linalg.lstsq(plane[band],d[band],rcond=None)[0]
            weight = smooth((6-distance)/2)
            corrected = d+weight*(plane@ground-d)
            if k == 0:
                print('stage plane, max cut',ground,(d-corrected).max())
                # Static review candidates only. Separate from collision rules.
                slope = np.degrees(np.arctan(np.hypot(*np.gradient(corrected,step))))
                field = ((xx-410)/62)**2+((z-100)/85)**2 <= 1
                peaks = (slope==nd.maximum_filter(slope,11)) & field & (slope>5)
                points = [[round(float(xx[0,i]),2),round(float(z[j,0]),2),round(slope[j,i],2)]
                          for j,i in zip(*np.where(peaks))]
                assert points
                Path('docs/candidates.json').write_text(json.dumps(points,indent=1)+'\n')
                print('slope candidates',len(points))
            # The coarse grid samples the same DTM at shared positions.
            # Transition entirely inside measured support.
            blend = smooth(np.minimum((1080-xx)/160,(xx+2880)/320))*smooth((2048-abs(z))/512)
            diff = corrected-h[:,valid]
            if k==1:
                # Check that the JP2 matches the local relief despite the
                # conflicting longitude bounds in the detached label.
                broad = nd.gaussian_filter(d,8)
                corr = np.corrcoef(broad.ravel(),h[:,valid].ravel())[0,1]
                print('broad relief correlation',corr)
                assert corr>.8
                for region in [blend>0,(blend>0)&(blend<1)]:
                    a = diff[region]
                    print('DTM minus LOLA median, RMS, p95 abs, max abs',
                          np.median(a),np.mean(a*a)**.5,np.percentile(abs(a),95),abs(a).max())
                assert abs(np.median(diff[blend>0])) < 10
            h[:,valid] += blend*diff
        print(step,'radial heights',h.min(),h.max())
        units = 100 if step<64 else 10
        cm = np.rint((h.astype(float)+2000)*units)
        assert abs(cm).max()<32768
        # Horizontal differences compress well on static hosts.
        data.append(np.diff(cm,axis=1,prepend=0).astype('<i2'))
        assert np.array_equal(data[-1].cumsum(axis=1),cm)
        masks.append(visibility(cm/units,x,z,step))
    for name, arrays in [('height',data),('light',masks)]:
        packed = gzip.compress(b''.join(a.tobytes() for a in arrays),mtime=0)
        (out/(name+'.pack')).write_bytes(packed)


def visibility(h,x,z,step):
    if step>=64:
        return np.full(h.shape,255,'uint8')
    # Shear rows onto solar rays, scan highest projected blocker east to west.
    el,az = np.radians(sun)
    row,col = np.indices(h.shape,dtype=float)
    shift = col*scale[0]/np.tan(az)
    altitude = h-(x*x+z*z)/(2*R)
    ray = nd.map_coordinates(altitude,[row-shift,col],order=1,mode='nearest')
    ray -= x*np.tan(el)/np.sin(az)
    # Local incidence handles the immediate slope. Compare against the
    # horizon beyond it so even sunlit samples retain signed clearance.
    horizon = np.maximum.accumulate(ray[:,::-1],axis=1)[:,::-1]
    clearance = np.full_like(ray,-step)
    clearance[:,:-2] = horizon[:,2:]-ray[:,:-2]
    blocked = nd.map_coordinates(clearance,[row+shift,col],order=1,mode='nearest')
    # Filter in metres before mapping to bytes to keep sub-cell edges.
    blocked = nd.gaussian_filter(blocked,2.4/step)
    lit = smooth((1.1-blocked)/1.45)
    # Antialias diagonal crossings before triangle interpolation.
    return np.rint(255*nd.gaussian_filter(lit,1.6/step)).astype('uint8')


def photos():
    # Byte-for-byte original DN, including LM, trails and shadows.
    raw = hib.src.read(1254,32833,2560,1280)
    assert raw.min()>0
    Image.fromarray(raw.astype('uint8')).save(out/'result.png')
    assert np.array_equal(np.asarray(Image.open(out/'result.png')),raw)
    # Bright contiguous stage core is an image proxy, not a survey control.
    stage = raw[627:655,626:658]
    labels,n = nd.label(stage>=253)
    core = np.argmax(np.bincount(labels.ravel())[1:])+1
    centre = np.array(nd.center_of_mass(stage,labels,core))[::-1]
    residual = (centre+[1880.5,33460.5]-hib.origin)*hib.pitch
    print('HIB stage east, south',residual)
    assert np.linalg.norm(residual)<3
    x = -512+(np.arange(4096)[None,:]+.5)*.4
    z = (np.arange(2048)[:,None]+.5-1024)*.4
    a = np.empty((2048,4096),'f')
    for j in range(0,len(z),128):
        a[j:j+128] = hib.sample(x,z[j:j+128])
    tone = finish_photo(a,x,z,hib)
    path = out/'detail.webp'
    Image.fromarray(tone.astype('uint8')).save(path,quality=80,method=5)
    # West's clipped sunlit wall should retain little baked contrast.
    with Image.open(path) as flight:
        wall = flight.crop((2470,1210,2530,1350)).convert('L')
        assert np.asarray(wall).std()<3
    regional_photo().save(out/'region.webp',quality=68,method=5)


def finish_photo(a,x,z,r):
    # Feathered local transplant over equipment, tracks, and their shadows.
    ix,iz = abs(x)<100,abs(z)<100
    xx,zz = x[:,ix[0]], z[iz[:,0]]
    mask = np.maximum.reduce([
        11-np.hypot(xx-1,zz),
        6-np.hypot(xx-np.clip(xx,0,62),zz-9),
        7-np.hypot(xx-1,zz-np.clip(zz,6,36)),
        6-np.hypot(xx-np.clip(xx,-20,1),zz+5)])
    patch = np.ix_(iz[:,0],ix[0])

    # Suppress broad baked light. HIA's bright crater walls face away from our Sun.
    low = nd.gaussian_filter(a,7)
    sign = 1 if r is hib else -1
    # Both the site and its donor fall within the uniform central rows.
    pitch = z[len(z)//2,0]-z[len(z)//2-1,0]
    donor = np.ix_(np.flatnonzero(iz[:,0])-round(144/pitch),ix[0])
    tone = 138+sign*40*np.tanh((a-low)/50)+7*np.tanh((low-140)/54)
    if r is hib:
        # Near clipping, isolated dark marks are baked shadows against
        # featureless white terrain. Use grain for detail in these areas.
        clipped = nd.gaussian_filter((a>=250).astype('f'),14)
        tone = 138+(tone-138)*(1-.94*smooth((clipped-.2)/.4))
    # Match local contrast before feathering. No filter across a patch edge.
    wgt = smooth((mask+7)/7)
    tone[patch] = 138+((tone[patch]-138)*(1-wgt)+(tone[donor]-138)*wgt)/np.hypot(wgt,1-wgt)
    return tone


# Concentrate the existing regional texture on AUTO. The shader reverses
# this mapping. Beyond the straight section, pitch increases continuously.
def coordinates(count, centre, inner, bend, reach):
    reach = np.asarray(reach)
    lo, hi = inner + (reach-inner)*bend/(reach-inner+bend)
    t = (np.arange(count)+.5)*(lo+hi)/count-lo
    extra = np.maximum(abs(t)-inner,0)
    offset = t+np.sign(t)*extra**2/(bend-extra)
    # Check every pixel centre through the shader's single-precision map.
    d = offset.astype('f')
    tail = np.maximum(abs(d)-inner,0)
    uv = (d-np.sign(d)*tail**2/(tail+bend)+lo)/(lo+hi)
    assert np.max(abs(uv*count-(np.arange(count)+.5))) < .001
    assert np.all(np.diff(offset)>0) and -reach[0]<offset[0]<offset[-1]<reach[1]
    return centre+offset


def kernel(product, axis, metres):
    # Widen the Lanczos footprint with local output pitch before decimation.
    # Each row of the sparse matrix maps source centres to one output centre.
    from scipy.sparse import csr_matrix
    u = product.origin[axis]-.5 + metres/product.pitch[axis]
    width = np.maximum(1,np.gradient(u))
    left = np.floor(u-2*width).astype(int)
    right = np.ceil(u+2*width).astype(int)
    i = np.repeat(np.arange(len(u)),right-left)
    j = np.concatenate([np.arange(a,b) for a,b in zip(left,right)])
    d = (j-u[i])/width[i]
    weights = np.where(abs(d)<2,np.sinc(d)*np.sinc(.5*d),0)
    weights /= np.bincount(i,weights)[i]
    assert j.min()>=0 and j.max()<product.src.shape[axis]
    return int(j.min()), csr_matrix((weights.astype('f'),(i,j-j.min())))


def resample(product,x,z):
    col,horizontal = kernel(product,0,x)
    row,vertical = kernel(product,1,z)
    a = np.empty((len(z),len(x)),'f')
    for j in range(0,len(z),32):
        rows = vertical[j:j+32]
        lo,hi = rows.indices.min(),rows.indices.max()+1
        raw = product.src.read(col,row+int(lo),horizontal.shape[1],int(hi-lo))
        assert np.isfinite(raw).all() and not (raw==product.null).any(), (col,row+lo,raw.shape)
        a[j:j+32] = (horizontal @ (rows[:,lo:hi] @ raw).T).T
    return a


def regional_photo():
    # Extend the HIA layer on the western approach and both flanks. The
    # eastern edge is closer because the mosaic ends near +7.4 km.
    x = coordinates(4096,1440,880,1550,(12000,5200))
    z = coordinates(2560,112,608,1280,(11200,11200))
    wide = finish_photo(resample(hia,x-2,z+23),x[None,:],z[:,None],hia)
    # Retain HIB in the landing corridor. Hand off to HIA before the
    # filter reaches the edges of the high-resolution strip.
    keep = (x>=-576)&(x<=1856)
    rows = abs(z)<=2688
    u,v = x[keep],z[rows]
    mid = finish_photo(resample(hib,u,v),u[None,:],v[:,None],hib)
    weight = smooth(np.minimum(u+576,1856-u)/192)*smooth((2688-abs(v[:,None]))/800)
    assert np.all(weight[np.ix_(abs(v)<=1888,(u>=-384)&(u<=1664))]==1)
    for axis in (0,1):
        assert np.max(abs(np.diff(weight,axis=axis))) < .03
    patch = np.ix_(rows,keep)
    wide[patch] += weight*(mid-wide[patch])
    # Compensate for lost contrast after downsampling the distant HIA.
    # Feather to neutral in the image so the GPU still reads one map.
    dx,dz = (x-1440).astype('f'),(z[:,None]-112).astype('f')
    distance = np.hypot(dx,dz)
    fade = smooth((1-(dx/np.where(dx>0,5200,12000))**2-(dz/11200)**2)/.48)
    wide = 138+(wide-138)*(1+.65*smooth((distance-1400)/1800))*fade
    return Image.fromarray(wide.astype('uint8'))


if __name__ == '__main__':
    print('SciPy',scipy.__version__)
    for product in (dtm,hib,hia):
        product.footprint()
    registration()
    heights()
    photos()
    site = dict(lat=lat,lon=lon,radius=R,origin=origin.tolist(),scale=scale.tolist(),
                levels=levels,sun=sun,base=-2000)
    (out/'site.json').write_text(json.dumps(site,indent=2)+'\n')
