title: Profit and Loss

Profit and loss is percentage with three prices: what the seller paid, what the price tag says, and what the buyer really pays. Profit and loss are always measured against what the seller paid, and a discount is always taken off the price tag.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| Profit | SP - CP | SP is more than CP |
| Loss | CP - SP | SP is less than CP |
| Profit % or loss % | profit (or loss) ÷ CP × 100 | always out of the cost price |
| SP from CP | SP = CP × (100 + profit %)/100 | a profit is given |
| SP from CP | SP = CP × (100 - loss %)/100 | a loss is given |
| CP from SP | CP = SP × 100/(100 + profit %) | working backwards |
| Discount | MP - SP, as a % of MP | the price tag is cut |
| Two discounts a% and b% | one discount of a + b - ab/100 | successive discounts |
| Mark up m%, discount d% | profit % = m - d - md/100 | marked price questions |
| False weight | gain % = (true - false)/false × 100 | 1 kg weight that is really less |
| CP of x items = SP of y items | profit % = (x - y)/y × 100 | comparing counts of items |
| Same SP, x% gain and x% loss | always a loss of x²/100 % | two items at one price |

> remember Words first: **Cost price (CP)** is what the seller paid for the item. **Selling price (SP)** is what the buyer pays. **Marked price (MP)**, also called list price, is the price written on the tag. A **discount** is a cut from the marked price. **Marking up** means setting the marked price above the cost price. A **dishonest dealer** cheats by using a weight that is lighter than it says.

## Cost price, selling price, profit and loss
A seller buys something at the cost price and sells it at the selling price. If the selling price is more, the difference is profit. If it is less, the difference is loss.

The percentage is always out of the cost price, because the question a seller asks is "how much did I make on the money I put in?". A fan bought for Rs 1,200 and sold for Rs 1,500 gives Rs 300 profit, and 300/1,200 = 1/4 = 25%.

A profit of 25% means SP = CP + 25% of CP = CP × 1.25. A loss of 15% means SP = CP × 0.85. Going backwards, divide: CP = SP ÷ 1.25. Each blue tick in the drawing is 10% of the cost price, so you can count the profit in tens of per cent.

```sim q15-cpsp
cp=1200
sp=1500
```

### A shopkeeper buys a fan for Rs 1,200 and sells it for Rs 1,500. What is his profit per cent?
level: easy
options: 20% | 25% | 30% | 300%
answer: b
check: (1500 - 1200) / 1200 * 100
sim: q15-cpsp cp=1200 sp=1500
1. Profit = SP - CP = 1,500 - 1,200 = Rs 300.
2. Profit % = 300 ÷ 1,200 × 100 = **25%**.
trap: 300 ÷ 1,500 = 20% divides by the selling price. Profit is always out of the cost price.

### A toy is sold for Rs 450 at a loss of Rs 50. What is the loss per cent?
level: easy
options: 9% | 10% | 11 1/9% | 12.5%
answer: b
check: 50 / (450 + 50) * 100
sim: q15-cpsp cp=500 sp=450
1. Sold at a loss, so CP = SP + loss = 450 + 50 = Rs 500.
2. Loss % = 50 ÷ 500 × 100 = **10%**.
trap: 50 ÷ 450 = 11 1/9% divides by the selling price.

### A watch bought for Rs 800 is sold at a loss of 15%. What is its selling price?
level: easy
options: Rs 650 | Rs 680 | Rs 700 | Rs 720
answer: b
check: 800 * (100 - 15) / 100
sim: q15-cpsp cp=800 sp=680
1. A 15% loss leaves 100 - 15 = 85% of the cost price.
2. SP = 85% of 800 = 0.85 × 800 = **Rs 680**.

### By selling a bag for Rs 690, a man gains 15%. What did the bag cost him?
level: easy
options: Rs 586.50 | Rs 600 | Rs 620 | Rs 675
answer: b
check: 690 * 100 / (100 + 15)
sim: q15-cpsp cp=600 sp=690
1. A 15% gain means SP = 115% of CP, so 1.15 × CP = 690.
2. CP = 690 ÷ 1.15 = **Rs 600**.
3. Check: 15% of 600 is 90, and 600 + 90 = 690.
trap: Rs 586.50 takes 15% off 690. The 15% was added to the cost price, not to 690, so you must divide.

