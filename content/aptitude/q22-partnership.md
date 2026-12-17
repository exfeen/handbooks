title: Partnership

When people put money into a business together, the profit is shared in the ratio of how much each put in multiplied by how long it stayed in. Work out capital × time for each partner, and the rest is [Ratio and Proportion](#q20).

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| Same time for everyone | profit ratio = capital ratio | simple partnership |
| Different times | profit ratio = capital × months for each | someone joins late or leaves early |
| Money added or taken out | add up capital × months for each stretch | a partner's money changes part way |
| Working partner | pay the salary or the cut first, share the rest | one partner runs the business |
| Share of the profit | profit × (own part ÷ all parts) | the ratio is known |
| Working backwards | capital = share ÷ time, time = share ÷ capital | the question gives the profit ratio |

> remember Words first: **Capital** (or investment) is the money a partner puts into the business. A **partnership** is **simple** when everyone's money stays in for the same time and **compound** when the times differ. A **working partner** (or active partner) runs the business and is paid for it; a **sleeping partner** only puts in money. **Capital × months** is the money multiplied by the number of months it stayed in.

## Sharing a profit
If A puts in ₹20,000 and B puts in ₹30,000, the business has 5 equal blocks of ₹10,000, and B owns 3 of them. It is fair that B gets 3 parts of every 5 of the profit. So when everyone's money stays in for the same time, the profit is shared in the **ratio of the capitals**, here 2 : 3.

In the drawing, each partner's money is a box: its height is the capital and its width the time. With equal times, only the heights differ, so the profit bar is cut in the same ratio as the capitals.

```sim q22-share
a=20000
b=30000
profit=15000
```

### A and B invest ₹30,000 and ₹45,000 in a business for the same time. In what ratio should they share the profit?
level: easy
options: 1 : 2 | 2 : 3 | 3 : 2 | 3 : 4
answer: b
check: str(30000 // gcd(30000, 45000)) + " : " + str(45000 // gcd(30000, 45000))
sim: q22-share a=30000 b=45000 profit=15000
1. Same time, so the profit goes in the ratio of the money: 30,000 : 45,000.
2. Divide both by 15,000: **2 : 3**.

### A and B put ₹20,000 and ₹30,000 into a business for a year. The profit is ₹15,000. What is B's share?
level: easy
options: ₹6,000 | ₹7,500 | ₹9,000 | ₹10,000
answer: c
check: 15000 * 30000 / (20000 + 30000)
sim: q22-share a=20000 ta=12 b=30000 tb=12 profit=15000
1. Same time, so the ratio is 20,000 : 30,000 = 2 : 3, which is 5 parts.
2. One part = 15,000 ÷ 5 = ₹3,000.
3. B gets 3 × 3,000 = **₹9,000**.
trap: ₹7,500 is half the profit. Shares follow the money, not the number of people.

### A, B and C invest ₹40,000, ₹50,000 and ₹60,000 for a year. Out of a profit of ₹30,000, how much does C get?
level: easy
options: ₹10,000 | ₹12,000 | ₹15,000 | ₹18,000
answer: b
check: 30000 * 60000 / (40000 + 50000 + 60000)
sim: q22-share a=40000 b=50000 c=60000 profit=30000
1. The ratio is 40 : 50 : 60 = 4 : 5 : 6, which is 15 parts.
2. One part = 30,000 ÷ 15 = ₹2,000.
3. C gets 6 × 2,000 = **₹12,000**.

### A, B and C invest in the ratio 1/2 : 1/3 : 1/4 for the same time. The profit is ₹26,000. What is A's share?
level: medium
options: ₹8,000 | ₹12,000 | ₹13,000 | ₹14,000
answer: b
check: 26000 * Fraction(1, 2) / (Fraction(1, 2) + Fraction(1, 3) + Fraction(1, 4))
sim: q22-share a=6000 b=4000 c=3000 profit=26000
1. Clear the fractions: multiply by 12. 1/2 : 1/3 : 1/4 = 6 : 4 : 3, which is 13 parts.
2. One part = 26,000 ÷ 13 = ₹2,000.
3. A gets 6 × 2,000 = **₹12,000**.
trap: ₹13,000 is half the profit, as if A's 1/2 were half of everything.

### A, B and C invest for the same time and share the profit in the ratio 2 : 3 : 5. Together they invested ₹150,000. How much did B invest?
level: easy
options: ₹30,000 | ₹45,000 | ₹50,000 | ₹75,000
answer: b
check: 150000 * 3 / (2 + 3 + 5)
1. Same time, so the money is in the same ratio as the profit: 2 : 3 : 5, which is 10 parts.
2. One part = 150,000 ÷ 10 = ₹15,000.
3. B invested 3 × 15,000 = **₹45,000**.

## When the times are different
Money that stays in the business for longer does more work. ₹10,000 kept in for 6 months helps as much as ₹5,000 kept in for 12 months, or ₹60,000 for 1 month: each is "₹60,000 for one month". So for each partner work out **capital × months**, and share the profit in the ratio of those products.

A partner who **joins after 4 months** has money in for only 12 - 4 = 8 months of the year. In the drawing, that partner's box starts late and is narrower. Press play to watch the months go by: each box grows only while its money is in.

```sim q22-share
a=45000
ta=12
b=60000
tb=8
profit=17000
```

### A's money in a business is twice B's, but B's money stays in three times as long. In what ratio do they share the profit?
level: easy
options: 1 : 3 | 2 : 1 | 2 : 3 | 3 : 2
answer: c
check: str(2 * 1) + " : " + str(1 * 3)
1. Take B's money as 1 and A's as 2. Take A's time as 1 and B's as 3.
2. A: 2 × 1 = 2. B: 1 × 3 = 3.
3. Profit ratio A : B = **2 : 3**.
trap: 2 : 1 forgets the time.

### A puts ₹12,000 into a business for a year, and B puts in ₹16,000 for 9 months. The profit is ₹9,000. What is B's share?
level: easy
options: ₹3,857 | ₹4,000 | ₹4,500 | ₹5,143
answer: c
check: 9000 * 16000 * 9 / (12000 * 12 + 16000 * 9)
sim: q22-share a=12000 ta=12 b=16000 tb=9 profit=9000
1. A: 12,000 × 12 = 144,000. B: 16,000 × 9 = 144,000.
2. The ratio is 1 : 1, so each gets 9,000 ÷ 2 = **₹4,500**.
trap: ₹5,143 shares by money alone (12 : 16), ignoring that B's money was in for only 9 months.

### A starts a business with ₹45,000. B joins 4 months later with ₹60,000. At the end of the year the profit is ₹17,000. What is B's share?
level: medium
options: ₹7,000 | ₹8,000 | ₹8,500 | ₹9,000
answer: b
check: 17000 * 60000 * 8 / (45000 * 12 + 60000 * 8)
sim: q22-share a=45000 ta=12 b=60000 tb=8 profit=17000
1. B joins after 4 months, so B's money is in for 12 - 4 = 8 months.
2. A: 45,000 × 12 = 540,000. B: 60,000 × 8 = 480,000.
3. Ratio 540 : 480 = 9 : 8, which is 17 parts. One part = 17,000 ÷ 17 = ₹1,000.
4. B gets 8 × 1,000 = **₹8,000**.
trap: Using 4 months for B (the months B was missing) gives the wrong ratio.

### A invests ₹16,000 for 9 months and B invests some money for 4 months. B's share is 2/5 of the whole profit. How much did B invest?
level: medium
options: ₹16,000 | ₹21,000 | ₹24,000 | ₹32,000
answer: c
check: 16000 * 9 * 2 / 3 / 4
sim: q22-share a=16000 ta=9 b=24000 tb=4 profit=5000
1. B gets 2/5, so A gets 3/5: the profit ratio A : B is 3 : 2.
2. A's capital × months = 16,000 × 9 = 144,000, and that is 3 parts. One part = 48,000.
3. B's capital × months = 2 parts = 96,000.
4. B's money was in for 4 months, so B invested 96,000 ÷ 4 = **₹24,000**.

### A invests ₹8,000 for a year. B invests ₹12,000 for some months. The profit is shared 4 : 3. For how many months was B's money in?
level: hard
options: 4 | 6 | 8 | 9
answer: b
check: 8000 * 12 * 3 / (4 * 12000)
sim: q22-share a=8000 ta=12 b=12000 tb=6 profit=7000
1. Let B's money be in for t months: 8,000 × 12 : 12,000 × t = 4 : 3.
2. 96,000 : 12,000t = 4 : 3, so 3 × 96,000 = 4 × 12,000t.
3. 288,000 = 48,000t, so t = **6** months.

### A, B and C rent a field for ₹1,750. A grazes 10 oxen there for 7 months, B 12 oxen for 5 months and C 15 oxen for 3 months. How much of the rent should C pay?
level: hard
options: ₹350 | ₹450 | ₹525 | ₹600
answer: b
check: 1750 * 15 * 3 / (10 * 7 + 12 * 5 + 15 * 3)
sim: q22-share a=10 ta=7 b=12 tb=5 c=15 tc=3 profit=1750
1. Oxen × months works just like capital × months: A 10 × 7 = 70, B 12 × 5 = 60, C 15 × 3 = 45.
2. 70 + 60 + 45 = 175 parts. One part = 1,750 ÷ 175 = ₹10.
3. C pays 45 × 10 = **₹450**.
why: Anything shared by "how much, for how long" follows the same rule: multiply the amount by the time.

## Money added or taken out part way
When a partner adds money or takes some out during the year, the capital is not one number. Split that partner's year into stretches, multiply each stretch's capital by its months, and add.

For example, A starts with ₹30,000 and adds ₹20,000 after 6 months: A has ₹30,000 for 6 months and ₹50,000 for 6 months. A's capital × months = 30,000 × 6 + 50,000 × 6 = 480,000. In the drawing each partner's box becomes a step.

```sim q22-change
a=30000
da=20000
b=40000
db=-10000
m=6
profit=30000
```

### A and B start a business with ₹30,000 and ₹40,000. After 6 months A adds ₹20,000 and B takes out ₹10,000. The profit for the year is ₹30,000. What is A's share?
level: medium
options: ₹12,857 | ₹14,000 | ₹15,000 | ₹16,000
answer: d
check: 30000 * (30000 * 6 + 50000 * 6) / ((30000 * 6 + 50000 * 6) + (40000 * 6 + 30000 * 6))
sim: q22-change a=30000 da=20000 b=40000 db=-10000 m=6 profit=30000
1. A: 30,000 × 6 + 50,000 × 6 = 180,000 + 300,000 = 480,000.
2. B: 40,000 × 6 + 30,000 × 6 = 240,000 + 180,000 = 420,000.
3. Ratio 480 : 420 = 8 : 7, which is 15 parts. One part = 30,000 ÷ 15 = ₹2,000.
4. A gets 8 × 2,000 = **₹16,000**.
trap: ₹12,857 uses only the starting money, 3 : 4.

### A and B start a business with ₹50,000 and ₹40,000. After 4 months A takes out ₹20,000. The profit at the end of the year is ₹46,000. What is B's share?
level: medium
options: ₹20,444 | ₹22,000 | ₹24,000 | ₹25,556
answer: c
check: 46000 * 40000 * 12 / ((50000 * 4 + 30000 * 8) + 40000 * 12)
sim: q22-change a=50000 da=-20000 b=40000 db=0 m=4 profit=46000
1. A: 50,000 for 4 months and 30,000 for 8 months: 200,000 + 240,000 = 440,000.
2. B: 40,000 × 12 = 480,000.
3. Ratio 440 : 480 = 11 : 12, which is 23 parts. One part = 46,000 ÷ 23 = ₹2,000.
4. B gets 12 × 2,000 = **₹24,000**.

## A working partner
When one partner also runs the business, that work is paid for first, before any sharing. The pay may be a salary (so much a month) or a cut of the profit (so many per cent). Take it off the profit, share what is left by capital × time, then add the pay back to the working partner's share.

```sim q22-pay
profit=48000
pay=12000
a=3
b=2
```

> trap Pay comes first: Never share the whole profit by capital and then add the salary on top: there would be more money handed out than the business made.

### A and B invest in the ratio 2 : 3. A runs the business and takes 10% of the profit for it; the rest is shared by capital. The profit is ₹10,000. How much does A get in all?
level: easy
options: ₹4,000 | ₹4,600 | ₹5,000 | ₹5,400
answer: b
check: 10000 * 0.1 + 10000 * 0.9 * 2 / 5
sim: q22-pay profit=10000 pay=1000 a=2 b=3
1. A's cut: 10% of 10,000 = ₹1,000.
2. The rest, ₹9,000, is shared 2 : 3: A gets 2/5 × 9,000 = ₹3,600.
3. A gets 1,000 + 3,600 = **₹4,600** in all.
trap: ₹4,000 is 2/5 of the whole profit, forgetting the cut. ₹5,000 adds the cut to 2/5 of the whole profit.

### A and B invest ₹60,000 and ₹40,000. A manages the business for ₹1,000 a month. The profit for the year is ₹48,000. How much does A get in all?
level: medium
options: ₹28,800 | ₹30,000 | ₹33,600 | ₹40,800
answer: c
check: 1000 * 12 + (48000 - 1000 * 12) * 60000 / (60000 + 40000)
sim: q22-pay profit=48000 pay=12000 a=3 b=2
1. A's salary for the year: 1,000 × 12 = ₹12,000.
2. Left to share: 48,000 - 12,000 = ₹36,000, in the ratio 60 : 40 = 3 : 2.
3. A's share = 3/5 × 36,000 = ₹21,600.
4. A gets 12,000 + 21,600 = **₹33,600** in all.
trap: ₹40,800 shares all ₹48,000 first and then adds the salary, handing out more than the profit.

### A invests ₹30,000 and B invests ₹20,000. A is the working partner and gets 10% of the profit for running the business; the rest is shared by capital. A receives ₹14,400 in all. What was the total profit?
level: hard
options: ₹20,000 | ₹22,500 | ₹24,000 | ₹25,000
answer: b
check: 14400 / (0.1 + 0.9 * 30000 / (30000 + 20000))
sim: q22-pay profit=22500 pay=2250 a=3 b=2
1. Let the profit be P. A's cut is 0.1P, which leaves 0.9P to share 3 : 2.
2. A's share of the rest = 3/5 × 0.9P = 0.54P.
3. A gets 0.1P + 0.54P = 0.64P in all, and that is 14,400.
4. P = 14,400 ÷ 0.64 = **₹22,500**.
why: Write everything A gets as a part of P, then one division finishes it.

## Working backwards
Sometimes the profit ratio is given and the question asks about the money or the time. Use profit share = capital × time × (the same number for everyone), so:

- capital = profit share ÷ time, when the times differ;
- time = profit share ÷ capital, when the capitals differ.

Work out each partner's value, then clear fractions to get whole numbers.

### A, B and C invest money in the ratio 2 : 3 : 4, and their profits come out in the ratio 1 : 2 : 3. In what ratio were their times?
level: hard
options: 1 : 2 : 3 | 2 : 3 : 4 | 3 : 4 : 6 | 6 : 8 : 9
answer: d
check: str(int(Fraction(1, 2) * 12)) + " : " + str(int(Fraction(2, 3) * 12)) + " : " + str(int(Fraction(3, 4) * 12))
1. Profit = capital × time, so time = profit ÷ capital.
2. A: 1/2. B: 2/3. C: 3/4.
3. Clear fractions by multiplying by 12: 6 : 8 : 9, so the times are in the ratio **6 : 8 : 9**.
4. Check: 2 × 6 : 3 × 8 : 4 × 9 = 12 : 24 : 36 = 1 : 2 : 3. Right.
