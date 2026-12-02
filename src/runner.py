"""Run a day's Python solution. Mirrors src/runner.js.

Usage:
  python3 src/runner.py <day> [part] [--test|-t]
Examples:
  python3 src/runner.py 1
  python3 src/runner.py 1 2 -t
"""

from __future__ import annotations

import importlib.util
import sys
import time
from pathlib import Path

DAYS_DIR = Path(__file__).parent / "days"


def day_dir(day: int) -> Path:
    return DAYS_DIR / f"day{day:02d}"


def read_input(day: int, use_test: bool = False) -> str:
    filename = "test.txt" if use_test else "input.txt"
    path = day_dir(day) / filename
    try:
        return path.read_text().strip()
    except OSError as e:
        kind = "test input" if use_test else "input"
        raise SystemExit(f"Could not read {kind} file for day {day}: {e}") from e


def load_solution(day: int):
    path = day_dir(day) / "solution.py"
    if not path.exists():
        raise SystemExit(
            f"Day {day} Python solution not found. Create {path}"
        )
    spec = importlib.util.spec_from_file_location(f"day{day:02d}", path)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(module)
    return module


def run_part(module, day: int, part_num: int, raw: str, input_type: str) -> None:
    fn = getattr(module, f"part{part_num}", None)
    if fn is None:
        print(f"Part {part_num} not found for day {day}", file=sys.stderr)
        return

    start = time.perf_counter()
    result = fn(raw)
    duration_ms = (time.perf_counter() - start) * 1000

    print(f"\n🎄 Day {day}, Part {part_num} ({input_type}):")
    print(f"Result: {result}")
    print(f"Time: {duration_ms:.2f}ms\n")


def main(argv: list[str] | None = None) -> None:
    args = list(sys.argv[1:] if argv is None else argv)
    use_test = "--test" in args or "-t" in args
    positional = [a for a in args if a not in ("--test", "-t") and not a.startswith("-")]

    if not positional:
        print(__doc__.strip(), file=sys.stderr)
        raise SystemExit(1)

    try:
        day = int(positional[0])
    except ValueError:
        raise SystemExit("Day must be a number between 1 and 25") from None
    if day < 1 or day > 25:
        raise SystemExit("Day must be a number between 1 and 25")

    part = None
    if len(positional) > 1:
        try:
            part = int(positional[1])
        except ValueError:
            raise SystemExit("Part must be 1 or 2") from None
        if part not in (1, 2):
            raise SystemExit("Part must be 1 or 2")

    module = load_solution(day)
    raw = read_input(day, use_test)
    input_type = "TEST" if use_test else "REAL"

    if part is not None:
        run_part(module, day, part, raw, input_type)
    else:
        run_part(module, day, 1, raw, input_type)
        run_part(module, day, 2, raw, input_type)


if __name__ == "__main__":
    main()
