title: Series Completion

A series is a list made by one rule, and the question hides one of its terms. Find the rule by looking at how each term turns into the next: the gaps, the multipliers, or for letters their places in the alphabet.

## Cheat sheet
| Pattern | Example | How to spot it | Use it when |
| --- | --- | --- | --- |
| Same gap | 3, 7, 11, 15 | the differences are all equal | the terms grow slowly and evenly |
| Growing gap | 5, 7, 11, 17, 25 | the differences go 2, 4, 6, 8 | the gaps grow by the same amount |
| Differences of differences | 3, 4, 8, 17, 33 | take differences again until a row is steady | one row of differences is not enough |
| Squares and cubes | 1, 4, 9, 16 and 1, 8, 27, 64 | each term is near n² or n³ | the numbers sit next to squares or cubes |
| Primes | 2, 3, 5, 7, 11, 13 | numbers with no divisor but 1 and themselves | small odd-looking numbers, gaps 1, 2, 2, 4, 2 |
| Multiply | 2, 6, 18, 54 | each term is the last one times the same number | the terms grow fast |
| Multiply then add | 3, 7, 15, 31 | each term is the last one × 2, + 1 | close to doubling but a little off |
| Growing multiplier | 1, 2, 6, 24, 120 | × 2, × 3, × 4, × 5 | the growth speeds up very quickly |
| Two series woven | 1, 10, 3, 20, 5, 30 | the odd places and even places follow two rules | the terms jump up and down |
| Sum of the ones before | 2, 3, 5, 8, 13 | each term is the sum of the two before it | the gaps are terms of the series |
| Letter series | B, E, H, K | turn letters into numbers, A = 1 to Z = 26 | the terms are letters |
| Wrong term | 2, 5, 10, 17, 26, 38 | one gap breaks a steady pattern | the question asks which term is wrong |

> remember Words first: A **term** is one item in the series. The **difference** (or gap) between two terms is the later one minus the earlier one. A **square** is a number times itself (5² = 25), a **cube** is a number times itself three times (3³ = 27). A **prime** is a whole number above 1 that only 1 and itself divide: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29...

## How a rule makes a series
Every series starts somewhere and then repeats one step. Add 4 each time from 3 and you get 3, 7, 11, 15. Multiply by 2 each time from 3 and you get 3, 6, 12, 24. The question gives you the first few terms and hides one. Your job is to find the step that made them, then take it once more.

Pick a rule below and move the sliders. Watch the steps written over the arrows: those are what you look for when you read a series.

```sim l08-build
kind=+d
a=3
d=4
```

### What comes next: 3, 7, 11, 15, ?
level: easy
options: 17 | 18 | 19 | 20
answer: c
check: 15 + (7 - 3)
sim: l08-build kind=+d a=3 d=4 count=4
1. The differences: 7 - 3 = 4, 11 - 7 = 4, 15 - 11 = 4. The step is always + 4.
2. Next term: 15 + 4 = **19**.

## Differences, and differences of differences
The first thing to try on any number series is to write the differences under it. If they are all the same, you have the rule. If they are not, look at the differences themselves: they often make a simple series of their own, like 2, 4, 6, 8. Then take their differences too. Keep going until one row is steady (all the same).

Once a row is steady, you can run the process backwards: copy the steady number once more at the end of its row, then add upwards, one row at a time, until you reach the series. That gives the next term without guessing.

Press play to watch the next term built from the bottom row up. Switch "look at" to see that the other ways do not work here.

```sim l08-diff
terms=5,7,11,17,25
```

### What comes next: 6, 11, 21, 36, 56, ?
level: medium
options: 76 | 78 | 81 | 86
answer: c
check: 56 + (56 - 36) + 5
sim: l08-diff terms=6,11,21,36,56
1. Differences: 5, 10, 15, 20. They are not equal, but they go up by 5 each time.
2. The next difference is 25.
3. Next term: 56 + 25 = **81**.
trap: 76 adds 20 again, as if the gaps were steady. Always check the second row.

