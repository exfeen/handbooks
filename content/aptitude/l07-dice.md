title: Dice

A die is a cube with six faces, and every face has exactly one opposite face that you can never see at the same time. Almost every dice question asks which faces are opposite, and two facts answer it: faces seen together are never opposite, and the faces around a shared corner always come in the same turning order.

## Cheat sheet
| Rule | What it says | Use it when |
| --- | --- | --- |
| Standard die | opposite faces add to 7: 1 and 6, 2 and 5, 3 and 4 | the question says "standard die" or "ordinary die" |
| Seen together | faces in one view touch each other, so they are never opposite | ruling out options |
| One common face | going clockwise from the common face, the faces in the same places are opposite | two views share one face |
| Two common faces | the two faces left over are opposite | two views share two faces |
| Four neighbours | a face seen with four different faces is opposite the sixth | three or more views |
| Net in a line | in a straight row of squares, faces one square apart are opposite | an unfolded cube |
| Net neighbours | squares that share a side in the net end up side by side on the cube | an unfolded cube |
| Sum of all faces | 1 + 2 + 3 + 4 + 5 + 6 = 21 | adding hidden or visible faces |

> remember Words first: A **face** is one flat side of the die. **Opposite** faces are on the two far sides of the die, such as the top and the bottom. **Adjacent** faces share an edge. A **view** is one picture of the die, showing three faces: the top, the front and the right side. A **net** is the cube cut open along some edges and laid flat: six squares joined at their sides.

## A standard die
On an ordinary die the opposite faces always add up to 7: 1 is opposite 6, 2 is opposite 5, and 3 is opposite 4. So if you know one face, you know the face on the far side of it without seeing it.

The four faces around the middle of a die (not the top and not the bottom) add up to 21 minus the top and the bottom: 21 - 7 = 14, whatever is on top.

Tap the buttons to tip the die over. Watch the hidden faces listed beside it: each one is 7 minus the face you can see on the other side.

```sim l07-die
top=1
front=2
right=3
```

### On a standard die, which number is opposite 2?
level: easy
options: 3 | 4 | 5 | 6
answer: c
check: 7 - 2
sim: l07-die top=2 front=1 right=3
1. Opposite faces of a standard die add to 7.
2. 7 - 2 = **5**.

### A standard die rests with 3 on top and 2 at the front. Which number is on the bottom?
level: easy
options: 2 | 4 | 5 | 6
answer: b
check: 7 - 3
sim: l07-die top=3 front=2 right=1
1. The bottom is opposite the top.
2. 7 - 3 = **4**. The front face does not matter.

### A standard die shows 6 on top. What is the total of the four faces around its sides?
level: medium
options: 10 | 14 | 15 | 21
answer: b
check: 21 - 6 - (7 - 6)
sim: l07-die top=6 front=2 right=3
1. All six faces add to 1 + 2 + 3 + 4 + 5 + 6 = 21.
2. The top is 6 and the bottom is 7 - 6 = 1.
3. The four side faces: 21 - 6 - 1 = **14**.
why: Whatever is on top, top + bottom = 7, so the sides always add to 14.

### A standard die has 1 on top, 2 at the front and 3 on the right. It is tipped over once to the right, so the top face becomes the right face. Which number is now on top?
level: medium
options: 3 | 4 | 5 | 6
answer: b
check: 7 - 3
sim: l07-die top=1 front=2 right=3
1. When the die tips to the right, the top goes to the right side, the right side goes to the bottom, and the left side comes up on top.
2. The left face is opposite the right face 3, so it is 7 - 3 = 4.
3. Now **4** is on top.
trap: 3 is the face that went down to the bottom, not up.

### Two standard dice are stacked one on top of the other on a table. The top face of the stack shows 4. What is the total of the faces you cannot see from any side: the two faces that touch each other and the face on the table?
level: hard
options: 7 | 10 | 11 | 14
answer: b
check: (7 - 4) + 7
1. The upper die has 4 on top, so its bottom face, touching the lower die, is 7 - 4 = 3.
2. The lower die's top face and bottom face are opposite each other, so together they add to 7, whatever they are.
3. Hidden total: 3 + 7 = **10**.

## Two views: the one common face rule
Most dice in tests are not standard: the numbers, letters or colours can sit anywhere. Then you are shown two or more views of the same die and asked which faces are opposite.

