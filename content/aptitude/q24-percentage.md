title: Percentage

A percentage is a fraction with 100 at the bottom, so every question here is a fraction question in disguise. The one thing to watch is the base: a percentage is always "of" something, and most mistakes come from taking it of the wrong thing.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| What per cent means | x% = x/100 | always: turn the % into a fraction |
| x% of y | x/100 × y | finding a part |
| x is what % of y | x/y × 100 | finding a share |
| x% of y = y% of x | 8% of 50 = 50% of 8 | one way round is easier to work out |
| Percentage change | (new - old)/old × 100 | a rise or fall; always divide by the old value |
| Two changes in a row | a + b + ab/100 | rises and falls one after another (a fall is a minus) |
| Up x% then down x% | a loss of x²/100 % | same % up and down, in either order |
| A is x% more than B | B is x/(100 + x) × 100 % less than A | swapping the two sides |
| A is x% less than B | B is x/(100 - x) × 100 % more than A | swapping the two sides |
| Price up x%, spend the same | cut use by x/(100 + x) × 100 % | price × consumption = spending |
| Growth for n years at r% | P × (1 + r/100)ⁿ | population, value that rises each year |
| Fall for n years at r% | P × (1 - r/100)ⁿ | depreciation, value that falls each year |
| Fraction table | 1/8 = 12.5%, 1/6 = 16 2/3% ... | quick working without long division |

> remember Words first: **Per cent** means "for every hundred". The **base** is the amount the percentage is taken of, the thing after "of" or after "than". **Percentage change** is the change measured as a per cent of the old value. **Depreciation** is the fall in value of a thing (a car, a machine) as it gets older. **Consumption** is how much of something you use.

## What per cent means
"25 per cent" means 25 for every 100. So 25% is just the fraction 25/100, which is 1/4. To find a percentage of something, turn the % into a fraction and multiply.

- x% of y = x/100 × y. So 15% of 240 = 15/100 × 240 = 36.
- To find what per cent x is of y, make the fraction x/y and multiply by 100. So 45 out of 180 is 45/180 = 1/4, and 1/4 × 100 = 25%.

Because x/100 × y = y/100 × x, the two numbers can swap places: 8% of 50 is the same as 50% of 8, which is plainly 4. Pick whichever way round is easier.

Move the sliders. The grid has 100 squares, so the number shaded is the per cent. The bar below is the same share of the amount you are taking it of.

```sim q24-grid
p=25
y=200
```

### What is 15% of 240?
level: easy
options: 32 | 36 | 38 | 40
answer: b
check: 15 / 100 * 240
sim: q24-grid p=15 y=240
1. 15% = 15/100.
2. 15/100 × 240 = 3600/100 = **36**.
shortcut: 10% of 240 is 24 and 5% is half of that, 12. 24 + 12 = 36.

### 45 is what per cent of 180?
level: easy
options: 20% | 25% | 30% | 40%
answer: b
check: 45 / 180 * 100
sim: q24-grid p=25 y=180
1. Make the fraction: 45/180. Divide both by 45 to get 1/4.
2. 1/4 × 100 = **25%**.
trap: 180/45 × 100 puts the numbers upside down. The thing after "of" goes at the bottom.

### What is 8% of 50?
level: easy
options: 0.4 | 4 | 8 | 40
answer: b
check: 8 / 100 * 50
sim: q24-grid p=8 y=50
1. x% of y is the same as y% of x, so 8% of 50 = 50% of 8.
2. 50% is half, and half of 8 is **4**.

## The fractions to know by heart
Many percentages are simple fractions. Knowing them saves long division, and placement tests pick numbers that use them.

| Fraction | Per cent | Fraction | Per cent |
| --- | --- | --- | --- |
| 1/2 | 50% | 1/9 | 11 1/9% |
| 1/3 | 33 1/3% | 1/10 | 10% |
| 1/4 | 25% | 1/11 | 9 1/11% |
| 1/5 | 20% | 1/12 | 8 1/3% |
| 1/6 | 16 2/3% | 1/16 | 6.25% |
| 1/7 | 14 2/7% | 1/20 | 5% |
| 1/8 | 12.5% | 3/8 | 37.5% |
| 2/3 | 66 2/3% | 5/8 | 62.5% |

