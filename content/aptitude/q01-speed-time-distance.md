title: Speed, Time and Distance

Every question in this chapter is one rule, distance = speed × time, used in a clever way. Learn to spot which of the three stays fixed, and most questions take two lines.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| The one rule | distance = speed × time | you know any two of the three |
| km/h to m/s | multiply by 5/18 | the answer is wanted in metres per second |
| m/s to km/h | multiply by 18/5 | the answer is wanted in km per hour |
| Average speed | total distance ÷ total time | always; never average the speeds |
| Same distance at x and y | average = 2xy / (x + y) | there and back on one road |
| Moving towards each other | relative speed = a + b | two people meet |
| Moving the same way | relative speed = a - b | one chases the other |
| Same distance, new speed | time changes by the upside-down fraction | late and early questions |

> remember Words first: **Speed** is how much distance is covered in one unit of time. 60 km/h means 60 km in each hour. **Relative speed** is how fast the gap between two movers shrinks or grows.

## The one rule
Speed tells you how far you get in one unit of time. Go for 2 hours at 60 km/h and you cover 60 km in the first hour and 60 km more in the second: 120 km. That is all distance = speed × time says. Turn it around and you get the other two: speed = distance ÷ time, and time = distance ÷ speed.

Move the sliders below. Each orange tick is the end of one hour, and the ticks are exactly one "speed" apart.

```sim journey
speed=60
time=2
```

> tip Units must match: Before you divide, check that the units agree. Distance in km with speed in km/h gives hours. Distance in metres with speed in km/h gives nonsense until you convert one of them.

### A car covers 240 km in 4 hours. What is its speed?
level: easy
options: 50 km/h | 60 km/h | 65 km/h | 70 km/h
answer: b
check: 240 / 4
sim: journey speed=60 time=4
1. Speed = distance ÷ time.
2. 240 ÷ 4 = 60, so the speed is **60 km/h**.

### A man walks 3 km in 45 minutes. What is his speed in km/h?
level: easy
options: 3 km/h | 4 km/h | 4.5 km/h | 5 km/h
answer: b
check: 3 / (45 / 60)
1. The answer is wanted per hour, so change 45 minutes into hours first: 45/60 = 3/4 h.
2. Speed = 3 ÷ 3/4 = 3 × 4/3 = **4 km/h**.
trap: 3 ÷ 45 gives km per minute, not km per hour.

### Two cars leave the same place at the same time, going the same way at 40 km/h and 55 km/h. How far apart are they after 4 hours?
level: easy
options: 40 km | 55 km | 60 km | 80 km
answer: c
check: (55 - 40) * 4
1. Every hour the faster car pulls 55 - 40 = 15 km further ahead.
2. In 4 hours the gap is 15 × 4 = **60 km**.
why: You never need each car's own distance (220 km and 160 km). The gap grows at the difference of the speeds.

## Changing units
1 km is 1000 m and 1 hour is 3600 seconds. So 1 km/h = 1000 m in 3600 s = 1000/3600 m/s, which cuts down to 5/18 m/s. That gives the two fractions everyone memorises:

- km/h to m/s: multiply by 5/18.
- m/s to km/h: multiply by 18/5.

Useful pairs: 18 km/h = 5 m/s, 36 km/h = 10 m/s, 54 km/h = 15 m/s, 72 km/h = 20 m/s, 90 km/h = 25 m/s.

```sim units
kmh=72
```

### What is 72 km/h in metres per second?
level: easy
options: 15 m/s | 18 m/s | 20 m/s | 25 m/s
answer: c
check: 72 * 5 / 18
sim: units kmh=72
1. km/h to m/s: multiply by 5/18.
2. 72 × 5/18 = 4 × 5 = **20 m/s**.

### A runner keeps up 5 m/s. What is that in km/h?
level: easy
options: 15 km/h | 18 km/h | 20 km/h | 25 km/h
answer: b
check: 5 * 18 / 5
sim: units kmh=18
1. m/s to km/h: multiply by 18/5.
2. 5 × 18/5 = **18 km/h**.

