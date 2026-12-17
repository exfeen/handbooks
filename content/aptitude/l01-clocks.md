title: Clocks

A clock is two runners on a round track of 360°: a fast one (the minute hand) and a slow one (the hour hand). Every clock question is about the gap between them, which changes at exactly 5.5° a minute.

## Cheat sheet
| Fact | Value | Why |
| --- | --- | --- |
| Minute hand speed | 6° a minute | 360° in 60 minutes |
| Hour hand speed | 0.5° a minute | 30° (one number) in 60 minutes |
| The gap changes by | 5.5° a minute | 6 - 0.5 |
| Angle at H:M | \|30H - 5.5M\| | if it is over 180°, take 360 minus it |
| Hands together | every 720/11 = 65 5/11 min | 11 times in 12 hours, 22 times a day |
| Hands at right angles | 22 times in 12 hours | 44 times a day |
| Hands in a straight line, opposite | 11 times in 12 hours | 22 times a day |
| Mirror image of H:M | 11:60 - H:M | a mirror flips left and right |

> remember Words first: The **angle between the hands** is the smaller of the two angles they make, unless the question asks for the **reflex angle** (the bigger one, over 180°). **Coincide** means the hands lie on top of each other.

## The angle at any time
Measure both hands from 12, clockwise.

- The minute hand turns 360° in 60 minutes: 6° every minute. At M minutes past, it is at 6M.
- The hour hand turns 30° from one number to the next in 60 minutes: 0.5° every minute. At H:M it is at 30H + 0.5M. That 0.5M is the part people forget: at 3:30 the hour hand is halfway between 3 and 4, not on the 3.

The angle is the difference: (30H + 0.5M) - 6M = 30H - 5.5M. Drop the minus sign if there is one, and if the answer is over 180°, the smaller angle is 360 minus it. Press play to watch the shaded angle change as the minutes go by.

```sim clock
h=3
m=20
```

### What is the angle between the hands at 3:00?
level: easy
options: 60° | 75° | 90° | 105°
answer: c
check: abs(30 * 3 - 5.5 * 0)
sim: clock h=3 m=0
1. At 3:00 the minute hand is on 12 and the hour hand exactly on 3.
2. Three numbers apart, 30° each: **90°**.

### What is the angle between the hands at 3:20?
level: easy
options: 10° | 20° | 30° | 40°
answer: b
check: abs(30 * 3 - 5.5 * 20)
sim: clock h=3 m=20
1. Use |30H - 5.5M| with H = 3, M = 20.
2. |90 - 110| = **20°**.
trap: 0° is the answer if you forget that the hour hand has moved on from the 3 in 20 minutes (by 10°).

### What is the angle between the hands at 4:30?
level: easy
options: 30° | 45° | 60° | 75°
answer: b
check: abs(30 * 4 - 5.5 * 30)
sim: clock h=4 m=30
1. |30 × 4 - 5.5 × 30| = |120 - 165| = **45°**.
why: The minute hand is on 6 (180°). The hour hand is halfway between 4 and 5 (135°). 180 - 135 = 45.

### What is the angle between the hands at 7:20?
level: easy
options: 90° | 100° | 110° | 120°
answer: b
check: abs(30 * 7 - 5.5 * 20)
sim: clock h=7 m=20
1. |30 × 7 - 5.5 × 20| = |210 - 110| = **100°**.

### What is the angle between the hands at 10:25?
level: medium
options: 162.5° | 170° | 172.5° | 197.5°
answer: a
check: abs(30 * 10 - 5.5 * 25)
sim: clock h=10 m=25
1. |30 × 10 - 5.5 × 25| = |300 - 137.5| = 162.5°.
2. That is under 180°, so it is already the smaller angle: **162.5°**.
trap: 197.5° is the other side of the same two hands, the reflex angle.

### What is the reflex angle between the hands at 6:15?
level: medium
options: 97.5° | 180° | 247.5° | 262.5°
answer: d
check: 360 - abs(30 * 6 - 5.5 * 15)
sim: clock h=6 m=15
1. The angle: |180 - 82.5| = 97.5°.
2. The reflex angle is the larger side: 360 - 97.5 = **262.5°**.

## When the hands meet, cross at right angles or point apart
Set the angle formula equal to what you want and solve for M.

- Together: 30H - 5.5M = 0, so M = 60H/11 minutes past H.
- At right angles: 30H - 5.5M = 90 or -90.
- Opposite, in a straight line: 30H - 5.5M = 180 or -180.

Keep only the answers between 0 and 60. The minute hand laps the hour hand every 720/11 = 65 5/11 minutes, so they meet 11 times in 12 hours, not 12: the meeting that would fall between 11 and 1 is the one at 12. Press play from 12:00 and count the overlaps.

```sim clock
h=12
m=0
```

### How many times do the hands coincide in a day?
level: easy
options: 21 | 22 | 23 | 24
answer: b
check: 2 * 11
sim: clock h=12 m=0
1. The minute hand gains 360° on the hour hand every 720/11 minutes, so in 12 hours (720 minutes) it laps it 11 times.
2. A day is two such halves: 11 × 2 = **22**.
trap: 24 assumes one meeting every hour, but between 11 and 1 they meet only once, at 12.

### How many times are the hands at right angles in a day?
level: easy
options: 22 | 24 | 44 | 48
answer: c
check: 44
1. In each lap the minute hand passes a right angle twice: once before it catches the hour hand and once after.
2. 11 laps in 12 hours gives 22 right angles; a day has twice that: **44**.

