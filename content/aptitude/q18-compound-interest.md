title: Compound Interest

Compound interest is simple interest where each year's interest is added to the principal before the next year starts, so the interest itself earns interest. Every question comes down to one line: amount = P × (1 + R/100)ⁿ.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| Amount | A = P × (1 + R/100)ⁿ | interest is added once a year |
| Compound interest | CI = A - P | the interest alone is wanted |
| Half-yearly | rate R/2, time 2n | "compounded half-yearly" |
| Quarterly | rate R/4, time 4n | "compounded quarterly" |
| CI - SI for 2 years | P × (R/100)² | the difference is given or wanted |
| CI - SI for 3 years | P × (R/100)² × (3 + R/100) | the difference is given or wanted |
| Two amounts a year apart | R = (later - earlier)/earlier × 100 | "becomes X in 2 years and Y in 3" |
| Effective yearly rate | ((1 + r/100)ᵏ - 1) × 100 | r% added k times a year |
| Growth | P × (1 + R/100)ⁿ | population, prices |
| Depreciation | P × (1 - R/100)ⁿ | value that falls each year |
| Becomes x times in t years | x² times in 2t, x³ times in 3t | doubling and tripling |
| Values a year apart | each is (1 + R/100) times the one before | working backwards |

> remember Words first: **Compounding** means adding the interest to the principal, so that it earns interest too. **Compounded annually** means the interest is added once a year. **Half-yearly** means twice a year, and **quarterly** means four times a year (every 3 months). The **effective rate** is the simple yearly rate that would give the same amount in one year. **Depreciation** is a fall in value each year.

## Interest on interest
Lend Rs 10,000 at 10% a year. After year 1 you have earned Rs 1,000 and the amount is Rs 11,000. With simple interest, year 2 adds another Rs 1,000. With compound interest, year 2 is worked out on Rs 11,000, so it adds Rs 1,100. The extra Rs 100 is 10% of the first year's interest: interest on interest.

Each year the money is multiplied by the same number, 1 + R/100. At 10% that is 1.1, so after n years:

A = P × (1 + R/100)ⁿ, and CI = A - P

In the drawing, the yellow blocks are what simple interest would give, one per year. The red block on top is the interest on interest, and it grows faster each year. Press play.

```sim q18-grow
P=10000
R=10
n=3
```

> tip Easy multipliers: 1.1² = 1.21 and 1.1³ = 1.331. 1.05² = 1.1025 and 1.05³ = 1.157625. 1.2² = 1.44. Knowing these saves a lot of working.

### What is the compound interest on Rs 10,000 at 10% per annum for 2 years, compounded annually?
level: easy
options: Rs 2,000 | Rs 2,100 | Rs 2,200 | Rs 2,310
answer: b
check: 10000 * (1 + 10 / 100) ** 2 - 10000
sim: q18-grow P=10000 R=10 n=2
1. Year 1: 10% of 10,000 = 1,000. Amount 11,000.
2. Year 2: 10% of 11,000 = 1,100. Amount 12,100.
3. CI = 12,100 - 10,000 = **Rs 2,100**.
trap: Rs 2,000 is the simple interest. The second year earns on 11,000, not 10,000.

### What does Rs 8,000 amount to in 3 years at 5% per annum, compounded annually?
level: easy
options: Rs 9,200 | Rs 9,240 | Rs 9,261 | Rs 9,600
answer: c
check: 8000 * (1 + 5 / 100) ** 3
sim: q18-grow P=8000 R=5 n=3
1. Each year multiplies by 1.05. 5% is 1/20, so 1.05 = 21/20.
2. A = 8,000 × (21/20)³ = 8,000 × 9,261/8,000 = **Rs 9,261**.
shortcut: 8,000 = 20³, so the 20s cancel and only 21³ = 9,261 is left.

### What is the compound interest on Rs 15,625 at 4% per annum for 3 years?
level: medium
options: Rs 1,875 | Rs 1,951 | Rs 1,980 | Rs 2,000
answer: b
check: 15625 * (1 + 4 / 100) ** 3 - 15625
sim: q18-grow P=15625 R=4 n=3
1. 4% = 1/25, so each year multiplies by 26/25. And 15,625 = 25³.
2. A = 25³ × (26/25)³ = 26³ = 17,576.
3. CI = 17,576 - 15,625 = **Rs 1,951**.
trap: Rs 1,875 is the simple interest, 15,625 × 4 × 3/100.