### A man sells a chair at a loss of 10%. Had he sold it for Rs 90 more, he would have gained 5%. What is the cost price?
level: medium
options: Rs 450 | Rs 500 | Rs 600 | Rs 900
answer: c
check: 90 / ((10 + 5) / 100)
sim: q15-cpsp cp=600 sp=540
1. From a 10% loss to a 5% gain is a move of 10 + 5 = 15% of the cost price.
2. That move is Rs 90, so 15% of CP = 90.
3. CP = 90 ÷ 0.15 = **Rs 600**. Check: 10% loss gives 540, 5% gain gives 630, and 630 - 540 = 90.

### A seller makes a profit of 20% on the selling price. What is his profit as a per cent of the cost price?
level: medium
options: 16 2/3% | 20% | 24% | 25%
answer: d
check: 20 / (100 - 20) * 100
sim: q15-cpsp cp=80 sp=100
1. Let SP = 100. Profit is 20% of SP = 20, so CP = 100 - 20 = 80.
2. Profit as a % of CP = 20 ÷ 80 × 100 = **25%**.
why: The same profit looks bigger when it is compared with the smaller number, the cost price.

### The cost price of 20 pens equals the selling price of 16 pens. What is the profit per cent?
level: medium
options: 16% | 20% | 25% | 80%
answer: c
check: (20 - 16) / 16 * 100
1. Say each pen costs Re 1. Then 20 pens cost Rs 20, and 16 pens sell for Rs 20.
2. Those 16 pens cost Rs 16 and sell for Rs 20: a profit of Rs 4.
3. Profit % = 4 ÷ 16 × 100 = **25%**.
trap: 4 ÷ 20 = 20% divides by the wrong count. The profit is on the 16 pens that were sold.

## Marked price and discount
Shops write a marked price on the tag, and a discount is a cut from that tag. So the discount per cent is always out of the marked price, not the cost price.

- SP = MP × (100 - discount %)/100.
- Two discounts one after another work like two changes in a row: 20% and then 10% is not 30%. The second is taken on the price already cut: a + b - ab/100 = 20 + 10 - 2 = 28%.
- A shop that marks up by m% and then gives d% off ends with a profit of m - d - md/100 per cent. Marking up 40% and giving 20% off is not 20% profit: 1.4 × 0.8 = 1.12, which is 12%.

Press play to watch the discount come off the marked price, and see where the selling price ends against the cost price.

```sim q15-mark
cp=1000
m=40
d=20
```

### The marked price of a jacket is Rs 2,500 and the shop gives a 12% discount. What does the buyer pay?
level: easy
options: Rs 2,188 | Rs 2,200 | Rs 2,250 | Rs 2,300
answer: b
check: 2500 * (100 - 12) / 100
sim: q15-mark cp=2000 m=25 d=12
1. A 12% discount leaves 88% of the marked price.
2. 88% of 2,500 = 0.88 × 2,500 = **Rs 2,200**.

### A lamp marked Rs 800 is sold for Rs 680. What is the discount per cent?
level: easy
options: 12% | 15% | 17.6% | 20%
answer: b
check: (800 - 680) / 800 * 100
sim: q15-mark cp=640 m=25 d=15
1. Discount = 800 - 680 = Rs 120.
2. Discount % is out of the marked price: 120 ÷ 800 × 100 = **15%**.
trap: 120 ÷ 680 = 17.6% divides by the selling price.

### Two discounts of 20% and 10%, one after the other, are the same as a single discount of how much?
level: medium
options: 25% | 28% | 30% | 32%
answer: b
check: 20 + 10 - 20 * 10 / 100
sim: q15-mark cp=1000 m=0 d=20 d2=10
1. Take a marked price of Rs 100. After 20% off it is 80.
2. 10% off 80 is 8 more, leaving 72.
3. From 100 to 72 is a single discount of **28%**. The same as 20 + 10 - (20 × 10)/100.
trap: 30% adds the two, but the 10% is taken on 80, not on 100.

