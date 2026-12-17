title: Geometry

Almost every geometry question comes down to three facts: a straight line is 180°, the angles of a triangle add to 180°, and in a right triangle the square on the longest side equals the other two squares. Learn why each one is true and the rest of the chapter follows from them.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| Angles on a straight line | add to 180° | one angle next to another on a line |
| Angles round a point | add to 360° | several angles meet at one point |
| Vertically opposite angles | are equal | two straight lines cross |
| Parallel lines, corresponding or alternate angles | are equal | a line cuts two parallel lines (F or Z shape) |
| Parallel lines, co-interior angles | add to 180° | the C shape between the lines |
| Triangle angle sum | A + B + C = 180° | any triangle |
| Exterior angle of a triangle | = the two inside angles opposite it | a side of a triangle is extended |
| Pythagoras | c² = a² + b² | a right triangle, c is the side facing the right angle |
| Common triples | 3, 4, 5 · 5, 12, 13 · 8, 15, 17 · 7, 24, 25 | spot the third side at once (and any multiple: 6, 8, 10) |
| Similar triangles | sides in ratio k, areas in ratio k² | same angles, or a line parallel to one side |
| Quadrilateral angle sum | 360° | any four-sided shape |
| Polygon angle sum | (n - 2) × 180° | a shape with n sides |
| Exterior angles of a polygon | add to 360°; each = 360 ÷ n if regular | "how many sides" questions |
| Diagonals of a polygon | n(n - 3)/2 | counting diagonals |
| Angle at the centre | = 2 × angle at the circumference | both stand on the same arc |
| Angle in a semicircle | 90° | one side of the triangle is a diameter |
| Cyclic quadrilateral | opposite angles add to 180° | all four corners on a circle |
| Tangent and radius | meet at 90° | a line just touches a circle |
| Distance between two points | √((x₂ - x₁)² + (y₂ - y₁)²) | points given as (x, y) |
| Midpoint | ((x₁ + x₂)/2, (y₁ + y₂)/2) | the point halfway |
| Slope | (y₂ - y₁) ÷ (x₂ - x₁) | how steep a line is |

> remember Words first: An **angle** measures a turn, in degrees: a full turn is 360°, a straight line 180°, a square corner (a **right angle**) 90°. **Acute** means under 90°, **obtuse** between 90° and 180°, **reflex** over 180°. Two angles are **complementary** if they add to 90° and **supplementary** if they add to 180°. **Parallel** lines run side by side and never meet. A **transversal** is a line that cuts across two or more lines. A **vertex** is a corner. A **polygon** is a flat shape with straight sides; it is **regular** when all its sides and all its angles are equal. A **diagonal** joins two corners that are not next to each other.

> remember Circle words: The **radius** runs from the centre to the edge, and the **diameter** goes right across through the centre (two radii). The edge itself is the **circumference**, and a piece of it is an **arc**. A **chord** is a straight line joining two points on the circle. A **tangent** is a straight line that touches the circle at just one point.

## Lines and angles
Start with a straight line. Stand on it facing one way, then turn to face the other way: that is half a turn, 180°. So any angles that sit side by side on a straight line add to 180°. All the way round a point is a full turn, so the angles there add to 360°.

When two straight lines cross they make four angles. Call one of them x. The angle next to it on the same line is 180 - x. The angle across from x, the **vertically opposite** angle (the two lines make an X), is also next to that 180 - x, so it is 180 - (180 - x) = x. Vertically opposite angles are always equal.

Now cut two **parallel** lines with a transversal. The transversal leans at the same slope across both lines, so the crossing at the top is an exact copy of the crossing at the bottom. That gives three pairs to know:

- **Corresponding** angles sit in the same corner at each crossing (an F shape). They are equal: slide the top crossing down and it lands on the bottom one.
- **Alternate** angles sit between the lines on opposite sides of the transversal (a Z shape). They are equal: each one is a corresponding angle of the other's vertically opposite angle.
- **Co-interior** angles sit between the lines on the same side (a C shape). They add to 180°: one of them equals the angle next to the other on a straight line.