### What comes next: 3, 4, 8, 17, 33, 58, ?
level: hard
options: 83 | 90 | 94 | 97
answer: c
check: 58 + 6 ** 2
sim: l08-diff terms=3,4,8,17,33,58
1. Differences: 1, 4, 9, 16, 25. These are the squares 1², 2², 3², 4², 5².
2. The next difference is 6² = 36.
3. Next term: 58 + 36 = **94**.
why: If you do not spot the squares, take differences again: 3, 5, 7, 9, then 2, 2, 2. The steady row gives the same answer.

## Squares, cubes and primes
Some series are not made by a step at all: each term is worked out from its place. The first term uses 1, the second uses 2, and so on. Know these lists by heart, so you recognise them, and numbers one more or one less than them:

- Squares: 1, 4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144.
- Cubes: 1, 8, 27, 64, 125, 216, 343, 512, 729, 1000.
- Primes: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47.

Differences still work on squares and cubes. The second differences of the squares are always 2, and the third differences of the cubes are always 6. Try it below.

```sim l08-diff
terms=1,8,27,64,125
```

### What comes next: 2, 5, 10, 17, 26, ?
level: easy
options: 35 | 36 | 37 | 38
answer: c
check: 6 ** 2 + 1
sim: l08-diff terms=2,5,10,17,26
1. Each term is one more than a square: 1 + 1, 4 + 1, 9 + 1, 16 + 1, 25 + 1.
2. The sixth term is 6² + 1 = **37**.

### What comes next: 0, 7, 26, 63, 124, ?
level: medium
options: 215 | 216 | 217 | 225
answer: a
check: 6 ** 3 - 1
sim: l08-diff terms=0,7,26,63,124
1. Each term is one less than a cube: 1 - 1, 8 - 1, 27 - 1, 64 - 1, 125 - 1.
2. The sixth term is 6³ - 1 = 216 - 1 = **215**.
trap: 216 is the cube itself and forgets the - 1.

### What comes next: 2, 3, 5, 7, 11, 13, ?
level: easy
options: 15 | 16 | 17 | 19
answer: c
check: [n for n in range(14, 30) if all(n % d for d in range(2, n))][0]
1. These are the primes, in order.
2. After 13, 14 = 2 × 7, 15 = 3 × 5 and 16 = 2 × 8 are not prime. The next prime is **17**.
trap: 15 looks prime because it is odd, but 3 × 5 = 15.

### What comes next: 2, 12, 36, 80, 150, ?
level: hard
options: 210 | 216 | 252 | 294
answer: c
check: 6 ** 3 + 6 ** 2
sim: l08-diff terms=2,12,36,80,150
1. Try the place numbers. 1³ + 1² = 2, 2³ + 2² = 12, 3³ + 3² = 36, 4³ + 4² = 80, 5³ + 5² = 150.
2. The sixth term is 6³ + 6² = 216 + 36 = **252**.
shortcut: If you do not see it, take differences three times: 10, 24, 44, 70, then 14, 20, 26, then 6, 6. Add back up: 26 + 6 = 32, 70 + 32 = 102, 150 + 102 = 252.

## Multiplying, and multiplying then adding
When the terms grow fast, the differences will not settle. Divide each term by the one before instead. If the answer is the same every time, each term is the last one times that number.

Often the rule is "multiply, then add a little": 3, 7, 15, 31 is "× 2, then + 1". You spot it because the series is close to doubling but always a bit more. Another common one is a multiplier that grows: × 2, × 3, × 4.

```sim l08-diff
terms=3,7,15,31,63
look=times
```

