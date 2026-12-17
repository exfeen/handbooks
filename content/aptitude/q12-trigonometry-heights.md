title: Trigonometry, Heights and Distances

In a right triangle, the angle fixes the shape, so it fixes how the sides compare: sin, cos and tan are just names for those comparisons. Heights and distances questions are one right triangle (sometimes two), where you know an angle and one side and want another side.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| sin | opposite ÷ hypotenuse | you know or want the side facing the angle and the longest side |
| cos | adjacent ÷ hypotenuse | you know or want the side next to the angle and the longest side |
| tan | opposite ÷ adjacent | heights and distances: height and ground distance |
| The other three | cosec = 1/sin, sec = 1/cos, cot = 1/tan | a question writes them; cot = adjacent ÷ opposite |
| tan from sin and cos | tan = sin ÷ cos | you know sin and cos |
| The main identity | sin² θ + cos² θ = 1 | you know one of sin and cos and want the other |
| Two more | 1 + tan² θ = sec² θ, 1 + cot² θ = cosec² θ | sec or cosec questions |
| The other angle | sin(90° - θ) = cos θ, tan(90° - θ) = cot θ | two angles that add to 90° |
| Table of sin | 0°: 0, 30°: 1/2, 45°: 1/√2, 60°: √3/2, 90°: 1 | memorise; cos is the same row backwards |
| Table of tan | 0°: 0, 30°: 1/√3, 45°: 1, 60°: √3 | almost every heights question |
| Height from a distance | height = distance × tan(angle) | one tower, one point on the ground |
| Distance from a height | distance = height × cot(angle) | angle of depression from a top |
| Two points in line | gap = h × (cot of small angle - cot of big angle) | the angle changes as you walk |
| Handy values | √2 ≈ 1.414, √3 ≈ 1.732 | the options are decimals |

> remember Words first: In a right triangle the **hypotenuse** is the longest side, the one facing the right angle. For one of the other two angles, call it θ (the Greek letter theta), the **opposite** side is the one facing θ and the **adjacent** side is the one next to θ that is not the hypotenuse. A **ratio** is one number divided by another. The **angle of elevation** is how far you look up from the flat (horizontal) line to see something above you. The **angle of depression** is how far you look down from the flat line to see something below you.

## Sin, cos and tan
Take any right triangle with an angle θ. Make the whole triangle twice as big and every side doubles, but the angles stay the same. So "opposite ÷ hypotenuse" does not change: both parts doubled. That ratio depends only on the angle, so it gets a name:

- **sin θ** = opposite ÷ hypotenuse
- **cos θ** = adjacent ÷ hypotenuse
- **tan θ** = opposite ÷ adjacent

One way to remember them: **SOH CAH TOA** (Sin = Opposite/Hypotenuse, Cos = Adjacent/Hypotenuse, Tan = Opposite/Adjacent).

Since tan = opposite ÷ adjacent, divide the top and bottom by the hypotenuse and you get **tan θ = sin θ ÷ cos θ**. Turning each ratio upside down gives three more names: cosec θ = 1/sin θ, sec θ = 1/cos θ and cot θ = 1/tan θ = adjacent ÷ opposite.

The other small angle in the triangle is 90° - θ, and for it the opposite and adjacent sides swap. So **sin(90° - θ) = cos θ** and **cos(90° - θ) = sin θ**. That is where the "co" in cos comes from: the sin of the complementary angle.

Move the angle and the hypotenuse below. The hypotenuse changes the size of the triangle but not one of the three ratios.

```sim q12-ratios
th=30
hyp=10
```

### In a right triangle, the side opposite angle θ is 5 cm and the hypotenuse is 13 cm. What is tan θ?
level: easy
options: 5/13 | 12/13 | 5/12 | 12/5
answer: c
check: Fraction(5, int(sqrt(13**2 - 5**2)))
sim: q12-ratios th=22.62 hyp=13
1. tan needs the adjacent side, which is not given. Find it with Pythagoras: √(13² - 5²) = √144 = 12.
2. tan θ = opposite ÷ adjacent = **5/12**.
trap: 5/13 is sin θ. 12/5 is cot θ, the ratio turned upside down.