So with parallel lines all eight angles come in just two sizes, x and 180 - x. Pick a pair below by its letter (X, F, Z or C) and press play to see the red copy move onto its partner.

```sim q09-lines
a=60
show=F
```

### Two straight lines cross. One of the angles is 3x + 10 and the angle vertically opposite it is 5x - 30. What is x?
level: easy
options: 10 | 20 | 25 | 40
answer: b
check: (10 + 30) / (5 - 3)
sim: q09-lines a=70 show=X
1. Vertically opposite angles are equal, so 3x + 10 = 5x - 30.
2. Take 3x from both sides: 10 = 2x - 30. Add 30: 40 = 2x.
3. x = **20**. Check: 3 × 20 + 10 = 70 and 5 × 20 - 30 = 70.
trap: 40 is 2x. Finish the last step.

### An angle is four times its complement. What is the angle?
level: easy
options: 18° | 60° | 72° | 144°
answer: c
check: 4 * 90 / 5
1. Call the angle x. Its complement is what it needs to make 90°: 90 - x.
2. x = 4(90 - x) = 360 - 4x, so 5x = 360.
3. x = **72°**. Check: its complement is 18°, and 4 × 18 = 72.
trap: 144° is what you get by using 180 (the supplement) in place of 90.

### Two parallel lines are cut by a transversal. A pair of alternate angles are 2x + 15 and 3x - 20. How big is each angle?
level: medium
options: 35° | 70° | 85° | 95°
answer: c
check: (lambda x: 2 * x + 15)((15 + 20) / (3 - 2))
sim: q09-lines a=85 show=Z
1. Alternate angles are equal: 2x + 15 = 3x - 20.
2. So x = 15 + 20 = 35.
3. Each angle = 2 × 35 + 15 = **85°**.
trap: 35° is x, not the angle. 95° is the angle next to it on the line.

### Two co-interior angles between parallel lines are in the ratio 2 : 3. What is the smaller one?
level: medium
options: 36° | 60° | 72° | 108°
answer: c
check: 180 * 2 / (2 + 3)
sim: q09-lines a=72 show=C
1. Co-interior angles add to 180°.
2. Split 180 in the ratio 2 : 3: there are 5 parts, each 180 ÷ 5 = 36°.
3. The smaller one is 2 parts: **72°** (and the other is 108°).

## Triangles
Draw a line through the top corner of a triangle, parallel to the bottom side. Along that line, three angles sit side by side and fill a straight line. The one in the middle is the triangle's own top angle. The two on the sides are alternate angles with the triangle's bottom corners, so they equal A and B. Three angles that fill a straight line add to 180°, so **A + B + C = 180°** in every triangle. Press play: the two bottom angles turn round and land beside the top one.

Now extend one side past a corner. The angle outside, the **exterior angle**, sits on a straight line with the inside angle there, so exterior = 180 - B. And 180 - B is exactly what is left for A + C. So **the exterior angle equals the two inside angles opposite it**. Pick "exterior" to see A slide along and C turn over to fill it.

Triangles have names:

- By angles: **acute** (all under 90°), **right-angled** (one is 90°), **obtuse** (one is over 90°).
- By sides: **equilateral** (all three sides equal, so every angle is 60°), **isosceles** (two sides equal, and the two angles facing them are equal too), **scalene** (no two sides equal).

The area of any triangle is ½ × base × height, where the height is measured straight up from the base (at right angles to it), not along a slanting side.

```sim q09-triangle
A=60
B=70
show=sum
```

