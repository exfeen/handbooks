title: Progressions

A progression is a list of numbers made by one fixed step. Add the same number each time and you have an arithmetic progression; multiply by the same number each time and you have a geometric one. Two formulas for each, the n-th term and the sum, answer nearly every question.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| AP n-th term | a + (n - 1)d | a term far down the list |
| AP number of terms | n = (last - first) ÷ d + 1 | "which term is 101", "how many numbers between" |
| AP sum | n(first + last)/2 = n(2a + (n - 1)d)/2 | adding the terms |
| A term from sums | n-th term = Sₙ - Sₙ₋₁ | the sum of n terms is given as a formula |
| Arithmetic means | d = (b - a)/(k + 1) for k means between a and b | "insert 4 means between 3 and 23" |
| GP n-th term | a × rⁿ⁻¹ | a term far down the list |
| GP sum | a(rⁿ - 1)/(r - 1) | adding n terms |
| GP endless sum | a/(1 - r), only when r is between -1 and 1 | "8 + 4 + 2 + ... for ever" |
| Arithmetic mean | (a + b)/2 | the middle of an AP of three |
| Geometric mean | √(ab) | the middle of a GP of three |
| Harmonic mean | 2ab/(a + b) | average speed over equal distances |
| Means together | AM ≥ GM ≥ HM, and GM² = AM × HM | any two of the three are given |

> remember Words first: A **sequence** is a list of numbers in order; each one is a **term**. In an **arithmetic progression** (AP) each term is the one before plus a fixed **common difference** d. In a **geometric progression** (GP) each term is the one before times a fixed **common ratio** r. **a** is the first term, **n** the number of terms, **Sₙ** the sum of the first n terms.

## Arithmetic progressions: the n-th term
In 3, 7, 11, 15, ... each term is 4 more than the last, so d = 4. To reach the 2nd term from the 1st you add d once; to reach the 3rd you add it twice. To reach the n-th term you add it n - 1 times:

n-th term = a + (n - 1)d. So the 20th term of 3, 7, 11, ... is 3 + 19 × 4 = 79.

Turn it round to count terms: if the last term is l, then l = a + (n - 1)d, so **n = (l - a)/d + 1**. The "+ 1" is there because counting the steps between terms gives one less than the number of terms, like the gaps between fence posts.

```sim q13-ap
a=3
d=4
n=8
```

### What is the 20th term of 3, 7, 11, 15, ...?
level: easy
options: 76 | 79 | 80 | 83
answer: b
check: 3 + 19 * 4
sim: q13-ap a=3 d=4 n=20
1. a = 3 and d = 7 - 3 = 4.
2. 20th term = a + 19d = 3 + 19 × 4 = 3 + 76 = **79**.
trap: 83 uses 20d instead of 19d. The first term already counts as one.

### Which term of 5, 9, 13, ... is 101?
level: easy
options: 23rd | 24th | 25th | 26th
answer: c
check: (101 - 5) / 4 + 1
1. a = 5, d = 4. Solve 5 + (n - 1) × 4 = 101.
2. (n - 1) × 4 = 96, so n - 1 = 24 and n = **25**: the 25th term.

### How many two-digit numbers are divisible by 7?
level: medium
options: 12 | 13 | 14 | 15
answer: b
check: len([k for k in range(10, 100) if k % 7 == 0])
1. The smallest two-digit multiple of 7 is 14; the largest is 98.
2. They form an AP: 14, 21, ..., 98 with d = 7.
3. n = (98 - 14)/7 + 1 = 12 + 1 = **13**.
trap: 12 forgets the "+ 1": it counts the gaps, not the numbers.

### The 4th term of an AP is 14 and the 9th term is 34. What is the 20th term?
level: medium
options: 74 | 76 | 78 | 80
answer: c
check: (14 - 3 * ((34 - 14) / 5)) + 19 * ((34 - 14) / 5)
1. From the 4th term to the 9th is 5 steps, and it rises 34 - 14 = 20. So d = 20 ÷ 5 = 4.
2. The 4th term is a + 3d: a = 14 - 12 = 2.
3. 20th term = 2 + 19 × 4 = **78**.

## Arithmetic progressions: the sum
Write the sum forwards and backwards, one under the other: 3 + 7 + 11 + 15 and 15 + 11 + 7 + 3. Add each pair: every pair is 18, first + last. There are n pairs, and that is two copies of the sum. So:

**Sₙ = n(first + last)/2**, or with the last term written out, Sₙ = n(2a + (n - 1)d)/2.

In the picture the terms are a blue staircase. Press play and an upside-down copy drops on top: every column becomes first + last tall, so the two copies fill a rectangle n wide.

Another way to say it: the average of an AP is the average of its first and last terms, and the sum is the count times the average.

```sim q13-ap
a=2
d=3
n=10
```