### How many times in a day do the hands lie in one straight line, either together or opposite?
level: medium
options: 22 | 24 | 44 | 48
answer: c
check: 22 + 22
1. Together: 22 times a day.
2. Opposite (180° apart): once per lap, so also 22 times a day.
3. Straight line in either way: 22 + 22 = **44**.

### At what time between 4 and 5 do the hands coincide?
level: medium
options: 20 min past 4 | 21 9/11 min past 4 | 22 min past 4 | 24 6/11 min past 4
answer: b
check: 30 * 4 / 5.5
sim: clock h=4 m=21
1. Together means 30H - 5.5M = 0, with H = 4.
2. 120 = 5.5M, so M = 120/5.5 = 240/11 = **21 9/11 min past 4**.

### At what time between 2 and 3 are the hands at right angles?
level: medium
options: 10 10/11 min past 2 | 25 5/11 min past 2 | 27 3/11 min past 2 | 30 min past 2
answer: c
check: (30 * 2 + 90) / 5.5
sim: clock h=2 m=27
1. Right angle: 30 × 2 - 5.5M = 90 or -90.
2. 60 - 5.5M = 90 gives a negative M, so drop it.
3. 60 - 5.5M = -90 gives 5.5M = 150, M = 300/11 = **27 3/11 min past 2**.
why: Between 2 and 3 the minute hand starts behind the hour hand, so it reaches 90° ahead only once in that hour.

### At what time between 4 and 5 are the hands pointing in opposite directions?
level: hard
options: 50 min past 4 | 52 4/11 min past 4 | 54 6/11 min past 4 | 56 min past 4
answer: c
check: (30 * 4 + 180) / 5.5
sim: clock h=4 m=54
1. Opposite: 30 × 4 - 5.5M = 180 or -180.
2. 120 - 5.5M = 180 gives a negative M.
3. 120 - 5.5M = -180 gives 5.5M = 300, M = 600/11 = **54 6/11 min past 4**.

## A clock in a mirror
A mirror flips a clock left to right, so a hand at angle a appears at 360 - a. That turns any time H:M into 11:60 - H:M (the same as 12:00 minus it). For example, 3:20 looks like 11:60 - 3:20 = 8:40. The rule works both ways: if the mirror shows 8:40, the real time is 3:20.

```sim mirror
h=3
m=20
```

### A clock seen in a mirror shows 8:20. What is the real time?
level: easy
options: 3:20 | 3:40 | 4:20 | 4:40
answer: b
check: "3:40" if (720 - (8 * 60 + 20)) == 3 * 60 + 40 else "no"
sim: mirror h=8 m=20
1. Real time = 11:60 - 8:20.
2. 60 - 20 = 40 minutes, 11 - 8 = 3 hours: **3:40**.

### The real time is 2:45. What does the clock look like in a mirror?
level: easy
options: 9:15 | 10:15 | 9:45 | 10:45
answer: a
check: "9:15" if (720 - (2 * 60 + 45)) == 9 * 60 + 15 else "no"
sim: mirror h=2 m=45
1. Mirror time = 11:60 - 2:45 = **9:15**.

## Fast and slow clocks
A clock that gains runs ahead of true time; a clock that loses falls behind. Work with the rate: how many minutes it gains for every true hour (or day), then scale. If the question gives the clock's time and asks for the true time, divide by the clock's rate instead of multiplying.

> tip The 65 5/11 rule: In a correct clock the hands meet every 65 5/11 minutes. If they meet sooner in true time, the clock is fast; if later, it is slow.

### A clock gains 5 minutes every hour. It is set right at 12 noon. What does it show at 6 pm true time?
level: easy
options: 6:25 | 6:30 | 6:35 | 6:05
answer: b
check: "6:30" if 6 * 5 == 30 else "no"
1. From noon to 6 pm is 6 true hours.
2. It gains 6 × 5 = 30 minutes, so it shows **6:30**.

### A clock is set right at 8 am. It gains 10 minutes in 24 hours. What is the true time when it shows 1 pm the next day?
level: hard
options: 12:45 pm | 12:48 pm | 12:50 pm | 12:52 pm
answer: b
check: "12:48 pm" if round(29 * 24 / (24 + 10 / 60) * 60) == 28 * 60 + 48 else "no"
1. From 8 am to 1 pm the next day, the clock shows 29 hours have gone by.
2. The clock shows 24 h 10 min (145/6 h) for every 24 true hours.
3. True time gone = 29 × 24 ÷ (145/6) = 29 × 144/145 = 28.8 h = 28 h 48 min.
4. 8 am + 28 h 48 min = **12:48 pm** the next day.
trap: Subtracting the gain for 29 hours (about 12 minutes) gives 12:48 only by luck; it is the rate that must be scaled, not the time.

### The hands of a clock coincide every 64 minutes of true time. How much does the clock gain or lose in a day?
level: hard
options: gains 32 8/11 min | loses 32 8/11 min | gains 30 min | loses 30 min
answer: a
check: "gains 32 8/11 min" if abs((720/11 - 64) * 1440 / 64 - 360/11) < 1e-9 else "no"
1. In a correct clock the hands meet every 720/11 = 65 5/11 minutes of clock time.
2. This clock shows those 65 5/11 minutes in only 64 true minutes, so it runs fast: it gains 1 5/11 = 16/11 min every 64 true minutes.
3. A day is 1440 true minutes: 1440/64 × 16/11 = 22.5 × 16/11 = 360/11 = **gains 32 8/11 min**.