### If sin θ = 3/5 and θ is less than 90°, what is cos θ?
level: easy
options: 3/4 | 4/5 | 5/4 | 5/3
answer: b
check: sqrt(1 - (3/5)**2)
sim: q12-ratios th=36.87 hyp=5
1. Draw it: opposite 3, hypotenuse 5. That is the 3, 4, 5 triangle, so adjacent = 4.
2. cos θ = adjacent ÷ hypotenuse = **4/5**.
shortcut: Or use sin² + cos² = 1: cos² = 1 - 9/25 = 16/25, so cos = 4/5.

### If cos θ = 0.6 and θ is less than 90°, what is tan θ?
level: medium
options: 3/4 | 4/3 | 3/5 | 4/5
answer: b
check: sqrt(1 - 0.6**2) / 0.6
sim: q12-ratios th=53.13 hyp=5
1. 0.6 = 3/5, so adjacent 3 and hypotenuse 5. The 3, 4, 5 triangle gives opposite = 4.
2. tan θ = opposite ÷ adjacent = **4/3**.
trap: 3/4 is tan of the other angle, with opposite and adjacent swapped.

## The table of values
Five angles come up again and again: 0°, 30°, 45°, 60° and 90°. Their values come from two shapes.

- **45°:** cut a square of side 1 along its diagonal. You get a right triangle with two 45° angles, sides 1 and 1, and hypotenuse √2. So sin 45° = cos 45° = 1/√2, and tan 45° = 1/1 = 1.
- **30° and 60°:** cut an equilateral triangle of side 2 down the middle. Each half has angles 30°, 60°, 90°, hypotenuse 2, short side 1, and the third side √(4 - 1) = √3. So sin 30° = 1/2, sin 60° = √3/2, tan 30° = 1/√3 and tan 60° = √3.

Here is a trick to write the whole sin row from nothing. Write √0, √1, √2, √3, √4, and put each over 2. That gives 0, 1/2, 1/√2, √3/2, 1 (since √2/2 = 1/√2). The **cos row is the same, backwards**. The **tan row** is sin ÷ cos: 0, 1/√3, 1, √3, and at 90° it would divide by 0, so tan 90° does not exist.

| | 0° | 30° | 45° | 60° | 90° |
| --- | --- | --- | --- | --- | --- |
| sin | 0 | 1/2 | 1/√2 | √3/2 | 1 |
| cos | 1 | √3/2 | 1/√2 | 1/2 | 0 |
| tan | 0 | 1/√3 | 1 | √3 | does not exist |

Why sin² θ + cos² θ = 1: by Pythagoras, opposite² + adjacent² = hypotenuse². Divide every part by hypotenuse² and you get exactly sin² + cos² = 1. On a circle of radius 1 below, sin is the height of the point and cos is its width. Press play to sweep the angle from 0° to 90°.

```sim q12-quarter
th=30
```

### What is sin 30° + cos 60°?
level: easy
options: 0 | 1/2 | 1 | √3
answer: c
check: math.sin(math.radians(30)) + math.cos(math.radians(60))
sim: q12-quarter th=30
1. sin 30° = 1/2 and cos 60° = 1/2.
2. 1/2 + 1/2 = **1**.
why: 30° and 60° add to 90°, so cos 60° = sin 30°. They are the same number.

### What is the value of tan 45° + sin² 60°?
level: medium
options: 3/4 | 7/4 | 5/4 | 2
answer: b
check: math.tan(math.radians(45)) + math.sin(math.radians(60))**2
sim: q12-quarter th=60
1. tan 45° = 1.
2. sin 60° = √3/2, so sin² 60° = 3/4.
3. 1 + 3/4 = **7/4**.
trap: sin² 60° means (sin 60°)², not sin of 3600°.

