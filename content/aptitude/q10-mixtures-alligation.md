title: Mixtures and Alligation

A mixture's price or strength is a weighted average of its parts, so it always lies between them, nearer the part there is more of. Alligation turns that round: from the three values it gives the ratio of the parts in one line.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| Weighted average | (q1 × v1 + q2 × v2) ÷ (q1 + q2) | you know the amounts and want the mix's value |
| Alligation | lower : higher = (higher - mix) : (mix - lower) | you know the three values and want the ratio |
| Where the mix sits | always between the two values, nearer the bigger amount | a quick check of any answer |
| Water is free | water is a part costing 0 | a milkman adds water and sells at the milk price |
| Price with profit | cost of the mix = selling price ÷ (1 + profit %) | the mix is sold at a profit |
| Mixing two mixtures | add the milk, add the water, then compare | two vessels poured together |
| One part fixed | keep the part that does not change and build the new total from it | adding water to change a ratio |
| Take out and replace | final = start × (1 - x/V)^n | x out of V taken and topped up with water n times |

> remember Words first: A **mixture** is two or more things put together (rice of two prices, milk and water, acid and water). Its **strength** or **concentration** is the share of the main thing, often a percent: a 30% acid solution is 30 parts acid in every 100. A **weighted average** is an average where each value counts as many times as there is of it. **Alligation** is a quick rule for the ratio in which to mix two things to get a given value. **Replace** means take some out and pour the same amount of something else back in.

## The value of a mix is a weighted average
Mix 2 kg of rice at ₹30 a kg with 3 kg at ₹40 a kg. The mix costs 2 × 30 + 3 × 40 = ₹180 for 5 kg, so ₹36 a kg. That is not ₹35, the middle of 30 and 40: there is more of the dearer rice, so the mix leans towards ₹40.

Each kilogram "votes" for its own price, which is why it is called a weighted average: total value ÷ total amount. The same rule works for anything that mixes: the strength of an acid, the marks of a class, the speed over a trip.

```sim q10-cross
a=30
b=40
m=36
```

### 20 kg of rice at ₹30 a kg is mixed with 30 kg of rice at ₹40 a kg. What does the mixture cost per kg?
level: easy
options: ₹35 | ₹36 | ₹37 | ₹38
answer: b
check: (20 * 30 + 30 * 40) / (20 + 30)
sim: q10-cross a=30 b=40 m=36
1. Total cost: 20 × 30 + 30 × 40 = 600 + 1200 = ₹1800.
2. Total rice: 20 + 30 = 50 kg.
3. Price of the mix = 1800 ÷ 50 = **₹36** a kg.
trap: ₹35 is the plain average of 30 and 40. It is right only when the amounts are equal.

### 3 litres of a 40% acid solution are mixed with 7 litres of a 20% acid solution. How strong is the mixture?
level: easy
options: 24% | 26% | 30% | 34%
answer: b
check: (3 * 40 + 7 * 20) / (3 + 7)
sim: q10-cross a=20 b=40 m=26
1. Acid in the first: 40% of 3 = 1.2 litres. In the second: 20% of 7 = 1.4 litres.
2. Acid in all: 2.6 litres in 10 litres.
3. Strength = 2.6 ÷ 10 = **26%**.
why: More of the weak solution, so the mix is nearer 20% than 40%.

### Rice at ₹25 a kg and rice at ₹30 a kg are mixed in the ratio 3 : 2. What does the mixture cost per kg?
level: easy
options: ₹27 | ₹27.50 | ₹28 | ₹28.50
answer: a
check: (3 * 25 + 2 * 30) / (3 + 2)
sim: q10-cross a=25 b=30 m=27
1. Take 3 kg and 2 kg. Cost: 3 × 25 + 2 × 30 = 75 + 60 = ₹135 for 5 kg.
2. Price = 135 ÷ 5 = **₹27** a kg.

## The alligation rule, and why it works
Now turn it round: you know the two prices and the price you want, and you want the ratio. Rice at ₹20 and ₹35 is to be mixed to make rice worth ₹26.

Look at what each kilogram does to the total. A kilogram of the ₹20 rice is ₹6 short of ₹26. A kilogram of the ₹35 rice is ₹9 over. For the mix to be worth exactly ₹26, the shortfalls must cancel the extras. Take 9 kg of the cheap rice (short by 9 × 6 = 54) and 6 kg of the dear rice (over by 6 × 9 = 54): they cancel. So the ratio is 9 : 6 = 3 : 2.

