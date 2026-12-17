title: HCF and LCM

The HCF of some numbers is the biggest number that goes into all of them; the LCM is the smallest number they all go into. Break the numbers into primes and both fall out at once: the HCF takes what they share, the LCM takes everything.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| HCF by primes | multiply the primes they share, each to its smallest power | the numbers are easy to break into primes |
| LCM by primes | multiply every prime that appears, each to its largest power | the same |
| HCF by division | divide, then divide the divisor by the remainder, until the remainder is 0 | the numbers are big or hard to factorise |
| Two numbers | HCF × LCM = first number × second number | one of the four is missing |
| HCF of fractions | HCF of the tops ÷ LCM of the bottoms | fractions, in lowest terms |
| LCM of fractions | LCM of the tops ÷ HCF of the bottoms | the same |
| Things happening together | LCM of the gaps | bells, lights, runners on a track |
| Cutting into equal pieces | HCF of the lengths | ropes, tiles, rows, the biggest equal share |
| Least number, same remainder r | LCM + r | "leaves remainder 4 in each case" |
| Divisor minus remainder the same (k) | LCM - k | "remainders 3, 4, 5 on 5, 6, 7" |
| Greatest number, same remainder | HCF of the differences | "divides 43, 91 and 183 leaving the same remainder" |

> remember Words first: A **factor** of a number divides it exactly: 6 is a factor of 18. A **multiple** of a number is that number times a whole number: 18 is a multiple of 6. A **common factor** divides every one of the numbers; a **common multiple** is a multiple of every one. **HCF** (highest common factor, also called GCD, greatest common divisor) is the largest common factor. **LCM** (lowest, or least, common multiple) is the smallest common multiple. A **prime** has no factors but 1 and itself.

## HCF and LCM from prime factors
Break each number into primes. 36 = 2 × 2 × 3 × 3 and 84 = 2 × 2 × 3 × 7.

- A common factor can only use primes that both numbers have, and no more copies than either has. They share 2, 2 and 3, so the HCF is 2 × 2 × 3 = **12**.
- A common multiple must contain all of 36 and all of 84. The smallest way: take the shared part once, plus what is left of each: 12 × 3 (left of 36) × 7 (left of 84) = **252**.

So the rule: HCF uses each shared prime to its **smallest** power; LCM uses every prime to its **largest** power. In the picture, the HCF is the middle of the two circles and the LCM is everything in the picture.

```sim q03-venn
a=36
b=84
```

### What is the HCF of 36 and 84?
level: easy
options: 6 | 12 | 18 | 252
answer: b
check: gcd(36, 84)
sim: q03-venn a=36 b=84
1. 36 = 2² × 3² and 84 = 2² × 3 × 7.
2. Shared primes, each to the smaller power: 2² and 3¹.
3. HCF = 4 × 3 = **12**.
trap: 252 is the LCM. Read the question twice.

### What is the LCM of 12, 18 and 30?
level: easy
options: 60 | 90 | 180 | 360
answer: c
check: lcm(12, 18, 30)
1. 12 = 2² × 3, 18 = 2 × 3², 30 = 2 × 3 × 5.
2. Every prime to its largest power: 2², 3² and 5.
3. LCM = 4 × 9 × 5 = **180**.
trap: 360 is a common multiple but not the least one. 12 × 18 × 30 is a common multiple too, and far too big.

## HCF by the division method
When numbers are big, finding their primes is slow. The division method needs only division:

1. Divide the bigger number by the smaller.
2. Divide the old divisor by the remainder.
3. Repeat until the remainder is 0. The last divisor is the HCF.

Why it works: take 84 and 60. Any number that divides both 84 and 60 also divides 84 - 60 = 24, the remainder. So the common factors of (84, 60) are exactly the common factors of (60, 24). Keep shrinking: (60, 24) has the same common factors as (24, 12), and 12 divides 24 exactly, so the HCF is 12. In the picture, each step cuts the biggest squares it can off a rectangle; the last square fits every piece before it exactly.

```sim q03-euclid
a=84
b=60
```