### The angles of a triangle are in the ratio 2 : 3 : 4. What is the largest angle?
level: easy
options: 40° | 60° | 80° | 90°
answer: c
check: 180 * 4 / (2 + 3 + 4)
sim: q09-triangle A=40 B=60
1. The three angles add to 180°, and there are 2 + 3 + 4 = 9 parts.
2. One part = 180 ÷ 9 = 20°.
3. The largest is 4 parts: 4 × 20 = **80°**. (The angles are 40°, 60°, 80°.)

### An exterior angle of a triangle is 110°. One of the two inside angles opposite it is 45°. What is the other?
level: easy
options: 45° | 55° | 65° | 70°
answer: c
check: 110 - 45
sim: q09-triangle A=45 B=70 show=exterior
1. The exterior angle equals the two inside angles opposite it added together.
2. 45 + other = 110, so the other = **65°**.
trap: 70° is the inside angle next to the exterior angle (180 - 110). It is not one of the opposite two.

### In triangle ABC, angle A = 70°. The lines that cut angles B and C in half meet at I. What is angle BIC?
level: hard
options: 110° | 115° | 125° | 145°
answer: c
check: 180 - (180 - 70) / 2
1. In triangle ABC: B + C = 180 - 70 = 110°.
2. The halves of B and C are the angles at B and C in the small triangle BIC: together (B + C)/2 = 55°.
3. Triangle BIC also adds to 180°, so angle BIC = 180 - 55 = **125°**.
shortcut: This always works out as 90 + A/2 = 90 + 35 = 125°.
trap: 110° is B + C, the first step, not the answer.

## Pythagoras
In a right triangle, call the two sides that make the right angle a and b, and the long side facing the right angle c (the **hypotenuse**). Then **c² = a² + b²**.

Why? Take four copies of the triangle and lay them inside a big square of side a + b, one in each corner, with their long sides facing in. They leave a tilted square of side c in the middle. Count the big square two ways:

- As one square: (a + b)² = a² + 2ab + b².
- As four triangles and the middle: 4 × ½ab + c² = 2ab + c².

The 2ab is on both sides, so a² + b² = c². In the drawing each leg's square is cut into unit squares you can count: 9 + 16 make the 25 in the red square.

Whole-number answers come from **Pythagorean triples**: 3, 4, 5 · 5, 12, 13 · 8, 15, 17 · 7, 24, 25, and any of them made bigger (6, 8, 10 or 9, 12, 15). Spotting one saves the square root.

It also works backwards. If a² + b² = c² exactly, the triangle has a right angle. If a² + b² is more than c² the biggest angle is acute, and if it is less, that angle is obtuse.

```sim q09-pyth
a=3
b=4
```

### The two shorter sides of a right triangle are 9 cm and 12 cm. How long is the longest side?
level: easy
options: 13 cm | 15 cm | 17 cm | 21 cm
answer: b
check: sqrt(9**2 + 12**2)
sim: q09-pyth a=9 b=12
1. c² = 9² + 12² = 81 + 144 = 225.
2. c = √225 = **15 cm**.
shortcut: 9, 12 is 3, 4 made three times bigger, so c = 3 × 5 = 15.
trap: 21 is 9 + 12. The long side is always shorter than the other two added.

### Which three lengths can be the sides of a right triangle?
level: medium
options: 6, 8, 11 | 7, 24, 25 | 5, 12, 14 | 8, 14, 17
answer: b
check: 7**2 + 24**2 == 25**2 and 6**2 + 8**2 != 11**2 and 5**2 + 12**2 != 14**2 and 8**2 + 14**2 != 17**2
sim: q09-pyth a=7 b=24
1. Test each set: is the square of the biggest equal to the other two squares added?
2. 7² + 24² = 49 + 576 = 625 = 25². It works: **7, 24, 25**.
3. The others fail: 36 + 64 = 100, not 121; 25 + 144 = 169, not 196; 64 + 196 = 260, not 289.

