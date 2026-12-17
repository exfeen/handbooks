title: Mensuration

Mensuration means measuring shapes: the length round a flat shape, the space it covers, and the space a solid fills. Nearly every formula here comes from two ideas: a rectangle's area is length × breadth, and anything else can be cut and moved, or stacked in layers, until it becomes a rectangle or a pile of them.

## Cheat sheet
| Shape | Perimeter or surface | Area or volume |
| --- | --- | --- |
| Rectangle, l by b | 2(l + b); diagonal √(l² + b²) | l × b |
| Square, side a | 4a; diagonal a√2 | a², or diagonal² ÷ 2 |
| Parallelogram | add the sides | base × height |
| Triangle | add the sides | ½ × base × height |
| Triangle from three sides | s = (a + b + c) ÷ 2 | √(s(s - a)(s - b)(s - c)) (Heron) |
| Equilateral triangle, side a | 3a; height (√3/2)a | (√3/4)a² |
| Rhombus, diagonals d₁ and d₂ | 4 × side; side = √((d₁/2)² + (d₂/2)²) | ½ × d₁ × d₂ |
| Trapezium | add the sides | ½ × (sum of parallel sides) × height |
| Circle, radius r | 2πr | πr² |
| Sector, angle θ | arc = (θ/360) × 2πr; add 2r for its perimeter | (θ/360) × πr², or ½ × r × arc |
| Path of width w outside an l by b field | | (l + 2w)(b + 2w) - lb |
| Two roads of width w across the middle | | lw + bw - w² |
| Cube, side a | 6a²; diagonal a√3 | a³ |
| Cuboid | 2(lb + bh + hl); four walls 2(l + b)h | l × b × h |
| Cylinder | curved 2πrh; total 2πr(r + h) | πr²h |
| Cone, slant l = √(r² + h²) | curved πrl; total πr(l + r) | ⅓πr²h |
| Sphere | 4πr² | (4/3)πr³ |
| Hemisphere | curved 2πr²; total 3πr² | (2/3)πr³ |
| Melting or recasting | | the volume stays the same |
| Each length grows by x% | area grows by 2x + x²/100 % | volume by ((1 + x/100)³ - 1) × 100 % |
| Units | 1 m = 100 cm, 1 m² = 10,000 cm², 1 hectare = 10,000 m² | 1 m³ = 1000 litres, 1 litre = 1000 cm³ |

> remember Words first: The **perimeter** is the distance all the way round a flat shape. The **area** is how much flat space it covers, counted in squares: cm² means square centimetres. The **volume** is how much space a solid fills, counted in cubes: cm³ means cubic centimetres. The **surface area** is the total area of a solid's outside; the **curved** (or lateral) surface leaves out the flat ends. The **height** of a shape is always measured straight up, at 90° to the base. A **cuboid** is a box shape; a **cylinder** is a can; a **cone** has a round base and a point; a **sphere** is a ball and a **hemisphere** is half of one. The **slant height** of a cone runs from its point down its side to the edge of the base. π (pi) is the circumference of any circle divided by its diameter, about 3.14; tests usually take it as 22/7.

## Rectangles and squares
Area is counting unit squares. A rectangle 5 cm long and 3 cm wide holds 3 rows of 5 squares, each 1 cm by 1 cm: 15 cm². That is why area = length × breadth. The perimeter walks round the edge: two lengths and two breadths, 2(l + b).

A square is a rectangle with all sides a, so its area is a² and its perimeter 4a. Its diagonal cuts it into two right triangles with short sides a and a, so by Pythagoras diagonal² = a² + a² = 2a². That gives two handy facts: diagonal = a√2, and **area = a² = diagonal² ÷ 2**. For a rectangle, the diagonal is √(l² + b²).

### The perimeter of a rectangle is 46 cm and its length is 15 cm. What is its area?
level: easy
options: 105 cm² | 120 cm² | 135 cm² | 690 cm²
answer: b
check: 15 * (46 / 2 - 15)
1. Perimeter = 2(l + b), so l + b = 46 ÷ 2 = 23.
2. Breadth = 23 - 15 = 8 cm.
3. Area = 15 × 8 = **120 cm²**.
trap: 690 is 15 × 46. The perimeter is not a side.

### The diagonal of a square is 12 cm. What is its area?
level: easy
options: 36 cm² | 48 cm² | 72 cm² | 144 cm²
answer: c
check: 12**2 / 2
1. Area of a square = diagonal² ÷ 2, because diagonal² = a² + a² = 2 × area.
2. 12² ÷ 2 = 144 ÷ 2 = **72 cm²**.
trap: 144 cm² treats the diagonal as a side.