### What is the HCF of 1,517 and 902?
level: medium
options: 31 | 37 | 41 | 43
answer: c
check: gcd(1517, 902)
sim: q03-euclid a=1517 b=902
1. 1,517 = 1 × 902 + 615.
2. 902 = 1 × 615 + 287.
3. 615 = 2 × 287 + 41.
4. 287 = 7 × 41 + 0. The remainder is 0, so the HCF is the last divisor: **41**.
why: 1,517 = 37 × 41 and 902 = 22 × 41, but nobody spots that at a glance. Division finds it without guessing.

## HCF × LCM = the product of the two numbers
Look at the two circles again, and think of each part as the product of the primes in it. The HCF is the middle. The LCM is left × middle × right. So HCF × LCM is middle × left × middle × right. And a × b is (left × middle) × (middle × right): exactly the same primes. So for **two** numbers:

HCF × LCM = a × b. For 36 and 84: 12 × 252 = 3,024 = 36 × 84.

It follows that each number is a multiple of the HCF: if the HCF is h, the numbers are h × x and h × y, where x and y are co-prime (they share nothing more), and the LCM is h × x × y.

> trap Only for two numbers: HCF × LCM = product is true for two numbers. For three numbers it fails: 2, 4 and 8 have HCF 2 and LCM 8, and 2 × 8 is not 2 × 4 × 8.

### The HCF of two numbers is 12 and their LCM is 360. One of the numbers is 72. What is the other?
level: easy
options: 48 | 60 | 72 | 90
answer: b
check: 12 * 360 / 72
sim: q03-venn a=72 b=60
1. HCF × LCM = product of the two numbers: 12 × 360 = 72 × other.
2. Other = 4,320 ÷ 72 = **60**.
3. Check: 60 = 2² × 3 × 5 and 72 = 2³ × 3². Shared: 2² × 3 = 12. All: 2³ × 3² × 5 = 360.

### Two numbers are in the ratio 3 : 4 and their HCF is 5. What is their LCM?
level: easy
options: 20 | 35 | 60 | 120
answer: c
check: lcm(3 * 5, 4 * 5)
sim: q03-venn a=15 b=20
1. The ratio is 3 : 4 and 3 and 4 share nothing, so the numbers are 3 × 5 = 15 and 4 × 5 = 20.
2. LCM = HCF × 3 × 4 = 5 × 12 = **60**.