## Finding the principal, the rate or the time
The same line, A = P × (1 + R/100)ⁿ, can be turned round.

- Principal: P = A ÷ (1 + R/100)ⁿ. Divide by the multiplier as many times as there are years.
- Rate: find A/P, then ask which number multiplied by itself n times gives it. If A/P = 1.21 and n = 2, the yearly multiplier is 1.1, so R = 10%.
- Time: keep multiplying by (1 + R/100) until you reach A/P, and count the years.

### What sum amounts to Rs 13,310 in 3 years at 10% per annum compound interest?
level: easy
options: Rs 9,000 | Rs 10,000 | Rs 10,500 | Rs 11,000
answer: b
check: 13310 / (1 + 10 / 100) ** 3
sim: q18-grow P=10000 R=10 n=3
1. A = P × 1.1³ = P × 1.331.
2. P = 13,310 ÷ 1.331 = **Rs 10,000**.

### At what rate per annum will Rs 6,400 amount to Rs 7,744 in 2 years, compounded annually?
level: medium
options: 8% | 10% | 10.5% | 12%
answer: b
check: (sqrt(7744 / 6400) - 1) * 100
sim: q18-grow P=6400 R=10 n=2
1. A/P = 7,744/6,400 = 1.21.
2. Over 2 years the multiplier is used twice, and 1.1 × 1.1 = 1.21. So the yearly multiplier is 1.1.
3. 1.1 means **10%**.
trap: 10.5% halves the total growth of 21%, which is how simple interest works, not compound.

### In how many years will Rs 2,000 amount to Rs 2,662 at 10% per annum compound interest?
level: medium
options: 2 | 2.5 | 3 | 4
answer: c
check: round(log(2662 / 2000) / log(1.1), 6)
sim: q18-grow P=2000 R=10 n=3
1. A/P = 2,662/2,000 = 1.331.
2. Multiply by 1.1 until you reach it: 1.1, 1.21, 1.331. That is 3 steps.
3. So **3** years.

### A sum becomes Rs 2,420 in 2 years and Rs 2,662 in 3 years at compound interest. What is the sum?
level: hard
options: Rs 1,800 | Rs 2,000 | Rs 2,100 | Rs 2,200
answer: b
check: 2420 / (2662 / 2420) ** 2
sim: q18-grow P=2000 R=10 n=3
1. From year 2 to year 3 the amount grows by 2,662 - 2,420 = 242. That is one year's interest on 2,420.
2. Rate = 242/2,420 × 100 = 10%.
3. Go back 2 years from 2,420: P = 2,420 ÷ 1.1² = 2,420 ÷ 1.21 = **Rs 2,000**.
trap: Taking off 2 × 242 = 484 treats the interest as simple. Each earlier year's interest is smaller.

## Half-yearly and quarterly compounding
If interest is added twice a year, the bank does not give the full yearly rate each time. It gives half the rate, twice. At 20% a year compounded half-yearly, you get 10% every 6 months.

- Half-yearly: rate R/2, number of times 2n.
- Quarterly: rate R/4, number of times 4n.

Because the interest is added sooner, it starts earning sooner, so the amount is a little more than with yearly compounding at the same rate. Switch between yearly, half-yearly and quarterly in the drawing and watch the steps.

```sim q18-often
P=16000
R=20
n=1
every=half-yearly
```

### What is the compound interest on Rs 16,000 for 1 year at 20% per annum, compounded half-yearly?
level: medium
options: Rs 3,200 | Rs 3,280 | Rs 3,360 | Rs 3,520
answer: c
check: 16000 * (1 + 10 / 100) ** 2 - 16000
sim: q18-often P=16000 R=20 n=1 every=half-yearly
1. Half-yearly: the rate is 20/2 = 10% each half year, and 1 year has 2 halves.
2. A = 16,000 × 1.1² = 16,000 × 1.21 = 19,360.
3. CI = 19,360 - 16,000 = **Rs 3,360**.
trap: Rs 3,200 is 20% of 16,000 once, as if compounded yearly.

### What is the compound interest on Rs 20,000 for 9 months at 20% per annum, compounded quarterly?
level: medium
options: Rs 3,000 | Rs 3,150 | Rs 3,152.50 | Rs 3,310
answer: c
check: 20000 * (1 + 5 / 100) ** 3 - 20000
sim: q18-often P=20000 R=20 n=0.75 every=quarterly
1. Quarterly: 20/4 = 5% each quarter. 9 months is 3 quarters.
2. A = 20,000 × 1.05³ = 20,000 × 1.157625 = 23,152.50.
3. CI = 23,152.50 - 20,000 = **Rs 3,152.50**.