## Parallelograms, triangles and trapeziums
These shapes are rectangles in disguise.

- **Parallelogram.** Cut the triangle off one slanting end and slide it to the other end. It fits exactly and makes a rectangle with the same base and the same upright height. So area = **base × height**. The slanting side does not come into it.
- **Triangle.** Two copies of any triangle, one turned round, make a parallelogram. So a triangle is half of one: **½ × base × height**.
- **Trapezium.** A turned copy of a trapezium fits on to make a parallelogram whose base is the two parallel sides added together. So a trapezium is half of that: **½ × (a + b) × height**. Pull its top down to 0 in the drawing and it turns into a triangle, which is the same formula with a = 0.
- **Rhombus.** Draw a rectangle round it with sides equal to its two diagonals. The rhombus fills exactly half of that rectangle (each of its four triangles has a matching one outside), so its area is **½ × d₁ × d₂**.
- **Equilateral triangle** of side a: the height splits the base into a/2 and a/2, so height = √(a² - a²/4) = (√3/2)a, and area = ½ × a × (√3/2)a = **(√3/4)a²**.

Press play to see each shape cut and moved.

```sim q21-cut
shape=parallelogram
b=12
a=6
h=6
```

### The parallel sides of a trapezium are 12 cm and 20 cm, and the distance between them is 8 cm. What is its area?
level: easy
options: 96 cm² | 128 cm² | 160 cm² | 256 cm²
answer: b
check: (12 + 20) / 2 * 8
sim: q21-cut shape=trapezium b=20 a=12 h=8
1. Area = ½ × (sum of the parallel sides) × the distance between them.
2. ½ × (12 + 20) × 8 = 16 × 8 = **128 cm²**.
trap: 256 cm² forgets the half: that is the parallelogram made of two trapeziums.

### The diagonals of a rhombus are 24 cm and 10 cm. What is its area?
level: easy
options: 60 cm² | 120 cm² | 130 cm² | 240 cm²
answer: b
check: 24 * 10 / 2
1. Area of a rhombus = ½ × d₁ × d₂.
2. ½ × 24 × 10 = **120 cm²**.
why: Its side is √(12² + 5²) = 13 cm, which you would need for the perimeter (52 cm), not for the area.

### What is the area of an equilateral triangle with sides of 8 cm?
level: easy
options: 16√3 cm² | 32√3 cm² | 64 cm² | 8√3 cm²
answer: a
check: (sqrt(3) / 4 * 8**2) / sqrt(3)
1. Area = (√3/4) × side².
2. (√3/4) × 64 = **16√3 cm²**, about 27.7 cm².
3. Check another way: the height is √(64 - 16) = √48 = 4√3, and ½ × 8 × 4√3 = 16√3.

### A parallelogram has sides of 12 cm and 8 cm. The distance between the 12 cm sides is 6 cm. What is the distance between the 8 cm sides?
level: medium
options: 4 cm | 9 cm | 12 cm | 16 cm
answer: b
check: 12 * 6 / 8
sim: q21-cut shape=parallelogram b=12 h=6
1. Area = base × height, using the 12 cm side as the base: 12 × 6 = 72 cm².
2. The same area with the 8 cm side as the base: 8 × h = 72.
3. h = **9 cm**.
why: One shape has one area, whichever side you call the base.

## Heron's formula
When you know all three sides of a triangle but not its height, use Heron's formula. First find s, half the perimeter: s = (a + b + c) ÷ 2. Then

- area = √(s(s - a)(s - b)(s - c)).

It gives the same answer as ½ × base × height, without having to work out the height. The three sides must be able to make a triangle: any two of them must add to more than the third. Try 13, 14, 15, the favourite of test setters: s = 21 and the area is a whole number, 84.

```sim q21-heron
a=13
b=14
c=15
```

### What is the area of a triangle whose sides are 13 cm, 14 cm and 15 cm?
level: medium
options: 72 cm² | 84 cm² | 96 cm² | 105 cm²
answer: b
check: (lambda s: sqrt(s * (s - 13) * (s - 14) * (s - 15)))((13 + 14 + 15) / 2)
sim: q21-heron a=13 b=14 c=15
1. s = (13 + 14 + 15) ÷ 2 = 21.
2. s - a, s - b, s - c = 8, 7, 6.
3. Area = √(21 × 8 × 7 × 6) = √7056 = **84 cm²**.
shortcut: Split into factors before multiplying: 21 × 8 × 7 × 6 = (3 × 7) × (2 × 2 × 2) × 7 × (2 × 3) = 7² × 3² × 2⁴. Its square root is 7 × 3 × 2² = 84.
trap: 105 cm² is ½ × 14 × 15, as if those two sides met at a right angle. They do not: 14² + 15² is not 13².

