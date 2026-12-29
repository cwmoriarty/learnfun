# Spindle — Design Specification

## Intent & Goals
Spindle is a low-stimulation, high-challenge cognitive reasoning and free-play app for children ages 4–10 on iPad, iOS, and the web, built so twice-exceptional (2e) children can grow with it over years.

- **Non-negotiables:** Established classical logic puzzles and neuropsychological paradigms only (no invented game mechanics); 100% reading-optional child experience; zero ads, zero FOMO streaks, zero punitive countdown timers; instant offline play; clear, evidence-grounded parent analytics worth \$10/mo.
- **Anti-goals:** Sterile test-prep cramming, addictive dopamine loops, babyish mascot clutter, single-age difficulty lock-in, or clinical diagnosis claims.

## Chosen Approach
**Unified Offline-First Web Engine + Native Swift iOS/iPadOS Shell + Parent-Anchored Family Spaces**
- Core engine (`src/engine`, `src/games/generators`): Pure TypeScript deterministic generators, BFS/constraint solvers, per-domain adaptive 85%-rule scheduler, response-time effort (RTE) guessing detector, and WISC-V-style GAI vs. CPI screening analyzer.
- Local-first persistence (`IndexedDB` / `localStorage`) with pluggable Parent-Anchored Family Space sync (Firebase Auth + Firestore).
- Native SwiftUI + `WKWebView` iOS/iPadOS wrapper (`apps/ios`) providing App Store Kids Category packaging, CoreHaptics bridge, and StoreKit 2 behind a Parental Gate.

## Authentication & Collision Safety
- Parent pairs a device once (or plays locally immediately and links later). Kids never see usernames or text logins.
- Children pick a nickname, handcrafted avatar, age (4–10), and a 4-picture (or 5-picture) sequence from a 16-picture categorized deck.
- Palindromic sequences are rejected during selection; each profile reserves both `sequence` and `reverse(sequence)` inside the Family Space so siblings never collide and reverse entry unambiguously opens Parent/Educator Mode.
- Billing, account export/deletion, and external links inside Parent Mode are additionally protected by a randomized spelled-out arithmetic Parental Gate (Apple Kids Category compliant).

## Activities
- **12 Classical Games:** Raven's Progressive Matrices, Siegler's Balance Scale, Tower of London, DCCS → Wisconsin Card Sorting, Corsi Blocks (Forward & Backward), NIH-style Flanker, Day-Night Stroop & Go/No-Go, WISC/Kohs Block Design, Klotski / Sliding Escape, Mastermind, Picture Sudoku (4×4 → 6×6), and Color-Shape Trails (A & B).
- **3 Pok Pok–Style Open Free-Play Toys:** Marble & Chime Pegboard, Tangram & Pattern Atelier, Sound Loom (pentatonic sequencer) — zero scores, zero rules, pure calm exploration.
- **Wonder Shelf:** Predictable progress vessel + bounded variable curiosity capsule unlocked strictly by deliberate (non-guessed) thinking, paired with a Digital Sunset wind-down off-ramp.

## Themes
1. **Montessori (Default):** Birch wood, warm linen, `milkweed` botanical green (`#2d6a4f` / `#74c69d`), gentle marimba wood acoustics.
2. **Bauhaus:** Gallery off-white, charcoal, Kandinsky primary geometry, crisp modernist type and dry mechanical clicks.
3. **70s Kawaii Japanese/Korean Math Book:** Cream grid paper, Showa-era risograph vermilion/teal/mustard spot inks, rounded geometric characters, paper-stamp acoustics.