## The effective yearly rate
A rate compounded more than once a year is worth a bit more than it says. The effective rate is the simple yearly rate that gives the same money in one year.

At 10% a year compounded half-yearly, Rs 100 grows by 5% twice: 100 → 105 → 110.25. That is 10.25% in the year, so the effective rate is 10.25%. In general, with r% added k times a year: effective rate = ((1 + r/100)ᵏ - 1) × 100.

```sim q18-often
P=10000
R=10
n=1
every=half-yearly
```

### What is the effective yearly rate of 10% per annum compounded half-yearly?
level: easy
options: 10% | 10.25% | 10.5% | 11%
answer: b
check: ((1 + 5 / 100) ** 2 - 1) * 100
sim: q18-often P=10000 R=10 n=1 every=half-yearly
1. Half-yearly: 5% each half year.
2. Rs 100 becomes 105 after 6 months and 105 × 1.05 = 110.25 after a year.
3. Growth in the year: **10.25%**.

### Which pays more on the same deposit for one year: 12% compounded yearly, or 11.6% compounded half-yearly?
level: hard
options: 12% yearly | 11.6% half-yearly | Both the same | Cannot tell without the sum
answer: a
check: "12% yearly" if 12 > ((1 + 11.6 / 200) ** 2 - 1) * 100 else "11.6% half-yearly"
sim: q18-often P=10000 R=11.6 n=1 every=half-yearly
1. 11.6% half-yearly is 5.8% twice. Rs 100 becomes 105.80, then 105.80 × 1.058 = 111.9364.
2. So its effective rate is about 11.94%, less than 12%.
3. **12% yearly** pays more.
why: Compounding more often helps only a little. Here the extra 0.34% from compounding does not make up the 0.4% lower rate.

## The difference between compound and simple interest
For the first year, compound and simple interest are the same. The difference starts in year 2, and it is the interest on year 1's interest.

- For 2 years: year 1's interest is P × R/100. In year 2 that earns R% more: P × R/100 × R/100. So CI - SI = P × (R/100)².
- For 3 years the extra grows: CI - SI = P × (R/100)² × (3 + R/100).

At 10% on Rs 10,000 for 2 years: 10,000 × 0.1 × 0.1 = Rs 100, the red block in the drawing.

```sim q18-grow
P=10000
R=10
n=2
```

### What is the difference between the compound and the simple interest on Rs 5,000 for 2 years at 6% per annum?
level: easy
options: Rs 15 | Rs 18 | Rs 30 | Rs 36
answer: b
check: 5000 * (1 + 6 / 100) ** 2 - 5000 - 5000 * 6 * 2 / 100
sim: q18-grow P=5000 R=6 n=2
1. For 2 years, CI - SI = P × (R/100)².
2. 5,000 × 0.06 × 0.06 = 5,000 × 0.0036 = **Rs 18**.

### The difference between the compound and simple interest on a sum for 2 years at 5% per annum is Rs 25. What is the sum?
level: medium
options: Rs 5,000 | Rs 8,000 | Rs 10,000 | Rs 12,500
answer: c
check: 25 / (5 / 100) ** 2
sim: q18-grow P=10000 R=5 n=2
1. CI - SI = P × (5/100)² = P/400.
2. P/400 = 25, so P = **Rs 10,000**.

### The simple interest on a sum for 2 years is Rs 400 and the compound interest at the same rate is Rs 420. What is the rate?
level: medium
options: 5% | 8% | 10% | 20%
answer: c
check: (420 - 400) / (400 / 2) * 100
sim: q18-grow P=2000 R=10 n=2
1. Simple interest for 1 year = 400 ÷ 2 = Rs 200. That is the first year's interest in both.
2. The extra 420 - 400 = Rs 20 is the interest on that Rs 200 for one year.
3. Rate = 20/200 × 100 = **10%**.