## Circles and sectors
π is defined as the circumference of a circle divided by its diameter. It is the same number for every circle, about 3.14 (tests use 22/7). So circumference = π × diameter = **2πr**.

For the area, cut the circle into thin slices like a pizza and lay them side by side, points up and down in turn. They make a shape very close to a rectangle: as tall as the radius r, and as long as half the circumference, πr. So the area = πr × r = **πr²**. Press play to watch it happen; more slices make the edges straighter.

```sim q21-pizza
n=16
```

A **sector** is a slice with angle θ at the centre. It is θ/360 of the whole circle, so its arc is (θ/360) × 2πr and its area is (θ/360) × πr². Its perimeter is the arc plus the two straight radii. A wheel turning once rolls forward exactly its circumference, so the number of turns = distance ÷ circumference.

```sim q21-circle
r=14
th=90
```

### The circumference of a circle is 44 cm. What is its area? (Take π = 22/7.)
level: easy
options: 77 cm² | 154 cm² | 308 cm² | 616 cm²
answer: b
check: (lambda r: 22 / 7 * r * r)(44 / (2 * 22 / 7))
sim: q21-circle r=7 th=360
1. 2πr = 44, so r = 44 ÷ (2 × 22/7) = 44 × 7/44 = 7 cm.
2. Area = πr² = 22/7 × 49 = **154 cm²**.
trap: 616 cm² uses the diameter, 14, as the radius.

### What is the perimeter of a sector of a circle of radius 21 cm with an angle of 60° at the centre? (Take π = 22/7.)
level: medium
options: 22 cm | 43 cm | 64 cm | 231 cm
answer: c
check: 2 * 22 / 7 * 21 * 60 / 360 + 2 * 21
sim: q21-circle r=21 th=60
1. The sector is 60/360 = 1/6 of the circle. Its arc = 1/6 × 2 × 22/7 × 21 = 1/6 × 132 = 22 cm.
2. The perimeter adds the two radii: 22 + 21 + 21 = **64 cm**.
trap: 22 cm is only the curved edge. 231 is the sector's area in cm².

### A wheel has a radius of 35 cm. How many full turns does it make in going 1.1 km? (Take π = 22/7.)
level: medium
options: 250 | 500 | 1000 | 5000
answer: b
check: 1.1 * 100000 / (2 * 22 / 7 * 35)
sim: q21-circle r=35 th=360
1. In one turn the wheel rolls its circumference: 2 × 22/7 × 35 = 220 cm.
2. 1.1 km = 1100 m = 110,000 cm.
3. Turns = 110,000 ÷ 220 = **500**.
trap: Keep one unit. Mixing km with cm is how 5000 and 250 happen.

## Paths and roads
A path round the outside of a field makes a bigger rectangle: the field plus w on every side, so (l + 2w) by (b + 2w). The path is the big rectangle minus the field. A path round the inside works the other way: the field minus a smaller rectangle (l - 2w) by (b - 2w).

Why not just add up four strips? You can, but watch the corners. Outside, the four strips along the sides miss four small w by w squares in the corners. Inside, the strips overlap there and count the corners twice.

Two roads crossing in the middle, one along the length and one along the breadth, cover lw + bw, except that the square where they cross is in both: take w² away once.

```sim q21-path
where=outside
L=40
B=30
w=2
```

### A garden 40 m by 30 m has a path 2 m wide all round it on the outside. What is the area of the path?
level: medium
options: 140 m² | 280 m² | 296 m² | 312 m²
answer: c
check: (40 + 2 * 2) * (30 + 2 * 2) - 40 * 30
sim: q21-path where=outside L=40 B=30 w=2
1. Garden with path: (40 + 4) by (30 + 4) = 44 × 34 = 1496 m².
2. Garden alone: 40 × 30 = 1200 m².
3. Path = 1496 - 1200 = **296 m²**.
trap: 280 m² is the four strips along the sides, 2 × 2 × (40 + 30), without the four corner squares (4 × 4 = 16).

### A field 60 m by 40 m has two roads, each 3 m wide, running through its middle, one along its length and one along its breadth. What area do the roads cover?
level: medium
options: 282 m² | 291 m² | 300 m² | 309 m²
answer: b
check: 60 * 3 + 40 * 3 - 3 * 3
sim: q21-path where=cross L=60 B=40 w=3
1. The long road: 60 × 3 = 180 m². The short road: 40 × 3 = 120 m².
2. They cross in a 3 m by 3 m square that both have counted.
3. Roads = 180 + 120 - 9 = **291 m²**.
trap: 300 m² counts the crossing twice.

