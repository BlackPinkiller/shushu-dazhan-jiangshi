"""把现在这一版放上网：源码照常推到 main，单文件只留最新一份。

    python tools/publish.py

单文件一份 40 MB，跟着源码存历史的话推一百次仓库就 4 GB（12-30 清过一回）。所以 main 不收它（.gitignore），
另有一个 pages 分支给网页用：每次都从零建一个提交，装着 main 这一刻的全部文件加上单文件，盖掉上一份。
网址没变，旧的打包版本不留；要找以前的，拿 main 那时候的源码重新打包。
"""
import os, pathlib, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
GAME = '鼠鼠大战僵尸.html'


def git(*a, **env):
    return subprocess.run(['git', *a], cwd=ROOT, env={**os.environ, **env}, check=True, stdout=subprocess.PIPE, text=True, encoding='utf8').stdout.strip()


def main():
    if git('status', '--porcelain'):
        sys.exit('还有没提交的改动，先提交再推')
    game, head = ROOT / GAME, git('rev-parse', 'HEAD')
    if game.stat().st_mtime < max(f.stat().st_mtime for d in ('src', 'art') for f in (ROOT / d).glob('*.*')):
        sys.exit('单文件比源码旧，先跑 tools/pack.py')
    git('push', 'origin', 'HEAD:main')
    with tempfile.TemporaryDirectory() as d:
        index = dict(GIT_INDEX_FILE=str(pathlib.Path(d) / 'index'))        # 用临时的索引，不碰手头的
        git('read-tree', head, **index)
        git('add', '-f', GAME, **index)
        tree = git('write-tree', **index)
    commit = git('commit-tree', tree, '-m', f'网页用的最新一份，源码是 main 的 {head[:7]}')
    git('push', '--force', 'origin', f'{commit}:refs/heads/pages')
    print('推好了', head[:7], '，网页一两分钟后换新')


if __name__ == '__main__':
    main()
