# Advent of Code 2026

JavaScript and Python solutions for Advent of Code 2026. JS needs Node 18+; Python needs Python 3. Each day can have both `solution.js` and `solution.py` sharing the same `input.txt` / `test.txt`.

## Usage

### JavaScript

Run a day (both parts by default):

```bash
npm run day -- 1            # Both parts, real input
npm run day -- 1 1          # Part 1 only
npm run day -- 1 -t         # Both parts, test input
npm run day -- 1 2 -t       # Part 2, test input
npm run day -- 3 2 -v alt   # Use part2_alt, if the day exports it
```

The `--` is needed so npm passes the flags through. You can also call the runner directly:

```bash
node src/runner.js 1 2 --test
```

#### Variants

A day can export extra versions of a part, named `part<N>_<name>`. Pick one with `-v <name>` (or `--variant <name>`). If the variant doesn't exist for that part, the runner says so and uses the default `part<N>`.

For example, if day 3 exports `part2_alt`:

```bash
npm run day -- 3 2 -v alt
```

### Python

Same day/part/`-t` flags via the Python runner:

```bash
npm run day:py -- 1         # Both parts, real input
npm run day:py -- 1 1       # Part 1 only
npm run day:py -- 1 -t      # Both parts, test input
npm run day:py -- 1 2 -t    # Part 2, test input
```

Or call the runner directly:

```bash
python3 src/runner.py 1 2 --test
```

Each day's `solution.py` should define `part1` and `part2` functions that take the raw input string and return the answer.

## Adding a New Day

```bash
npm run new          # Next day after the highest one that exists
npm run new 13       # Or a specific day
```

This creates `src/days/day13/` containing:

- `solution.js` with `part1` and `part2` stubs
- `test.txt`, empty, for the example input
- `input.txt`, downloaded from adventofcode.com if a session token is available

Add a `solution.py` with `part1` / `part2` alongside `solution.js` if you want a Python version for that day (shared inputs).

To download inputs, copy `.env.example` to `.env` and set `AOC_SESSION` to your adventofcode.com `session` cookie. You can also set it as an environment variable. If the download fails or the puzzle isn't unlocked yet, the scaffold says so and you can paste the input in by hand. The scaffold never overwrites an existing day folder.

Then paste the example into `test.txt` and run `npm run day -- 13 -t`.

## Project Structure

```
├── scripts/
│   └── new-day.js          # Scaffolds a new day (npm run new)
├── src/
│   ├── days/
│   │   └── day01/          # One folder per day
│   │       ├── solution.js # JS part1, part2, and any variants
│   │       ├── solution.py # Python part1, part2 (optional)
│   │       ├── input.txt   # Real puzzle input (gitignored)
│   │       └── test.txt    # Example input (gitignored)
│   ├── utils/
│   │   ├── index.js        # Import everything from here
│   │   ├── input.js        # readInput and friends
│   │   └── helpers.js      # Shared helpers
│   ├── runner.js           # Runs a JS day
│   └── runner.py           # Runs a Python day
├── .env.example            # Template for AOC_SESSION
└── package.json
```

## Utilities

Import from `src/utils/index.js` (for example `import { readInputLines, sum } from '../../utils/index.js';`).

Input readers (`input.js`):

- `readInput(day, useTest)` - raw file contents
- `readInputLines(day, useTest)` - array of lines
- `readInputGrid(day, useTest)` - 2D array of characters
- `readInputParagraphs(day, useTest)` - split on blank lines

Helpers (`helpers.js`):

- `sum`, `product`, `gcd`, `lcm`, `lcmArray`
- `parseNumbers(str)` - all integers in a string, including negatives
- `parseGrid(input)` - `{ grid, rows, cols }`
- `createGrid(rows, cols, fill)`
- `getNeighbors(row, col, maxRow, maxCol, includeDiagonals)`
- `DIRECTIONS_4`, `DIRECTIONS_8` - movement offsets
- `manhattanDistance`, `manhattanArea`, `inRange`
- `lines(input)`, `digits(str)`, `pointKey(x, y)`
