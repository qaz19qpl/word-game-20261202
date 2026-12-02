# word-game-20261202

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/qaz19qpl/word-game-20261202/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/qaz19qpl/word-game-20261202/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**WORDWEAVE** — weave words from a living letter web. A small, complete word game: drag across touching letters on a 5×5 grid to spell real words. Found words pop off the board, fresh letters rain in, wild ★ stars stand for any letter, gold tiles pay double, long words buy time, and streaks multiply your score. Two minutes — how many words can you weave?

## The wordplay

The twist is the board itself: it never sits still. Every word you find clears its tiles and new letters fall in, so the web you are reading keeps changing under you — a word you spotted a second ago may be gone, and a better one may just have rained in. Wild stars and gold tiles make some tiles worth fighting for, and a 6+ letter word buys 3 extra seconds, so long words are a race against the clock as well as the dictionary.

## Rules

- Drag (or click one by one) across touching letters — up, down, sideways, diagonal — to weave a word of 3–8 letters. No tile twice in one word.
- Enter/Space or the SUBMIT button sends the word. It must be a real word in the game's dictionary and not one you already found this round.
- A found word scores its letter values (gold tiles double, ★ counts 2) plus a length bonus, multiplied by your streak. A refused word resets the streak.
- Words of 6+ letters add 3 seconds to the clock. The round is 120 seconds.
- If the board ever holds no word at all, fresh letters are dealt automatically — the web never dead-ends.

## Controls

- Mouse: drag or click tiles to weave · click SUBMIT / CLEAR
- Keyboard: Enter/Space submit · Esc clear · P pause · R restart · M mute

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — no build step, no network, no install. The game is plain static files under `game/`; `?seed=N` replays the same board, `?shot=start|play|end&seed=N` stages a screenshot scene.

---

<sub>Entered on [make.fun](https://make.fun/?ref=mq95vk6b&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