### If tan θ = 1/√3 and θ is less than 90°, what is θ?
level: easy
options: 30° | 45° | 60° | 90°
answer: a
check: round(math.degrees(math.atan(1 / sqrt(3))))
sim: q12-quarter th=30
1. Read the tan row of the table: tan 30° = 1/√3.
2. So θ = **30°**.
trap: tan 60° is √3, the upside-down value.

### What is sin² 35° + sin² 55°?
level: medium
options: 0 | 1/2 | 1 | 2
answer: c
check: math.sin(math.radians(35))**2 + math.sin(math.radians(55))**2
1. 35 + 55 = 90, so sin 55° = sin(90° - 35°) = cos 35°.
2. The sum is sin² 35° + cos² 35°, which is **1**.
why: When two angles in a question add to 90°, swap one of them for its "co" partner. That is almost always the trick.

### If sin θ + cos θ = √2, what is sin θ × cos θ?
level: hard
options: 1/4 | 1/2 | 1 | √2
answer: b
check: ((sqrt(2))**2 - 1) / 2
1. Square both sides: (sin θ + cos θ)² = 2.
2. Open the bracket: sin² θ + 2 sin θ cos θ + cos² θ = 2.
3. sin² θ + cos² θ = 1, so 1 + 2 sin θ cos θ = 2, and sin θ cos θ = **1/2**.
why: Here θ is 45°: sin 45° × cos 45° = 1/√2 × 1/√2 = 1/2. Squaring a sum to bring in sin² + cos² is a standard move.

## One tower: elevation and depression
Stand on flat ground and look at the top of a tower. Your eye line, the ground and the tower make a right triangle. The tower is the side opposite the angle, and the ground distance is the side next to it. So:

- **tan(angle) = height ÷ distance**, which turns into height = distance × tan(angle).

Now stand at the top and look down at the same spot. The angle below your flat eye line is the **angle of depression**. The flat line at the top and the ground are parallel, so the angle of depression from the top equals the angle of elevation from the bottom (they are alternate angles). Both questions use the same triangle.

Unless the question says otherwise, the tower stands straight up, the ground is flat, and the person's height is ignored. If the person's eye height is given, the triangle only reaches up to the eye, so add the eye height at the end.

```sim q12-tower
th=60
d=30
```

### A tower casts a shadow 20 m long when the sun is 45° above the ground. How tall is the tower?
level: easy
options: 10 m | 20 m | 30 m | 40 m
answer: b
check: 20 * math.tan(math.radians(45))
sim: q12-tower th=45 d=20
1. tan 45° = height ÷ shadow.
2. tan 45° = 1, so the height equals the shadow: **20 m**.

### From a point 30 m from the foot of a tower, the angle of elevation of its top is 60°. How tall is the tower? (Take √3 = 1.732.)
level: easy
options: 17.32 m | 30 m | 51.96 m | 60 m
answer: c
check: 30 * math.tan(math.radians(60))
sim: q12-tower th=60 d=30
1. tan 60° = height ÷ 30.
2. Height = 30 × tan 60° = 30√3 = 30 × 1.732 = **51.96 m**.
trap: 17.32 m uses tan 30°. A steeper angle must give a taller tower.

### A man whose eyes are 1.5 m above the ground stands 20 m from a tower and sees its top at an angle of elevation of 45°. How tall is the tower?
level: medium
options: 18.5 m | 20 m | 21.5 m | 23 m
answer: c
check: 1.5 + 20 * math.tan(math.radians(45))
sim: q12-tower th=45 d=20
1. The triangle starts at his eye, so it only reaches from eye height to the top: 20 × tan 45° = 20 m.
2. Add the part below his eye: 20 + 1.5 = **21.5 m**.
trap: 20 m forgets the man's height; 18.5 m takes it away instead of adding it.