That is the whole rule: each side gets the **other** side's distance from the mix.

```text
   lower 20          higher 35
            \       /
              mix 26
            /       \
  35 - 26 = 9       26 - 20 = 6
   parts lower      parts higher
```

It is a seesaw: the heavier weight sits nearer the balance point. Move the sliders and watch the weights change to keep it level.

```sim q10-cross
a=20
b=35
m=26
```

> trap The sides cross: The number under "lower" is higher - mix, not mix - lower. If the answer puts more of the part that is farther from the mix, the sides are swapped.

### In what ratio must rice at ₹20 a kg be mixed with rice at ₹35 a kg to get a mixture worth ₹26 a kg?
level: easy
options: 3 : 2 | 2 : 3 | 1 : 2 | 3 : 1
answer: a
check: "3 : 2" if Fraction(35 - 26, 26 - 20) == Fraction(3, 2) else "no"
sim: q10-cross a=20 b=35 m=26
1. Lower : higher = (35 - 26) : (26 - 20) = 9 : 6.
2. Cut down: **3 : 2**.
trap: 2 : 3 swaps the sides. The mix (26) is nearer 20, so there must be more of the ₹20 rice.

### The average mark of a class is 50. The boys average 45 and the girls 60. What is the ratio of boys to girls?
level: easy
options: 1 : 2 | 2 : 1 | 3 : 1 | 1 : 3
answer: b
check: "2 : 1" if Fraction(60 - 50, 50 - 45) == 2 else "no"
sim: q10-cross a=45 b=60 m=50
1. Alligation works for any average, not just prices.
2. Boys : girls = (60 - 50) : (50 - 45) = 10 : 5 = **2 : 1**.

### How many kg of tea at ₹60 a kg must be mixed with 20 kg of tea at ₹90 a kg so that the mixture is worth ₹70 a kg?
level: medium
options: 10 kg | 20 kg | 30 kg | 40 kg
answer: d
check: 20 * (90 - 70) / (70 - 60)
sim: q10-cross a=60 b=90 m=70
1. Cheap : dear = (90 - 70) : (70 - 60) = 20 : 10 = 2 : 1.
2. So the cheap tea is twice the dear tea: 2 × 20 = **40 kg**.
3. Check: (40 × 60 + 20 × 90) ÷ 60 = (2400 + 1800) ÷ 60 = 70. Right.

### How many litres of a 30% acid solution must be added to 12 litres of a 60% solution to get a 50% solution?
level: medium
options: 4 litres | 6 litres | 8 litres | 24 litres
answer: b
check: 12 * (60 - 50) / (50 - 30)
sim: q10-cross a=30 b=60 m=50
1. Weak : strong = (60 - 50) : (50 - 30) = 10 : 20 = 1 : 2.
2. The weak solution is half the strong one: 12 ÷ 2 = **6 litres**.
trap: 24 litres swaps the sides, and the mix would then be 40%, nearer the weak end.

### A milkman buys milk at ₹40 a litre, adds water, and sells the mixture at ₹40 a litre, making a profit of 25%. In what ratio did he mix water and milk?
level: medium
options: 1 : 4 | 1 : 5 | 4 : 1 | 1 : 3
answer: a
check: "1 : 4" if Fraction(40 - 40 / Fraction(5, 4), 40 / Fraction(5, 4) - 0) == Fraction(1, 4) else "no"
sim: q10-cross a=0 b=40 m=32
1. Selling price ₹40 includes a 25% profit, so the mixture costs him 40 ÷ 1.25 = ₹32 a litre.
2. Water costs ₹0 and milk ₹40. Water : milk = (40 - 32) : (32 - 0) = 8 : 32.
3. Cut down: **1 : 4**.
why: Water is just a very cheap ingredient, at ₹0. Then it is an ordinary alligation.

### A trader mixes sugar at ₹40 a kg with sugar at ₹50 a kg and sells the mixture at ₹52.80 a kg, making a 20% profit. In what ratio did he mix them?
level: hard
options: 2 : 3 | 3 : 2 | 4 : 1 | 1 : 1
answer: b
check: "3 : 2" if Fraction(50 - Fraction(528, 12), Fraction(528, 12) - 40) == Fraction(3, 2) else "no"
sim: q10-cross a=40 b=50 m=44
1. Find the cost of the mixture first: 52.80 ÷ 1.2 = ₹44 a kg.
2. ₹40 sugar : ₹50 sugar = (50 - 44) : (44 - 40) = 6 : 4 = **3 : 2**.
trap: Using ₹52.80 as the mix price fails at once: it is not between 40 and 50. Profit must come off first.