### What comes next: 2, 6, 18, 54, ?
level: easy
options: 108 | 150 | 162 | 216
answer: c
check: 54 * (6 // 2)
sim: l08-diff terms=2,6,18,54 look=times
1. 6 ÷ 2 = 3, 18 ÷ 6 = 3, 54 ÷ 18 = 3. Each term is the last one × 3.
2. Next term: 54 × 3 = **162**.
trap: 108 doubles 54, but the series triples.

### What comes next: 3, 7, 15, 31, 63, ?
level: medium
options: 125 | 126 | 127 | 129
answer: c
check: 63 * 2 + 1
sim: l08-diff terms=3,7,15,31,63 look=times
1. 3 × 2 + 1 = 7, 7 × 2 + 1 = 15, 15 × 2 + 1 = 31, 31 × 2 + 1 = 63. The rule is × 2, then + 1.
2. Next term: 63 × 2 + 1 = **127**.
why: The differences 4, 8, 16, 32 double, which is another sign of a "× 2" rule.

### What comes next: 1, 2, 6, 24, 120, ?
level: medium
options: 240 | 600 | 720 | 840
answer: c
check: factorial(6)
sim: l08-diff terms=1,2,6,24,120 look=times
1. 2 ÷ 1 = 2, 6 ÷ 2 = 3, 24 ÷ 6 = 4, 120 ÷ 24 = 5. The multiplier grows by 1 each step.
2. The next multiplier is 6: 120 × 6 = **720**.

### What comes next: 3, 6, 8, 16, 18, 36, ?
level: medium
options: 38 | 40 | 54 | 72
answer: a
check: 36 + (8 - 6)
1. 3 × 2 = 6, 6 + 2 = 8, 8 × 2 = 16, 16 + 2 = 18, 18 × 2 = 36.
2. The steps take turns: × 2, then + 2. After a × 2 comes a + 2.
3. Next term: 36 + 2 = **38**.
trap: 72 doubles again. Write the step over each gap and you see the two steps take turns.

## Two series woven together
Sometimes the terms jump up and down with no clear step. Then read the terms in the odd places (1st, 3rd, 5th...) as one series, and the terms in the even places (2nd, 4th, 6th...) as another. Each has its own simple rule. Count which place the missing term is in to know which rule to use.

```sim l08-diff
terms=4,30,7,26,10,22,13
look=alternate
```

### What comes next: 1, 10, 3, 20, 5, 30, 7, ?
level: easy
options: 9 | 35 | 40 | 45
answer: c
check: 30 + 10
sim: l08-diff terms=1,10,3,20,5,30,7 look=alternate
1. Odd places: 1, 3, 5, 7, going up by 2. Even places: 10, 20, 30, going up by 10.
2. The next term is the 8th, an even place: 30 + 10 = **40**.
trap: 9 continues the odd places, but the 8th term belongs to the even ones.

## Each term from the ones before
In some series each term is made from the two terms before it, most often by adding them: 2, 3, 5, 8, 13. This is called a Fibonacci-like series, after the best known one: 1, 1, 2, 3, 5, 8, 13. A quick sign: the differences are the series itself, shifted along.

A harder version adds the three terms before.

```sim l08-build
kind=a+b
a=2
d=3
```

### What comes next: 2, 3, 5, 8, 13, 21, ?
level: easy
options: 29 | 31 | 34 | 42
answer: c
check: 13 + 21
sim: l08-build kind=a+b a=2 d=3 count=6
1. 2 + 3 = 5, 3 + 5 = 8, 5 + 8 = 13, 8 + 13 = 21. Each term is the sum of the two before it.
2. Next term: 13 + 21 = **34**.

### What comes next: 1, 2, 3, 6, 11, 20, ?
level: hard
options: 31 | 35 | 37 | 40
answer: c
check: 6 + 11 + 20
1. Two terms before do not work: 2 + 3 = 5, not 6.
2. Try three: 1 + 2 + 3 = 6, 2 + 3 + 6 = 11, 3 + 6 + 11 = 20. Each term is the sum of the three before it.
3. Next term: 6 + 11 + 20 = **37**.

## Letter series
Turn each letter into its place in the alphabet (A = 1, B = 2 ... Z = 26), and a letter series becomes a number series. Find the jumps between the places, take the next jump, and turn the number back into a letter. If you go past Z, start again at A: subtract 26. If you go below A, add 26.

> tip Learn the anchors: E = 5, J = 10, O = 15, T = 20, Y = 25 (remember "EJOTY"). Every other letter is one or two away from one of them.

```sim l08-letters
start=2
gap=3
grow=0
```

### What comes next: B, E, H, K, ?
level: easy
options: M | N | O | P
answer: b
check: "ABCDEFGHIJKLMNOPQRSTUVWXYZ"["ABCDEFGHIJKLMNOPQRSTUVWXYZ".index("K") + 3]
sim: l08-letters start=2 gap=3 grow=0 count=4
1. As numbers: B = 2, E = 5, H = 8, K = 11. The jump is + 3 every time.
2. 11 + 3 = 14, and the 14th letter is **N**.

### What comes next: A, C, F, J, O, ?
level: medium
options: T | U | V | W
answer: b
check: "ABCDEFGHIJKLMNOPQRSTUVWXYZ"["ABCDEFGHIJKLMNOPQRSTUVWXYZ".index("O") + 6]
sim: l08-letters start=1 gap=2 grow=1
1. As numbers: 1, 3, 6, 10, 15. The jumps are + 2, + 3, + 4, + 5: they grow by 1.
2. The next jump is + 6: 15 + 6 = 21, the letter **U**.
trap: T (20) keeps the jump at + 5.

## Letters and numbers together
A term like A1 or 2B is two series written side by side: one for the letters and one for the numbers. Solve each one on its own and put the two answers back together. Pairs of letters like AZ work the same way: the first letters make one series, the second letters another.

### What comes next: A1, C3, E5, G7, ?
level: easy
options: H8 | I9 | I8 | J9
answer: b
check: "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[8] + str(7 + 2)
sim: l08-letters start=1 gap=2 grow=0 count=4
1. The letters: A, C, E, G, jumping + 2. Next is I.
2. The numbers: 1, 3, 5, 7, going up by 2. Next is 9.
3. Together: **I9**. Notice the number is the letter's own place: I is the 9th letter.

### What comes next: AZ, CX, EV, GT, ?
level: medium
options: HS | IR | IS | JR
answer: b
check: (lambda L: L[L.index("G") + 2] + L[L.index("T") - 2])("ABCDEFGHIJKLMNOPQRSTUVWXYZ")
sim: l08-letters start=26 gap=-2 grow=0 count=4
1. First letters: A, C, E, G, going forward by 2. Next is I.
2. Second letters: Z, X, V, T, going back by 2. Next is R.
3. Together: **IR**.

## The missing term and the wrong term
A missing term in the middle is found the same way as the next one: find the rule from the terms you have, then fill the gap. Check your answer by making sure the terms after the gap also fit.

A "wrong term" question gives a series with one term that breaks the rule. Write the differences: the wrong term spoils the two gaps next to it, while the rest stay steady. Find the rule from the good part, then see which term does not fit it.

```sim l08-diff
terms=2,5,10,17,26,38,50
```

### Find the missing term: 120, 99, 80, ?, 48
level: medium
options: 60 | 63 | 64 | 65
answer: b
check: 8 ** 2 - 1
1. 120 = 11² - 1, 99 = 10² - 1, 80 = 9² - 1, and 48 = 7² - 1.
2. The missing term is 8² - 1 = **63**.
3. Check with differences: 21, 19, 17, 15 go down by 2, so 80 - 17 = 63 and 63 - 15 = 48. Both fit.

### Which term is wrong: 2, 5, 10, 17, 26, 38, 50?
level: medium
options: 17 | 26 | 38 | 50
answer: c
check: [t[i] for t in [[2, 5, 10, 17, 26, 38, 50]] for i in range(7) if t[i] != (i + 1) ** 2 + 1][0]
sim: l08-diff terms=2,5,10,17,26,38,50
1. Differences: 3, 5, 7, 9, 12, 12. The odd numbers 3, 5, 7, 9 should go on 11, 13.
2. So after 26 should come 26 + 11 = 37, then 37 + 13 = 50. The 50 fits; the 38 does not.
3. The wrong term is **38**. (The rule is n² + 1: the sixth term is 36 + 1 = 37.)
trap: Two gaps look odd (the 12 and the 12). A wrong term always spoils the gap before it and the gap after it, so the wrong term is the one between the two odd gaps.

### Which term is wrong: 1, 2, 6, 15, 30, 56, 92?
level: hard
options: 6 | 15 | 30 | 56
answer: c
check: [t[i] for t in [[1, 2, 6, 15, 30, 56, 92]] for i in range(7) if t[i] != 1 + sum(k * k for k in range(i + 1))][0]
sim: l08-diff terms=1,2,6,15,30,56,92
1. Differences: 1, 4, 9, 15, 26, 36. The good ones are squares: 1, 4, 9, then 16, 25, 36.
2. So after 15 should come 15 + 16 = 31, then 31 + 25 = 56. The 56 fits; the 30 does not.
3. The wrong term is **30**.