### A man walks 10 km east, then 4 km north, then 2 km west, then 2 km north. How far is he from where he started, in a straight line?
level: medium
options: 8 km | 10 km | 12 km | 18 km
answer: b
check: sqrt((10 - 2)**2 + (4 + 2)**2)
sim: q09-pyth a=6 b=8
1. Add up each direction. East: 10 - 2 = 8 km. North: 4 + 2 = 6 km.
2. Those two make the sides of a right triangle, and the straight line home is its long side.
3. √(8² + 6²) = √100 = **10 km**.
trap: 18 km is the distance he walked, not how far he ended up.

### A right triangle has sides 5 cm, 12 cm and 13 cm. How long is the line from the right angle that meets the longest side at 90°?
level: hard
options: 30/13 cm | 60/13 cm | 5 cm | 6.5 cm
answer: b
check: 5 * 12 / 13
sim: q09-pyth a=5 b=12
1. Work out the area with the two short sides as base and height: ½ × 5 × 12 = 30 cm².
2. Now use 13 as the base. Its height is the line we want, h: ½ × 13 × h = 30.
3. h = 60/13 = **60/13 cm**, about 4.6 cm.
why: The same area can be written with any side as the base. That gives an equation for any height.

## Similar triangles
Two triangles are **similar** when they have the same three angles. They are the same shape, one a bigger copy of the other, so every side of the big one is the same number k times the matching side of the small one.

Areas do not grow by k. Both the base and the height grow by k, so ½ × base × height grows by k × k = **k²**. Double every side and the area becomes four times as big.

The common case: a line DE drawn parallel to the side BC of triangle ABC. The corresponding angles at D and B are equal, and so are those at E and C, and angle A is shared. So triangle ADE is similar to ABC, with k = AD/AB. Watch the bottom: k uses the whole side AB, not the piece DB.

```sim q09-similar
AD=4
DB=6
BC=15
```

### In triangle ABC, DE is parallel to BC, with D on AB and E on AC. AD = 4 cm, DB = 6 cm and BC = 15 cm. How long is DE?
level: medium
options: 6 cm | 7.5 cm | 9 cm | 10 cm
answer: a
check: 4 / (4 + 6) * 15
sim: q09-similar AD=4 DB=6 BC=15
1. ADE is similar to ABC, so DE/BC = AD/AB.
2. AB = 4 + 6 = 10, so DE/15 = 4/10.
3. DE = 15 × 4/10 = **6 cm**.
trap: 10 cm uses 4/6 (AD/DB). The ratio needs the whole side AB.

### In triangle ABC, DE is parallel to BC and AD : DB = 2 : 3. What is the ratio of the area of triangle ADE to the area of the four-sided piece DBCE?
level: hard
options: 2 : 3 | 4 : 9 | 4 : 21 | 4 : 25
answer: c
check: "%d : %d" % (2**2, (2 + 3)**2 - 2**2)
sim: q09-similar AD=2 DB=3 BC=10
1. AD : AB = 2 : 5, so the sides of ADE are 2/5 of those of ABC.
2. Areas go as the square: ADE : ABC = 4 : 25.
3. DBCE is what is left of ABC: 25 - 4 = 21 parts. So ADE : DBCE = **4 : 21**.
trap: 4 : 25 compares ADE with the whole triangle, not with the piece left over.

### A pole 6 m tall casts a shadow 4 m long. At the same time a tower casts a shadow 28 m long. How tall is the tower?
level: medium
options: 36 m | 40 m | 42 m | 48 m
answer: c
check: 6 / 4 * 28
1. The sun's rays come in at the same slope for both, so pole and shadow make a triangle similar to tower and shadow.
2. Height ÷ shadow is the same for both: 6/4 = 1.5.
3. Tower = 1.5 × 28 = **42 m**.

## Quadrilaterals and polygons
A **quadrilateral** has four sides. A diagonal cuts it into two triangles, so its angles add to 2 × 180 = **360°**.