### From the top of a cliff 50 m high, the angle of depression of a boat is 30°. How far is the boat from the foot of the cliff? (Take √3 = 1.732.)
level: medium
options: 28.87 m | 50 m | 86.6 m | 100 m
answer: c
check: 50 / math.tan(math.radians(30))
sim: q12-tower th=30 d=86.6
1. The angle of depression from the top equals the angle of elevation from the boat: 30°.
2. tan 30° = 50 ÷ distance, so distance = 50 ÷ (1/√3) = 50√3.
3. 50 × 1.732 = **86.6 m**.
trap: 28.87 m is 50 ÷ √3, which multiplies by tan 30° instead of dividing.

### A kite is flying on a string 100 m long. The string makes an angle of 60° with the ground. How high is the kite? (Take √3 = 1.732.)
level: medium
options: 50 m | 86.6 m | 100 m | 173.2 m
answer: b
check: 100 * math.sin(math.radians(60))
sim: q12-ratios th=60 hyp=100
1. The string is the hypotenuse and the height is opposite the 60° angle, so use sin.
2. Height = 100 × sin 60° = 100 × √3/2 = 50√3 = **86.6 m**.
trap: 50 m uses cos 60°, which gives the ground distance under the kite, not the height.

### From the top of a tower 60 m high, the angles of depression of the top and the bottom of a building are 30° and 60°. How tall is the building?
level: hard
options: 20 m | 30 m | 40 m | 45 m
answer: c
check: 60 - (60 / math.tan(math.radians(60))) * math.tan(math.radians(30))
sim: q12-tower th=60 d=34.64
1. The bottom of the building is seen at 60°: the gap between them = 60 ÷ tan 60° = 60/√3 = 20√3 m.
2. The top of the building is seen at 30° over the same gap: the drop from the tower top to the building top = 20√3 × tan 30° = 20√3 × 1/√3 = 20 m.
3. Building = 60 - 20 = **40 m**.
trap: 20 m is the drop, the part of the tower above the building, not the building itself.

## Two points of observation
Often you look at the top from one point, walk straight towards the tower, and look again. Nearer, the angle is bigger. You do not know the height h or how far either point is from the foot, but you do know the gap between the two points.

Write each distance from the foot in terms of h: from an angle a, distance = h ÷ tan a = h × cot a. The gap is the difference of the two distances:

- gap = h × cot(small angle) - h × cot(big angle), so **h = gap ÷ (cot small - cot big)**.

The pair 30° and 60° is the favourite: cot 30° - cot 60° = √3 - 1/√3 = 2/√3, so **h = gap × √3/2**. Press play to walk from P to Q and watch the angle grow.

```sim q12-two
far=30
near=60
d=40
```

### The angles of elevation of the top of a tower from two points in line with its foot, on the same side, are 30° and 60°. The two points are 40 m apart. How tall is the tower?
level: medium
options: 20√3 m | 40 m | 10√3 m | 60 m
answer: a
check: 40 / (1 / math.tan(math.radians(30)) - 1 / math.tan(math.radians(60))) / sqrt(3)
sim: q12-two far=30 near=60 d=40
1. From the far point the foot is h × cot 30° = h√3 away. From the near point it is h × cot 60° = h/√3.
2. The difference is the 40 m: h√3 - h/√3 = h × 2/√3 = 40.
3. h = 40 × √3/2 = **20√3 m**, about 34.64 m.
shortcut: For 30° and 60°, h = gap × √3/2 every time.

