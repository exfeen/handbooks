title: Simple Interest

Simple interest is a fixed rent paid on borrowed money: the same amount every year, worked out on the money first borrowed. Every question is one formula, SI = P × R × T / 100, solved for whichever letter is missing.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| Simple interest | SI = P × R × T / 100 | any two of P, R, T and the interest are known |
| Amount | A = P + SI | the question says "amounts to" or "becomes" |
| Principal | P = SI × 100 / (R × T) | the sum is wanted |
| Rate | R = SI × 100 / (P × T) | the rate is wanted |
| Time | T = SI × 100 / (P × R) | the time is wanted |
| Time in months | T = months / 12 | the time is not in whole years |
| One year's interest | P × R / 100 | it is the same every year |
| Money becomes n times | R × T = (n - 1) × 100 | doubling, tripling |
| Different rates for different years | SI = P × (R₁T₁ + R₂T₂ + ...)/100 | the rate changes |
| Amounts after two times | one year's SI = difference ÷ years between | "becomes X in 3 years and Y in 5" |

> remember Words first: The **principal (P)** is the money lent or borrowed. The **rate (R)** is the interest on every Rs 100 for one year, written as a per cent "per annum" (p.a.), which means each year. The **time (T)** is how long, in years. **Interest** is the extra paid for using the money. The **amount (A)** is principal and interest together, what is paid back at the end.

## What simple interest is
If you lend Rs 100 at 8% a year, you get Rs 8 for each year. Lend Rs 5,000 and you get 50 times that: Rs 400 a year. For 3 years, that is 3 × 400 = Rs 1,200.

Put those two steps together: one year's interest is P × R/100, and T years give T times that:

SI = P × R × T / 100

The interest is worked out on the first principal only, so every year adds the same block. The amount is what you get back in the end: A = P + SI. Press play and count the blocks.

```sim q17-stack
P=5000
R=8
T=3
```

> tip Years only: R is a rate per year, so T must be in years. 9 months is 9/12 = 3/4 year. 6 months is 1/2 year.

### What is the simple interest on Rs 5,000 at 8% per annum for 3 years?
level: easy
options: Rs 1,000 | Rs 1,200 | Rs 1,250 | Rs 1,500
answer: b
check: 5000 * 8 * 3 / 100
sim: q17-stack P=5000 R=8 T=3
1. SI = P × R × T / 100 = 5,000 × 8 × 3 / 100.
2. 5,000/100 = 50, and 50 × 8 × 3 = **Rs 1,200**.

### What amount is paid back on Rs 12,000 borrowed at 6.5% per annum simple interest for 4 years?
level: easy
options: Rs 3,120 | Rs 14,880 | Rs 15,120 | Rs 15,600
answer: c
check: 12000 + 12000 * 6.5 * 4 / 100
sim: q17-stack P=12000 R=6.5 T=4
1. SI = 12,000 × 6.5 × 4 / 100 = 120 × 26 = Rs 3,120.
2. Amount = P + SI = 12,000 + 3,120 = **Rs 15,120**.
trap: Rs 3,120 is the interest alone. "Amount" means the principal comes back too.

### What is the simple interest on Rs 7,300 at 10% per annum for 9 months?
level: easy
options: Rs 547.50 | Rs 600 | Rs 657 | Rs 730
answer: a
check: 7300 * 10 * (9 / 12) / 100
sim: q17-stack P=7300 R=10 T=0.75
1. The rate is per year, so write 9 months as 9/12 = 3/4 year.
2. SI = 7,300 × 10 × 3/4 / 100 = 730 × 3/4 = **Rs 547.50**.
trap: Rs 730 is the interest for a whole year.

## Finding the principal, the rate or the time
SI = P × R × T / 100 links four numbers. If you know three, you can find the fourth: multiply both sides by 100 and divide by what is with the missing letter.

- P = SI × 100 / (R × T)
- R = SI × 100 / (P × T)
- T = SI × 100 / (P × R)

You do not need to learn these three. Put the numbers you know into the first formula and solve.

### What sum of money gives Rs 1,800 simple interest in 4 years at 9% per annum?
level: easy
options: Rs 4,000 | Rs 5,000 | Rs 5,400 | Rs 6,000
answer: b
check: 1800 * 100 / (9 * 4)
sim: q17-stack P=5000 R=9 T=4
1. 1,800 = P × 9 × 4 / 100, so 1,800 = P × 36/100.
2. P = 1,800 × 100 / 36 = **Rs 5,000**.

