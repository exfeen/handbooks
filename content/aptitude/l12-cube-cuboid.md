title: Cubes and Cuboids

A painted cube is cut into small cubes, and you count how many small cubes have 3, 2, 1 or 0 painted faces. Every answer comes from one picture: corners have three painted faces, edges two, the middle of each face one, and the cubes hidden inside none.

## Cheat sheet
| Small cubes with | How many, for an n × n × n cube | Where they are |
| --- | --- | --- |
| 3 faces painted | 8 | the corners, whatever n is (n at least 2) |
| 2 faces painted | 12(n - 2) | along the 12 edges, not counting the corners |
| 1 face painted | 6(n - 2)² | in the middle of the 6 faces |
| 0 faces painted | (n - 2)³ | inside, not touching the outside |
| All of them | n³ | 8 + 12(n - 2) + 6(n - 2)² + (n - 2)³ = n³ |
| Cuboid a × b × c, 2 faces | 4[(a - 2) + (b - 2) + (c - 2)] | the 12 edges come in three sets of 4 |
| Cuboid a × b × c, 1 face | 2[(a - 2)(b - 2) + (b - 2)(c - 2) + (a - 2)(c - 2)] | the 6 faces come in three pairs |
| Cuboid a × b × c, 0 faces | (a - 2)(b - 2)(c - 2) | the inside block |
| Pieces from cuts | (x + 1)(y + 1)(z + 1) for x, y, z cuts in the three directions | fewest cuts or most pieces |

> remember Words first: A **cube** has all its edges the same length; a **cuboid** is a box whose edges can differ, like a brick. Both have 6 faces, 12 edges and 8 corners. "**Cut into 64 identical cubes**" means each edge is cut into 4 equal parts, since 4 × 4 × 4 = 64: so n = 4. A **cut** is one straight slice right through the block.

## The painted cube: four kinds of small cubes
Paint every face of a big cube, then cut it into n × n × n small cubes. Each small cube has as many painted faces as the number of outside faces it touches.

- A **corner** cube touches three faces. A cube has 8 corners, so there are always **8** such cubes, however finely you cut.
- An **edge** cube (on an edge but not at a corner) touches two faces. Each edge has n small cubes, minus the 2 at the corners: n - 2. There are 12 edges, so **12(n - 2)**.
- A **face** cube (in the middle of a face) touches one face. Each face is an n × n square; take away its border and (n - 2) × (n - 2) is left. Six faces: **6(n - 2)²**.
- An **inside** cube touches no face. Peel off the outside layer all round and an (n - 2) × (n - 2) × (n - 2) block is left: **(n - 2)³**.

The four counts always add up to n³, which is a good check. Move the slider to cut the cube more finely, and pick a kind to see where those small cubes are. Pick 0 to peel off the outside and see the hidden block.

```sim l12-cut
n=4
```

> tip Find n first: The question usually gives the total, not n. 27 means n = 3, 64 means 4, 125 means 5, 216 means 6, 343 means 7, 512 means 8, 1000 means 10.

### A cube painted on all faces is cut into 64 identical small cubes. How many small cubes have three faces painted?
level: easy
options: 4 | 8 | 12 | 24
answer: b
check: len([1 for x in range(4) for y in range(4) for z in range(4) if (x in (0, 3)) + (y in (0, 3)) + (z in (0, 3)) == 3])
sim: l12-cut n=4 show=3
1. Only corner cubes have three painted faces.
2. A cube has **8** corners.

### A cube painted on all faces is cut into 64 identical small cubes. How many have exactly two faces painted?
level: easy
options: 8 | 12 | 24 | 36
answer: c
check: len([1 for x in range(4) for y in range(4) for z in range(4) if (x in (0, 3)) + (y in (0, 3)) + (z in (0, 3)) == 2])
sim: l12-cut n=4 show=2
1. 64 = 4 × 4 × 4, so n = 4.
2. Each edge has 4 - 2 = 2 cubes between its corners.
3. 12 edges × 2 = **24**.

