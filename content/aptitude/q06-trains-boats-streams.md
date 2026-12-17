title: Trains, Boats and Streams

Trains and boats are [Speed, Time and Distance](#q01) with one twist each. A train is long, so its own length has to go past too; a river moves, so its speed is added to the boat's going down and taken away going up.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| km/h to m/s | multiply by 5/18 | lengths are in metres and times in seconds |
| Passing a pole, a signal or a standing person | distance = the train's length | the thing passed has no length |
| Passing a platform, a bridge or a tunnel | distance = train + platform | the thing passed has a length too |
| Passing a moving person | train's length at the relative speed | someone walks beside the track |
| Two trains, opposite directions | (L1 + L2) ÷ (S1 + S2) | they cross each other |
| Two trains, same direction | (L1 + L2) ÷ (S1 - S2) | the faster one overtakes |
| Downstream speed | boat + stream = u + v | going with the current |
| Upstream speed | boat - stream = u - v | going against the current |
| Boat in still water | (downstream + upstream) ÷ 2 | you know both moving speeds |
| Speed of the stream | (downstream - upstream) ÷ 2 | you know both moving speeds |

> remember Words first: The **length** of a train is from its front to its back end. To **pass** or **cross** something means from the moment the front reaches it to the moment the back end leaves it. **Relative speed** is how fast the gap between two movers changes. **Downstream** is the way the river flows; **upstream** is against it. **Still water** speed is how fast the boat goes on a lake with no current.

## A train passing a pole
A train passes a pole when its back end goes by the pole. At the start the pole is level with the front. At the end it is level with the back. In between, the train has moved forward exactly its own length.

So: time to pass a pole = length of train ÷ speed of train. A man standing by the track, a signal post or a tree all count as a pole: they have no length worth counting.

Lengths come in metres and times in seconds, so change km/h into m/s first: multiply by 5/18, because 1 km/h is 1000 m in 3600 s. 54 km/h = 15 m/s, 72 km/h = 20 m/s, 36 km/h = 10 m/s.

```sim q06-train
len=150
speed=54
obj=pole
```

### A train 150 m long runs at 54 km/h. How long does it take to pass a pole?
level: easy
options: 8 s | 10 s | 12 s | 15 s
answer: b
check: 150 / (54 * 5 / 18)
sim: q06-train len=150 speed=54 obj=pole
1. Change the speed to m/s: 54 × 5/18 = 15 m/s.
2. Passing a pole, the train moves its own length: 150 m.
3. Time = 150 ÷ 15 = **10 s**.

### A train running at 72 km/h passes a signal post in 12 seconds. How long is the train?
level: easy
options: 200 m | 240 m | 260 m | 864 m
answer: b
check: 72 * 5 / 18 * 12
sim: q06-train len=240 speed=72 obj=pole
1. 72 km/h × 5/18 = 20 m/s.
2. In 12 s the train moves 20 × 12 = 240 m, and that is its own length: **240 m**.
trap: 864 m comes from 72 × 12 without changing km/h into m/s.

### A train 120 m long passes a man standing on the platform in 6 seconds. What is its speed in km/h?
level: easy
options: 20 km/h | 60 km/h | 72 km/h | 80 km/h
answer: c
check: 120 / 6 * 18 / 5
sim: q06-train len=120 speed=72 obj=pole
1. A standing man is like a pole: the train moves its own 120 m.
2. Speed = 120 ÷ 6 = 20 m/s.
3. In km/h: 20 × 18/5 = **72 km/h**.
trap: 20 km/h is the speed in m/s with the wrong unit on it.

## A train passing a platform or a bridge
Now the thing being passed has a length too. The front reaches the start of the platform, and the train has passed only when its back end leaves the far end. Follow the front: it travels the whole platform, then a whole train length more.

So: distance = length of train + length of platform. Press play and watch the front's distance grow to exactly that sum.

```sim q06-train
len=200
speed=72
obj=platform
plat=300
```

### A train 200 m long runs at 72 km/h. How long does it take to cross a platform 300 m long?
level: easy
options: 10 s | 15 s | 20 s | 25 s
answer: d
check: (200 + 300) / (72 * 5 / 18)
sim: q06-train len=200 speed=72 obj=platform plat=300
1. Speed: 72 × 5/18 = 20 m/s.
2. Distance = train + platform = 200 + 300 = 500 m.
3. Time = 500 ÷ 20 = **25 s**.
trap: 15 s uses only the platform, 300 ÷ 20. The train is not past until its back end clears the far end.

### A train 240 m long passes a pole in 12 seconds. How long will it take to pass a platform 360 m long?
level: medium
options: 18 s | 24 s | 30 s | 36 s
answer: c
check: (240 + 360) / (240 / 12)
sim: q06-train len=240 speed=72 obj=platform plat=360
1. From the pole: speed = 240 ÷ 12 = 20 m/s.
2. Platform: distance = 240 + 360 = 600 m.
3. Time = 600 ÷ 20 = **30 s**.

### A train passes a pole in 15 seconds and a platform 100 m long in 25 seconds. How long is the train?
level: medium
options: 100 m | 125 m | 150 m | 250 m
answer: c
check: 100 / (25 - 15) * 15
sim: q06-train len=150 speed=36 obj=platform plat=100
1. The platform takes 25 - 15 = 10 seconds longer than the pole.
2. Those 10 seconds are spent covering the extra 100 m, so the speed is 100 ÷ 10 = 10 m/s.
3. Passing the pole takes 15 s, so the train is 10 × 15 = **150 m** long.
why: The pole and the platform differ only by the platform's length. That difference gives the speed.

### A train crosses a bridge 160 m long in 30 seconds and another bridge 240 m long in 35 seconds. How long is the train?
level: medium
options: 240 m | 280 m | 320 m | 360 m
answer: c
check: (240 - 160) / (35 - 30) * 30 - 160
sim: q06-train len=320 speed=57.6 obj=platform plat=160
1. The second bridge is 80 m longer and takes 5 seconds longer, so the speed is 80 ÷ 5 = 16 m/s.
2. In 30 seconds the train covers 16 × 30 = 480 m, which is train + first bridge.
3. Train = 480 - 160 = **320 m**.

## A train passing a moving person
A man walking beside the track is a pole that moves. The train still has to get its whole length past him, but what matters is how fast the gap between them changes, the **relative speed**:

- He walks towards the train: they close in on each other, so add the speeds.
- He walks the same way as the train: the train gains only the difference, so subtract.

Someone walking inside the train is different: they ride along with it. A passenger walking towards the front at 4 km/h in a train going at 56 km/h moves over the ground at 56 + 4 = 60 km/h.

```sim q06-train
len=110
speed=60
obj=man
man=6
dir=towards
```

### A train 110 m long runs at 60 km/h. How long does it take to pass a man running at 6 km/h in the opposite direction?
level: medium
options: 5 s | 6 s | 7 s | 7 1/3 s
answer: b
check: 110 / ((60 + 6) * 5 / 18)
sim: q06-train len=110 speed=60 obj=man man=6 dir=towards
1. Opposite directions, so the speeds add: 60 + 6 = 66 km/h.
2. In m/s: 66 × 5/18 = 55/3 m/s.
3. Time = 110 ÷ 55/3 = 110 × 3/55 = **6 s**.
trap: 7 1/3 s subtracts the speeds, which is for a man walking the same way.

### A train 125 m long passes a man walking at 5 km/h in the same direction in 10 seconds. What is the speed of the train?
level: medium
options: 40 km/h | 45 km/h | 50 km/h | 55 km/h
answer: c
check: 125 / 10 * 18 / 5 + 5
sim: q06-train len=125 speed=50 obj=man man=5 dir=same-way
1. Relative speed = 125 ÷ 10 = 12.5 m/s = 12.5 × 18/5 = 45 km/h.
2. Same direction, so 45 km/h is the train's speed minus the man's.
3. Train = 45 + 5 = **50 km/h**.
trap: 45 km/h is only the relative speed. Add the man's speed back.

### A passenger walks towards the front of a train at 4 km/h. The train runs at 56 km/h. How fast is the passenger moving over the ground?
level: easy
options: 14 km/h | 52 km/h | 56 km/h | 60 km/h
answer: d
check: 56 + 4
1. The passenger is carried along at the train's 56 km/h.
2. Walking forwards adds 4 km/h: 56 + 4 = **60 km/h**.
why: Walking towards the back would give 56 - 4 = 52 km/h.

## Two trains passing each other
Two trains are past each other when their back ends part. From the moment their fronts meet, together they must cover both lengths, L1 + L2. How fast they cover it depends on the direction:

- Opposite directions: they rush past each other, so relative speed = S1 + S2.
- Same direction: the faster one creeps past, so relative speed = S1 - S2.

Time = (L1 + L2) ÷ relative speed. Try both directions below with the same trains, and see how much longer overtaking takes.

```sim q06-cross
l1=120
s1=50
l2=180
s2=40
```

### Two trains 120 m and 180 m long run at 50 km/h and 40 km/h in opposite directions on parallel tracks. How long do they take to cross each other?
level: easy
options: 10 s | 12 s | 15 s | 108 s
answer: b
check: (120 + 180) / ((50 + 40) * 5 / 18)
sim: q06-cross l1=120 s1=50 l2=180 s2=40 mode=opposite
1. Opposite directions: relative speed = 50 + 40 = 90 km/h = 90 × 5/18 = 25 m/s.
2. Distance = 120 + 180 = 300 m.
3. Time = 300 ÷ 25 = **12 s**.

### The same two trains, 120 m and 180 m long at 50 km/h and 40 km/h, now run in the same direction. How long does the faster one take to pass the slower one?
level: medium
options: 12 s | 54 s | 96 s | 108 s
answer: d
check: (120 + 180) / ((50 - 40) * 5 / 18)
sim: q06-cross l1=120 s1=50 l2=180 s2=40 mode=same-way
1. Same direction: relative speed = 50 - 40 = 10 km/h = 10 × 5/18 = 25/9 m/s.
2. Distance = 120 + 180 = 300 m.
3. Time = 300 ÷ 25/9 = 300 × 9/25 = **108 s**.

### Two trains of 100 m and 150 m pass each other in 10 seconds running in opposite directions. One runs at 50 km/h. How fast is the other?
level: medium
options: 25 km/h | 40 km/h | 45 km/h | 90 km/h
answer: b
check: (100 + 150) / 10 * 18 / 5 - 50
sim: q06-cross l1=100 s1=50 l2=150 s2=40 mode=opposite
1. Relative speed = (100 + 150) ÷ 10 = 25 m/s = 25 × 18/5 = 90 km/h.
2. Opposite directions, so 90 = 50 + the other speed.
3. The other train runs at 90 - 50 = **40 km/h**.

### Two trains of equal length run on parallel tracks in the same direction at 46 km/h and 36 km/h. The faster one passes the slower one in 36 seconds. How long is each train?
level: hard
options: 25 m | 50 m | 72 m | 100 m
answer: b
check: (46 - 36) * 5 / 18 * 36 / 2
sim: q06-cross l1=50 s1=46 l2=50 s2=36 mode=same-way
1. Relative speed = 46 - 36 = 10 km/h = 25/9 m/s.
2. In 36 s the gap changes by 25/9 × 36 = 100 m, which is both lengths together.
3. Each train is 100 ÷ 2 = **50 m**.
trap: 100 m is both trains together.

### Two trains start at the same time from towns P and Q and run towards each other. After they meet, one takes 9 hours to reach Q and the other 16 hours to reach P. What is the ratio of their speeds (first to second)?
level: hard
options: 3 : 4 | 4 : 3 | 9 : 16 | 16 : 9
answer: b
check: "4 : 3" if math.isclose(math.sqrt(16 / 9), 4 / 3) else "no"
1. Let them meet after t hours, at speeds a (first) and b (second).
2. After the meeting, the first covers in 9 h what the second covered before it: 9a = tb.
3. Likewise the second covers in 16 h what the first covered before it: 16b = ta.
4. Divide the two: 9a / 16b = b / a, so a²/b² = 16/9.
5. Take square roots: a : b = **4 : 3**.
shortcut: Speed ratio = square root of the other time ÷ this time, the right way up: the train that takes less time afterwards is the faster one.

## Boats and streams
A river's current carries everything in it. A boat that would go at u km/h on still water goes faster with the current and slower against it, by the stream's speed v:

- Downstream speed = u + v.
- Upstream speed = u - v.

Turn it around when the question gives the moving speeds. Adding them, the stream cancels: down + up = 2u, so u = (down + up) ÷ 2. Taking them away, the boat cancels: down - up = 2v, so v = (down - up) ÷ 2.

```sim q06-boat
u=10
v=2
d=48
```

> trap Round trips take longer: A round trip on a river always takes longer than on still water. The time lost going up is more than the time saved going down, because the slow leg lasts longer.

### A boat goes at 15 km/h in still water. The stream flows at 3 km/h. How long does the boat take to go 36 km downstream?
level: easy
options: 2 h | 2 2/5 h | 3 h | 12 h
answer: a
check: 36 / (15 + 3)
sim: q06-boat u=15 v=3 d=36
1. Downstream speed = 15 + 3 = 18 km/h.
2. Time = 36 ÷ 18 = **2 h**.
trap: 3 h is the upstream time, 36 ÷ 12.

### A boat goes downstream at 20 km/h and upstream at 12 km/h. What is the speed of the stream?
level: easy
options: 4 km/h | 8 km/h | 16 km/h | 32 km/h
answer: a
check: (20 - 12) / 2
sim: q06-boat u=16 v=4 d=48
1. Down - up = (u + v) - (u - v) = 2v.
2. 20 - 12 = 8 = 2v, so v = **4 km/h**.
why: The boat's own speed is (20 + 12) ÷ 2 = 16 km/h. Check: 16 + 4 = 20 and 16 - 4 = 12.
trap: 8 km/h is 2v, the full difference. Halve it.

### A man rows 24 km upstream in 6 hours and the same 24 km downstream in 4 hours. How fast does he row in still water?
level: medium
options: 1 km/h | 4 km/h | 5 km/h | 6 km/h
answer: c
check: (24 / 4 + 24 / 6) / 2
sim: q06-boat u=5 v=1 d=24
1. Upstream speed = 24 ÷ 6 = 4 km/h. Downstream speed = 24 ÷ 4 = 6 km/h.
2. Still water = (6 + 4) ÷ 2 = **5 km/h**.
3. And the stream = (6 - 4) ÷ 2 = 1 km/h.

### A boat goes at 10 km/h in still water and the stream flows at 2 km/h. How long does it take to go 48 km downstream and come back?
level: medium
options: 9.6 h | 10 h | 10.4 h | 12 h
answer: b
check: 48 / (10 + 2) + 48 / (10 - 2)
sim: q06-boat u=10 v=2 d=48
1. Downstream: 10 + 2 = 12 km/h, so 48 ÷ 12 = 4 h.
2. Upstream: 10 - 2 = 8 km/h, so 48 ÷ 8 = 6 h.
3. Round trip = 4 + 6 = **10 h**.
trap: 9.6 h is 96 ÷ 10, as if there were no stream. The stream does not cancel out over a round trip.

### A man can row at 5 km/h in still water. The river flows at 1 km/h. He takes 1 hour to row to a place and back. How far away is the place?
level: hard
options: 2 km | 2.4 km | 2.5 km | 3 km
answer: b
check: 1 / (1 / (5 + 1) + 1 / (5 - 1))
sim: q06-boat u=5 v=1 d=2.4
1. Downstream 5 + 1 = 6 km/h; upstream 5 - 1 = 4 km/h.
2. For a distance d: d/6 + d/4 = 1 hour.
3. Multiply by 12: 2d + 3d = 12, so 5d = 12 and d = **2.4 km**.
trap: 2.5 km is half of 5 km, as if the river did not flow.

### A boat takes twice as long to go a certain distance upstream as to go the same distance downstream. What is the ratio of the boat's speed in still water to the stream's speed?
level: hard
options: 2 : 1 | 3 : 1 | 3 : 2 | 4 : 1
answer: b
check: "3 : 1" if (3 + 1) == 2 * (3 - 1) else "no"
sim: q06-boat u=9 v=3 d=36
1. Same distance, twice the time, so the upstream speed is half the downstream speed.
2. u + v = 2(u - v) = 2u - 2v.
3. So u = 3v, and u : v = **3 : 1**.
why: Check with u = 9, v = 3: down 12 km/h, up 6 km/h. 36 km takes 3 h down and 6 h up.
