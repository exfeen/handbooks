title: Direction Sense

Direction questions describe a walk or a set of turns in words. Turn the words into a drawing on a map with north at the top, keep count of how far east and how far north you are, and the answer is read straight off the map.

## Cheat sheet
| Rule | What it says | Use it when |
| --- | --- | --- |
| The map | north up, south down, east right, west left | always draw it this way |
| Eight directions | N, NE, E, SE, S, SW, W, NW, each 45° from the next | turning by 45° or 135° |
| Right turn | clockwise: N to E to S to W | "turns right", "turns clockwise" |
| Left turn | anticlockwise: N to W to S to E | "turns left", "turns anticlockwise" |
| Several turns | add them up: right as plus, left as minus, in steps of 45° | the final direction after many turns |
| Where you end up | add every east step and take away every west step; the same for north and south | any walk |
| Shortest distance back | √(east-west total² + north-south total²) | the walk does not end on a straight line from the start |
| Direction from the start | read the signs: north and east means north-east | "in which direction is he from the start" |
| Shadows | sun in the east in the morning, shadows point west; sun in the west in the evening, shadows point east | questions about shadows |

> remember Words first: **Clockwise** means the way the hands of a clock turn; for a person, a right turn. **Anticlockwise** is the other way, a left turn. An **about turn** is a half turn, 180°, to face the opposite way. **North-east** is exactly halfway between north and east. **Displacement**, or the shortest distance, is the straight-line distance from the start to the end, however winding the walk.

## The eight directions and turning
Draw a cross with north at the top. Then east is on the right, south at the bottom and west on the left. Halfway between them are north-east, south-east, south-west and north-west. Going round clockwise, each direction is 45° on from the last: N, NE, E, SE, S, SW, W, NW.

A right turn is clockwise and a left turn is anticlockwise, from the direction the person is facing, not from north. A person facing south who turns right ends up facing west, not east. With several turns, count them in steps of 45°: right adds, left takes away. A right turn of 90° is +2 steps, a left turn of 45° is -1, an about turn is 4 steps either way. Add them up and move round the eight directions that many steps.

Tap the buttons to turn the person, or press play to watch the turns one by one.

```sim l13-turns
start=N
turns=R90,L45
```

### A man is facing north. He turns right. Which direction is he facing now?
level: easy
options: East | West | South | North-east
answer: a
check: ["North", "North-east", "East", "South-east", "South", "South-west", "West", "North-west"][(0 + 2) % 8]
sim: l13-turns start=N turns=R90
1. A right turn is a quarter turn clockwise.
2. Clockwise from north is **East**.

### A girl is facing west. She turns left, and then left again. Which direction is she facing now?
level: easy
options: North | South | East | West
answer: c
check: ["North", "North-east", "East", "South-east", "South", "South-west", "West", "North-west"][(6 - 2 - 2) % 8]
sim: l13-turns start=W turns=L90,L90
1. A left turn from west, anticlockwise, is south.
2. Another left turn from south is east.
3. She faces **East**: two left turns make an about turn.

### A man is facing south-east. He turns 135° clockwise. Which direction is he facing now?
level: medium
options: South | South-west | West | North-east
answer: c
check: ["North", "North-east", "East", "South-east", "South", "South-west", "West", "North-west"][(3 + 3) % 8]
sim: l13-turns start=SE turns=R135
1. 135° is three steps of 45°.
2. Clockwise from south-east: south, south-west, west.
3. He faces **West**.

### A girl facing east turns 90° to her right, then 45° to her left, then makes an about turn. Which direction is she facing now?
level: medium
options: North-east | North-west | South-west | South-east
answer: b
check: ["North", "North-east", "East", "South-east", "South", "South-west", "West", "North-west"][(2 + 2 - 1 + 4) % 8]
sim: l13-turns start=E turns=R90,L45,R180
1. Count in steps of 45°: right 90° is +2, left 45° is -1, an about turn is +4.
2. Total: 2 - 1 + 4 = +5 steps clockwise.
3. From east, 5 steps clockwise: south-east, south, south-west, west, **North-west**.

## Walking: keep two totals
For a walk with several legs, do not follow it step by step in your head. Keep two running totals:

- east-west: add each step east, take away each step west;
- north-south: add each step north, take away each step south.

At the end, the two totals say exactly where the person is, like coordinates on a graph. If one total is 0, the person is due north, south, east or west of the start, and the other total is the distance. If neither is 0, the two totals are the sides of a right-angled triangle, and the shortest distance back is its long side, by **Pythagoras**: √(a² + b²). Useful sets of sides: 3, 4, 5; 6, 8, 10; 5, 12, 13.

