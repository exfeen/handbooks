title: Time and Work

A worker who finishes a job in n days does 1/n of it every day. Turn the whole job into a number of equal units, and every work question becomes adding up how many units each person does in a day.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| One day's work | finishes in n days, so does 1/n a day | always: change days into a daily rate first |
| Work done | rate × time | someone works for only part of the job |
| Working together | add the daily rates | two or more people work at once |
| Total work method | job = LCM of the days, in units | the days are whole numbers: no fractions needed |
| Together, two people | a × b / (a + b) days | A takes a days and B takes b days |
| Efficiency | time goes the opposite way to efficiency | "twice as good", "50% more efficient" |
| Someone leaves or joins | add up each person's work, part by part | the team changes part way |
| Men, days and hours | M1 × D1 × H1 / W1 = M2 × D2 × H2 / W2 | teams of different sizes, hours or jobs |
| Wages | pay is shared in the ratio of work done | money for a job done together |
| Alternate days | find the work in one round of turns | people take turns, one a day |

> remember Words first: A **job** (or the **work**) is the whole task, counted as 1, or as a number of equal **units**. A person's **rate** is the part of the job done in one day. **Efficiency** means the same thing as rate: how much gets done in a day. **LCM** (lowest common multiple) is the smallest number that every given number divides into. A **man-day** is one person working for one day.

## Work as a rate
If A finishes a job in 10 days, working at the same pace every day, then each day does the same share, and 10 equal shares make the whole job. So each day A does **1/10** of the job. In 4 days A does 4/10, and 6/10 is still left.

When two people work at the same time, their daily shares simply add. A does 1/12 a day and B does 1/24 a day, so together they do 1/12 + 1/24 = 3/24 = 1/8 of the job a day, and the job takes 8 days.

The drawing turns the job into units so that every share is a whole number: with 12 and 24 days, call the job 24 units. A does 2 units a day and B does 1, so together 3 a day: 24 ÷ 3 = 8 days. Press play and watch the bar fill, one day at a time.

```sim q04-team
a=12
b=24
```

> trap Never average the days: Two people who take 12 and 24 days alone do not take 18 days together. Working together is always faster than the faster person alone.

### A can finish a job in 10 days. After A has worked on it for 4 days, what part of the job is still left?
level: easy
options: 2/5 | 1/2 | 3/5 | 3/4
answer: c
check: 1 - Fraction(4, 10)
1. In one day A does 1/10 of the job.
2. In 4 days A does 4/10 = 2/5.
3. Left = 1 - 2/5 = **3/5**.
trap: 2/5 is the part already done, not the part left.

### A can do a job in 12 days and B can do it in 24 days. How long will they take working together?
level: easy
options: 6 days | 8 days | 9 days | 18 days
answer: b
check: 1 / (1/12 + 1/24)
sim: q04-team a=12 b=24
1. A does 1/12 of the job a day and B does 1/24.
2. Together: 1/12 + 1/24 = 2/24 + 1/24 = 3/24 = 1/8 of the job a day.
3. So the whole job takes **8 days**.
trap: 18 days is the average of 12 and 24. Two people together must be faster than A alone.

### Ravi can paint a fence in 10 hours and Sita can paint it in 15 hours. How long do they take together?
level: easy
options: 5 h | 6 h | 7.5 h | 12.5 h
answer: b
check: 1 / (1/10 + 1/15)
sim: q04-team a=10 b=15
1. Ravi paints 1/10 of the fence an hour and Sita 1/15.
2. Together: 1/10 + 1/15 = 3/30 + 2/30 = 5/30 = 1/6 of the fence an hour.
3. So they take **6 h**.
shortcut: For two people, together = a × b / (a + b) = 10 × 15 / 25 = 6.

## The total work method
Fractions like 1/12 + 1/15 are easy to get wrong in a hurry. The total work method avoids them: pick the job's size as a number that every "days alone" divides, and the best pick is their LCM.