The rule for two views with one face in common comes from how the faces sit around a corner. In each view you see three faces meeting at the corner nearest you. Read them clockwise, starting from the common face: top, then right, then front if the common face is on top. Do the same in the other view. Because it is the same die, the second face you read in one view is opposite the second face in the other, and the third is opposite the third.

The easy case: if the common face is in the same place in both views, the faces in matching places are opposite. With 1 on top in both, the two front faces are opposite and the two right faces are opposite.

Press play: the common face lights up, then the arrows go clockwise from it in both views and pair up the opposite faces. Tap any face to ask what is opposite it.

```sim l07-views
a=1,2,3
b=1,4,6
```

> tip Clockwise from the corner: In these drawings the top is at the top, the front face is the lower left and the right face is the lower right. Clockwise round the corner is top, then right, then front.

### Two views of the same die. In the first, 1 is on top, 2 at the front and 3 on the right. In the second, 1 is on top, 4 at the front and 6 on the right. Which number is opposite 3?
level: easy
options: 2 | 4 | 5 | 6
answer: d
check: int("164"["132".index("3")])
sim: l07-views a=1,2,3 b=1,4,6 ask=3
1. The common face is 1, and it is on top in both views.
2. So the faces in the same places are opposite: front 2 with front 4, right 3 with right 6.
3. 3 is opposite **6**.
trap: 2 is seen with 3 in the first view, so it touches 3 and can never be opposite it.

### Two views of the same die. In the first, 1 is on top, 2 at the front and 3 on the right. In the second, 3 is on top, 5 at the front and 4 on the right. Which number is opposite 1?
level: hard
options: 2 | 4 | 5 | 6
answer: c
check: int("345"["321".index("1")])
sim: l07-views a=1,2,3 b=3,5,4 ask=1
1. The common face is 3. It is on the right in the first view and on top in the second, so the places do not match: use the clockwise order.
2. First view, clockwise top, right, front: 1, 3, 2. Starting from 3: 3, 2, 1.
3. Second view, clockwise top, right, front: 3, 4, 5. Starting from 3: 3, 4, 5.
4. Pair them up: 2 with 4, and 1 with 5. So 1 is opposite **5**.
trap: Matching faces by place (top with top) only works when the common face is in the same place in both views.

## Two views with two common faces
If two views share two faces, those two faces are not the answer to anything: they are just seen twice. The third face of each view is left over. Both of them touch both common faces, and a face can only touch four others, so the two leftover faces must be opposite each other.

### Two views of the same die. In the first, 1 is on top, 2 at the front and 3 on the right. In the second, 2 is on top, 5 at the front and 3 on the right. Which number is opposite 1?
level: medium
options: 2 | 4 | 5 | 6
answer: c
check: int(sorted(set("253") - set("123"))[0])
sim: l07-views a=1,2,3 b=2,5,3 ask=1
1. The faces 2 and 3 are in both views.
2. The leftover faces are 1 (first view) and 5 (second view).
3. Two views with two common faces: the leftover faces are opposite. 1 is opposite **5**.

## Three views and the four neighbours rule
With three or more views, list for each face every face it is seen with. Each face of a cube touches exactly four others, and the one it never touches is its opposite. So:

- A face seen with four different faces is opposite the sixth one.
- Once one pair is known, cross it out and look again: the other pairs often follow.

### In one view of a die you can see 2, 4 and 6. Which of these numbers could be opposite 4?
level: easy
options: 2 | 6 | 1 | 4
answer: c
1. 2 and 6 are seen in the same view as 4, so they touch 4. They cannot be opposite it.
2. A face is never opposite itself.
3. Only **1** is possible.

### Three views of the same die, with a colour on each face. View 1: red on top, blue at the front, white on the right. View 2: yellow on top, red at the front, white on the right. View 3: green on top, white at the front, blue on the right. Which colour is opposite white?
level: medium
options: Red | Yellow | Black | Green
answer: c
check: {"R": "Red", "G": "Green", "B": "Blue", "Y": "Yellow", "W": "White", "K": "Black"}[[c for c in "RGBYWK" if c not in "RBW" + "YRW" + "GWB"][0]]
sim: l07-views a=Red,Blue,White b=Yellow,Red,White c=Green,White,Blue all=Red,Blue,White,Yellow,Green,Black ask=White
1. White is in all three views. It is seen with red, blue, yellow and green.
2. That is four different faces, so they are the four faces around white.
3. The only colour left is black: white is opposite **Black**.