Each one comes from the same step: the fraction × 100. For 1/8, 100/8 = 12.5. For 1/6, 100/6 = 16 2/3. Multiples follow: 3/8 is 3 × 12.5 = 37.5%.

### What is 37.5% of 640?
level: easy
options: 220 | 240 | 250 | 260
answer: b
check: 37.5 / 100 * 640
sim: q24-grid p=37.5 y=640
1. From the table, 37.5% = 3/8.
2. 640 ÷ 8 = 80, and 80 × 3 = **240**.

### 16 2/3% of a number is 45. What is the number?
level: medium
options: 225 | 250 | 270 | 300
answer: c
check: 45 / (Fraction(50, 3) / 100)
sim: q24-grid p=16.667 y=270
1. From the table, 16 2/3% = 1/6.
2. So 1/6 of the number is 45.
3. The number is 45 × 6 = **270**.
trap: 45 × 16 2/3 / 100 = 7.5 finds 16 2/3% of 45, which is the wrong way round. Here 45 is the part, not the whole.

## Percentage change
A change in per cent is the change measured against where you started:

percentage change = (new - old) / old × 100

The bottom is always the **old** value, because the question is "how big is the change compared with what it was?". A rise from 250 to 300 is a change of 50 on a base of 250, so 50/250 = 1/5 = 20%.

### The price of a book rises from Rs 250 to Rs 300. What is the percentage rise?
level: easy
options: 16 2/3% | 20% | 25% | 50%
answer: b
check: (300 - 250) / 250 * 100
1. The change is 300 - 250 = Rs 50.
2. Compare it with the old price: 50/250 = 1/5.
3. 1/5 × 100 = **20%**.
trap: 50/300 = 16 2/3% divides by the new price. The base is always the old value.

### A salary falls from Rs 40,000 to Rs 34,000. What is the percentage fall?
level: easy
options: 6% | 12% | 15% | 17.6%
answer: c
check: (40000 - 34000) / 40000 * 100
1. The fall is 40,000 - 34,000 = Rs 6,000.
2. 6,000/40,000 × 100 = **15%**.

## Two changes one after another
When a price rises by 20% and then by 10%, the second rise is taken on the new price, not the old one. So the total is a bit more than 20 + 10.

Think of it as a rectangle. Start with a 100 × 100 square: area 10,000, which is our 100%. Stretch one side by a% and the other by b%. The area gains a strip of a (that is a%), a strip of b (b%), and a little corner a × b. The corner is a × b out of 10,000, which is ab/100 %. So:

net change = a + b + ab/100

A fall is a minus number. A rise of 25% then a fall of 20% is 25 - 20 + (25 × -20)/100 = 5 - 5 = 0: no change at all. Press play and watch the corner appear.

```sim q24-rect
a=20
b=10
```

### The price of a phone rises by 20% and then by another 10%. What is the total rise?
level: easy
options: 30% | 31% | 32% | 33%
answer: c
check: 20 + 10 + 20 * 10 / 100
sim: q24-rect a=20 b=10
1. Net change = a + b + ab/100 with a = 20, b = 10.
2. 20 + 10 + 200/100 = 30 + 2 = **32%**.
why: Check with Rs 100: 20% more is 120, and 10% of 120 is 12 more, giving 132. That is 32% above 100.

### A shirt's price is raised by 25% and the new price is then cut by 20%. What is the overall change?
level: medium
options: No change | 5% rise | 5% fall | 2.5% fall
answer: a
check: "No change" if 25 - 20 + 25 * (-20) / 100 == 0 else "change"
sim: q24-rect a=25 b=-20
1. a = 25 (a rise), b = -20 (a cut).
2. Net = 25 - 20 + (25 × -20)/100 = 5 - 5 = 0.
3. So there is **No change**. With Rs 100: 125, and 20% of 125 is 25, back to 100.
trap: 25 - 20 = 5% rise forgets that the 20% cut is taken on the bigger price.

### A number is increased by 10% and the result is then decreased by 10%. What is the overall change?
level: medium
options: No change | 1% rise | 1% fall | 10% fall
answer: c
check: "1% fall" if 10 - 10 + 10 * (-10) / 100 == -1 else "no"
sim: q24-rect a=10 b=-10
1. Net = 10 - 10 + (10 × -10)/100 = 0 - 1 = -1.
2. A minus means a fall: **1% fall**.
why: Up then down by the same x% always loses x²/100 %. The fall is taken on a bigger number than the rise was.