| Shape | What makes it | Its diagonals |
| --- | --- | --- |
| Parallelogram | both pairs of opposite sides parallel (and equal); opposite angles equal; angles next to each other add to 180° | cut each other in half |
| Rectangle | a parallelogram with four right angles | equal, and cut each other in half |
| Rhombus | a parallelogram with all four sides equal | cross at 90° and cut each other in half |
| Square | a rectangle and a rhombus at once | equal, cross at 90°, cut each other in half |
| Trapezium | exactly one pair of sides parallel | nothing special |

The same trick works for any **polygon** with n sides. From one corner, draw the diagonals to every corner you can reach: they cut the shape into n - 2 triangles. So the angles add to **(n - 2) × 180°**. In a regular polygon all the angles are equal, so each is that total ÷ n.

Outside is even simpler. Walk round the edge of any polygon and at each corner you turn through its **exterior angle**. When you are back where you started you have turned exactly once: **the exterior angles always add to 360°**, whatever n is. So for a regular polygon each exterior angle is 360 ÷ n, and inside + outside = 180° at each corner. Questions that ask "how many sides" are quickest this way. Press play with "outside" picked: every exterior angle slides to the middle and together they fill one full turn.

Each corner can be joined to n - 3 others by a diagonal (not itself, and not its two neighbours, which are sides). That counts every diagonal twice, once from each end, so there are **n(n - 3)/2** diagonals.

```sim q09-polygon
n=5
show=inside
```

### The angles of a quadrilateral are in the ratio 1 : 2 : 3 : 4. What is the largest angle?
level: easy
options: 108° | 120° | 144° | 160°
answer: c
check: 360 * 4 / (1 + 2 + 3 + 4)
sim: q09-polygon n=4
1. The angles of a quadrilateral add to 360°, and there are 1 + 2 + 3 + 4 = 10 parts.
2. One part = 36°, so the largest = 4 × 36 = **144°**.

### The diagonals of a rhombus are 16 cm and 12 cm. How long is each side?
level: medium
options: 8 cm | 10 cm | 14 cm | 20 cm
answer: b
check: sqrt((16 / 2)**2 + (12 / 2)**2)
sim: q09-pyth a=6 b=8
1. The diagonals of a rhombus cut each other in half at right angles. So they make four right triangles.
2. Each one has short sides 16 ÷ 2 = 8 and 12 ÷ 2 = 6, and its long side is a side of the rhombus.
3. Side = √(8² + 6²) = √100 = **10 cm**.
trap: 20 cm uses the whole diagonals. Use the halves.

### Each inside angle of a regular polygon is 140°. How many sides does it have?
level: medium
options: 7 | 8 | 9 | 10
answer: c
check: 360 / (180 - 140)
sim: q09-polygon n=9 show=outside
1. Inside + outside = 180°, so each exterior angle = 180 - 140 = 40°.
2. The exterior angles add to 360°, so the number of sides = 360 ÷ 40 = **9**.
shortcut: Always go through the exterior angle. It turns a hard equation into one division.

### How many diagonals does a polygon with 10 sides have?
level: medium
options: 20 | 35 | 45 | 70
answer: b
check: 10 * (10 - 3) // 2
sim: q09-polygon n=10
1. From each corner you can draw a diagonal to 10 - 3 = 7 others.
2. 10 corners × 7 = 70, but that counts each diagonal from both of its ends.
3. 70 ÷ 2 = **35**.
trap: 45 is every pair of corners, which includes the 10 sides. 70 forgets to halve.

### Each inside angle of a regular polygon is 5 times its exterior angle. How many sides does it have?
level: hard
options: 8 | 10 | 12 | 15
answer: c
check: 360 / (180 / 6)
sim: q09-polygon n=12 show=outside
1. Call the exterior angle x. The inside angle is 5x, and the two add to 180°: 6x = 180, so x = 30°.
2. The exterior angles add to 360°: sides = 360 ÷ 30 = **12**.