Say A takes 10 days, B 12 days and C 15 days. The LCM of 10, 12 and 15 is 60, so call the job 60 units.

- A does 60 ÷ 10 = 6 units a day.
- B does 60 ÷ 12 = 5 units a day.
- C does 60 ÷ 15 = 4 units a day.

Together they do 6 + 5 + 4 = 15 units a day, so 60 units take 60 ÷ 15 = 4 days. It is the same sum as 1/10 + 1/12 + 1/15, with every fraction multiplied by 60.

Why does any size work? Because the question only asks for days, and days do not care what the job's units are. Choosing the LCM just keeps every number whole. Set C above 0 to bring in a third worker.

```sim q04-team
a=10
b=12
c=15
```

### A, B and C can do a job alone in 10, 12 and 15 days. How long do they take all working together?
level: easy
options: 3 days | 4 days | 4 1/2 days | 5 days
answer: b
check: 1 / (1/10 + 1/12 + 1/15)
sim: q04-team a=10 b=12 c=15
1. LCM of 10, 12 and 15 is 60: call the job 60 units.
2. A does 6 units a day, B does 5 and C does 4.
3. Together: 6 + 5 + 4 = 15 units a day.
4. Time = 60 ÷ 15 = **4 days**.

### A and B together finish a job in 12 days. A alone takes 20 days. How long does B take alone?
level: easy
options: 8 days | 24 days | 30 days | 32 days
answer: c
check: 1 / (1/12 - 1/20)
sim: q04-team a=20 b=30
1. LCM of 12 and 20 is 60: call the job 60 units.
2. A and B together do 60 ÷ 12 = 5 units a day. A alone does 60 ÷ 20 = 3 units a day.
3. So B does 5 - 3 = 2 units a day.
4. B alone takes 60 ÷ 2 = **30 days**.
trap: 8 days comes from 20 - 12. Days do not subtract; daily work does.

### A and B can finish a job in 10 days, B and C in 15 days, and C and A in 12 days. How long do A, B and C take all together?
level: medium
options: 7 days | 7 1/2 days | 8 days | 9 days
answer: c
check: 2 / (1/10 + 1/15 + 1/12)
1. LCM of 10, 15 and 12 is 60: call the job 60 units.
2. A + B do 6 units a day, B + C do 4, C + A do 5.
3. Add the three pairs: 6 + 4 + 5 = 15. Each person appears twice, so this is 2 × (A + B + C).
4. A + B + C = 15 ÷ 2 = 7.5 units a day.
5. Time = 60 ÷ 7.5 = **8 days**.
trap: Forgetting to halve gives 60 ÷ 15 = 4 days.

### A and B can finish a job in 10 days, B and C in 15 days, and C and A in 12 days. How long would A take alone?
level: hard
options: 16 days | 17 1/7 days | 20 days | 24 days
answer: b
check: 1 / ((1/10 + 1/15 + 1/12) / 2 - 1/15)
1. As in the last question, call the job 60 units: A + B + C do 7.5 units a day.
2. B + C do 4 units a day, so A alone does 7.5 - 4 = 3.5 units a day.
3. A alone takes 60 ÷ 3.5 = 120/7 = **17 1/7 days**.
why: To get one person from the pairs, find all three together first, then take away the pair that leaves that person out.

## Efficiency
Efficiency is just the rate: how much someone gets done in a day. If A is **twice as efficient** as B, A does 2 units for every 1 that B does. On the same job, A then needs half the time. Time and efficiency always move in opposite directions, because rate × time is the same job.

So when efficiencies are in the ratio 2 : 1, the times are in the ratio 1 : 2. When A is 50% more efficient, A's rate is 1.5 times B's and A's time is B's time ÷ 1.5.

> tip Efficiency questions: Give the efficiencies as units a day straight away (2 and 1, or 3 and 2). Then the total work is "units a day × days", and every other number follows.