### The same three views: red, blue, white; yellow, red, white; green, white, blue (top, front, right). Which colour is opposite red?
level: hard
options: Blue | Yellow | Black | Green
answer: d
sim: l07-views a=Red,Blue,White b=Yellow,Red,White c=Green,White,Blue all=Red,Blue,White,Yellow,Green,Black ask=Red
1. White is seen with red, blue, yellow and green, so white is opposite black.
2. Blue is seen with red, white and green. Its opposite is yellow or black, and black is taken by white, so blue is opposite yellow.
3. The only pair left is red and green: red is opposite **Green**.
why: Each face has only one opposite. Once a colour is used up in a pair, cross it out everywhere.
shortcut: Views 1 and 3 share white and blue, so their leftover faces, red and green, are opposite: the two common faces rule gives the answer in one step.

## Unfolded nets
A net is the die cut open and laid flat. To find opposite faces, picture folding it, or use two shortcuts:

- In a straight line of squares, two squares with exactly one square between them are opposite. In a row of four, the 1st is opposite the 3rd and the 2nd opposite the 4th.
- Two squares that share a side in the net always end up next to each other on the die, so they can never be opposite.

Pick a net and tap a square: it turns yellow, its opposite turns blue, and the folded die beside it shows the square on top with its four neighbours around it. Press play to turn the folded die and see all four neighbours in turn. One of the nets, "U", cannot be folded into a cube: two of its squares land on the same face.

```sim l07-net
net=cross
sel=3
```

### A net is a row of four squares numbered 2, 3, 4, 5 from left to right, with 1 above the 3 and 6 below the 3. When folded into a die, which number is opposite 3?
level: easy
options: 2 | 4 | 5 | 6
answer: c
check: int("2345"["2345".index("3") + 2])
sim: l07-net net=cross sel=3
1. 3 is in the row of four: 2, 3, 4, 5.
2. In a straight row, the square one beyond the next is opposite: 3 skips 4 and lands on 5.
3. 3 is opposite **5**.

### In the same net (a row 2, 3, 4, 5 with 1 above the 3 and 6 below the 3), which number does not touch 1 when the die is folded?
level: easy
options: 2 | 3 | 5 | 6
answer: d
sim: l07-net net=cross sel=1
1. 1 and 6 are in a straight column: 1, 3, 6. 1 and 6 have one square between them, so they are opposite.
2. Opposite faces never touch. 1 touches the other four: 2, 3, 4 and 5.
3. The face that does not touch 1 is **6**.

### A net has a row of three squares numbered 1, 2, 3, and below the 2 a column of three more: 4, then 5, then 6. When folded, which number is opposite 2?
level: medium
options: 4 | 5 | 6 | 1
answer: b
check: int("2456"[2])
sim: l07-net net=T sel=2
1. Look at the column through 2: 2, 4, 5, 6.
2. 2 and 5 have one square (4) between them, so they are opposite.
3. 2 is opposite **5**. (In the same way 1 is opposite 3, and 4 is opposite 6.)

### A net is made like stairs: 1 and 2 side by side, 3 below the 2, 4 to the right of 3, 5 below the 4, and 6 to the right of 5. When folded, which number is opposite 3?
level: hard
options: 1 | 4 | 5 | 6
answer: d
sim: l07-net net=steps sel=3
1. Fold it with 3 flat on the table.
2. 2 is joined to the top edge of 3, so it stands up at the back. 4 is joined to the right edge of 3, so it stands up on the right.
3. 1 is joined to the left edge of 2, so it wraps round to the left side, opposite 4. 5 hangs below 4 and wraps round to the front, opposite 2.
4. The only face left is the top, over 3, and the last square, 6, covers it: 3 is opposite **6**.
why: In stair nets, the squares at the same place in alternate steps are opposite: 1 and 4, 2 and 5, 3 and 6.

### Which of these nets cannot be folded into a cube?
level: medium
options: a row of four with one square above the 2nd and one below the 2nd | a row of four with one square above the 1st and one above the 4th | two rows of three, the second row moved two squares to the right | a row of four with one square above the 1st and one below the 4th
answer: b
sim: l07-net net=U sel=1
1. A row of four squares folds round into the four sides of the die: front, right, back, left.
2. A square above the 1st folds over to become the top. A square above the 4th would also fold over the top.
3. Two squares on the top and none on the bottom: that net, **a row of four with one square above the 1st and one above the 4th**, does not make a cube.
4. The others put one square on each side of the row (or are made of two strips of three), so every face is covered once.