## Circles
Every circle fact here comes from one thing: all radii of a circle are equal. Any triangle with two radii as sides is isosceles, with two equal angles.

**The angle at the centre is twice the angle at the circumference.** Take two points A and B on the circle, the centre O, and another point P on the circle. Join P to O and carry the line on. Triangle OPA has OP = OA, so its two angles at P and A are equal, say x each. Its outside angle at O is then x + x = 2x (the exterior angle rule). The same happens on the other side with y. So angle AOB = 2x + 2y and angle APB = x + y: exactly half. Move P around: as long as it stays on the same side, the angle at P does not change, so **angles on the same arc are equal** (P and Q in the drawing).

Two cases follow at once:

- **The angle in a semicircle is 90°.** If AB is a diameter, the angle at the centre is a straight 180°, so the angle at P is half of it.
- **Opposite angles of a cyclic quadrilateral add to 180°.** Each one is half of the arc it stands on, and the two arcs together go all the way round: 360°. Half of 360 is 180.

Two more for chords and tangents:

- The line from the centre that meets a chord at 90° cuts the chord in half. (The two right triangles share that line and have equal radii as long sides, so by Pythagoras their third sides are equal.)
- A tangent meets the radius at the point of touching at 90°. From a point outside the circle you can draw two tangents, and they are the same length.

```sim q09-circle
rule=centre
arc=100
p=20
```

### In a circle with centre O, the arc AB makes an angle of 130° at O. P is a point on the circle on the other side from the arc. What is angle APB?
level: easy
options: 65° | 115° | 130° | 260°
answer: a
check: 130 / 2
sim: q09-circle rule=centre arc=130 p=0
1. The angle at the centre is twice the angle at the circumference on the same arc.
2. APB = 130 ÷ 2 = **65°**.
trap: 115° belongs to a point on the small arc between A and B, the other side.

### AB is a diameter of a circle and P is a point on the circle. If angle PAB = 35°, what is angle PBA?
level: easy
options: 35° | 55° | 65° | 90°
answer: b
check: 180 - 90 - 35
sim: q09-circle rule=semi p=20
1. The angle in a semicircle is 90°, so angle APB = 90°.
2. The angles of triangle APB add to 180°: PBA = 180 - 90 - 35 = **55°**.

### A chord of a circle is 16 cm long and the radius is 10 cm. How far is the chord from the centre?
level: medium
options: 4 cm | 6 cm | 8 cm | 12 cm
answer: b
check: sqrt(10**2 - (16 / 2)**2)
sim: q09-pyth a=6 b=8
1. The line from the centre at right angles to the chord cuts it in half: 8 cm each side.
2. That half, the distance d and a radius make a right triangle with long side 10.
3. d = √(10² - 8²) = √36 = **6 cm**.
trap: Forgetting to halve the chord gives √(100 - 256), which is not a number at all.

### A point is 13 cm from the centre of a circle of radius 5 cm. How long is a tangent drawn from the point to the circle?
level: medium
options: 8 cm | 12 cm | 13 cm | 18 cm
answer: b
check: sqrt(13**2 - 5**2)
sim: q09-pyth a=5 b=12
1. The tangent meets the radius at 90°, so the radius, the tangent and the line to the centre make a right triangle.
2. The line to the centre (13 cm) is the long side.
3. Tangent = √(13² - 5²) = √144 = **12 cm**.

### Two tangents are drawn to a circle from a point X, and the angle between them at X is 50°. What angle do the two radii to the touching points make at the centre?
level: medium
options: 40° | 50° | 120° | 130°
answer: d
check: 360 - 90 - 90 - 50
sim: q09-circle rule=tangent arc=130 p=0
1. The shape made by the centre, the two touching points and X has four sides, so its angles add to 360°.
2. The angles at the two touching points are 90° each (tangent meets radius).
3. Angle at the centre = 360 - 90 - 90 - 50 = **130°**.