### A is twice as efficient as B. Together they finish a job in 14 days. How long would A take alone?
level: easy
options: 18 days | 21 days | 28 days | 42 days
answer: b
check: 14 * (2 + 1) / 2
sim: q04-team a=21 b=42
1. Let A do 2 units a day and B do 1 unit a day.
2. Together 3 units a day for 14 days: the job is 3 × 14 = 42 units.
3. A alone: 42 ÷ 2 = **21 days**.
trap: 42 days is how long B takes alone.

### A is 50% more efficient than B. B alone takes 30 days to do a job. How long do they take together?
level: medium
options: 10 days | 12 days | 15 days | 18 days
answer: b
check: 1 / (1 / (30 / 1.5) + 1 / 30)
sim: q04-team a=20 b=30
1. 50% more efficient means A's rate is 1.5 times B's, so A's time is 30 ÷ 1.5 = 20 days.
2. LCM of 20 and 30 is 60: A does 3 units a day, B does 2.
3. Together: 5 units a day, so 60 ÷ 5 = **12 days**.
trap: Taking A's time as 30 - 50% = 15 days gives 10 days together. 50% more work a day does not mean 50% less time.

### A works three times as fast as B and finishes a job 20 days sooner than B does. How long do they take together?
level: hard
options: 5 days | 7 1/2 days | 10 days | 15 days
answer: b
check: 1 / (1 / 10 + 1 / 30)
sim: q04-team a=10 b=30
1. Three times as fast means one third of the time: if A takes x days, B takes 3x days.
2. The gap is 3x - x = 2x = 20, so x = 10. A takes 10 days and B takes 30.
3. LCM 30: A does 3 units a day and B does 1. Together 4 units a day.
4. Time = 30 ÷ 4 = **7 1/2 days**.

## Someone leaves or joins
When the team changes part way, split the job into parts and add up the work done in each part. The total must come to the whole job.

Say A takes 20 days and B 30 days, and they work together for 6 days before A leaves. Call the job 60 units: A does 3 a day, B does 2. In 6 days together they do 6 × 5 = 30 units. The other 30 units are left for B alone, at 2 a day: 15 more days.

The harder version says "A leaves 3 days **before the end**". Now you do not know when A left, so call the whole time T days. B works all T days and A works T - 3 days, and their work adds up to the whole job. Pick a story in the drawing and watch who works on which days.

```sim q04-leave
a=20
b=30
k=6
```

### A can do a job in 20 days and B in 30 days. They work together for 6 days, then A leaves. How many more days does B need to finish the job?
level: medium
options: 12 days | 15 days | 18 days | 24 days
answer: b
check: (1 - 6 * (1/20 + 1/30)) * 30
sim: q04-leave a=20 b=30 k=6 mode=A-leaves
1. Call the job 60 units: A does 3 a day, B does 2, together 5.
2. In 6 days together: 6 × 5 = 30 units.
3. Left: 60 - 30 = 30 units for B at 2 a day.
4. B needs 30 ÷ 2 = **15 days** more.
trap: 21 days is the whole time, 6 + 15. Read whether the question asks for "more days" or "in all".

### A can do a job in 12 days and B in 18 days. A works alone for 2 days, and then B joins. How many days does the whole job take?
level: medium
options: 6 days | 7 days | 8 days | 10 days
answer: c
check: 2 + (1 - 2/12) / (1/12 + 1/18)
sim: q04-leave a=12 b=18 k=2 mode=B-joins
1. LCM of 12 and 18 is 36: A does 3 units a day, B does 2.
2. A alone for 2 days: 2 × 3 = 6 units. Left: 36 - 6 = 30 units.
3. Together they do 5 units a day, so 30 ÷ 5 = 6 days.
4. In all: 2 + 6 = **8 days**.