### A cube painted on all faces is cut into 64 identical small cubes. How many have exactly one face painted?
level: easy
options: 16 | 24 | 32 | 36
answer: b
check: len([1 for x in range(4) for y in range(4) for z in range(4) if (x in (0, 3)) + (y in (0, 3)) + (z in (0, 3)) == 1])
sim: l12-cut n=4 show=1
1. n = 4. Each face has a 2 × 2 middle: 4 cubes with one painted face.
2. 6 faces × 4 = **24**.

### A painted cube is cut into 125 identical small cubes. How many small cubes have no paint at all?
level: easy
options: 8 | 27 | 36 | 64
answer: b
check: len([1 for x in range(5) for y in range(5) for z in range(5) if (x in (0, 4)) + (y in (0, 4)) + (z in (0, 4)) == 0])
sim: l12-cut n=5 show=0
1. 125 = 5 × 5 × 5, so n = 5.
2. Peel off the outside layer: 5 - 2 = 3 cubes are left along each edge.
3. 3 × 3 × 3 = **27**.
trap: 64 = 4³ takes away only one layer instead of one from each side.

### A painted cube is cut into 1000 identical small cubes. How many have three faces painted?
level: easy
options: 8 | 24 | 64 | 96
answer: a
check: len([1 for x in (0, 9) for y in (0, 9) for z in (0, 9)])
sim: l12-cut n=10 show=3
1. Three painted faces means a corner cube.
2. A cube has 8 corners however small the pieces: **8**.
why: The other three counts grow as n grows. The corners never change.

### A painted cube is cut into 216 identical small cubes. How many have exactly one face painted?
level: medium
options: 64 | 96 | 120 | 144
answer: b
check: 6 * (6 - 2) ** 2
sim: l12-cut n=6 show=1
1. 216 = 6 × 6 × 6, so n = 6.
2. Each face has a (6 - 2) × (6 - 2) = 4 × 4 = 16 middle.
3. 6 faces × 16 = **96**.

### A painted cube is cut into 125 identical small cubes. How many have at least one face painted?
level: medium
options: 64 | 98 | 100 | 117
answer: b
check: 125 - (5 - 2) ** 3
sim: l12-cut n=5 show=0
1. "At least one face" is every cube except the unpainted ones.
2. Unpainted: (5 - 2)³ = 27.
3. 125 - 27 = **98**.
shortcut: Counting what you do not want and taking it away is often quicker than adding three groups.

### A painted cube is cut into 64 identical small cubes. How many have at most one face painted?
level: medium
options: 24 | 32 | 40 | 56
answer: b
check: (4 - 2) ** 3 + 6 * (4 - 2) ** 2
sim: l12-cut n=4 show=1
1. "At most one" means zero or one painted face.
2. Zero: (4 - 2)³ = 8. One: 6 × (4 - 2)² = 24.
3. 8 + 24 = **32**.

## Working backwards
Sometimes you are told one count and asked for another. Use the count you are given to find n, then use n for the rest.

### A painted cube is cut into identical small cubes, and 8 of them have no paint. How many small cubes are there in all?
level: easy
options: 27 | 64 | 125 | 216
answer: b
check: [n ** 3 for n in range(3, 12) if (n - 2) ** 3 == 8][0]
sim: l12-cut n=4 show=0
1. The unpainted cubes form an (n - 2) × (n - 2) × (n - 2) block, so (n - 2)³ = 8.
2. n - 2 = 2, so n = 4.
3. In all: 4³ = **64**.

### A painted cube is cut into identical small cubes, and 96 of them have exactly two faces painted. How many have no paint?
level: hard
options: 343 | 512 | 729 | 1000
answer: b
check: [(n - 2) ** 3 for n in range(3, 20) if 12 * (n - 2) == 96][0]
sim: l12-cut n=10 show=2
1. Two painted faces: 12(n - 2) = 96, so n - 2 = 8 and n = 10.
2. No paint: (n - 2)³ = 8³ = **512**.
trap: 1000 is all the small cubes (10³), not the unpainted ones.