## Milk and water: changing the ratio
When water is added, the milk does not change. So find the milk, and build the new mixture around it.

A 40-litre can holds milk and water in the ratio 3 : 1: that is 30 litres of milk and 10 of water. To make the ratio 3 : 2, the 30 litres of milk must go with 20 litres of water. There are 10 already, so add 10. Below, jar B is pure water (0% milk): see how adding it changes the mix.

```sim q10-jars
pa=75
qa=40
pb=0
qb=10
```

### A 40-litre mixture has milk and water in the ratio 3 : 1. How much water must be added to make the ratio 3 : 2?
level: easy
options: 5 litres | 10 litres | 15 litres | 20 litres
answer: b
check: 30 * 2 / 3 - 10
sim: q10-jars pa=75 qa=40 pb=0 qb=10
1. Milk = 3/4 of 40 = 30 litres. Water = 10 litres.
2. Milk stays at 30. For 3 : 2, water must be 30 × 2/3 = 20 litres.
3. Add 20 - 10 = **10 litres**.
trap: 20 litres is how much water there should be at the end, not how much to add.

### 30 litres of a mixture is 20% water. How much water must be added so that water is 25% of the new mixture?
level: medium
options: 1 litre | 1.5 litres | 2 litres | 2.5 litres
answer: c
check: 24 / 0.75 - 30
sim: q10-jars pa=80 qa=30 pb=0 qb=2
1. Milk = 80% of 30 = 24 litres, and it does not change.
2. In the new mixture milk is 75%, so 24 = 75% of the new total. New total = 24 ÷ 0.75 = 32 litres.
3. Water added = 32 - 30 = **2 litres**.
why: Hold on to the part that does not change. Here it is the milk.

### A 50-litre jar holds milk and water in the ratio 4 : 1. 10 litres of the mixture is taken out and replaced with water. What is the new ratio of milk to water?
level: medium
options: 3 : 2 | 4 : 1 | 16 : 9 | 8 : 5
answer: c
check: "16 : 9" if Fraction(40 - 10 * Fraction(4, 5), 10 - 10 * Fraction(1, 5) + 10) == Fraction(16, 9) else "no"
1. At the start: milk 40 litres, water 10 litres.
2. The 10 litres taken out is the same mixture, 4 : 1, so it holds 8 litres of milk and 2 of water.
3. Left: milk 32, water 8. Then 10 litres of water goes in: water 18.
4. Milk : water = 32 : 18 = **16 : 9**.
trap: Taking all 10 litres from the milk alone gives 30 : 20 = 3 : 2. A mixture comes out mixed.

## Mixing two mixtures
Pour two mixtures together and nothing is lost: the milk adds up and the water adds up. Work out the milk and the water in each, add, and compare. Equal amounts of a 3 : 1 mix (3/4 milk) and a 1 : 1 mix (1/2 milk) give a mix that is halfway between, 5/8 milk, so 5 : 3.

To find the ratio in which to mix two mixtures, use alligation on the share of milk in each.

```sim q10-jars
pa=75
qa=8
pb=50
qb=8
```

### Equal amounts of two mixtures are poured together. In the first, milk and water are 3 : 1; in the second, 1 : 1. What is the ratio of milk to water in the result?
level: easy
options: 2 : 1 | 4 : 2 | 5 : 3 | 7 : 5
answer: c
check: "5 : 3" if (Fraction(3, 4) + Fraction(1, 2)) / (Fraction(1, 4) + Fraction(1, 2)) == Fraction(5, 3) else "no"
sim: q10-jars pa=75 qa=8 pb=50 qb=8
1. Take 8 litres of each (8 divides by 4 and by 2).
2. First: 6 milk, 2 water. Second: 4 milk, 4 water.
3. Together: 10 milk, 6 water, so **5 : 3**.
trap: 4 : 2 adds the ratios (3 + 1 : 1 + 1). Ratios are not amounts and cannot be added.