### What is the sum of the first 15 terms of 2, 5, 8, ...?
level: easy
options: 330 | 345 | 360 | 690
answer: b
check: sum(2 + 3 * k for k in range(15))
sim: q13-ap a=2 d=3 n=15
1. a = 2, d = 3. The 15th term is 2 + 14 × 3 = 44.
2. Sum = 15 × (2 + 44)/2 = 15 × 23 = **345**.
trap: 690 forgets to halve: that is two copies of the sum.

### What is the sum of all the odd numbers between 50 and 100?
level: medium
options: 1,825 | 1,875 | 1,900 | 3,750
answer: b
check: sum(range(51, 100, 2))
1. The odd numbers run 51, 53, ..., 99, an AP with d = 2.
2. Number of terms: (99 - 51)/2 + 1 = 25.
3. Sum = 25 × (51 + 99)/2 = 25 × 75 = **1,875**.

### The sum of the first n terms of an AP is 3n² + 2n. What is its 10th term?
level: hard
options: 57 | 59 | 61 | 320
answer: b
check: (3 * 10 ** 2 + 2 * 10) - (3 * 9 ** 2 + 2 * 9)
1. The 10th term is what the sum of 10 terms has that the sum of 9 terms has not: T₁₀ = S₁₀ - S₉.
2. S₁₀ = 300 + 20 = 320. S₉ = 243 + 18 = 261.
3. T₁₀ = 320 - 261 = **59**.
trap: 320 is the sum of ten terms, not the tenth term.

### A man saves 200 rupees in the first month and, each month after, 50 rupees more than the month before. After how many months have his savings reached 8,250 rupees?
level: hard
options: 12 | 14 | 15 | 16
answer: c
check: [n for n in range(1, 50) if n * (2 * 200 + (n - 1) * 50) / 2 == 8250][0]
sim: q13-ap a=4 d=1 n=15
1. The monthly savings form an AP: a = 200, d = 50. The total after n months is Sₙ = n(400 + (n - 1) × 50)/2.
2. Set it equal: n(350 + 50n)/2 = 8,250, so 50n² + 350n = 16,500, and dividing by 50: n² + 7n - 330 = 0.
3. Factorise: (n + 22)(n - 15) = 0. A count of months cannot be negative, so n = **15**.
4. Check: month 15 saves 200 + 14 × 50 = 900, and 15 × (200 + 900)/2 = 8,250.
why: The picture uses 4, 5, 6 ... (the savings in fifties) so it fits on the screen. The shape is the same.

## Inserting arithmetic means
"Insert k arithmetic means between a and b" means: fill in k numbers so that a, the k numbers and b form one AP. There are k + 2 terms, so k + 1 equal steps from a to b:

d = (b - a)/(k + 1).

The middle of three numbers in an AP is their **arithmetic mean** (AM): if a, m, b is an AP then m - a = b - m, so m = (a + b)/2, the ordinary average.

### Four arithmetic means are inserted between 3 and 23. What is the third of them?
level: medium
options: 11 | 13 | 15 | 17
answer: c
check: 3 + 3 * (23 - 3) / 5
sim: q13-ap a=3 d=4 n=6
1. With 4 means there are 6 terms and 5 steps: d = (23 - 3)/5 = 4.
2. The list is 3, 7, 11, 15, 19, 23. The means are 7, 11, 15, 19.
3. The third mean is **15**.
trap: 11 is the third term of the whole list, but the question counts the means only.

## Geometric progressions
In 3, 6, 12, 24, ... each term is twice the one before, so r = 2. Reaching the n-th term takes n - 1 multiplications by r:

n-th term = a × rⁿ⁻¹.

For the sum, write S = a + ar + ar² + ... + arⁿ⁻¹. Multiply by r: rS = ar + ar² + ... + arⁿ. Take the first from the second: almost everything cancels, and rS - S = arⁿ - a. So:

**Sₙ = a(rⁿ - 1)/(r - 1)**.

```sim q13-gp
a=3
r=2
n=6
```

### What is the 8th term of 3, 6, 12, 24, ...?
level: easy
options: 48 | 192 | 384 | 768
answer: c
check: 3 * 2 ** 7
sim: q13-gp a=3 r=2 n=8
1. a = 3, r = 6 ÷ 3 = 2.
2. 8th term = 3 × 2⁷ = 3 × 128 = **384**.
trap: 768 uses 2⁸. The first term has had no multiplications yet.

### What is the sum of the first 6 terms of 2, 6, 18, ...?
level: medium
options: 486 | 728 | 1,456 | 2,186
answer: b
check: sum(2 * 3 ** k for k in range(6))
sim: q13-gp a=2 r=3 n=6
1. a = 2, r = 3.
2. S₆ = 2 × (3⁶ - 1)/(3 - 1) = 2 × 728/2 = **728**.
3. Check by adding: 2 + 6 + 18 + 54 + 162 + 486 = 728.
trap: 486 is the 6th term, not the sum.