## Cuboids
A cuboid a × b × c works the same way, but the edges and faces are not all the same length, so add them up by sets.

- Corners: still 8.
- Edges: there are 4 edges of each length, so 4[(a - 2) + (b - 2) + (c - 2)].
- Faces: there are 2 faces of each size, so 2[(a - 2)(b - 2) + (b - 2)(c - 2) + (a - 2)(c - 2)].
- Inside: (a - 2)(b - 2)(c - 2).

Watch the short sides. If one side is 2 cubes long, every small cube touches one of the two faces at its ends, so no cube is unpainted.

```sim l12-cuboid
a=4
b=3
c=2
```

### A cuboid 4 cm × 3 cm × 2 cm is painted on all faces and cut into 1 cm cubes. How many cubes have exactly two faces painted?
level: medium
options: 8 | 10 | 12 | 16
answer: c
check: len([1 for x in range(4) for y in range(3) for z in range(2) if (x == 0) + (x == 3) + (y == 0) + (y == 2) + (z == 0) + (z == 1) == 2])
sim: l12-cuboid a=4 b=3 c=2 show=2
1. There are 24 small cubes, 4 × 3 × 2.
2. Edges, without corners: four edges of 4 give 4 × (4 - 2) = 8, four edges of 3 give 4 × (3 - 2) = 4, four edges of 2 give 4 × 0 = 0.
3. 8 + 4 + 0 = **12**.

### The same 4 × 3 × 2 painted cuboid is cut into 1 cm cubes. How many have no paint at all?
level: medium
options: 0 | 2 | 4 | 6
answer: a
check: (4 - 2) * (3 - 2) * (2 - 2)
sim: l12-cuboid a=4 b=3 c=2 show=0
1. Unpainted cubes: (4 - 2)(3 - 2)(2 - 2) = 2 × 1 × 0.
2. That is **0**: the cuboid is only 2 cubes tall, so every cube touches the top or the bottom.
trap: 2 forgets that the inside block needs room on both sides of every edge.

### A wooden block 6 cm × 4 cm × 3 cm is painted on all faces and cut into 1 cm cubes. How many cubes have exactly one face painted?
level: hard
options: 24 | 28 | 32 | 36
answer: b
check: len([1 for x in range(6) for y in range(4) for z in range(3) if (x == 0) + (x == 5) + (y == 0) + (y == 3) + (z == 0) + (z == 2) == 1])
sim: l12-cuboid a=6 b=4 c=3 show=1
1. Take 2 off each side: 6 - 2 = 4, 4 - 2 = 2, 3 - 2 = 1.
2. The middles of the faces: two faces of 4 × 2 = 8 each, two of 2 × 1 = 2 each, two of 4 × 1 = 4 each.
3. 2 × (8 + 2 + 4) = **28**.

## Different colours on different faces
When the faces have different colours, ask which outside faces a small cube touches, and so which colours it gets. Say opposite faces share a colour: top and bottom red, front and back blue, left and right green.

- Red and blue but not green: a cube on an edge where a red face meets a blue face, not at a corner (corners touch green too). 4 such edges, each with n - 2 cubes: 4(n - 2).
- Only red: the middle of the red faces, 2(n - 2)².
- No red at all: every cube not in the top or the bottom layer, n² × (n - 2).

```sim l12-colours
n=4
find=red+blue
```

### A cube is painted red on the top and bottom, blue on the front and back, and green on the left and right. It is cut into 64 identical cubes. How many small cubes have red and blue paint but no green?
level: hard
options: 4 | 8 | 16 | 24
answer: b
check: len([1 for x in range(4) for y in range(4) for z in range(4) if z in (0, 3) and y in (0, 3) and x not in (0, 3)])
sim: l12-colours n=4 find=red+blue
1. Red and blue meet along 4 edges: top front, top back, bottom front, bottom back.
2. The corner cubes on those edges also touch a green face, so leave them out: 4 - 2 = 2 cubes on each edge.
3. 4 edges × 2 = **8**.

