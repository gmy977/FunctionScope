"""Sample trusted scalar callables into a portable, offline explorer."""
import csv
import inspect
import json
import math
from pathlib import Path


def sample(function, x, y, size=81, fixed=None):
    """x and y are (parameter name, minimum, maximum). Rows follow increasing y."""
    if not isinstance(size, int) or not 3 <= size <= 201:
        raise ValueError('size must be an integer between 3 and 201')
    fixed = dict(fixed or {})
    if x[0] == y[0] or {x[0], y[0]} & fixed.keys():
        raise ValueError('Axes and fixed parameters must be distinct')
    inspect.signature(function).bind(**{x[0]: 0, y[0]: 0, **fixed})

    def axis(name, low, high):
        low, high = float(low), float(high)
        if not low < high or not math.isfinite(high-low):
            raise ValueError('Expected a finite, increasing range')
        values = [low+(high-low)*(i/(size-1)) for i in range(size-1)] + [high]
        if len(set(values)) != size:
            raise ValueError('Range too narrow for floating point grid')
        return values

    xs, ys = axis(*x), axis(*y)
    values = []
    for b in ys:
        for a in xs:
            try:
                value = float(function(**{x[0]: a, y[0]: b, **fixed}))
            except (ArithmeticError, ValueError):
                value = math.nan
            values.append(value if math.isfinite(value) else None)
    finite = [v for v in values if v is not None]
    if not finite or not math.isfinite(max(finite)-min(finite)):
        raise ValueError('No plottable finite range')
    return dict(name=getattr(function, '__name__', 'function'), x=x[0], y=y[0],
                xs=xs, ys=ys, z=values, fixed=fixed)


def explore(function, x, y, *, size=81, fixed=None, output='scope.html', csv_path=None):
    data = sample(function, x, y, size, fixed)
    root = Path(__file__).parent
    template = (root/'viewer.html').read_text(encoding='utf8')
    bundle = (root/'viewer.min.js').read_text(encoding='utf8')
    payload = json.dumps(data, allow_nan=False).replace('<', r'\u003c')
    html = template.replace('/*ENGINE*/', bundle).replace('/*SAMPLES*/', payload, 1)
    output = Path(output)
    if csv_path and (Path(csv_path).exists() or Path(csv_path).resolve()==output.resolve()):
        raise FileExistsError(csv_path)
    with output.open('x', encoding='utf8') as stream:
        stream.write(html)
    if csv_path:
        with open(csv_path, 'x', newline='', encoding='utf8') as stream:
            writer = csv.writer(stream)
            writer.writerow([data['x'],data['y'],'output'])
            for i, z in enumerate(data['z']):
                writer.writerow([data['xs'][i%size], data['ys'][i//size],z])
    return output.resolve()


if __name__ == '__main__':
    def interference(x, y):
        def wave(a, b):
            r = math.hypot(a,b)
            return math.cos(3.4*r)*math.exp(-0.42*r)
        return wave(x+1.45,y+0.65)+wave(x-1.45,y-0.65)

    print(explore(interference, ('x',-4,4), ('y',-4,4), size=121))