### A trader marks his goods 40% above the cost price and then gives a 20% discount. What is his profit per cent?
level: easy
options: 10% | 12% | 15% | 20%
answer: b
check: (1.4 * 0.8 - 1) * 100
sim: q15-mark cp=1000 m=40 d=20
1. Let CP = 100. Marked price = 140.
2. 20% off 140 is 28, so SP = 112.
3. Profit = 112 - 100 = 12 on a cost of 100: **12%**.
trap: 40 - 20 = 20% takes the discount on the cost price. It is taken on the bigger marked price.

### A shopkeeper gives a 10% discount and still makes an 8% profit. If the cost price is Rs 500, what is the marked price?
level: medium
options: Rs 580 | Rs 590 | Rs 600 | Rs 620
answer: c
check: 500 * 1.08 / 0.9
sim: q15-mark cp=500 m=20 d=10
1. An 8% profit means SP = 500 × 1.08 = Rs 540.
2. After a 10% discount, SP is 90% of the marked price: 0.9 × MP = 540.
3. MP = 540 ÷ 0.9 = **Rs 600**.

### How far above the cost price must a shop mark its goods so that after a 25% discount it still makes a 20% profit?
level: hard
options: 45% | 50% | 60% | 65%
answer: c
check: (1.2 / 0.75 - 1) * 100
sim: q15-mark cp=100 m=60 d=25
1. Let CP = 100. A 20% profit needs SP = 120.
2. SP is 75% of the marked price, so MP = 120 ÷ 0.75 = 160.
3. 160 is 60 above 100: mark up by **60%**.
trap: 25 + 20 = 45% forgets that the discount is taken on the marked price, which is bigger than the cost price.

## Dishonest dealers and false weights
A dealer who says he sells at cost price but uses a 900 g weight in place of 1 kg makes money without changing the price. He hands over 900 g and charges for 1,000 g.

Say 1 g costs him Rs 1. He pays Rs 900 for what he hands over and gets Rs 1,000 for it. His gain is 100 on a cost of 900, which is 100/900 = 11 1/9%. Notice the bottom is 900, what he really gave, because that is his cost.

If he also charges more (or less) than the cost price, multiply first: charging 20% above cost for the 1,000 g he claims gives Rs 1,200 for goods that cost him Rs 800 when he really gives 800 g.

```sim q15-scale
w=900
m=0
```

### A shopkeeper sells rice at cost price but uses a 900 g weight for 1 kg. What is his gain per cent?
level: medium
options: 9 1/11% | 10% | 11 1/9% | 12%
answer: c
check: (1000 - 900) / 900 * 100
sim: q15-scale w=900 m=0
1. Say 1 g costs Re 1. He gives 900 g, which costs him Rs 900.
2. He charges for 1,000 g: Rs 1,000.
3. Gain = 100 on a cost of 900: 100/900 × 100 = **11 1/9%**.
trap: 10% divides the 100 g by 1,000. His cost is the 900 g he gives, not the 1,000 g he charges for.

### A dealer says he sells at a 10% loss, but he uses an 800 g weight for 1 kg. What does he really make?
level: medium
options: 8% loss | 10% gain | 12.5% gain | 20% gain
answer: c
check: (1000 * 0.9 - 800) / 800 * 100
sim: q15-scale w=800 m=-10
1. Say 1 g costs Re 1. He gives 800 g, which costs him Rs 800.
2. He charges for 1,000 g at 10% below cost: 0.9 × 1,000 = Rs 900.
3. Gain = 900 - 800 = 100 on a cost of 800: 100/800 × 100 = **12.5% gain**.

### A trader sells at 20% above cost price and also uses an 800 g weight for 1 kg. What is his total gain per cent?
level: hard
options: 36% | 40% | 44% | 50%
answer: d
check: (1000 * 1.2 - 800) / 800 * 100
sim: q15-scale w=800 m=20
1. Say 1 g costs Re 1. He gives 800 g, which costs him Rs 800.
2. He charges for 1,000 g at 20% above cost: Rs 1,200.
3. Gain = 1,200 - 800 = 400 on 800: **50%**.
trap: 20 + 20 = 40% adds the two tricks. They multiply: 1.2 × 1000/800 = 1.5.