Press play to watch the walk, or tap the arrows to add steps of your own.

```sim l13-walk
path=N4,E3
unit=km
```

### Ria walks 4 km north, turns right and walks 3 km. How far is she from where she started?
level: easy
options: 5 km | 6 km | 7 km | 1 km
answer: a
check: sqrt(3 ** 2 + 4 ** 2)
sim: l13-walk path=N4,E3 unit=km
1. A right turn from north is east: she ends 3 km east and 4 km north of the start.
2. Shortest distance: √(3² + 4²) = √25 = **5 km**.
trap: 7 km is how far she walked, not how far she is from the start.

### A man walks 10 m east, turns left and walks 6 m, then turns left again and walks 10 m. Where is he now, from his starting point?
level: easy
options: 6 m north | 6 m south | 10 m east | 16 m north
answer: a
check: str(abs(6)) + " m " + ("north" if 10 - 10 == 0 and 6 > 0 else "somewhere else")
sim: l13-walk path=E10,N6,W10 unit=m
1. Left from east is north, and left from north is west.
2. East-west: +10 - 10 = 0. North-south: +6.
3. He is **6 m north** of the start.

### Asha walks 5 km south, 3 km east, 2 km north and 1 km west. How far is she from her starting point, to one decimal place?
level: medium
options: 3.6 km | 4.2 km | 5 km | 11 km
answer: a
check: round(sqrt((3 - 1) ** 2 + (5 - 2) ** 2), 1)
sim: l13-walk path=S5,E3,N2,W1 unit=km
1. East-west: +3 - 1 = 2 km east.
2. North-south: -5 + 2 = -3, which is 3 km south.
3. Shortest distance: √(2² + 3²) = √13, about **3.6 km**.

### Asha walks 5 km south, 3 km east, 2 km north and 1 km west. In which direction is she from her starting point?
level: medium
options: North-east | South-east | South-west | North-west
answer: b
check: ("North" if -5 + 2 > 0 else "South") + "-" + ("east" if 3 - 1 > 0 else "west")
sim: l13-walk path=S5,E3,N2,W1 unit=km
1. East-west: 2 km east. North-south: 3 km south.
2. South and east together: **South-east**.

### Point Q is 6 km north of P. R is 8 km east of Q. S is 6 km south of R. How far and in which direction is S from P?
level: easy
options: 8 km east | 8 km west | 10 km east | 14 km east
answer: a
check: str(8) + " km " + ("east" if 6 - 6 == 0 else "north-east")
sim: l13-walk path=N6,E8,S6 unit=km
1. Start at P. North 6, east 8, south 6.
2. North-south: 6 - 6 = 0. East-west: 8 east.
3. S is **8 km east** of P.

### X is 3 km west of Y. Z is 4 km south of Y. In which direction is X from Z?
level: medium
options: North-east | North-west | South-west | South-east
answer: b
check: ("North" if 0 - (-4) > 0 else "South") + "-" + ("east" if -3 - 0 > 0 else "west")
sim: l13-walk path=N4,W3 unit=km
1. Put Y at (0, 0). Then X is at (-3, 0) and Z is at (0, -4).
2. To go from Z to X: 3 km west and 4 km north.
3. X is **North-west** of Z.
trap: "X from Z" means stand at Z and look for X. Starting at X gives south-east, the opposite.

### A cyclist rides 12 km east, 5 km north, 4 km west and then 1 km north. How far is he from his starting point?
level: medium
options: 8 km | 10 km | 12 km | 22 km
answer: b
check: sqrt((12 - 4) ** 2 + (5 + 1) ** 2)
sim: l13-walk path=E12,N5,W4,N1 unit=km
1. East-west: 12 - 4 = 8 km east.
2. North-south: 5 + 1 = 6 km north.
3. Distance: √(8² + 6²) = √100 = **10 km**.

### Neha walks 10 m south, turns left and walks 6 m, then turns left again and walks 18 m. How far is she from her starting point?
level: hard
options: 8 m | 10 m | 14 m | 34 m
answer: b
check: sqrt(6 ** 2 + (18 - 10) ** 2)
sim: l13-walk path=S10,E6,N18 unit=m
1. A left turn from south is east (facing south, your left hand points east). A left turn from east is north.
2. East-west: 6 m east. North-south: -10 + 18 = 8 m north.
3. Distance: √(6² + 8²) = √100 = **10 m**.
trap: Turning left from south to west is the usual slip. Picture yourself facing south: your left hand is on the east side.