### A can do a job in 12 days and B in 15 days. They start together, but A leaves 3 days before the job is finished. How long does the job take?
level: hard
options: 7 1/2 days | 8 days | 8 1/3 days | 9 days
answer: c
check: (1 + 3/12) / (1/12 + 1/15)
sim: q04-leave a=12 b=15 k=3 mode=A-quits-early
1. Call the job 60 units: A does 5 a day, B does 4.
2. Let the job take T days. B works all T days; A works only T - 3 days.
3. Work adds up to the job: 5(T - 3) + 4T = 60.
4. 9T - 15 = 60, so 9T = 75 and T = 75/9 = **8 1/3 days**.
shortcut: Pretend A also worked the last 3 days: that is 3 × 5 = 15 extra units, 75 in all, done at 9 a day. 75 ÷ 9 = 8 1/3.

## Men, days and hours
If 12 men finish a job in 15 days, the job needs 12 × 15 = 180 **man-days**: 180 days of one person's work. A team of 20 men shares those same 180 man-days, so it needs 180 ÷ 20 = 9 days. More men, fewer days; the product stays the same.

In the drawing, the job is the area of a rectangle: men up the side, days along the bottom. Change the team and the rectangle changes shape, but its area stays the same.

The same idea grows to cover hours and bigger jobs. The work done is men × days × hours a day, and it must match the size of the job. So for two teams:

M1 × D1 × H1 / W1 = M2 × D2 × H2 / W2

where M is men, D days, H hours a day and W the amount of work (metres of wall, number of toys...). Put in every number you know and work out the one that is missing.

```sim q04-grid
m1=12
d1=15
m2=20
```

### 12 men can finish a job in 15 days. How many days will 20 men take to do it?
level: easy
options: 9 days | 10 days | 12 days | 25 days
answer: a
check: 12 * 15 / 20
sim: q04-grid m1=12 d1=15 m2=20
1. The job is 12 × 15 = 180 man-days.
2. 20 men: 180 ÷ 20 = **9 days**.
trap: 25 days comes from 15 × 20/12. More men must mean fewer days, not more.

### 8 men build 40 m of wall in 10 days. How many days will 10 men take to build 60 m of the same wall?
level: easy
options: 8 days | 10 days | 12 days | 15 days
answer: c
check: 8 * 10 / 40 * 60 / 10
sim: q04-grid m1=8 d1=10 m2=10 job=1.5
1. 40 m takes 8 × 10 = 80 man-days, so each metre takes 80 ÷ 40 = 2 man-days.
2. 60 m takes 60 × 2 = 120 man-days.
3. 10 men: 120 ÷ 10 = **12 days**.

### 12 men working 8 hours a day dig a 48 m trench in 10 days. How many days will 16 men working 6 hours a day take to dig a 72 m trench?
level: medium
options: 12 days | 15 days | 18 days | 20 days
answer: b
check: 12 * 10 * 8 / 48 * 72 / (16 * 6)
1. Use M1 × D1 × H1 / W1 = M2 × D2 × H2 / W2.
2. Left side: 12 × 10 × 8 / 48 = 960 / 48 = 20 man-hours for each metre.
3. Right side: 16 × D × 6 / 72 = 96D / 72 = 4D/3.
4. 4D/3 = 20, so D = **15 days**.

### 15 men can finish a job in 20 days. After 4 days, 5 more men join them. How many days does the whole job take?
level: medium
options: 15 days | 16 days | 17 days | 18 days
answer: b
check: 4 + (15 * 20 - 15 * 4) / 20
1. The job is 15 × 20 = 300 man-days.
2. In the first 4 days, 15 men do 15 × 4 = 60 man-days. Left: 240.
3. Now 20 men work: 240 ÷ 20 = 12 days.
4. In all: 4 + 12 = **16 days**.