### The 3rd term of a GP is 12 and the 6th term is 96. What is the 10th term?
level: medium
options: 768 | 1,024 | 1,536 | 3,072
answer: c
check: round(12 / round((96 / 12) ** (1 / 3)) ** 2 * round((96 / 12) ** (1 / 3)) ** 9)
sim: q13-gp a=3 r=2 n=10
1. From the 3rd term to the 6th is three multiplications: r³ = 96 ÷ 12 = 8, so r = 2.
2. The 3rd term is ar² = 12, so a = 12 ÷ 4 = 3.
3. 10th term = 3 × 2⁹ = 3 × 512 = **1,536**.

## The endless sum of a GP
If the ratio is between -1 and 1, the terms keep shrinking: 8 + 4 + 2 + 1 + ... Each new piece fills a fixed share of the gap that is left, so the total creeps towards a limit but never passes it. In the formula, rⁿ gets as small as you like, so a(1 - rⁿ)/(1 - r) heads for:

**S = a/(1 - r)**. For 8 + 4 + 2 + ..., S = 8/(1 - 1/2) = 16.

If r is 1 or more, the terms do not shrink and the sum grows without end. Press play and watch the pieces fill the strip.

```sim q13-forever
a=8
r=1/2
```

### What is the sum of 8 + 4 + 2 + 1 + ... for ever?
level: easy
options: 14 | 15 | 16 | 32
answer: c
check: 8 / (1 - 1 / 2)
sim: q13-forever a=8 r=1/2
1. a = 8 and r = 1/2, which is between -1 and 1, so the sum is finite.
2. S = 8/(1 - 1/2) = 8 ÷ 1/2 = **16**.

### Write 0.777... (7 repeating for ever) as a fraction.
level: medium
options: 7/10 | 77/100 | 70/99 | 7/9
answer: d
check: Fraction(7, 10) / (1 - Fraction(1, 10))
1. 0.777... = 7/10 + 7/100 + 7/1000 + ..., a GP with a = 7/10 and r = 1/10.
2. S = (7/10)/(1 - 1/10) = (7/10)/(9/10) = **7/9**.
shortcut: One digit repeating for ever is that digit over 9: 0.333... = 3/9 = 1/3.

### A ball is dropped from 10 m. Each time it lands it bounces back to 3/5 of the height it fell from. How far does it travel in all before it comes to rest?
level: hard
options: 25 m | 30 m | 40 m | 50 m
answer: c
check: 10 + 2 * (10 * 3 / 5) / (1 - 3 / 5)
sim: q13-forever a=6 r=3/5
1. First it falls 10 m.
2. Then each bounce goes up and comes down the same height: 6 m, 3.6 m, 2.16 m, ... a GP with a = 6 and r = 3/5.
3. The heights add to 6/(1 - 3/5) = 6 ÷ 2/5 = 15 m, and each is travelled twice: 30 m.
4. Total = 10 + 30 = **40 m**.
trap: 25 m counts each bounce once. The ball goes up and comes back down.

## Arithmetic, geometric and harmonic means
For two positive numbers a and b:

- **Arithmetic mean** AM = (a + b)/2: the middle of the AP a, AM, b.
- **Geometric mean** GM = √(ab): the middle of the GP a, GM, b, since GM/a = b/GM gives GM² = ab.
- **Harmonic mean** HM = 2ab/(a + b): it is the average speed when equal distances are covered at speeds a and b.

Multiply AM and HM: (a + b)/2 × 2ab/(a + b) = ab = GM². So **GM² = AM × HM**, and the three are always in the order AM ≥ GM ≥ HM, all equal only when a = b. The picture shows why AM ≥ GM: the AM is the radius of the half circle on a + b, and the GM is a half chord, which can never be taller than the radius.

```sim q13-means
a=4
b=16
```

### What is the geometric mean of 4 and 16?
level: easy
options: 6 | 8 | 10 | 12
answer: b
check: sqrt(4 * 16)
sim: q13-means a=4 b=16
1. GM = √(4 × 16) = √64 = **8**.
2. Check: 4, 8, 16 is a GP with ratio 2.
trap: 10 is the arithmetic mean.

### The arithmetic mean of two numbers is 13 and their geometric mean is 12. What are the numbers?
level: medium
options: 6 and 20 | 8 and 18 | 9 and 17 | 12 and 14
answer: b
check: [x for x in range(1, 14) if x * (2 * 13 - x) == 12 ** 2] == [8]
sim: q13-means a=8 b=18
1. AM = 13 means a + b = 26. GM = 12 means ab = 144.
2. Two numbers that add to 26 and multiply to 144: 8 and 18.
3. Check: (8 + 18)/2 = 13 and √(8 × 18) = √144 = 12. The numbers are **8 and 18**.
why: Every option adds to 26, so only the product decides.

### The arithmetic mean of two numbers is 25 and their harmonic mean is 16. What is their geometric mean?
level: hard
options: 18 | 20 | 20.5 | 22
answer: b
check: sqrt(25 * 16)
sim: q13-means a=10 b=40
1. GM² = AM × HM = 25 × 16 = 400.
2. GM = √400 = **20**.
3. (The numbers are 10 and 40: AM 25, GM 20, HM 800/50 = 16.)
trap: 20.5 is the plain average of 25 and 16, which is not how the means combine.