### The product of two numbers is 2,028 and their HCF is 13. How many such pairs of numbers are there?
level: hard
options: 1 | 2 | 3 | 4
answer: b
check: len([x for x in range(1, 13) if 12 % x == 0 and x < 12 // x and gcd(x, 12 // x) == 1])
1. Write the numbers as 13x and 13y, with x and y co-prime.
2. 13x × 13y = 2,028, so 169xy = 2,028 and xy = 12.
3. Pairs with product 12: (1, 12), (2, 6), (3, 4). But 2 and 6 share 2, which would make the HCF 26, so drop them.
4. That leaves (1, 12) and (3, 4), the numbers 13 and 156, or 39 and 52: **2** pairs.
trap: 3 counts (2, 6), whose HCF is 26, not 13.

## HCF and LCM of fractions
First write each fraction in lowest terms. Then:

- **HCF** = HCF of the numerators ÷ LCM of the denominators.
- **LCM** = LCM of the numerators ÷ HCF of the denominators.

Why: the LCM of fractions is the smallest fraction that each one divides into a whole number of times. For 1/2, 3/4 and 5/6, the answer must contain each numerator (so its top is a multiple of 1, 3 and 5) and must not be cut finer than any denominator allows (so its bottom divides 2, 4 and 6). Biggest bottom, smallest top: LCM(1, 3, 5)/HCF(2, 4, 6) = 15/2. Check: 15/2 ÷ 3/4 = 10, a whole number. The HCF works the same way turned round.

### What is the HCF of 2/3, 4/9 and 8/15?
level: medium
options: 2/45 | 8/45 | 2/3 | 8/3
answer: a
check: Fraction(gcd(2, 4, 8), lcm(3, 9, 15))
1. HCF of the numerators 2, 4, 8 is 2.
2. LCM of the denominators 3, 9, 15 is 45.
3. HCF = **2/45**. Check: 2/3 ÷ 2/45 = 15, a whole number.
trap: 8/45 takes the LCM on top; the HCF must be small enough to go into every fraction.

### What is the LCM of 1/2, 3/4 and 5/6?
level: medium
options: 1/12 | 15/4 | 15/2 | 15
answer: c
check: Fraction(lcm(1, 3, 5), gcd(2, 4, 6))
1. LCM of the numerators 1, 3, 5 is 15.
2. HCF of the denominators 2, 4, 6 is 2.
3. LCM = **15/2**. Check: 15/2 ÷ 1/2 = 15, 15/2 ÷ 3/4 = 10 and 15/2 ÷ 5/6 = 9. All whole.

## Things that happen together: LCM
Bells, traffic lights and runners on a round track repeat at fixed gaps. A bell that rings every 9 minutes rings at 9, 18, 27 ... its multiples. Two or more ring together at their common multiples, and the first time after the start is the LCM. After that the pattern repeats every LCM. Press play.

```sim q03-bells
a=9
b=12
c=15
unit=min
```

### Three bells ring every 9, 12 and 15 minutes. They ring together at 8:00. When do they next ring together?
level: easy
options: 10:00 | 10:30 | 11:00 | 12:00
answer: c
check: f"{8 + lcm(9, 12, 15) // 60}:00"
sim: q03-bells a=9 b=12 c=15 unit=min
1. They ring together again after LCM(9, 12, 15) minutes.
2. 9 = 3², 12 = 2² × 3, 15 = 3 × 5. LCM = 4 × 9 × 5 = 180 minutes = 3 hours.
3. 8:00 + 3 hours = **11:00**.

### Four lights flash every 2, 4, 6 and 8 seconds. They flash together at the start. How many more times do they flash together in the next 30 minutes?
level: medium
options: 74 | 75 | 76 | 150
answer: b
check: 30 * 60 // lcm(2, 4, 6, 8)
sim: q03-bells a=4 b=6 c=8 unit=s
1. They flash together every LCM(2, 4, 6, 8) = 24 seconds.
2. 30 minutes = 1,800 seconds, and 1,800 ÷ 24 = **75**.
trap: 76 counts the flash at the start too, which the question leaves out.

### What is the smallest four-digit number that is divisible by 12, 15, 20 and 35?
level: medium
options: 1,050 | 1,260 | 1,680 | 2,100
answer: b
check: -(-1000 // lcm(12, 15, 20, 35)) * lcm(12, 15, 20, 35)
1. A number divisible by all four is a multiple of their LCM: 12 = 2² × 3, 15 = 3 × 5, 20 = 2² × 5, 35 = 5 × 7, so LCM = 4 × 3 × 5 × 7 = 420.
2. Multiples of 420: 420, 840, 1,260 ...
3. The first with four digits is **1,260**.

### What is the largest four-digit number that is divisible by 15, 25, 40 and 75?
level: medium
options: 9,000 | 9,600 | 9,800 | 9,975
answer: b
check: 9999 // lcm(15, 25, 40, 75) * lcm(15, 25, 40, 75)
1. 15 = 3 × 5, 25 = 5², 40 = 2³ × 5, 75 = 3 × 5². LCM = 8 × 3 × 25 = 600.
2. 9,999 ÷ 600 = 16 remainder 399.
3. 9,999 - 399 = **9,600** = 16 × 600.
trap: 9,975 divides by 15, 25 and 75 but not by 40.

## Cutting into equal pieces: HCF
When something has to be cut, packed or tiled into equal parts with nothing left over, the size of a part must divide every length: a common factor. The biggest possible part is the HCF. A square tile fits a floor with no gap only when its side divides both the length and the width. Move the tile size and watch the red gaps.

```sim q03-tiles
a=24
b=18
s=4
```

### Three ropes are 42 m, 49 m and 63 m long. They are cut into pieces of equal length with nothing wasted. What is the longest each piece can be?
level: easy
options: 6 m | 7 m | 9 m | 21 m
answer: b
check: gcd(42, 49, 63)
1. The piece length must divide 42, 49 and 63, so it is a common factor.
2. 42 = 2 × 3 × 7, 49 = 7², 63 = 3² × 7. The only shared prime is 7.
3. HCF = **7 m**.

### A floor is 6 m 24 cm long and 4 m 32 cm wide. It is covered with the largest square tiles that fit exactly. How many tiles are needed?
level: medium
options: 96 | 108 | 117 | 130
answer: c
check: (624 // gcd(624, 432)) * (432 // gcd(624, 432))
sim: q03-tiles a=624 b=432 s=48
1. In centimetres the floor is 624 by 432.
2. The tile side is HCF(624, 432). 624 = 432 + 192, 432 = 2 × 192 + 48, 192 = 4 × 48. HCF = 48 cm.
3. Tiles along the length: 624 ÷ 48 = 13. Along the width: 432 ÷ 48 = 9.
4. Tiles = 13 × 9 = **117**.
trap: Turn both lengths into the same unit before you look for the HCF.

## Remainder problems
Three kinds come up again and again. Each is an LCM or HCF question in disguise.

- **Least number leaving the same remainder r** on division by several numbers: it is a common multiple plus r. The least is LCM + r.
- **Different remainders, but divisor minus remainder is the same k** every time (5 leaves 3, 6 leaves 4, 7 leaves 5: each time 2 short): the number is k short of a common multiple, so it is LCM - k.
- **Greatest number that divides several numbers leaving the same remainder**: if 43 and 91 leave the same remainder on division by d, then their difference 91 - 43 is a whole number of d's, because the remainders cancel. So d divides every difference, and the greatest such d is the HCF of the differences.

### What is the smallest two-digit number that leaves a remainder of 4 when divided by 6, by 9 and by 12?
level: medium
options: 36 | 40 | 76 | 112
answer: b
check: lcm(6, 9, 12) + 4
1. The number minus 4 must divide by 6, 9 and 12, so it is a multiple of LCM(6, 9, 12) = 36.
2. The numbers are 4, 40, 76, ... (36k + 4). 4 has only one digit.
3. The smallest two-digit one is **40**.
trap: 36 itself leaves remainder 0, not 4.

### What is the least number which, when divided by 5, 6 and 7, leaves remainders 3, 4 and 5?
level: hard
options: 208 | 210 | 212 | 418
answer: a
check: lcm(5, 6, 7) - 2
1. Look at divisor minus remainder: 5 - 3 = 2, 6 - 4 = 2, 7 - 5 = 2. Each time the number is 2 short of a multiple.
2. So the number + 2 is a multiple of 5, 6 and 7, whose LCM is 210.
3. The least number is 210 - 2 = **208**. Check: 208 = 5 × 41 + 3 = 6 × 34 + 4 = 7 × 29 + 5.

### What is the greatest number that divides 43, 91 and 183 and leaves the same remainder each time?
level: hard
options: 4 | 7 | 9 | 13
answer: a
check: gcd(91 - 43, 183 - 91, 183 - 43)
1. If they leave the same remainder, the remainders cancel in the differences, so the number divides every difference.
2. Differences: 91 - 43 = 48, 183 - 91 = 92, 183 - 43 = 140.
3. HCF(48, 92, 140) = **4**. Check: 43, 91 and 183 each leave 3.

### What is the greatest number that divides 1,657 and 2,037 leaving remainders 6 and 5?
level: hard
options: 123 | 127 | 235 | 305
answer: b
check: gcd(1657 - 6, 2037 - 5)
sim: q03-euclid a=2032 b=1651
1. Take the remainders away: the number divides 1,657 - 6 = 1,651 and 2,037 - 5 = 2,032 exactly.
2. HCF by division: 2,032 = 1 × 1,651 + 381; 1,651 = 4 × 381 + 127; 381 = 3 × 127 + 0.
3. The greatest number is **127**.
