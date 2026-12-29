# learnfun

Calm thinking puzzles and open-ended play for ages 4 to 10 on iPad, iPhone, and web.

## Features
- **Picture sign-in:** Kids pick a name, avatar, age, and 4 pictures (no usernames). Palindromes and reverse sibling collisions are blocked. Entering a child's 4 pictures backwards opens Parent Mode.
- **12 classical games:** Pattern Grid (Raven's Progressive Matrices), Balance Beam (Siegler's Balance Scale), Bead Towers (Tower of London), Match Cards (DCCS & Wisconsin Card Sort), Memory Blocks (Corsi Blocks), Middle One (Flanker), Sun & Moon (Day-Night Stroop & Go/No-Go), Tile Mosaic (Kohs Block Design), Slide Out (Klotski / Rush Hour), Secret Row (Mastermind), Picture Sudoku (4×4 and 6×6 unique-solution), and Connect Path (Trails A & B).
- **3 open free-play toys:** Marble Chimes, Shape Table, and Music Loom.
- **3 themes:** Montessori, Bauhaus, and 70s Kawaii math workbook.
- **Flow pacing:** Mixed 6-game sets with warm-ups, steady wins, and stretch puzzles, paired with rapid-guess detection and a quiet marble jar + toy shelf.
- **Parent Mode:** Guessing rates, domain profile vs. age baseline, strengths and asynchronous (2e) pattern notes, session fatigue table, next steps, printable summary, and accessibility toggles.

## Development
```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
```

## Deployment
- **Web:** `learnfun.cwmoriarty.com` via `cf deploy ./dist`
- **iOS / iPadOS (TestFlight):** `apps/ios/scripts/upload_ios_testflight.sh`