### At what rate per annum will Rs 6,000 give Rs 1,440 simple interest in 3 years?
level: easy
options: 6% | 7% | 8% | 9%
answer: c
check: 1440 * 100 / (6000 * 3)
sim: q17-stack P=6000 R=8 T=3
1. One year's interest = 1,440 ÷ 3 = Rs 480.
2. 480 out of 6,000 is 480/6,000 × 100 = **8%**.

### In how many years will Rs 4,500 earn Rs 1,350 at 7.5% per annum simple interest?
level: easy
options: 3 | 4 | 4.5 | 5
answer: b
check: 1350 * 100 / (4500 * 7.5)
sim: q17-stack P=4500 R=7.5 T=4
1. One year's interest = 4,500 × 7.5/100 = Rs 337.50.
2. T = 1,350 ÷ 337.50 = **4** years.

### A sum amounts to Rs 6,200 in 3 years and to Rs 7,000 in 5 years at simple interest. What is the sum?
level: medium
options: Rs 4,800 | Rs 5,000 | Rs 5,200 | Rs 5,400
answer: b
check: 6200 - 3 * (7000 - 6200) / 2
sim: q17-stack P=5000 R=8 T=5
1. From year 3 to year 5 the amount grows by 7,000 - 6,200 = Rs 800. That is 2 years of interest.
2. One year's interest = 800 ÷ 2 = Rs 400.
3. The 6,200 holds 3 years of interest: 3 × 400 = 1,200. Sum = 6,200 - 1,200 = **Rs 5,000**.
why: Simple interest adds the same block every year, so the gap between two amounts is just whole blocks.

### A sum amounts to Rs 6,200 in 3 years and to Rs 7,000 in 5 years at simple interest. What is the rate?
level: hard
options: 6% | 7.5% | 8% | 10%
answer: c
check: ((7000 - 6200) / 2) * 100 / (6200 - 3 * (7000 - 6200) / 2)
sim: q17-stack P=5000 R=8 T=5
1. As before, one year's interest is 800 ÷ 2 = Rs 400, and the sum is 6,200 - 3 × 400 = Rs 5,000.
2. Rate = one year's interest out of the sum: 400/5,000 × 100 = **8%**.
trap: 400/6,200 uses the amount as the base. Interest is always out of the principal.

### The simple interest on a sum is 4/9 of the sum, and the number of years equals the rate per cent. What is the rate?
level: hard
options: 5% | 6% | 6 2/3% | 8%
answer: c
check: sqrt(100 * 4 / 9)
1. SI = P × R × T/100, with SI = 4P/9 and T = R.
2. 4P/9 = P × R × R/100. Cancel P: R²/100 = 4/9.
3. R² = 400/9, so R = 20/3 = **6 2/3%**.

## When money doubles or triples
Money doubles when the interest equals the principal: SI = P. Put that into the formula: P = P × R × T/100, so R × T = 100.

For three times, the interest must be 2P, so R × T = 200. For n times, R × T = (n - 1) × 100.

At 10% a year, money doubles in 100/10 = 10 years, triples in 20 and becomes four times in 30. Simple interest grows in a straight line, so each extra "P" of interest takes the same 10 years.

```sim q17-double
R=10
times=2
```

### At what rate per annum will a sum double itself in 8 years at simple interest?
level: easy
options: 8% | 10% | 12.5% | 15%
answer: c
check: 100 / 8
sim: q17-double R=12.5 times=2
1. Doubling means SI = P, so R × T = 100.
2. R = 100 ÷ 8 = **12.5%**.

### A sum doubles in 6 years at simple interest. In how many years will it become 4 times itself?
level: medium
options: 12 | 18 | 20 | 24
answer: b
check: 6 * (4 - 1)
sim: q17-double R=16.667 times=4
1. Doubling means the interest is 1P, and that takes 6 years.
2. Four times means the interest is 3P: three lots of 6 years.
3. 3 × 6 = **18** years.
trap: 24 assumes 4 times needs 4 lots of 6 years. Only 3 of the 4 parts are interest; one part is the principal.

