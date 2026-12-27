# FunctionScope

**Explore a Python function as a landscape.** Rotate a sampled surface, sweep a cross section, pin a reference and compare local slopes. One portable HTML file, no server or CDN.

**[Live Interactive Demo (WebGL 2)](https://gmy977.github.io/FunctionScope/scope.html)** · Drag to orbit, sweep slices, pin A vs B right in your browser.

![Interference landscape](preview.png)

Open `scope.html` in a WebGL 2 browser. The example is a synthetic sum of two damped radial waves. To explore your own function, create `example.py` next to `functionscope.py` and run `python example.py` with Python 3.11+:

```python
from functionscope import explore

def damage(attack, defense, critical):
    return max(1, attack - defense) * critical

explore(damage, ('attack', 0, 100), ('defense', 0, 100),
        fixed={'critical': 1.5}, size=101,
        output='damage.html', csv_path='damage.csv')
```

Check the result: at attack 70 and defense 40, output is 45. At attack 30 and defense 40 the floor gives 1.5. In the flat region, small changes to attack do nothing. At the kink, the displayed slope is a numerical estimate, not a derivative guarantee.

## Controls & interpretation

Drag to orbit, scroll to zoom, click the surface to snap to a grid point. Increasing x points right in top view; increasing y points up. Play sweeps y, the x slider selects probe B on that row. Pin copies B to A. The toolbar toggles top view, resets the camera, saves the WebGL canvas as PNG or exports the sampled grid as CSV. Without WebGL 2, use the slice and CSV.

`size` is 3–201 per axis, including endpoints. A run makes `size**2` local calls. Use trusted, deterministic, keyword-compatible functions returning one real number. `fixed` must be JSON-compatible and is embedded in the report. Arithmetic errors, ValueError and nonfinite values become gaps. Other exceptions propagate. Color and height are normalized to the sampled range. Slopes use centered differences inside, one-sided at edges. Sparse grids can miss narrow features; triangles interpolate between samples. This is not global sensitivity analysis. Export paths must be new files.

## 中文快速上手

双击 `scope.html` 即可查看双源干涉示例。拖动旋转、滚轮缩放，点击曲面选点。右侧播放键自动扫描切片，图钉把当前点固定为 A，移动滑块即可对比 B。上面的游戏伤害示例展示了参数影响突然改变的边界。修改 Python 函数后需要重新生成报告，浏览器只读取已算好的网格。用空白输出文件名，避免覆盖旧结果。

## Development

Run `python -m unittest -v`. The prebuilt viewer is included. Only when editing `viewer.js`, install the pinned build dependencies with `npm install` and run `npm run build`. To regenerate the demo, move the existing `scope.html` aside, then run `python functionscope.py`. Keep third-party notices with redistributed builds.

MIT · v0.1.0 · See `THIRD_PARTY.txt` for Three.js and Lucide licenses.