### The same cube (red top and bottom, blue front and back, green sides) is cut into 64 identical cubes. How many small cubes have only red paint?
level: medium
options: 4 | 8 | 12 | 16
answer: b
check: len([1 for x in range(4) for y in range(4) for z in range(4) if z in (0, 3) and y not in (0, 3) and x not in (0, 3)])
sim: l12-colours n=4 find=red-only
1. Only red means one painted face, on a red face.
2. Each red face has a 2 × 2 middle of one-face cubes: 4.
3. Two red faces: 2 × 4 = **8**.

### A cube is painted red on two opposite faces only, the top and the bottom, and cut into 64 identical cubes. How many small cubes have no paint?
level: medium
options: 8 | 16 | 32 | 48
answer: c
check: len([1 for x in range(4) for y in range(4) for z in range(4) if z not in (0, 3)])
sim: l12-colours n=4 find=no-red
1. Only the top layer and the bottom layer get paint.
2. The two middle layers get none: each layer is 4 × 4 = 16 cubes.
3. 2 × 16 = **32**.
trap: 8 is the answer when all six faces are painted. Read which faces are painted.

## The fewest cuts
Each straight cut goes right through the block, parallel to one face. With x cuts one way, y cuts another way and z cuts the third way, you get (x + 1)(y + 1)(z + 1) pieces.

- For a number of identical pieces with the fewest cuts, split the number into three factors as close to each other as possible: 24 = 2 × 3 × 4 needs 1 + 2 + 3 = 6 cuts.
- For the most pieces from a number of cuts, share the cuts out as evenly as you can: 6 cuts as 2, 2, 2 give 3 × 3 × 3 = 27.

```sim l12-cuts
x=3
y=3
z=3
```

### What is the least number of straight cuts needed to cut a cube into 64 identical small cubes?
level: easy
options: 8 | 9 | 12 | 16
answer: b
check: min([a + b + c for a in range(64) for b in range(64) for c in range(64) if (a + 1) * (b + 1) * (c + 1) == 64 and a == b == c])
sim: l12-cuts x=3 y=3 z=3
1. 64 = 4 × 4 × 4, so each edge must be cut into 4 equal parts.
2. 4 parts need 3 cuts. Three directions: 3 + 3 + 3 = **9**.
trap: 12 counts 4 cuts per direction; 4 parts need only 3 cuts between them.

### What is the greatest number of pieces you can get from a cube with 7 straight cuts, each parallel to a face?
level: medium
options: 27 | 32 | 36 | 48
answer: c
check: max([(a + 1) * (b + 1) * (7 - a - b + 1) for a in range(8) for b in range(8 - a)])
sim: l12-cuts x=2 y=2 z=3
1. Share the 7 cuts out as evenly as possible: 2, 2 and 3.
2. Pieces: (2 + 1)(2 + 1)(3 + 1) = 3 × 3 × 4 = **36**.
why: 3, 3, 1 gives 4 × 4 × 2 = 32, and 7, 0, 0 gives only 8. The more even, the more pieces.

### What is the least number of straight cuts that will cut a cube into 24 identical pieces?
level: hard
options: 6 | 7 | 8 | 9
answer: a
check: min([a + b + c for a in range(24) for b in range(24) for c in range(24) if (a + 1) * (b + 1) * (c + 1) == 24])
sim: l12-cuts x=1 y=2 z=3
1. Write 24 as a product of three numbers of pieces, one for each direction.
2. Try the most even split: 24 = 2 × 3 × 4. That needs 1 + 2 + 3 = 6 cuts.
3. Other splits need more: 2 × 2 × 6 needs 1 + 1 + 5 = 7, and 1 × 4 × 6 needs 0 + 3 + 5 = 8.
4. The least is **6**.