### The difference between the compound and simple interest on a sum for 3 years at 10% per annum is Rs 31. What is the sum?
level: hard
options: Rs 1,000 | Rs 1,100 | Rs 1,200 | Rs 3,100
answer: a
check: 31 / ((10 / 100) ** 2 * (3 + 10 / 100))
sim: q18-grow P=1000 R=10 n=3
1. For 3 years, CI - SI = P × (R/100)² × (3 + R/100) = P × 0.01 × 3.1 = 0.031 P.
2. 0.031 P = 31, so P = **Rs 1,000**.
3. Check: 1,000 × 1.331 = 1,331, CI = 331. SI = 300. Difference 31.
trap: Rs 3,100 uses the 2 year rule P × (R/100)², which misses the third year's extra.

## Growth, depreciation and working backwards
Anything that grows by a fixed per cent each year follows the same rule as compound interest: a town's population, a price, a bank balance. Anything that falls by a fixed per cent each year, like the value of a car, uses a minus: P × (1 - R/100)ⁿ.

Going back in time means dividing. If a machine is worth Rs 72,900 after 3 years of 10% depreciation, it was worth 72,900 ÷ 0.9³ when new.

The same dividing answers "equal instalments" questions. A payment made at the end of year 1 is worth less today, because it has a year less to earn interest. To compare it with money today, divide it by (1 + R/100) once for each year you wait.

### The population of a town is 50,000 and grows by 4% a year. What will it be after 2 years?
level: easy
options: 54,000 | 54,080 | 54,100 | 54,160
answer: b
check: 50000 * (1 + 4 / 100) ** 2
sim: q18-grow P=50000 R=4 n=2
1. Each year multiplies by 1.04.
2. 50,000 × 1.04 = 52,000, and 52,000 × 1.04 = **54,080**.
trap: 54,000 adds 2,000 twice, as simple interest would.

### A machine loses 10% of its value every year. After 3 years it is worth Rs 72,900. What was it worth when new?
level: medium
options: Rs 81,000 | Rs 94,770 | Rs 100,000 | Rs 104,143
answer: c
check: 72900 / (1 - 10 / 100) ** 3
1. Each year multiplies the value by 0.9, so after 3 years it is new value × 0.729.
2. New value = 72,900 ÷ 0.729 = **Rs 100,000**.
trap: Rs 94,770 adds back 30% of 72,900, but each 10% was taken on a bigger, earlier value. Rs 81,000 goes back only one year.

### A loan of Rs 3,310 is repaid in 3 equal yearly instalments at 10% per annum compound interest, the first a year after the loan. What is each instalment?
level: hard
options: Rs 1,100 | Rs 1,103.33 | Rs 1,210 | Rs 1,331
answer: d
check: 3310 / (1 / 1.1 + 1 / 1.1 ** 2 + 1 / 1.1 ** 3)
1. Call each instalment x. What x is worth today: x/1.1 for the one after 1 year, x/1.21 after 2 years, x/1.331 after 3 years.
2. Together they must equal the loan: x/1.1 + x/1.21 + x/1.331 = 3,310.
3. Over a bottom of 1,331: x × (1,210 + 1,100 + 1,000)/1,331 = x × 3,310/1,331 = 3,310.
4. So x = **Rs 1,331**.
trap: Rs 1,103.33 is 3,310 ÷ 3, which forgets the interest altogether.

## Doubling patterns
With compound interest the money is multiplied by the same number every year. So if it doubles in 5 years, the next 5 years start from 2P and double that to 4P, and the 5 after that give 8P. The years add, the times multiply:

- 2 times in t years means 4 times in 2t years and 8 times in 3t years.
- 3 times in t years means 9 times in 2t years and 27 times in 3t years.

Simple interest is different: there each extra P takes the same time, so 4 times takes 3t, not 2t.

```sim q18-double
d=5
b=2
```

### A sum doubles in 5 years at compound interest. In how many years will it become 8 times itself?
level: medium
options: 10 | 15 | 20 | 40
answer: b
check: 5 * log(8, 2)
sim: q18-double d=5 b=2
1. 8 = 2 × 2 × 2, so it must double three times.
2. Each doubling takes 5 years: 3 × 5 = **15** years.
trap: 40 = 8 × 5 counts 8 lots of 5 years. Compound growth multiplies, so count the doublings, not the times.

### A sum of money triples itself in 4 years at compound interest. In how many years will it become 27 times itself?
level: easy
options: 8 | 12 | 16 | 36
answer: b
check: 4 * log(27, 3)
sim: q18-double d=4 b=3
1. 27 = 3 × 3 × 3, so the sum must triple three times.
2. 3 × 4 = **12** years.