## Buying in one bundle, selling in another
"Buys 6 for Rs 10 and sells 4 for Rs 8" compares two prices for different numbers of items. Make the numbers the same: take a count both divide into, the lowest common multiple (LCM), the smallest number both go into exactly.

The LCM of 6 and 4 is 12. Buying 12 costs 2 × 10 = Rs 20. Selling 12 brings 3 × 8 = Rs 24. That is Rs 4 profit on Rs 20: 20%. You can also find the price of one item each way, but the fractions are messier.

### A fruit seller buys bananas at 6 for Rs 10 and sells them at 4 for Rs 8. What is his profit per cent?
level: easy
options: 20% | 25% | 30% | 33 1/3%
answer: a
check: (8 / 4 - 10 / 6) / (10 / 6) * 100
1. Take 12 bananas, since both 6 and 4 go into 12.
2. Buying 12 costs 2 × 10 = Rs 20. Selling 12 brings 3 × 8 = Rs 24.
3. Profit = 4 on 20: **20%**.

### A man buys pencils at 5 for Rs 4. How many must he sell for Rs 10 to gain 25%?
level: medium
options: 8 | 9 | 10 | 12
answer: c
check: 10 / (4 / 5 * 1.25)
1. One pencil costs 4 ÷ 5 = Rs 0.80.
2. A 25% gain means he sells each for 0.80 × 1.25 = Rs 1.
3. For Rs 10 he sells 10 ÷ 1 = **10** pencils.

### By selling 33 metres of cloth, a shop gains the selling price of 11 metres. What is the gain per cent?
level: hard
options: 25% | 33 1/3% | 50% | 66 2/3%
answer: c
check: (33 - 22) / 22 * 100
1. Gain = SP of 33 m - CP of 33 m, and this equals SP of 11 m.
2. So CP of 33 m = SP of 33 m - SP of 11 m = SP of 22 m.
3. The money from 22 m pays back the cost of 33 m, so cost and price are in the ratio 22 : 33. Take CP = 22 and SP = 33 for the same cloth.
4. Gain = 11 on 22: **50%**.
trap: 11/33 = 33 1/3% treats the gain as a share of the selling price.

## Two items at the same price: x% gain and x% loss
A man sells two items for the same price. On one he gains x%, on the other he loses x%. It sounds like it should balance out, but it never does: he always loses.

Why? The item sold at a loss must have cost more than the selling price, and the one sold at a gain cost less. So the loss is x% of a bigger cost and the gain is x% of a smaller cost. The loss wins. Work it through and the loss is always x²/100 per cent of the total cost, the same as "up x% then down x%" in percentages.

```sim q15-pair
sp=9900
x=10
```

### Two phones are sold for Rs 9,900 each. One is sold at a 10% gain and the other at a 10% loss. What is the result overall?
level: medium
options: No gain, no loss | 1% gain | 1% loss | 2% loss
answer: c
check: "1% loss" if round((9900 / 1.1 + 9900 / 0.9 - 2 * 9900) / (9900 / 1.1 + 9900 / 0.9) * 100, 6) == 1 else "no"
sim: q15-pair sp=9900 x=10
1. Same selling price, same x% gain and loss: always a loss of x²/100 %.
2. x = 10, so the loss is 100/100 = **1% loss**.
3. Check: costs are 9,900 ÷ 1.1 = 9,000 and 9,900 ÷ 0.9 = 11,000. Total 20,000 against 19,800 back: 200 lost, which is 1%.
trap: "No gain, no loss" assumes the two 10%s are of the same amount. They are of different cost prices.

### Two bicycles are sold for Rs 4,800 each, one at a 20% gain and the other at a 20% loss. How much money is lost in all?
level: hard
options: No loss | Rs 200 | Rs 400 | Rs 480
answer: c
check: 4800 / 0.8 + 4800 / 1.2 - 2 * 4800
sim: q15-pair sp=4800 x=20
1. Gain of 20%: CP = 4,800 ÷ 1.2 = Rs 4,000.
2. Loss of 20%: CP = 4,800 ÷ 0.8 = Rs 6,000.
3. Total cost 10,000, total money back 9,600. Loss = **Rs 400**.
4. Check with the rule: x²/100 = 4% of 10,000 = 400.