### AB is a chord of a circle with centre O, and angle OAB = 25°. C is a point on the larger arc. What is angle ACB?
level: hard
options: 50° | 65° | 115° | 130°
answer: b
check: (180 - 2 * 25) / 2
sim: q09-circle rule=centre arc=130 p=0
1. OA = OB (radii), so triangle OAB is isosceles: angle OBA = 25° too.
2. Angle AOB = 180 - 25 - 25 = 130°.
3. C on the larger arc sees half of that: ACB = 130 ÷ 2 = **65°**.
trap: 130° is the angle at the centre. 115° is for a point on the smaller arc.

## Points on a grid
On a grid every point is written (x, y): x steps across from the middle (right is plus, left is minus), then y steps up (down is minus).

- **Distance.** Go from A to B as "across, then up". Those two moves make the short sides of a right triangle, and AB is its long side. So, by Pythagoras, AB = √((x₂ - x₁)² + (y₂ - y₁)²).
- **Midpoint.** Halfway between two numbers is their average. Do it for x and for y: ((x₁ + x₂)/2, (y₁ + y₂)/2).
- **Slope** (also called the gradient). How much the line goes up for each step across: (y₂ - y₁) ÷ (x₂ - x₁). A line that falls has a minus slope, a flat line has slope 0, and an upright line has no slope at all. Parallel lines have the same slope.

```sim q09-coords
x1=1
y1=2
x2=4
y2=6
```

### What is the distance between the points (1, 2) and (4, 6)?
level: easy
options: 4 | 5 | 6 | 7
answer: b
check: sqrt((4 - 1)**2 + (6 - 2)**2)
sim: q09-coords x1=1 y1=2 x2=4 y2=6
1. Across: 4 - 1 = 3. Up: 6 - 2 = 4.
2. Distance = √(3² + 4²) = √25 = **5**.
trap: 7 is 3 + 4, walking along the grid lines instead of straight across.

### What is the midpoint of the line joining (-3, 4) and (5, -2)?
level: easy
options: (1, 1) | (2, 2) | (4, -3) | (1, 3)
answer: a
check: "(%g, %g)" % ((-3 + 5) / 2, (4 - 2) / 2)
sim: q09-coords x1=-3 y1=4 x2=5 y2=-2
1. x: (-3 + 5)/2 = 2/2 = 1.
2. y: (4 + (-2))/2 = 2/2 = 1.
3. The midpoint is **(1, 1)**.
trap: (4, -3) halves the differences (5 - (-3) and -2 - 4) instead of averaging.

### A line through (1, k) and (4, 5) has a slope of 2. What is k?
level: medium
options: -1 | 1 | 2 | 3
answer: a
check: 5 - 2 * (4 - 1)
sim: q09-coords x1=1 y1=-1 x2=4 y2=5
1. Slope = up ÷ across = (5 - k) ÷ (4 - 1) = (5 - k)/3.
2. (5 - k)/3 = 2, so 5 - k = 6.
3. k = **-1**.

### Which point on the x-axis is the same distance from (2, 3) and (6, 5)?
level: hard
options: (4, 0) | (5, 0) | (6, 0) | (7, 0)
answer: c
check: "(%g, 0)" % ((6**2 + 5**2 - 2**2 - 3**2) / (2 * (6 - 2)))
sim: q09-coords x1=2 y1=3 x2=6 y2=0
1. A point on the x-axis is (x, 0). Square both distances so there are no roots: (x - 2)² + 3² = (x - 6)² + 5².
2. Open the brackets: x² - 4x + 4 + 9 = x² - 12x + 36 + 25. The x² cancels: -4x + 13 = -12x + 61.
3. 8x = 48, so x = 6: the point is **(6, 0)**.
4. Check: from (6, 0) to (6, 5) is 5, and to (2, 3) is √(16 + 9) = 5.
trap: (4, 0) is halfway between the x values, but the two points are at different heights, so that does not work.
