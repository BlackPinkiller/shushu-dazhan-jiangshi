# 鼠鼠大战僵尸

2D 半挂机守城游戏。白天经营废土营地、派小队出去探索，夜里带一群鼠鼠守墙，从手枪一路打到火箭炮。

**[在线玩](https://blackpinkiller.github.io/shushu-dazhan-jiangshi/)**，电脑和手机浏览器都行，进度存在本机浏览器里。

## 本地运行

需要 Python 3。

```
python tools/serve.py
```

打开 http://localhost:8985/ 。

想要一个双击就能开的单文件，先装 `pip install numpy pillow`，再运行 `python tools/pack.py`，会打出 `鼠鼠大战僵尸.html`。