### Amit walks 9 km east, 7 km north, 4 km west and 5 km north. How far and in which direction is he from his starting point?
level: hard
options: 13 km north-east | 13 km north-west | 17 km north-east | 12 km north
answer: a
check: str(int(sqrt((9 - 4) ** 2 + (7 + 5) ** 2))) + " km " + ("north" if 7 + 5 > 0 else "south") + "-" + ("east" if 9 - 4 > 0 else "west")
sim: l13-walk path=E9,N7,W4,N5 unit=km
1. East-west: 9 - 4 = 5 km east. North-south: 7 + 5 = 12 km north.
2. Distance: √(5² + 12²) = √169 = 13 km.
3. North and east: **13 km north-east**.

## Shadows
The sun rises in the east and sets in the west. A shadow always points away from the sun:

- In the morning the sun is in the east, so shadows point **west**.
- In the evening the sun is in the west, so shadows point **east**.

Then turn the shadow into left, right, front or back. Facing north, west is on your left; facing south, west is on your right. A quick check: stand facing the direction in the question and point your arms.

```sim l13-shadow
time=morning
face=S
```

### At 7 in the morning, Asha's shadow falls straight behind her. Which direction is she facing?
level: easy
options: East | West | North | South
answer: a
check: ["North", "North-east", "East", "South-east", "South", "South-west", "West", "North-west"][(6 + 4) % 8]
sim: l13-shadow time=morning face=E
1. In the morning the sun is in the east, so the shadow points west.
2. The shadow is behind her, so west is behind her and she faces the opposite way: **East**.

### One morning Ravi stands facing a pole. The pole's shadow falls exactly to his right. Which direction is he facing?
level: medium
options: North | South | East | West
answer: b
check: ["North", "North-east", "East", "South-east", "South", "South-west", "West", "North-west"][(6 - 2) % 8]
sim: l13-shadow time=morning face=S
1. Morning: the shadow points west.
2. West is on his right. Your right is 90° clockwise from where you face, so he faces 90° anticlockwise from west.
3. Anticlockwise from west is south: he faces **South**.
trap: North puts west on the left, not the right.

### At sunset two friends, Raj and Om, stand facing each other. Raj's shadow falls exactly to his left. Which direction is Om facing?
level: hard
options: North | South | East | West
answer: a
check: ["North", "North-east", "East", "South-east", "South", "South-west", "West", "North-west"][((2 + 2) % 8 + 4) % 8]
sim: l13-shadow time=evening face=S
1. At sunset the sun is in the west, so the shadow points east.
2. East is on Raj's left. Your left is 90° anticlockwise from where you face, so Raj faces 90° clockwise from east: south.
3. Om faces Raj, the opposite way: **North**.

## Changed names and other puzzles
Some questions rename the directions: "if south-east becomes north...". The whole compass has turned, so every direction turns by the same amount. Find the turn from the pair you are given, then apply it to the direction asked.

The same idea works for a clock or any object placed on a map: once you know where one mark points, everything else keeps its angle from it.

### If south-east is called north, north-east is called west, and every direction is renamed in the same way, what is west called?
level: hard
options: North-east | South-west | South-east | North-west
answer: c
check: ["North", "North-east", "East", "South-east", "South", "South-west", "West", "North-west"][(6 - 3) % 8]
sim: l13-turns start=W turns=L135
1. South-east becomes north. Going anticlockwise from south-east: east, north-east, north. That is 3 steps of 45° anticlockwise.
2. Check it with the other pair: north-east, 3 steps anticlockwise, is north, north-west, west. That matches "north-east is called west".
3. Now turn west the same way, 3 steps anticlockwise: south-west, south, **South-east**.
why: Anticlockwise goes N, NW, W, SW, S, SE, E, NE. From west, three steps that way are SW, S, SE.

### A clock is laid flat so that at 12 noon its hour hand points north-east. In which direction does the hour hand point at 3 pm?
level: medium
options: South-east | South-west | North-west | East
answer: a
check: ["North", "North-east", "East", "South-east", "South", "South-west", "West", "North-west"][(1 + 2) % 8]
1. From 12 to 3 the hour hand turns a quarter of a turn, 90°, clockwise.
2. 90° is two steps of 45°: from north-east, east, then south-east.
3. It points **South-east**.