## Solids: volume and surface area
A solid with the same shape all the way up, like a box or a can, is a stack of thin layers each equal to its base. So its **volume = area of the base × height**.

- **Cuboid**: base l × b, so volume = l × b × h. Its six faces come in three equal pairs: surface = 2(lb + bh + hl). A **cube** has all sides a: volume a³, surface 6a².
- **Cylinder**: base πr², so volume = πr²h. Peel off the label and unroll it: a rectangle as long as the circumference, 2πr, and as tall as h. So the curved surface = 2πrh, and with the two round ends the total is 2πrh + 2πr² = 2πr(r + h).
- **Cone**: a cone holds exactly one third of the cylinder with the same base and height (three cones of water fill the cylinder), so volume = ⅓πr²h. Its slant height l is the long side of a right triangle with r and h: l = √(r² + h²). Unroll the curved surface and you get a sector of radius l whose arc is the base's circumference, 2πr. A sector's area is ½ × radius × arc = ½ × l × 2πr = **πrl**.
- **Sphere**: volume (4/3)πr³ and surface 4πr², exactly four times its biggest circle. A **hemisphere** has half the volume, (2/3)πr³, a curved surface of 2πr², and a flat circle on top, πr²: total 3πr².

In the drawing, the "r or length" slider is the length for the cuboid and the radius for the cylinder and the cone.

```sim q21-solid
solid=cylinder
r=7
b=5
h=10
```

### The total surface area of a cube is 150 cm². What is its volume?
level: easy
options: 25 cm³ | 64 cm³ | 125 cm³ | 216 cm³
answer: c
check: sqrt(150 / 6)**3
sim: q21-solid solid=cuboid r=5 b=5 h=5
1. A cube has 6 equal square faces, so one face = 150 ÷ 6 = 25 cm², and the side is 5 cm.
2. Volume = 5³ = **125 cm³**.
trap: 25 is the area of one face, not the volume.

### What is the total surface area of a cuboid 10 cm long, 8 cm wide and 6 cm high?
level: easy
options: 188 cm² | 296 cm² | 376 cm² | 480 cm²
answer: c
check: 2 * (10 * 8 + 8 * 6 + 6 * 10)
sim: q21-solid solid=cuboid r=10 b=8 h=6
1. The three different faces: 10 × 8 = 80, 8 × 6 = 48, 6 × 10 = 60.
2. Each one comes twice: 2 × (80 + 48 + 60) = 2 × 188 = **376 cm²**.
trap: 188 cm² counts each face once; 480 cm³ is the volume.

### A cylinder has a radius of 7 cm and a height of 10 cm. What is its volume? (Take π = 22/7.)
level: easy
options: 440 cm³ | 770 cm³ | 1540 cm³ | 3080 cm³
answer: c
check: 22 / 7 * 7**2 * 10
sim: q21-solid solid=cylinder r=7 h=10
1. Base area = πr² = 22/7 × 49 = 154 cm².
2. Volume = base × height = 154 × 10 = **1540 cm³**.
trap: 440 cm² is the curved surface, 2πrh. Square the radius for volume.

### A cone has a base radius of 6 cm and a height of 8 cm. What is its curved surface area?
level: medium
options: 48π cm² | 60π cm² | 96π cm² | 120π cm²
answer: b
check: 6 * sqrt(6**2 + 8**2)
sim: q21-solid solid=cone r=6 h=8
1. The curved surface uses the slant height, not the height: l = √(6² + 8²) = √100 = 10 cm.
2. Curved surface = πrl = π × 6 × 10 = **60π cm²**.
trap: 48π uses the height 8 in place of the slant 10.

### What is the total surface area of a solid hemisphere of radius 7 cm? (Take π = 22/7.)
level: medium
options: 308 cm² | 462 cm² | 616 cm² | 924 cm²
answer: b
check: 3 * 22 / 7 * 7**2
1. Curved part: half a sphere's surface, 2πr² = 2 × 22/7 × 49 = 308 cm².
2. The flat top is a circle: πr² = 154 cm².
3. Total = 308 + 154 = **462 cm²**.
trap: 308 cm² forgets the flat face; 616 cm² is a whole sphere.

### A rectangular sheet of paper 44 cm by 20 cm is rolled along its length to make a hollow cylinder 20 cm tall. What is the volume of the cylinder? (Take π = 22/7.)
level: hard
options: 1232 cm³ | 1540 cm³ | 3080 cm³ | 6160 cm³
answer: c
check: (lambda r: 22 / 7 * r * r * 20)(44 / (2 * 22 / 7))
sim: q21-solid solid=cylinder r=7 h=20
1. Rolled along its length, the 44 cm edge goes round: 2πr = 44, so r = 7 cm.
2. The other edge is the height: 20 cm.
3. Volume = 22/7 × 7² × 20 = 154 × 20 = **3080 cm³**.
why: The sheet becomes the curved surface. The edge that goes round is the circumference.