### Mixture A has milk and water in the ratio 7 : 3, and mixture B in the ratio 2 : 3. In what ratio must A and B be mixed to get a mixture that is half milk?
level: hard
options: 1 : 2 | 2 : 1 | 1 : 3 | 3 : 2
answer: a
check: "1 : 2" if Fraction(50 - 40, 70 - 50) == Fraction(1, 2) else "no"
sim: q10-cross a=40 b=70 m=50
1. Share of milk: A is 7/10 = 70%, B is 2/5 = 40%. The target is 50%.
2. Alligation on the milk shares: B : A = (70 - 50) : (50 - 40) = 20 : 10 = 2 : 1.
3. So A : B = **1 : 2**.
why: Alligation needs the same kind of number on both sides. Change each ratio into a share of milk first.

## Taking out and replacing, again and again
A vessel holds 40 litres of milk. Take out 4 litres and fill it up with water. The 4 litres taken was 1/10 of the vessel, so 1/10 of the milk went: 36 litres of milk are left.

Do it again. Now the 4 litres taken out is a mixture, and it again takes 1/10 of whatever milk is in: 36 × 9/10 = 32.4. Each round multiplies the milk by the same (1 - 4/40). After n rounds:

milk left = start × (1 - x/V)^n, where V is the size of the vessel and x the amount taken out each time.

The milk never runs out; it only gets smaller each round. Press play to watch the rounds.

```sim q10-replace
V=40
x=4
n=3
```

### A vessel holds 40 litres of milk. 4 litres is taken out and replaced with water. This is done 3 times in all. How much milk is left?
level: medium
options: 28 litres | 28.8 litres | 29.16 litres | 30 litres
answer: c
check: 40 * (1 - 4 / 40) ** 3
sim: q10-replace V=40 x=4 n=3
1. Each round keeps 1 - 4/40 = 9/10 of the milk.
2. After 3 rounds: 40 × 9/10 × 9/10 × 9/10 = 40 × 0.729 = **29.16 litres**.
trap: 28 litres takes 4 litres of milk out each time. After the first round, the 4 litres taken out is not all milk.

### A can holds 20 litres of pure milk. 4 litres is taken out and replaced with water, and this is done once more. How much water is in the can now?
level: medium
options: 6.4 litres | 7.2 litres | 8 litres | 12.8 litres
answer: b
check: 20 - 20 * (1 - 4 / 20) ** 2
sim: q10-replace V=20 x=4 n=2
1. Milk left = 20 × (1 - 4/20)^2 = 20 × 0.8 × 0.8 = 12.8 litres.
2. The can is still full, so water = 20 - 12.8 = **7.2 litres**.
trap: 12.8 litres is the milk, and 8 litres pretends both rounds took out only milk.

### A cask holds 80 litres of wine. 8 litres is drawn out and replaced with water, and this is done once more. What is the ratio of wine to water now?
level: hard
options: 4 : 1 | 81 : 19 | 9 : 1 | 64 : 16
answer: b
check: "81 : 19" if Fraction(80 * Fraction(9, 10) ** 2) / (80 - 80 * Fraction(9, 10) ** 2) == Fraction(81, 19) else "no"
sim: q10-replace V=80 x=8 n=2
1. Each round keeps 1 - 8/80 = 9/10 of the wine.
2. Wine after 2 rounds: 80 × (9/10)^2 = 80 × 81/100 = 64.8 litres.
3. Water = 80 - 64.8 = 15.2 litres.
4. Wine : water = 64.8 : 15.2 = 648 : 152 = **81 : 19**.
shortcut: The share of wine is (9/10)^2 = 81/100, so the rest, 19/100, is water. The size of the cask does not matter.

### A vessel holds 50 litres of pure milk. The same amount is taken out and replaced with water twice, and 32 litres of milk is left. How much was taken out each time?
level: hard
options: 8 litres | 9 litres | 10 litres | 12 litres
answer: c
check: 50 * (1 - math.sqrt(32 / 50))
sim: q10-replace V=50 x=10 n=2
1. 50 × (1 - x/50)^2 = 32, so (1 - x/50)^2 = 32/50 = 16/25.
2. Take the square root: 1 - x/50 = 4/5.
3. x/50 = 1/5, so x = **10 litres**.
4. Check: 50 → 40 → 32. Right.
trap: 9 litres splits the 18 litres of lost milk equally between the rounds. The second round loses less, because the mixture is weaker by then.