### 4 men or 6 women can do a job in 12 days. How long will 4 men and 3 women take to do it together?
level: medium
options: 6 days | 8 days | 9 days | 10 days
answer: b
check: 6 * 12 / (4 * 6 / 4 + 3)
1. 4 men do the same work as 6 women, so 1 man = 6/4 = 1.5 women.
2. 4 men and 3 women = 6 women + 3 women = 9 women.
3. The job is 6 × 12 = 72 woman-days, so 9 women take 72 ÷ 9 = **8 days**.
why: Change everyone into one kind of worker first, then it is a plain man-days question.

## Sharing the wages
When people are paid for a job together, each one gets a share of the money in proportion to the work they did. If A did 3 units and B did 2 units, A gets 3/5 of the pay and B gets 2/5.

When they work together for the whole time, work done follows their rates, so the pay splits in the ratio of the daily rates, which is the opposite of the ratio of their days alone. The last line under the first drawing shows this split.

### A can do a job in 10 days and B in 15 days. They do it together and are paid ₹4,500. What is A's share?
level: easy
options: ₹1,800 | ₹2,250 | ₹2,700 | ₹3,000
answer: c
check: 4500 * (1/10) / (1/10 + 1/15)
sim: q04-team a=10 b=15
1. LCM 30: A does 3 units a day and B does 2.
2. They work the same days, so the work done is 3 : 2.
3. A's share = 3/5 × 4500 = **₹2,700**.
trap: ₹1,800 splits the money in the ratio of the days, 10 : 15. The person who takes fewer days does more work and earns more.

### A can do a job in 6 days and B in 8 days. They take it on for ₹2,400, and with the help of C they finish it in 3 days. How much should C get?
level: hard
options: ₹200 | ₹300 | ₹400 | ₹600
answer: b
check: 2400 * (1 - 3/6 - 3/8)
sim: q04-team a=6 b=8 c=24
1. In 3 days A does 3/6 = 1/2 of the job and B does 3/8.
2. C did the rest: 1 - 1/2 - 3/8 = 8/8 - 4/8 - 3/8 = 1/8.
3. C's pay = 1/8 × 2400 = **₹300**.
why: Pay follows the work each person actually did, so find each share of the job first.

## Working on alternate days
When people take turns, one working each day, look at one full round of turns. With A taking 20 days and B 30, call the job 60 units: A does 3 and B does 2, so each 2-day round does 5 units. 60 ÷ 5 = 12 rounds, which is 24 days.

Careful when the rounds do not fit exactly. Count the full rounds, then finish the last few units day by day, and the job may end part way through someone's day. In the drawing, choose "alternate" and watch the colours take turns.

```sim q04-team
a=12
b=15
mode=alternate
```

### A can do a job in 20 days and B in 30 days. They work on alternate days, A first. How many days does the job take?
level: medium
options: 12 days | 24 days | 24 1/2 days | 25 days
answer: b
check: 2 * 60 / (3 + 2)
sim: q04-team a=20 b=30 mode=alternate
1. Call the job 60 units: A does 3 a day and B does 2.
2. One round of 2 days (A then B) does 3 + 2 = 5 units.
3. 60 ÷ 5 = 12 rounds exactly, which is 12 × 2 = **24 days**.
trap: 12 days is the time working together, every day both of them.

### A can do a job in 12 days and B in 15 days. They work on alternate days, A first. How long does the job take?
level: hard
options: 13 days | 13 1/4 days | 13 1/3 days | 14 days
answer: b
check: 2 * (60 // 9) + 1 + (60 - 60 // 9 * 9 - 5) / 4
sim: q04-team a=12 b=15 mode=alternate
1. Call the job 60 units: A does 5 a day and B does 4. One 2-day round does 9.
2. 6 rounds = 12 days do 54 units. 6 units are left.
3. Day 13 is A's: 5 units, so 1 unit is left.
4. Day 14 is B's: 1 unit at 4 a day takes 1/4 of the day.
5. In all: 13 + 1/4 = **13 1/4 days**.
trap: 13 1/3 days treats the job as if it went at 9 units every 2 days to the very end. The last day belongs to one person, at that person's speed.