## Average speed
Average speed is total distance ÷ total time. It is almost never the plain average of the speeds, because you spend more time at the slower speed, so the slow part pulls the average down more.

When the same distance is covered at x and then at y, the average is 2xy / (x + y). In the drawing, look at the time line: the slow leg is the longer bar.

```sim average
x=40
y=60
d=120
```

### A car goes from A to B at 40 km/h and comes back on the same road at 60 km/h. What is its average speed for the whole trip?
level: easy
options: 45 km/h | 48 km/h | 50 km/h | 52 km/h
answer: b
check: 2 * 40 * 60 / (40 + 60)
sim: average x=40 y=60 d=120
1. Pick any distance to see it: say A to B is 120 km.
2. Time there = 120/40 = 3 h. Time back = 120/60 = 2 h.
3. Average = 240 km ÷ 5 h = **48 km/h**, the same as 2 × 40 × 60 / 100.
trap: 50 km/h, the middle of 40 and 60, is the answer the question wants you to fall for.

### Someone covers three equal stretches at 10 km/h, 20 km/h and 30 km/h. What is the average speed?
level: medium
options: 15 km/h | 180/11 km/h | 18 km/h | 20 km/h
answer: b
check: 3 / (1/10 + 1/20 + 1/30)
1. Let each stretch be 60 km (60 divides by 10, 20 and 30).
2. Times: 60/10 = 6 h, 60/20 = 3 h, 60/30 = 2 h. Total 11 h.
3. Average = 180 km ÷ 11 h = **180/11 km/h**, about 16.4 km/h.
shortcut: For equal distances, picking a distance that every speed divides keeps all the times whole.

### A man goes half of a journey at 30 km/h and the other half at 20 km/h, and takes 10 hours in all. How long is the journey?
level: medium
options: 200 km | 240 km | 250 km | 300 km
answer: b
check: 10 / (1/60 + 1/40)
sim: average x=30 y=20 d=120
1. Average speed for two equal halves = 2 × 30 × 20 / (30 + 20) = 1200/50 = 24 km/h.
2. Distance = average speed × total time = 24 × 10 = **240 km**.
3. Check: 120 km at 30 km/h is 4 h, and 120 km at 20 km/h is 6 h. 4 + 6 = 10. Right.

## Two movers: relative speed
When two things move at once, watch the gap between them, not each of them.

- Moving **towards** each other, the gap closes by both speeds every hour: relative speed = a + b.
- Moving the **same way**, the faster one gains only the difference: relative speed = a - b.

Then time to meet (or to catch up) = the gap ÷ the relative speed.

```sim meet
gap=300
a=70
b=80
mode=head-on
```

### Two towns are 300 km apart. A car leaves each town at the same time, heading for the other, at 70 km/h and 80 km/h. After how long do they meet?
level: easy
options: 1.5 h | 2 h | 2.5 h | 3 h
answer: b
check: 300 / (70 + 80)
sim: meet gap=300 a=70 b=80 mode=head-on
1. They move towards each other, so the gap closes at 70 + 80 = 150 km every hour.
2. Time = 300 ÷ 150 = **2 h**.

### A thief is 200 m ahead of a police officer. The thief runs at 8 km/h and the officer at 10 km/h. How long until the officer catches the thief?
level: medium
options: 5 min | 6 min | 8 min | 10 min
answer: b
check: 0.2 / (10 - 8) * 60
sim: meet gap=0.2 a=10 b=8 mode=chase
1. Same direction, so the gap closes at 10 - 8 = 2 km/h.
2. The gap is 200 m = 0.2 km.
3. Time = 0.2 ÷ 2 = 0.1 h = **6 min**.
trap: Keep the units together: 200 m with 2 km/h needs the 200 m turned into 0.2 km first.