## Melting and recasting
When one solid is melted and made into others, no metal is lost, so the **volume stays the same**. Write volume before = volume after and solve. For balls, the (4/3)π is on both sides and cancels, so the number of small balls = (big radius ÷ small radius)³. Halve the radius and you get 2³ = 8 balls, not 2.

The same idea works for water: drop solids into a tank and the water rises by exactly their volume.

```sim q21-melt
R=6
r=2
```

### A metal ball of radius 6 cm is melted and made into small balls of radius 2 cm. How many small balls are made?
level: medium
options: 3 | 9 | 27 | 36
answer: c
check: (6 / 2)**3
sim: q21-melt R=6 r=2
1. Volume stays the same: (4/3)π × 6³ = n × (4/3)π × 2³.
2. Cancel (4/3)π: n = 216 ÷ 8 = **27**.
trap: 3 compares the radii, and 9 compares the surfaces. Volume goes with the cube.

### A solid cone of radius 6 cm and height 24 cm is melted and made into a sphere. What is the radius of the sphere?
level: hard
options: 3 cm | 4 cm | 6 cm | 8 cm
answer: c
check: (6**2 * 24 / 4) ** (1 / 3)
1. Volumes are equal: ⅓π × 6² × 24 = (4/3)π × R³.
2. Cancel π and multiply both sides by 3: 36 × 24 = 4R³, so R³ = 864 ÷ 4 = 216.
3. R = ∛216 = **6 cm**.

### How many balls of radius 1 cm must be dropped into a cylinder of radius 4 cm, partly filled with water, to raise the water by 3 cm?
level: hard
options: 12 | 36 | 48 | 64
answer: b
check: (4**2 * 3) / (4 / 3 * 1**3)
1. The water that rises is a cylinder of radius 4 and height 3: π × 16 × 3 = 48π cm³.
2. One ball has volume (4/3)π × 1³ = (4/3)π cm³.
3. Number of balls = 48π ÷ (4/3)π = 48 × 3/4 = **36**.
trap: 48 forgets to divide by the 4/3 in each ball's volume.

## Percentage change in area and volume
If the length grows by x% and the breadth by y%, the new area is (1 + x/100) × (1 + y/100) times the old one. Open the brackets and the change is

- **x + y + xy/100 percent.**

The drawing shows where each part comes from: one strip for the extra length (x%), one for the extra breadth (y%), and a small corner piece where both extras meet (xy/100). For a fall, use a minus sign.

A square or a circle has every length change by the same x%, so its area changes by 2x + x²/100 percent. A solid has three lengths, so its volume changes by (1 + x/100)³ - 1, written as a percentage.

```sim q21-scale
x=20
y=20
```

### The length of a rectangle is increased by 20% and its breadth is decreased by 20%. What happens to its area?
level: medium
options: 4% less | no change | 4% more | 20% less
answer: a
check: "%g%% less" % -(20 - 20 + 20 * -20 / 100)
sim: q21-scale x=20 y=-20
1. Use x + y + xy/100 with x = 20 and y = -20.
2. 20 - 20 + (20 × -20)/100 = 0 - 4 = -4.
3. The area is **4% less**.
trap: "No change" adds +20 and -20 and forgets the corner piece.

### The radius of a circle is increased by 50%. By what percentage does its area increase?
level: medium
options: 50% | 100% | 125% | 150%
answer: c
check: (1.5**2 - 1) * 100
sim: q21-scale x=50 y=50
1. Area goes with r × r, so both "lengths" grow by 50%.
2. Change = 50 + 50 + (50 × 50)/100 = 100 + 25 = **125%**.
shortcut: Or: the new radius is 1.5 times, so the area is 1.5² = 2.25 times, an increase of 1.25 = 125%.

### Every edge of a cube is increased by 20%. By what percentage does its volume increase?
level: hard
options: 20% | 44% | 60% | 72.8%
answer: d
check: (1.2**3 - 1) * 100
sim: q21-scale x=20 y=20
1. Volume is edge × edge × edge, so it becomes 1.2 × 1.2 × 1.2 = 1.728 times as big.
2. The increase is 1.728 - 1 = 0.728 = **72.8%**.
trap: 60% is 3 × 20, which leaves out every piece where two or three of the extras meet. 44% is the change in surface area.
