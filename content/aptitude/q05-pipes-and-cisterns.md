title: Pipes and Cisterns

A pipe that fills a tank in n hours adds 1/n of it every hour, and a pipe that empties it in n hours takes 1/n away. This is [Time and Work](#q04) with one new idea: an outlet is a worker with a minus sign.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| An inlet | fills in n hours, so +1/n of the tank an hour | a pipe brings water in |
| An outlet or a leak | empties in n hours, so -1/n of the tank an hour | a pipe or a hole lets water out |
| Net rate | add the inlets, take away the outlets | several pipes are open at once |
| Time to fill | the part to fill ÷ the net rate | the net rate is above zero |
| Time to empty | the water in the tank ÷ (outlets - inlets) | the net rate is below zero |
| Total work method | tank = LCM of the times, in units | the times are whole numbers |
| A leak slows the filling | leak rate = 1/(time without) - 1/(time with) | "because of a leak it took longer" |
| Pipes closed or opened part way | add up the water, part by part | the open pipes change |
| Pipes opened alternately | find the change in one round, but check the last hour | pipes take turns |

> remember Words first: A **cistern** is a water tank. An **inlet** is a pipe that brings water in; an **outlet** takes water out. A **leak** is a hole that acts like an outlet. **Capacity** is how much the full tank holds. The **net rate** is how much the water level changes in an hour once every open pipe is counted.

## Inlets and outlets
Think of the water in litres first. An inlet that lets in 30 litres a minute and an outlet that lets out 20 litres a minute, both open, leave 30 - 20 = 10 more litres in the tank each minute. That is the **net rate**. A 600-litre tank fills in 600 ÷ 10 = 60 minutes.

Most questions give times, not litres: "pipe A fills the tank in 12 hours". As in time and work, call the tank a number of units that every time divides, the LCM. With A filling in 12 hours, B in 15 hours and C emptying in 20 hours, call the tank 60 units:

- A puts in 60 ÷ 12 = 5 units an hour.
- B puts in 60 ÷ 15 = 4 units an hour.
- C takes out 60 ÷ 20 = 3 units an hour.

Net rate = 5 + 4 - 3 = 6 units an hour, so the empty tank fills in 60 ÷ 6 = 10 hours. Press play to watch it fill. Make the outlet faster than the inlets and the tank never fills; start it full and it empties.

```sim q05-tank
a=12
b=15
c=20
```

> trap The outlet subtracts: Adding every pipe's rate, outlets included, is the most common slip. Mark each pipe + or - before you add anything.

### A tank holds 600 litres. An inlet lets in 30 litres a minute and an outlet lets out 20 litres a minute. Both are opened when the tank is empty. How long does it take to fill?
level: easy
options: 12 min | 20 min | 30 min | 60 min
answer: d
check: 600 / (30 - 20)
1. Each minute the tank gains 30 - 20 = 10 litres.
2. 600 litres ÷ 10 litres a minute = **60 min**.
trap: 12 min comes from adding the two flows, 600 ÷ 50.

### Pipe A fills a tank in 10 hours and pipe B empties it in 15 hours. Both are opened when the tank is empty. How long does it take to fill?
level: easy
options: 6 h | 12.5 h | 25 h | 30 h
answer: d
check: 1 / (1/10 - 1/15)
sim: q05-tank a=10 b=0 c=15
1. Call the tank 30 units (the LCM of 10 and 15).
2. A puts in 3 units an hour and B takes out 2.
3. Net: 3 - 2 = 1 unit an hour, so 30 units take **30 h**.
trap: 6 h is what you get if B also fills the tank.

### Pipes A and B fill a tank in 12 hours and 15 hours, and pipe C empties it in 20 hours. All three are opened when the tank is empty. How long does it take to fill?
level: easy
options: 8 h | 10 h | 12 h | 15 h
answer: b
check: 1 / (1/12 + 1/15 - 1/20)
sim: q05-tank a=12 b=15 c=20
1. Call the tank 60 units.
2. A puts in 5 an hour, B puts in 4 and C takes out 3.
3. Net: 5 + 4 - 3 = 6 units an hour.
4. Time = 60 ÷ 6 = **10 h**.

### Two pipes fill a tank in 20 minutes and 30 minutes. How long do they take together?
level: easy
options: 10 min | 12 min | 15 min | 25 min
answer: b
check: 1 / (1/20 + 1/30)
sim: q05-tank a=20 b=30 c=0 per=minutes
1. Call the tank 60 units: the pipes put in 3 and 2 units a minute.
2. Together 5 units a minute, so 60 ÷ 5 = **12 min**.
trap: 25 min is the average of the two times. Two pipes are faster than either one.

### Pipes A, B and C together fill a tank in 30 minutes. A alone fills it in 20 minutes and B alone in 30 minutes, but C is an outlet. How long does C take to empty the full tank on its own?
level: medium
options: 12 min | 15 min | 20 min | 30 min
answer: c
check: 1 / (1/20 + 1/30 - 1/30)
sim: q05-tank a=20 b=30 c=20 per=minutes
1. Call the tank 60 units. A puts in 3 a minute and B puts in 2.
2. All three together fill it in 30 minutes: a net 60 ÷ 30 = 2 units a minute.
3. So C takes out 3 + 2 - 2 = 3 units a minute.
4. C alone empties 60 units in 60 ÷ 3 = **20 min**.

### One pipe fills a tank three times as fast as another. Together they fill it in 36 minutes. How long does the slower pipe take alone?
level: medium
options: 48 min | 72 min | 108 min | 144 min
answer: d
check: 36 * (3 + 1)
sim: q05-tank a=48 b=144 c=0 per=minutes
1. Let the slow pipe put in 1 unit a minute; the fast pipe puts in 3.
2. Together 4 units a minute for 36 minutes: the tank is 4 × 36 = 144 units.
3. The slow pipe alone: 144 ÷ 1 = **144 min**.
trap: 48 min is the fast pipe's time.

## A tank that is not empty
Nothing changes when the tank starts part full or full: only the amount of water to add or to remove changes.

- To fill: time = (the part still empty) ÷ (the net rate in).
- To empty: time = (the water in the tank) ÷ (the net rate out).

The net rate tells you which one happens. If more goes in than out, the level rises; if more goes out than in, the level falls, even with an inlet open. In the drawing, pick where the tank starts.

```sim q05-tank
a=6
b=0
c=9
start=1/3
```

### A tank is full. Its outlet can empty it in 8 hours, and an inlet that fills it in 12 hours is left open by mistake. How long does the tank take to empty?
level: easy
options: 4 h | 10 h | 20 h | 24 h
answer: d
check: 1 / (1/8 - 1/12)
sim: q05-tank a=12 b=0 c=8 start=full
1. Call the tank 24 units: the outlet takes out 3 an hour and the inlet puts in 2.
2. Net: 3 - 2 = 1 unit an hour out.
3. 24 units ÷ 1 = **24 h** to empty.

### A tank is one third full. Pipe A fills the empty tank in 6 hours and pipe B empties the full tank in 9 hours. Both are opened. How long until the tank is full?
level: easy
options: 6 h | 9 h | 12 h | 18 h
answer: c
check: (1 - 1/3) / (1/6 - 1/9)
sim: q05-tank a=6 b=0 c=9 start=1/3
1. Call the tank 18 units. One third full means 6 units are in; 12 more are needed.
2. A puts in 3 an hour and B takes out 2: net 1 unit an hour.
3. Time = 12 ÷ 1 = **12 h**.
trap: 18 h is the time from empty. The first third is already there.

### A cistern is half full. Pipe A fills the whole cistern in 10 minutes and pipe B empties the whole cistern in 8 minutes. Both are opened together. What happens?
level: medium
options: it fills in 20 min | it empties in 10 min | it empties in 20 min | it empties in 40 min
answer: c
check: ("it empties in " if 1/8 > 1/10 else "it fills in ") + str(round((1/2) / (1/8 - 1/10))) + " min"
sim: q05-tank a=10 b=0 c=8 start=1/2 per=minutes
1. Call the cistern 40 units. Half full: 20 units are in.
2. A puts in 4 a minute and B takes out 5: net 1 unit a minute out, so it empties.
3. Time = 20 ÷ 1 = **it empties in 20 min**.
why: The outlet is faster, so the level falls even though water is coming in.

## Leaks
A **leak** is an outlet nobody chose. Questions usually say: "a pipe fills the tank in 6 hours, but because of a leak it takes 8 hours". Compare the two rates:

- Without the leak the tank gains 1/6 of itself an hour.
- With the leak it gains only 1/8 an hour.
- The leak is the difference: 1/6 - 1/8 = 4/24 - 3/24 = 1/24 an hour. On its own, the leak empties the full tank in 24 hours.

Set C to 24 in the first drawing with A at 6 to see the filling slow to 8 hours.

### A pipe fills a tank in 6 hours. Because of a leak, it takes 8 hours. How long would the leak take to empty the full tank?
level: easy
options: 2 h | 14 h | 24 h | 48 h
answer: c
check: 1 / (1/6 - 1/8)
sim: q05-tank a=6 b=0 c=24
1. Without the leak: 1/6 of the tank an hour. With it: 1/8 an hour.
2. The leak takes away 1/6 - 1/8 = 4/24 - 3/24 = 1/24 of the tank an hour.
3. So it empties the full tank in **24 h**.
trap: 2 h is 8 - 6. Times do not subtract; rates do.

### A pipe can fill a cistern in 2 hours. Because of a leak, it takes 20 minutes longer. How long would the leak take to empty the full cistern?
level: medium
options: 7 h | 12 h | 14 h | 16 h
answer: c
check: 1 / (1/2 - 1/(2 + 20/60))
sim: q05-tank a=2 b=0 c=14
1. With the leak it takes 2 h 20 min = 7/3 hours, so it fills 3/7 of the cistern an hour.
2. Without the leak it fills 1/2 an hour.
3. The leak: 1/2 - 3/7 = 7/14 - 6/14 = 1/14 of the cistern an hour.
4. It empties the full cistern in **14 h**.

### Pipes A and B fill a tank in 12 hours and 18 hours. With both open, a leak makes the tank take 48 minutes longer to fill. How long would the leak take to empty the full tank?
level: hard
options: 36 h | 48 h | 60 h | 72 h
answer: d
check: 1 / (1/12 + 1/18 - 1 / (1 / (1/12 + 1/18) + 48/60))
sim: q05-tank a=12 b=18 c=72
1. Without the leak: 1/12 + 1/18 = 3/36 + 2/36 = 5/36 of the tank an hour, so 36/5 = 7.2 h = 7 h 12 min.
2. With the leak: 7 h 12 min + 48 min = 8 h, so 1/8 of the tank an hour.
3. The leak: 5/36 - 1/8 = 10/72 - 9/72 = 1/72 of the tank an hour.
4. It empties the full tank in **72 h**.

### A full tank has a leak that would empty it in 6 hours. An inlet that lets in 4 litres a minute is opened, and now the tank empties in 8 hours. How many litres does the tank hold?
level: hard
options: 2,880 litres | 4,320 litres | 5,760 litres | 7,200 litres
answer: c
check: 4 * 60 / (1/6 - 1/8)
1. Let the tank hold C litres. The leak takes out C/6 litres an hour.
2. With the inlet open the tank loses only C/8 litres an hour.
3. So the inlet puts in C/6 - C/8 = C/24 litres an hour.
4. The inlet puts in 4 × 60 = 240 litres an hour, so C/24 = 240 and C = **5,760 litres**.
why: This is the one kind of question where litres matter. Set the capacity as C, write each rate as a part of C, and match it to the litres.

## Pipes switched on or off part way
When pipes are closed or opened during the filling, split the time into parts and add up the water from each part. The parts must add up to the full tank.

- Both open for k hours, then one closed: work out what the first k hours did, and let the pipe still open do the rest.
- One opened later: the first pipe works alone at the start, then they work together.
- "Closed after how long, so that the tank is full in T hours?" The pipe left open works the whole T hours; whatever it does not do, the other pipe did, and that gives how long it was open.

The drawing below plots the water level against time. Each straight piece has a slope equal to the net rate of the pipes open just then.

```sim q05-switch
a=10
b=15
k=3
per=minutes
```

### Pipes A and B fill a tank in 10 minutes and 15 minutes. Both are opened together, and after 3 minutes B is turned off. How many more minutes does A take to fill the tank?
level: medium
options: 3 min | 5 min | 7 min | 7 1/2 min
answer: b
check: (1 - 3 * (1/10 + 1/15)) * 10
sim: q05-switch a=10 b=15 k=3 mode=close-B per=minutes
1. Call the tank 30 units: A puts in 3 a minute and B puts in 2.
2. 3 minutes with both open: 3 × 5 = 15 units.
3. 15 units are left for A alone at 3 a minute: **5 min**.
trap: 7 1/2 min is what B would take alone. Check which pipe is still running.

### Pipe A fills a tank in 8 hours and pipe B fills it in 12 hours. A is opened, and B is opened 2 hours later. How long after A was opened is the tank full?
level: medium
options: 4 4/5 h | 5 h | 5 3/5 h | 6 h
answer: c
check: 2 + (1 - 2/8) / (1/8 + 1/12)
sim: q05-switch a=8 b=12 k=2 mode=open-B-late
1. Call the tank 24 units: A puts in 3 an hour and B puts in 2.
2. A alone for 2 hours: 6 units. 18 units are left.
3. Together they put in 5 an hour: 18 ÷ 5 = 3 3/5 h.
4. In all: 2 + 3 3/5 = **5 3/5 h**, which is 5 h 36 min.

### Pipes A and B fill a tank in 24 minutes and 32 minutes. Both are opened together. After how many minutes should B be turned off so that the tank is full in exactly 18 minutes?
level: hard
options: 6 min | 8 min | 9 min | 12 min
answer: b
check: (1 - 18/24) * 32
sim: q05-switch a=24 b=32 k=8 mode=close-B per=minutes
1. A stays open for all 18 minutes and fills 18/24 = 3/4 of the tank.
2. So B filled the other 1/4.
3. B fills 1/32 a minute, so it was open for 1/4 ÷ 1/32 = **8 min**.
why: Start with the pipe that runs the whole time. What it leaves undone tells you about the other pipe.

### Taps A, B and C fill a tank in 12, 15 and 20 hours. All three are opened, and after 2 hours C is closed. How many more hours do A and B take to fill the tank?
level: medium
options: 3 h | 4 h | 5 h | 6 h
answer: b
check: (1 - 2 * (1/12 + 1/15 + 1/20)) / (1/12 + 1/15)
1. Call the tank 60 units: A puts in 5 an hour, B puts in 4 and C puts in 3.
2. 2 hours with all three: 2 × 12 = 24 units. 36 are left.
3. A and B put in 9 an hour: 36 ÷ 9 = **4 h** more.

## Pipes opened alternately
When pipes take turns, find what one full round does. But be careful at the end: the tank fills as soon as the water reaches the top, which can happen part way through a round or part way through an hour.

The classic trap: an inlet fills in 4 hours and an outlet empties in 6 hours, opened one hour each in turn. Call the tank 12 units. Each 2-hour round adds 3 - 2 = 1 unit, so it looks like 12 rounds, 24 hours. But after 9 rounds (18 hours) the tank holds 9 units, and in hour 19 the inlet adds 3: the tank is full before the outlet gets another turn. Try it in the drawing: B "empties", story "alternate".

```sim q05-switch
a=4
b=6
bkind=empties
mode=alternate
```

### Pipes A and B fill a tank in 6 hours and 8 hours. They are opened alternately for one hour each, A first. How long does the tank take to fill?
level: medium
options: 6 1/2 h | 6 3/4 h | 6 6/7 h | 7 h
answer: b
check: 2 * (24 // 7) + (24 - 24 // 7 * 7) / 4
sim: q05-switch a=6 b=8 mode=alternate
1. Call the tank 24 units: A puts in 4 an hour and B puts in 3.
2. One round of 2 hours puts in 7 units. 3 rounds (6 hours) put in 21.
3. 3 units are left. Hour 7 is A's: 3 units at 4 an hour take 3/4 of an hour.
4. In all: 6 + 3/4 = **6 3/4 h**.

### An inlet fills a tank in 4 hours and an outlet empties it in 6 hours. Starting with the tank empty, they are opened alternately for one hour each, the inlet first. When is the tank full?
level: hard
options: 19 h | 20 h | 23 h | 24 h
answer: a
check: (12 - 3) // (3 - 2) * 2 + 1
sim: q05-switch a=4 b=6 bkind=empties mode=alternate
1. Call the tank 12 units: the inlet puts in 3 an hour and the outlet takes out 2.
2. Each 2-hour round adds 3 - 2 = 1 unit.
3. The tank is full as soon as an inlet hour starts with 9 units in it, since 9 + 3 = 12.
4. Reaching 9 units takes 9 rounds = 18 hours. Hour 19 is the inlet's, and it fills the tank: **19 h**.
trap: 24 h counts 12 rounds of 1 unit each, forgetting that the inlet's hour can top the tank up before the outlet runs again.
