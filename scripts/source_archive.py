"""Package reviewed Git-tracked source. Reject private files before producing a ZIP."""
import argparse
import hashlib
import re
import subprocess
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT=Path(__file__).resolve().parents[1]
EXCLUDED={".git","node_modules","dist","__pycache__",".venv",".pytest_cache","artifacts","test-results"}
SECRET=re.compile(rb"(?im)(?:^\s*(?:SERPAPI_KEY|AI_API_KEY|OPENAI_API_KEY|GH_TOKEN)\s*=\s*['\"]?[a-zA-Z0-9_/-]{15,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|gh[pousr]_[a-zA-Z0-9]{30,}|sk-proj-[a-zA-Z0-9_-]{30,})")


def tracked():
    data=subprocess.check_output(["git","-c","safe.directory="+ROOT.as_posix(),"ls-files","-z"],cwd=ROOT)
    paths=[Path(p.decode()) for p in data.split(b"\0") if p]
    if not paths: raise ValueError("Stage the reviewed source first.")
    for path in paths:
        if EXCLUDED.intersection(path.parts) or (path.name.startswith(".env") and path.name!=".env.example") or path.suffix.lower() in {".db",".pem",".key",".zip",".pyc",".log"}:
            raise ValueError(f"Excluded release path: {path}")
        source=ROOT/path
        if source.is_symlink() or not source.resolve().is_relative_to(ROOT): raise ValueError(f"Unexpected link: {path}")
        if source.suffix!=".glb" and SECRET.search(source.read_bytes()): raise ValueError(f"Credential-like content in {path}")
    return paths


def pack(output):
    paths=tracked()
    output.parent.mkdir(parents=True,exist_ok=True)
    with ZipFile(output,"w",compression=ZIP_DEFLATED,compresslevel=6) as archive:
        for path in paths: archive.write(ROOT/path,"ConfigurAuto/"+path.as_posix())
    with ZipFile(output) as archive:
        assert archive.testzip() is None
        assert archive.namelist()==["ConfigurAuto/"+p.as_posix() for p in paths]
    digest=hashlib.file_digest(output.open("rb"),"sha256").hexdigest()
    output.with_name("SHA256SUMS.txt").write_text(digest+"  "+output.name+"\n",encoding="ascii")
    print(f"{len(paths)} files, {output.stat().st_size} bytes, SHA-256 {digest}")


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("output",type=Path,nargs="?")
    args=parser.parse_args()
    if args.output: pack(args.output)
    else: print(f"Checked {len(tracked())} tracked files.")
