"""Branch-level coverage only. Never use expected labels to seed the pool."""

import json
import re

import duckdb
from area import D, progress, save

# Reviewed alternatives in the Overture extract. Report discrepancies explicitly.
ALTERNATES = {
    "Uniqlo Fifth Avenue": "660 5th Ave",
    "Japan Village": "253 36th St",
    "Sakura-Ya": "72-50 Austin St",
}


def key(value):
    return re.sub(r"[^a-z0-9]", "", value.casefold())


def check():
    tune = duckdb.execute("""
        select name, area, borough from read_csv('data/discovery/known_places.csv')
        where split = 'tune'
    """).fetchall()
    matches = {name: [] for name, _, _ in tune}
    with (D / "pool.jsonl").open(encoding="utf8") as pool:
        for line in pool:
            row = json.loads(line)
            street = (row["address"] or {}).get("freeform") or ""
            if not street:
                continue
            for name, area, borough in tune:
                if row["borough"] != borough:
                    continue
                # Require both a name anchor and a branch address, even for chains.
                anchor = name.split()[0] if not name.startswith("Japan ") else name
                if not key(row["name"]).startswith(key(anchor)):
                    continue
                address = re.search(r"\d[^,]+", area)
                if not address:
                    raise ValueError(f"No street address for {name}")
                if key(street).startswith(key(address[0])):
                    status = "matched"
                elif name in ALTERNATES and key(street) == key(ALTERNATES[name]):
                    status = "address_differs"
                else:
                    continue
                matches[name].append(
                    {
                        "id": row["id"],
                        "tier": row["tier"],
                        "queued": row["to_judge"],
                        "street": street,
                        "status": status,
                    }
                )
    report = {}
    for name, rows in matches.items():
        if len(rows) > 1:
            raise ValueError(f"Ambiguous tune branch: {name}")
        report[name] = (
            rows[0] if rows else {"tier": None, "queued": False, "status": "not_found"}
        )
        print(
            name,
            report[name]["tier"],
            report[name]["status"],
            report[name].get("street", ""),
        )
    tmp = D / "tune_coverage.tmp"
    tmp.write_text(json.dumps(report, indent=2), encoding="utf8")
    tmp.replace(D / "tune_coverage.json")
    missing = [name for name, match in report.items() if not match["queued"]]
    differences = [
        name for name, match in report.items() if match["status"] == "address_differs"
    ]
    over = progress["to_judge"] >= progress["stop_at"]
    save(
        "tune_check",
        tune_total=len(tune),
        tune_queued=len(tune) - len(missing),
        tune_missing=missing,
        tune_address_differences=differences,
        stage="paused_at_10000"
        if over
        else "resolve_tune_misses"
        if missing
        else "calibration",
        next_step="Review queue size before calibration"
        if over
        else "Resolve tune misses"
        if missing
        else "Calibrate before judging",
    )


if __name__ == "__main__":
    check()