### A price goes up by x% and then down by x%, and ends at Rs 9,600 from Rs 10,000. What is x?
level: hard
options: 4 | 16 | 20 | 40
answer: c
check: sqrt(100 * (10000 - 9600) / 10000 * 100)
sim: q24-rect a=20 b=-20
1. The price fell by 400 out of 10,000, which is 4%.
2. Up and down by the same x% loses x²/100 %. So x²/100 = 4.
3. x² = 400, so x = **20**.
4. Check: 10,000 up 20% is 12,000, and 20% of 12,000 is 2,400. 12,000 - 2,400 = 9,600.
trap: 4 is the loss in per cent, not x.

## More than and less than
"A is 25% more than B" measures the gap against B. Going back the other way, "B is less than A by how much?" measures the same gap against A, which is bigger. Same gap, bigger base, smaller per cent.

Take B = 100. Then A = 125 and the gap is 25. B is 25/125 = 1/5 = 20% less than A, not 25%. In general:

- If A is x% more than B, B is x/(100 + x) × 100 % less than A.
- If A is x% less than B, B is x/(100 - x) × 100 % more than A.

```sim q24-compare
x=25
mode=more
```

### A's salary is 25% more than B's. By what per cent is B's salary less than A's?
level: medium
options: 20% | 25% | 30% | 33 1/3%
answer: a
check: 25 / (100 + 25) * 100
sim: q24-compare x=25 mode=more
1. Let B = 100. Then A = 125, and the gap is 25.
2. Compared with A: 25/125 = 1/5.
3. 1/5 × 100 = **20%**.
trap: 25% is the gap compared with B. "Less than A" means divide by A.

### A's height is 20% less than B's. By what per cent is B's height more than A's?
level: medium
options: 20% | 22% | 25% | 30%
answer: c
check: 20 / (100 - 20) * 100
sim: q24-compare x=20 mode=less
1. Let B = 100. Then A = 80, and the gap is 20.
2. "More than A" means compare with A: 20/80 = 1/4.
3. 1/4 × 100 = **25%**.

## Price, consumption and spending
What you spend on something is its price × how much you use:

spending = price × consumption

This is the rectangle again, with price on one side and consumption on the other. If the price rises and you want to spend the same, the area must stay the same, so the consumption has to shrink. A rise of x% in price needs a cut of x/(100 + x) × 100 % in use, the same rule as "more than and less than".

If both change, use a + b + ab/100 for the change in spending.

### The price of sugar rises by 60%. By what per cent must a family cut its use of sugar so that it spends the same?
level: hard
options: 37.5% | 40% | 60% | 62.5%
answer: a
check: 60 / (100 + 60) * 100
sim: q24-rect a=60 b=-37.5 one=price two=consumption
1. Let the old price be 100 and the old use 100, so spending is 10,000.
2. New price 160. To keep spending 10,000, use must be 10,000/160 = 62.5.
3. Use falls from 100 to 62.5: a cut of **37.5%**. The same as 60/160 × 100.
trap: 60% is the rise in price. Cutting use by 60% would cut spending far below where it was.

### The price of petrol rises by 20%, and a driver cuts the petrol he buys by 10%. What happens to his spending on petrol?
level: medium
options: 8% more | 10% more | 12% more | 2% less
answer: a
check: 20 - 10 + 20 * (-10) / 100
sim: q24-rect a=20 b=-10 one=price two=consumption
1. Spending = price × consumption, so use a + b + ab/100 with a = 20 and b = -10.
2. 20 - 10 + (20 × -10)/100 = 10 - 2 = 8.
3. Plus means a rise: spending goes up by **8% more**.

## Population growth and depreciation
A town of 20,000 that grows by 10% a year adds 2,000 in the first year, reaching 22,000. In the second year it grows by 10% of 22,000, which is 2,200, not 2,000. Each year's change is taken on the new number, so each year the population is multiplied by 1.10:

- growth: after n years, P × (1 + r/100)ⁿ
- fall, also called depreciation: after n years, P × (1 - r/100)ⁿ

This is successive change again, with the same rate every time. The orange dashes in the drawing show what adding the same amount each year would give: compare them with the bars.

```sim q24-years
p=20000
r=10
n=2
```