### A sum of money becomes 5/4 of itself in 2 years at simple interest. What is the rate?
level: medium
options: 10% | 12.5% | 20% | 25%
answer: b
check: (5 / 4 - 1) * 100 / 2
1. Amount = 5P/4, so the interest is 5P/4 - P = P/4. That is 25% of P.
2. 25% in 2 years is 25 ÷ 2 = **12.5%** a year.

## Different rates for different periods
When the rate changes, work out each stretch on its own and add. The principal stays the same throughout, so it comes out as a common factor:

SI = P × (R₁T₁ + R₂T₂ + R₃T₃)/100

For example, 6% for 2 years and 8% for 3 years adds up to 12 + 24 = 36 "per cent years", so the interest is 36% of P.

### Rs 8,000 is lent at 6% for the first 2 years, 8% for the next 3 years and 10% after that. What is the simple interest for 6 years?
level: medium
options: Rs 3,200 | Rs 3,520 | Rs 3,680 | Rs 3,840
answer: c
check: 8000 * (6 * 2 + 8 * 3 + 10 * 1) / 100
1. Count the stretches: 2 years at 6%, 3 years at 8%, and 6 - 5 = 1 year at 10%.
2. Per cent years: 6 × 2 + 8 × 3 + 10 × 1 = 12 + 24 + 10 = 46.
3. SI = 46% of 8,000 = **Rs 3,680**.

### A man borrows money at 6% for the first 2 years, 9% for the next 3 years and 14% for the time beyond 5 years. After 9 years he pays Rs 11,400 as interest. How much did he borrow?
level: hard
options: Rs 10,000 | Rs 12,000 | Rs 12,500 | Rs 15,000
answer: b
check: 11400 * 100 / (6 * 2 + 9 * 3 + 14 * 4)
1. Stretches: 2 years at 6%, 3 years at 9%, and 9 - 5 = 4 years at 14%.
2. Per cent years: 12 + 27 + 56 = 95. So the interest is 95% of P.
3. 95% of P = 11,400, so P = 11,400 × 100/95 = **Rs 12,000**.

### When the rate of interest falls from 8% to 6.5% a year, a man's yearly income from a sum falls by Rs 90. What is the sum?
level: medium
options: Rs 4,500 | Rs 5,000 | Rs 6,000 | Rs 7,500
answer: c
check: 90 * 100 / (8 - 6.5)
1. The rate falls by 8 - 6.5 = 1.5%.
2. 1.5% of the sum is the Rs 90 lost each year.
3. Sum = 90 × 100/1.5 = **Rs 6,000**.

## Two sums at two rates
When one amount is split, with one part at one rate and the rest at another, the total interest sits between what all of it would earn at the lower rate and at the higher rate. Write the first part as x and the rest as total - x, add the two interests and solve.

Move the first part in the drawing and watch the total interest slide between the two ends.

```sim q17-split
S=10000
x=4000
r1=8
r2=10
T=1
```

### Rs 10,000 is lent in two parts, one at 8% and the rest at 10% simple interest. The total interest for one year is Rs 920. How much was lent at 8%?
level: medium
options: Rs 3,000 | Rs 4,000 | Rs 5,000 | Rs 6,000
answer: b
check: (10000 * 10 / 100 - 920) / ((10 - 8) / 100)
sim: q17-split S=10000 x=4000 r1=8 r2=10 T=1
1. If all 10,000 were at 10%, the interest would be Rs 1,000.
2. It is only 920, so 80 is "missing". Each rupee moved to 8% loses 2 paise (2%).
3. 2% of the part at 8% = 80, so that part = 80 × 100/2 = **Rs 4,000**.
4. Check: 8% of 4,000 = 320 and 10% of 6,000 = 600. 320 + 600 = 920.

### Rs 2,600 is split into two parts so that the interest on the first part at 5% for 4 years equals the interest on the second part at 4% for 3 years. What is the first part?
level: hard
options: Rs 975 | Rs 1,040 | Rs 1,300 | Rs 1,625
answer: a
check: 2600 * 12 / (20 + 12)
1. Interest on the first part x: x × 5 × 4/100 = 20x/100. On the second part y: y × 4 × 3/100 = 12y/100.
2. They are equal: 20x = 12y, so x : y = 12 : 20 = 3 : 5.
3. The first part is 3/8 of 2,600 = **Rs 975**.
trap: Rs 1,625 is the second part. The part at the higher "per cent years" must be the smaller one.