### Two people start 60 km apart and walk towards each other at 4 km/h and 6 km/h. A dog starts with the first person and runs back and forth between them at 10 km/h until they meet. How far does the dog run?
level: medium
options: 50 km | 60 km | 72 km | 100 km
answer: b
check: 60 / (4 + 6) * 10
sim: meet gap=60 a=4 b=6 mode=head-on
1. Do not follow the dog's trips. Find how long it runs: the people meet after 60 ÷ (4 + 6) = 6 h.
2. The dog runs the whole 6 hours at 10 km/h: 6 × 10 = **60 km**.
why: When a question looks like an endless sum, look for the one time that every piece shares.

### A bus leaves at 9:00 at 40 km/h. A car leaves the same place at 10:00 on the same road at 60 km/h. At what time does the car catch the bus?
level: medium
options: 11:00 | 11:30 | 12:00 | 12:30
answer: c
check: "12:00" if 10 + 40 / (60 - 40) == 12 else "no"
sim: meet gap=40 a=60 b=40 mode=chase
1. By 10:00 the bus has a head start of 40 km.
2. The car gains 60 - 40 = 20 km each hour.
3. It needs 40 ÷ 20 = 2 h, so it catches the bus at **12:00**.

## Same road, new speed
On a fixed distance, speed and time pull in opposite directions: double the speed and the time halves. If the new speed is 3/4 of the usual, the new time is 4/3 of the usual. The difference between the two times is what late and early questions give you.

```sim late
frac=3/4
diff=20
```

### Walking at 3/4 of his usual speed, a man reaches his office 20 minutes late. What is his usual time?
level: medium
options: 45 min | 60 min | 75 min | 80 min
answer: b
check: 20 / (4/3 - 1)
sim: late frac=3/4 diff=20
1. Speed × 3/4 means time × 4/3.
2. So the new time is the usual time plus 1/3 of it, and that extra 1/3 is the 20 minutes.
3. Usual time = 20 × 3 = **60 min**.

### Two cars cover the same road with speeds in the ratio 3 : 4. What is the ratio of the times they take?
level: easy
options: 3 : 4 | 4 : 3 | 9 : 16 | 16 : 9
answer: b
check: "4 : 3"
1. Same distance, so time goes the opposite way to speed.
2. Flip the speed ratio: times are **4 : 3**.

### At 4 km/h a student reaches school 6 minutes late. At 5 km/h she is 4 minutes early. How far is the school?
level: medium
options: 3 km | 10/3 km | 4 km | 5 km
answer: b
check: (10 / 60) / (1/4 - 1/5)
1. Between the two trips the time changes by 6 + 4 = 10 minutes = 1/6 h.
2. Time at 4 km/h minus time at 5 km/h: d/4 - d/5 = d/20.
3. d/20 = 1/6, so d = 20/6 = **10/3 km** (3 km 333 m).

### At 45 km/h a bus arrives 10 minutes late, and at 50 km/h it arrives 10 minutes early. How long is the route?
level: hard
options: 120 km | 135 km | 150 km | 180 km
answer: c
check: (20 / 60) / (1/45 - 1/50)
1. The two trips differ by 10 + 10 = 20 minutes = 1/3 h.
2. d/45 - d/50 = d × (10 - 9)/450 = d/450.
3. d/450 = 1/3, so d = **150 km**. Check: 150/45 = 3 h 20 min and 150/50 = 3 h. The gap is 20 minutes.

### A car's speed rises by 2 km/h at the end of every hour. It covers 35 km in the first hour. How far does it go in 12 hours?
level: hard
options: 528 km | 552 km | 572 km | 600 km
answer: b
check: sum(35 + 2 * i for i in range(12))
1. The hourly distances are 35, 37, 39, ... going up by 2: an arithmetic progression.
2. The 12th hour covers 35 + 11 × 2 = 57 km.
3. Total = 12 × (first + last)/2 = 12 × (35 + 57)/2 = 6 × 92 = **552 km**.
shortcut: The middle of an evenly rising list is the average of its ends, so total = count × (first + last)/2.