### The population of a town is 20,000 and grows by 10% each year. What will it be after 2 years?
level: easy
options: 22,000 | 24,000 | 24,200 | 24,400
answer: c
check: 20000 * (1 + 10 / 100) ** 2
sim: q24-years p=20000 r=10 n=2
1. After 1 year: 20,000 × 1.1 = 22,000.
2. After 2 years: 22,000 × 1.1 = **24,200**.
trap: 24,000 adds 2,000 twice, but the second 10% is taken on 22,000.

### A machine bought for Rs 50,000 loses 20% of its value every year. What is it worth after 3 years?
level: medium
options: Rs 20,000 | Rs 25,600 | Rs 30,000 | Rs 32,000
answer: b
check: 50000 * (1 - 20 / 100) ** 3
sim: q24-years p=50000 r=-20 n=3
1. Each year the value is multiplied by 1 - 20/100 = 0.8.
2. 50,000 × 0.8 = 40,000, then × 0.8 = 32,000, then × 0.8 = **Rs 25,600**.
trap: 3 × 20% = 60% off gives Rs 20,000. Each 20% is taken on the value left after the year before.

### A town's population rises by 10% in the first year, falls by 10% in the second, and rises by 20% in the third. It is now 11,880. What was it at the start?
level: hard
options: 9,000 | 10,000 | 10,800 | 12,000
answer: b
check: 11880 / (1.1 * 0.9 * 1.2)
1. Each year multiplies the population: × 1.1, then × 0.9, then × 1.2.
2. Together: 1.1 × 0.9 × 1.2 = 0.99 × 1.2 = 1.188.
3. Start × 1.188 = 11,880, so the start = 11,880 ÷ 1.188 = **10,000**.
why: Working backwards means dividing by the same multipliers. Never "take off 20%, add back 10%...": that uses the wrong bases.

## Marks, passing and votes
These are "x% of the total" questions where the total is unknown. Turn the words into one line about the total, and solve it.

- Pass mark = pass % of the maximum. Failing by 22 marks means your marks are 22 below the pass mark.
- In a two person election, the winning margin is the difference of the two shares of the votes.

### A student must score 40% to pass. She scores 178 marks and fails by 22 marks. What are the maximum marks?
level: easy
options: 400 | 450 | 500 | 550
answer: c
check: (178 + 22) / (40 / 100)
1. Failing by 22 means the pass mark is 178 + 22 = 200.
2. The pass mark is 40% of the maximum: 40% of max = 200.
3. Max = 200 ÷ 0.4 = **500**.

### In an election between two candidates, the winner gets 62% of the valid votes and wins by 1,440 votes. How many valid votes were cast?
level: medium
options: 5,000 | 6,000 | 6,400 | 7,200
answer: b
check: 1440 / ((62 - 38) / 100)
1. The loser gets 100 - 62 = 38% of the votes.
2. The margin is 62 - 38 = 24% of the votes, and that is 1,440.
3. Total = 1,440 ÷ 0.24 = **6,000**.
trap: 1,440 ÷ 0.62 treats the margin as the winner's whole vote.

### One candidate scores 30% of the maximum marks and fails by 15 marks. Another scores 40% and gets 35 marks more than the pass mark. What per cent of the maximum is the pass mark?
level: hard
options: 30% | 33% | 35% | 36%
answer: b
check: (0.3 * ((15 + 35) / 0.1) + 15) / ((15 + 35) / 0.1) * 100
1. Call the maximum M. The pass mark is 30% of M + 15, and it is also 40% of M - 35.
2. So 0.3M + 15 = 0.4M - 35, which gives 0.1M = 50, and M = 500.
3. Pass mark = 0.3 × 500 + 15 = 150 + 15 = 165.
4. As a per cent: 165/500 × 100 = **33%**.
shortcut: Between 30% and 40% there are 15 + 35 = 50 marks, so 10% of M is 50 and M = 500.

### In a class, 35% of the students failed in Maths, 25% failed in English and 10% failed in both. What per cent passed in both?
level: medium
options: 40% | 45% | 50% | 60%
answer: c
check: 100 - (35 + 25 - 10)
1. Failed in at least one = 35 + 25 - 10 = 50%. The 10% who failed both were counted twice, so take them off once.
2. Passed in both = everyone else = 100 - 50 = **50%**.
trap: 100 - 35 - 25 = 40% counts the students who failed both subjects twice.