### An aeroplane flies level at a height of 3000 m. From a point on the ground its angle of elevation changes from 60° to 30° in 20 seconds. What is its speed?
level: hard
options: 100√3 m/s | 150 m/s | 200 m/s | 50√3 m/s
answer: a
check: 3000 * (1 / math.tan(math.radians(30)) - 1 / math.tan(math.radians(60))) / 20 / sqrt(3)
sim: q12-two far=30 near=60 d=3464.102
1. Now the height is known and the gap is wanted. At 60° the plane is 3000 × cot 60° = 3000/√3 = 1000√3 m away along the ground.
2. At 30° it is 3000 × cot 30° = 3000√3 m away.
3. It flew 3000√3 - 1000√3 = 2000√3 m in 20 s: speed = **100√3 m/s**, about 173 m/s.
why: Same picture as the tower, turned upside down: the two lines of sight end at one height, and the gap between their ends is what you work out.

## Shadows
A pole and its shadow make a right triangle with the sun's rays. The sun's angle above the ground is the angle at the tip of the shadow, so **tan(sun's angle) = pole ÷ shadow**. A high sun gives a short shadow and a low sun a long one. At 45° the shadow is exactly as long as the pole.

When the sun drops from one angle to another, the shadow grows. This is the two-points picture again: the two tips of the shadow are the two points of observation.

```sim q12-shadow
h=10
a1=60
a2=30
```

### The shadow of a pole is √3 times as long as the pole. What is the angle of the sun above the ground?
level: medium
options: 30° | 45° | 60° | 90°
answer: a
check: round(math.degrees(math.atan(1 / sqrt(3))))
sim: q12-shadow h=10 a1=30 a2=60
1. tan(sun's angle) = pole ÷ shadow = 1 ÷ √3.
2. tan 30° = 1/√3, so the angle is **30°**.
trap: 60° is the answer if you divide shadow by pole. A long shadow means a low sun.

### The shadow of a tower grows 24 m longer when the sun's angle falls from 60° to 30°. How tall is the tower?
level: medium
options: 12√3 m | 24 m | 8√3 m | 36 m
answer: a
check: 24 / (1 / math.tan(math.radians(30)) - 1 / math.tan(math.radians(60))) / sqrt(3)
sim: q12-shadow h=20.785 a1=60 a2=30
1. Shadow = h × cot(angle). At 60° it is h/√3, at 30° it is h√3.
2. The growth is h√3 - h/√3 = h × 2/√3 = 24.
3. h = 24 × √3/2 = **12√3 m**, about 20.8 m.

## Ladders against a wall
A ladder leaning on a wall is the hypotenuse of a right triangle: the wall and the ground meet at 90°. The foot's distance from the wall is the side next to the angle with the ground, and the height reached is the side opposite it.

- With an angle: height = ladder × sin(angle), foot = ladder × cos(angle).
- With no angle: Pythagoras. Height = √(ladder² - foot²).

When the foot slides out, the ladder stays the same length, so the top does not come down by the same amount. Work out the old and new heights and subtract.

```sim q12-ladder
L=10
foot=5
slip=0
```

### A ladder 10 m long leans against a wall and makes an angle of 60° with the ground. How far is its foot from the wall?
level: easy
options: 5 m | 6 m | 8 m | 8.66 m
answer: a
check: 10 * math.cos(math.radians(60))
sim: q12-ladder L=10 foot=5
1. The foot distance is next to the 60° angle, and the ladder is the hypotenuse: use cos.
2. Foot = 10 × cos 60° = 10 × 1/2 = **5 m**.
trap: 8.66 m is 10 × sin 60°, the height up the wall.

### A ladder 25 m long leans against a wall with its foot 7 m from the wall. The foot slides 8 m further out. How far does the top slide down?
level: hard
options: 4 m | 5 m | 7 m | 8 m
answer: a
check: sqrt(25**2 - 7**2) - sqrt(25**2 - 15**2)
sim: q12-ladder L=25 foot=7 slip=8
1. At first the top is √(25² - 7²) = √576 = 24 m up.
2. The foot moves to 7 + 8 = 15 m. Now the top is √(25² - 15²) = √400 = 20 m up.
3. The top slides down 24 - 20 = **4 m**.
trap: 8 m assumes the top falls as far as the foot moves. It does not: the ladder's length is fixed, not the sum of its two sides.
