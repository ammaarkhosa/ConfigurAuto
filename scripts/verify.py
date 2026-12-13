"""Run from an isolated checkout with test dependencies installed. Uses a new database."""
import argparse
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import tempfile
import time
from contextlib import ExitStack
from urllib.request import urlopen
from urllib.error import URLError

ROOT=Path(__file__).resolve().parents[1]
BACKEND=ROOT/"backend"


def port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1",0))
        return sock.getsockname()[1]


def check(cmd, env, cwd=ROOT):
    print("+", *map(str,cmd),flush=True)
    subprocess.run(cmd,cwd=cwd,env=env,check=True)


def ready(url, process):
    for _ in range(240):
        if process.poll() is not None:
            raise RuntimeError("Service exited before readiness")
        try:
            with urlopen(url,timeout=2) as response:
                if response.status==200: return
        except URLError:
            time.sleep(.25)
    raise RuntimeError("Service startup timed out")


def stop(process):
    if process.poll() is None:
        process.terminate()
        process.wait(timeout=30)


def verify(pg_bin):
    npm=shutil.which("npm.cmd" if os.name=="nt" else "npm")
    node=shutil.which("node")
    with tempfile.TemporaryDirectory(prefix="configurauto-qa-") as temp, ExitStack() as stack:
        api_port, web_port=port(),port()
        origin=f"http://127.0.0.1:{web_port}"
        api=f"http://127.0.0.1:{api_port}"
        env={**os.environ,"DATABASE_URL":"sqlite:///"+(Path(temp)/"test.db").as_posix(),
             "VITE_API_BASE_URL":api,"CORS_ORIGINS":origin,"AI_PROVIDER":"sample","AI_API_KEY":"","SERPAPI_KEY":"",
             "PYTHONUTF8":"1","PYTHONDONTWRITEBYTECODE":"1"}
        check([npm,"ci","--no-fund","--prefer-offline"],env)
        check([npm,"run","lint"],env)
        check([npm,"test"],env)
        check([npm,"run","build"],env)
        check([sys.executable,"-m","pip","check"],env)
        check([sys.executable,"-c","from app.main import app; print(app.title)"],env,BACKEND)
        if pg_bin:
            pg_port=port()
            suffix=".exe" if os.name=="nt" else ""
            pg=Path(pg_bin)
            data=Path(temp)/"cluster"
            check([pg/("initdb"+suffix),"-D",data,"-U","qa","-A","trust","--no-locale","-E","UTF8"],env)
            ctrl=pg/("pg_ctl"+suffix)
            options=f"-p {pg_port} -h 127.0.0.1 -c shared_buffers=16MB -c max_connections=12"
            check([ctrl,"-D",data,"-l",Path(temp)/"postgres.log","-o",options,"-w","start"],env)
            stack.callback(check,[ctrl,"-D",data,"-m","fast","-w","stop"],env)
            env["DATABASE_URL"]=f"postgresql://qa@127.0.0.1:{pg_port}/postgres"
        for module in ["scripts.migrate","scripts.migrate","scripts.seed","scripts.seed","pytest"]:
            args=["-q"] if module=="pytest" else []
            check([sys.executable,"-m",module,*args],env,BACKEND)
        server=subprocess.Popen([sys.executable,"-m","uvicorn","app.main:app","--host","127.0.0.1","--port",str(api_port)],cwd=BACKEND,env=env)
        stack.callback(stop,server)
        ready(api+"/health", server)
        with urlopen(api+"/cars") as response:
            import json
            assert len(json.load(response))==3
        web=subprocess.Popen([node,"node_modules/vite/bin/vite.js","preview","--host","127.0.0.1","--port",str(web_port),"--strictPort"],cwd=ROOT,env=env)
        stack.callback(stop,web)
        ready(origin,web)
        check([sys.executable,ROOT/"scripts/browser_smoke.py",origin],env)
        check([sys.executable,ROOT/"scripts/browser_world.py",origin],env)
        print("Verification complete.",flush=True)


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--pg-bin",help="Use a new temporary PostgreSQL cluster from these binaries")
    verify(parser.parse_args().pg_bin)
