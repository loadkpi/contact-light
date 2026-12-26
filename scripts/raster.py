"""Small single-band windows via the installed GDAL C API."""
import ctypes as c
from ctypes.util import find_library
import numpy as np

lib = c.CDLL(find_library("gdal"))
P, I, S, D = c.c_void_p, c.c_int, c.c_char_p, c.c_double


def bind(name, result, *args):
    fn = getattr(lib, "GDAL" + name)
    fn.restype, fn.argtypes = result, args
    return fn


bind("AllRegister", None)()
version = bind("VersionInfo", S, S)(b"RELEASE_NAME").decode()


class Raster:
    def __init__(self, path):
        self.ds = bind("Open", P, S, I)(str(path).encode(), 0)
        if not self.ds:
            raise ValueError(path)
        self.band = bind("GetRasterBand", P, P, I)(self.ds, 1)
        self.shape = tuple(bind("GetRaster"+axis+"Size", I, P)(self.ds) for axis in "XY")
        self.proj = bind("GetProjectionRef", S, P)(self.ds).decode()
        t = (D * 6)()
        if bind("GetGeoTransform", I, P, P)(self.ds, t):
            raise ValueError("Missing georeference")
        self.t = tuple(t)
        valid = I()
        n = bind("GetRasterNoDataValue", D, P, P)(self.band, c.byref(valid))
        self.nodata = n if valid.value else None

    def read(self, x, y, w, h):
        a = np.empty((h, w), np.float32)
        io = bind("RasterIO", I, P, I,I,I,I,I,P,I,I,I,I,I)
        if io(self.band, 0, x,y,w,h, a.ctypes.data,w,h,6,0,0):
            raise ValueError("Invalid raster window")
        return a
