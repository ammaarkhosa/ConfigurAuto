"""Build the offline nameplate index and per-make specification files from vehicle-makes-models."""
import csv
import hashlib
import json
import shutil
import sys
from collections import defaultdict
from pathlib import Path

source = Path(sys.argv[1])
target = Path(__file__).resolve().parents[1] / "public/world"
target.mkdir(exist_ok=True)
models = {}
variants = defaultdict(dict)


def digest(*fields):
    return hashlib.sha256(json.dumps(fields, ensure_ascii=False).encode()).hexdigest()[:20]


def rows(name):
    with (source / name).open(encoding="utf-8-sig", newline="") as stream:
        yield from csv.DictReader(stream)


def model(row):
    key = digest(row["make_group"], row["make"], row["model"])
    return models.setdefault(key, dict(id=key, group=digest(row["make_group"]), make=row["make"],
                                       model=row["model"], start=None, end=None))


def number(value):
    try:
        return float(value) if value else None
    except ValueError:
        return None


for row in rows("makes-models.csv"):
    entry = model(row)
    entry.update(start=number(row["year_start"]), end=number(row["year_end"]))

for row in rows("engines.csv"):
    entry = model(row)
    spec = dict(generation=row["generation"], engine=row["engine_label"], start=number(row["gen_year_start"]),
                end=number(row["gen_year_end"]), hp=number(row["power_hp"]), torque=number(row["torque_nm"]),
                top=number(row["top_speed_kmh"]), acceleration=number(row["zero_to_100_s"]),
                transmission=row["transmission"], drive=row["drivetrain"])
    key = digest(entry["id"], *row.values())
    variants[entry["id"]][key] = dict(id=key, **spec)


def write(name, value):
    (target / name).write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


groups = defaultdict(dict)
for entry in models.values():
    specs = list(variants[entry["id"]].values())
    entry["count"] = len(specs)
    groups[entry["group"]][entry["id"]] = specs
for group, values in groups.items():
    write(group + ".json", values)
write("index.json", sorted(models.values(), key=lambda m: (m["make"], m["model"])))
shutil.copyfile(source / "LICENSE-DATA", target / "LICENSE-DATA.txt")
print(len(models), "nameplates,", len({m["make"] for m in models.values()}), "makes,",
      sum(len(v) for v in variants.values()), "distinct source configurations")
