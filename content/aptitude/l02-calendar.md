title: Calendar

The days of the week repeat every 7 days, so whole weeks never change the day. Every calendar question comes down to counting the days left over after the whole weeks, the odd days, and moving that many places along the week.

## Cheat sheet
| Fact | Value | Use it when |
| --- | --- | --- |
| Odd days in n days | the remainder of n ÷ 7 | any "after n days" or "before n days" question |
| Ordinary year | 365 days = 52 weeks + 1: 1 odd day | moving a date on by one year |
| Leap year | 366 days = 52 weeks + 2: 2 odd days | moving across a 29 February |
| Leap year test | divisible by 4; a century year only if divisible by 400 | 1900 is not a leap year, 2000 is |
| 100 years | 5 odd days | counting whole centuries |
| 200, 300, 400 years | 3, 1 and 0 odd days | 400 years always makes a whole number of weeks |
| Odd days by month | 31 days: 3, 30 days: 2, February: 0 or 1 | moving a date within a year |
| Odd days to a day | 0 Sunday, 1 Monday, 2 Tuesday, 3 Wednesday, 4 Thursday, 5 Friday, 6 Saturday | the last step of "what day was this date?" |
| Last day of a century | only Monday, Wednesday, Friday or Sunday | a century can never end on a Tuesday, Thursday or Saturday |
| Same calendar again | the odd days in between add up to a multiple of 7, and both years are leap or both ordinary | "the calendar of 2022 can be used again in" |

> remember Words first: An **odd day** is a day left over after taking out whole weeks: 10 days is 1 week and 3 odd days. A **leap year** has 366 days, with a 29 February; every other year is an **ordinary year** of 365 days. A **century year** is one that ends in 00, like 1900 or 2000. The **same calendar** means every date falls on the same day of the week in both years.

## Odd days: what is left after whole weeks
After 7 days it is the same day of the week again. After 14 days, the same again. So any whole number of weeks takes you back to where you started, and only the days left over move you on.

To find the day after n days, divide n by 7 and keep only the remainder: those are the odd days. Move forward that many days from today. For a day before today, move back instead.

For example, 61 days = 8 weeks (56 days) + 5 days. The 8 weeks change nothing, so from a Monday you move on 5 days: Tuesday, Wednesday, Thursday, Friday, **Saturday**. Press play to watch the marker go round the week: every full lap lands back on the same day.

```sim l02-week
start=Mon
n=61
```

> tip Count from the next day: "After 1 day" from Monday is Tuesday. Do not count today as one of the days you move.

### Today is Monday. What day of the week will it be after 61 days?
level: easy
options: Thursday | Friday | Saturday | Sunday
answer: c
check: calendar.day_name[(0 + 61) % 7]
sim: l02-week start=Mon n=61 way=after
1. Take out whole weeks: 61 = 7 × 8 + 5, so there are 5 odd days.
2. The 8 weeks bring you back to Monday.
3. Move on 5 days from Monday: **Saturday**.

### The 3rd of a month is a Monday. What day of the week is the 26th of the same month?
level: easy
options: Tuesday | Wednesday | Thursday | Monday
answer: b
check: calendar.day_name[(0 + 26 - 3) % 7]
sim: l02-week start=Mon n=23 way=after
1. From the 3rd to the 26th is 26 - 3 = 23 days.
2. 23 = 7 × 3 + 2, so 2 odd days.
3. Monday moved on 2 days: **Wednesday**.
trap: Counting 24 days (both the 3rd and the 26th) gives Thursday. The gap between two dates is their difference.

### Today is Thursday. What day of the week was it 100 days ago?
level: medium
options: Monday | Tuesday | Saturday | Sunday
answer: b
check: calendar.day_name[(3 - 100) % 7]
sim: l02-week start=Thu n=100 way=before
1. 100 = 7 × 14 + 2, so there are 2 odd days.
2. Going back in time, move 2 days backwards from Thursday: Wednesday, then **Tuesday**.
trap: Saturday is what you get if you move forward instead of back.

## Leap years
The earth takes about 365 and a quarter days to go round the sun. Four quarters make a whole day, so every fourth year gets an extra day, 29 February. That is why a year divisible by 4 is a leap year.

A quarter is a little too much, though: the true figure is 365.2425 days. To correct it, a century year (one ending in 00) is a leap year only if it divides by 400. So 1600 and 2000 are leap years, but 1700, 1800, 1900 and 2100 are not.

> trap The century rule: 1900 divides by 4, but it is not a leap year, because 1900 ÷ 400 is not whole. Check a 00 year against 400, never against 4.

### Which of these years is a leap year?
level: easy
options: 1900 | 2000 | 2100 | 2200
answer: b
check: str([y for y in (1900, 2000, 2100, 2200) if calendar.isleap(y)][0])
1. All four are century years, so test each one against 400, not 4.
2. 2000 ÷ 400 = 5, a whole number. The others leave a remainder.
3. Only **2000** is a leap year.

### How many leap years are there from 1801 to 2000, both years included?
level: hard
options: 48 | 49 | 50 | 51
answer: b
check: len([y for y in range(1801, 2001) if calendar.isleap(y)])
1. Years divisible by 4 from 1804 to 2000: (2000 - 1804) ÷ 4 + 1 = 50.
2. Two of them are century years: 1900 and 2000.
3. 1900 is not a leap year (it does not divide by 400). 2000 is.
4. 50 - 1 = **49**.
trap: 50 forgets the century rule; 48 wrongly drops 2000 as well.

## Odd days in a year and in a century
An ordinary year has 365 days. 365 = 7 × 52 + 1, so it has **1 odd day**: the same date moves on by one day of the week each year. A leap year has 366 days, so **2 odd days**.

A century, 100 years, has 24 leap years and 76 ordinary ones (the 25th year divisible by 4 is the century year itself, which is not a leap year unless it divides by 400). That is 76 × 1 + 24 × 2 = 124 odd days, and 124 = 7 × 17 + 5: **5 odd days**.

From that, the rest follow:

- 200 years: 5 + 5 = 10, which is 3 odd days.
- 300 years: 15, which is 1 odd day.
- 400 years: 20 + 1 for the extra leap year (the 400th year divides by 400) = 21, which is 0 odd days.

So every 400 years the calendar comes back exactly to the same days. That is why a date in 2026 and the same date in 1626 fall on the same day of the week.

### How many odd days are there in 100 years?
level: easy
options: 1 | 3 | 5 | 6
answer: c
check: (76 * 1 + 24 * 2) % 7
1. 100 years have 24 leap years and 76 ordinary years.
2. Odd days: 76 × 1 + 24 × 2 = 76 + 48 = 124.
3. 124 = 7 × 17 + 5: **5** odd days.

### 15 August 2023 was a Tuesday. What day of the week was 15 August 2024?
level: medium
options: Tuesday | Wednesday | Thursday | Friday
answer: c
check: calendar.day_name[datetime.date(2024, 8, 15).weekday()]
1. From 15 August 2023 to 15 August 2024 is one year.
2. That year includes 29 February 2024, so it has 366 days: 2 odd days.
3. Tuesday moved on 2 days: **Thursday**.
trap: Wednesday adds only 1 day. What matters is whether the 29 February in between is inside the gap, not which year the dates are in.

### The year 2028 starts on a Saturday. On which day of the week does it end?
level: medium
options: Friday | Saturday | Sunday | Monday
answer: c
check: calendar.day_name[datetime.date(2028, 12, 31).weekday()]
1. 2028 divides by 4, so it is a leap year of 366 days.
2. 31 December is 365 days after 1 January. 365 = 7 × 52 + 1: 1 odd day.
3. Saturday moved on 1 day: **Sunday**.
why: An ordinary year ends on the same day it starts; a leap year ends one day later.

### On which of these days can the last day of a century never fall?
level: hard
options: Monday | Wednesday | Thursday | Sunday
answer: c
check: [d for d in ("Monday", "Wednesday", "Thursday", "Sunday") if d not in [calendar.day_name[datetime.date(y, 12, 31).weekday()] for y in range(100, 2001, 100)]][0]
1. The last day of the first 100 years ends 5 odd days in: Friday (counting 0 as Sunday).
2. 200 years: 3 odd days, Wednesday. 300 years: 1, Monday. 400 years: 0, Sunday.
3. After that the pattern repeats every 400 years, so a century can only end on Friday, Wednesday, Monday or Sunday.
4. Of the options, the one never possible is **Thursday**.

## Odd days in each month
A month of 31 days is 4 weeks and 3 days: 3 odd days. A month of 30 days has 2 odd days. February has 0 odd days, or 1 in a leap year.

| Month | Jan | Feb | Mar | Apr | May | Jun | Jul | Aug | Sep | Oct | Nov | Dec |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Days | 31 | 28 or 29 | 31 | 30 | 31 | 30 | 31 | 31 | 30 | 31 | 30 | 31 |
| Odd days | 3 | 0 or 1 | 3 | 2 | 3 | 2 | 3 | 3 | 2 | 3 | 2 | 3 |

To move from the 1st of one month to the 1st of the next, add the odd days of the month you pass through. Two months start on the same day when the odd days between them add up to a multiple of 7.

### 1 January 2025 was a Wednesday. What day of the week was 1 March 2025?
level: easy
options: Friday | Saturday | Sunday | Wednesday
answer: b
check: calendar.day_name[datetime.date(2025, 3, 1).weekday()]
sim: l02-week start=Wed n=59 way=after
1. From 1 January to 1 March you pass all of January (31 days) and February (28 days, as 2025 is not a leap year).
2. 31 + 28 = 59 days. 59 = 7 × 8 + 3, so 3 odd days.
3. Wednesday moved on 3 days: **Saturday**.

### In a year that is not a leap year, which month always starts on the same day of the week as January?
level: medium
options: April | July | October | December
answer: c
check: calendar.month_name[[m for m in (4, 7, 10, 12) if datetime.date(2023, m, 1).weekday() == datetime.date(2023, 1, 1).weekday()][0]]
1. Add up the odd days from 1 January: January 3, February 0, March 3. That is 6 by 1 April, so April does not match.
2. Keep going: April 2, May 3, June 2 gives 13 by 1 July, which leaves 6 after taking out 7. No match.
3. July 3, August 3, September 2 gives 21 by 1 October. 21 is exactly 3 weeks.
4. So **October** starts on the same day as January.

### In March 2025, 1 March was a Saturday. On which dates did the Mondays fall?
level: easy
options: 2, 9, 16, 23, 30 | 3, 10, 17, 24, 31 | 4, 11, 18, 25 | 1, 8, 15, 22, 29
answer: b
check: ", ".join([str(d) for d in range(1, 32) if datetime.date(2025, 3, d).weekday() == 0])
1. If the 1st is Saturday, the 2nd is Sunday and the 3rd is Monday.
2. Every 7 days later is a Monday again: 3, 10, 17, 24 and 31.
3. March has 31 days, so the 31st is in the month: **3, 10, 17, 24, 31**.

## The day of the week for any date
Count the odd days from the very start of the calendar, 1 January of year 1, up to the date you want. Day 0 is a Sunday, so the total tells you how many days past Sunday the date falls: 0 Sunday, 1 Monday, up to 6 Saturday.

The trick is to count in big blocks, using the facts above:

1. Write the date as "whole years gone by + whole months gone by + days". For 15 August 1947: 1946 whole years, then January to July of 1947, then 15 days.
2. Whole years: 1600 years give 0 odd days (four blocks of 400), and 300 more give 1.
3. The last 46 years: 11 of them are leap years (1904 to 1944), 35 are ordinary. 11 × 2 + 35 = 57, which is 1 odd day.
4. January to July 1947: 3 + 0 + 3 + 2 + 3 + 2 + 3 = 16, which is 2 odd days.
5. The 15 days: 1 odd day.
6. Total: 0 + 1 + 1 + 2 + 1 = 5, and 5 means Friday.

Move the sliders to any date and watch each block add its odd days.

```sim l02-date
d=15
m=8
y=1947
```

> tip Throw away sevens as you go: Keep every number below 7 at each step. It is the same answer and far less to add up.

### What day of the week was 1 January 2001?
level: easy
options: Sunday | Monday | Tuesday | Saturday
answer: b
check: calendar.day_name[datetime.date(2001, 1, 1).weekday()]
sim: l02-date d=1 m=1 y=2001
1. Before 1 January 2001 there are exactly 2000 whole years.
2. 2000 years is five blocks of 400: 0 odd days.
3. Then 1 more day, 1 January itself: 1 odd day.
4. 1 means **Monday**.

### What day of the week was 1 January 1901?
level: medium
options: Monday | Tuesday | Wednesday | Sunday
answer: b
check: calendar.day_name[datetime.date(1901, 1, 1).weekday()]
sim: l02-date d=1 m=1 y=1901
1. Before it there are 1900 whole years: 1600 + 300.
2. 1600 years give 0 odd days and 300 years give 1.
3. Add 1 day for 1 January: 0 + 1 + 1 = 2.
4. 2 means **Tuesday**.

### What day of the week was 15 August 1947?
level: medium
options: Thursday | Friday | Saturday | Sunday
answer: b
check: calendar.day_name[datetime.date(1947, 8, 15).weekday()]
sim: l02-date d=15 m=8 y=1947
1. 1946 whole years: 1600 years give 0, 300 years give 1.
2. The last 46 years have 11 leap years and 35 ordinary ones: 22 + 35 = 57, which is 1 odd day.
3. January to July 1947: 3 + 0 + 3 + 2 + 3 + 2 + 3 = 16, which is 2 odd days.
4. 15 days of August: 1 odd day.
5. Total 0 + 1 + 1 + 2 + 1 = 5: **Friday**.

### What day of the week was 2 October 1869?
level: hard
options: Thursday | Friday | Saturday | Sunday
answer: c
check: calendar.day_name[datetime.date(1869, 10, 2).weekday()]
sim: l02-date d=2 m=10 y=1869
1. 1868 whole years: 1600 years give 0 odd days, 200 years give 3.
2. The last 68 years have 17 leap years (1804 to 1868) and 51 ordinary ones: 34 + 51 = 85, which is 1 odd day (85 = 84 + 1).
3. January to September 1869 (not a leap year): 3 + 0 + 3 + 2 + 3 + 2 + 3 + 3 + 2 = 21, which is 0 odd days.
4. 2 days of October: 2 odd days.
5. Total 0 + 3 + 1 + 0 + 2 = 6: **Saturday**.
trap: Counting 1800 as a leap year adds an odd day and gives Sunday.

## Years with the same calendar
Two years have the same calendar when they start on the same day of the week and both are leap years or both are not. 1 January moves on 1 day after an ordinary year and 2 days after a leap year, so step year by year, adding odd days, until the total is a multiple of 7 and the leap type matches.

For years in the same century (with no non-leap 00 year in between), this always gives the same jumps:

- A leap year repeats after 28 years.
- The year just after a leap year repeats after 6 years.
- The two years after that repeat after 11 years.

Move the slider to any year: green years have its calendar. Tap any year to start from there.

```sim l02-years
y=2022
```

### The calendar of 2022 can be used again in which year?
level: medium
options: 2027 | 2028 | 2033 | 2034
answer: c
check: [y for y in range(2023, 2100) if calendar.isleap(y) == calendar.isleap(2022) and datetime.date(y, 1, 1).weekday() == datetime.date(2022, 1, 1).weekday()][0]
sim: l02-years y=2022
1. Add the odd days year by year, starting with 2022: 2022 gives 1, 2023 gives 1, 2024 (leap) gives 2, 2025 gives 1, 2026 gives 1, 2027 gives 1, 2028 (leap) gives 2, 2029 gives 1, 2030 gives 1, 2031 gives 1, 2032 (leap) gives 2.
2. Running total: 1, 2, 4, 5, 6, 7, 9, 10, 11, 12, 14. It is a multiple of 7 after 2027 (7) and after 2032 (14).
3. After 2027 means 2028 starts on the same day, but 2028 is a leap year and 2022 is not, so skip it.
4. After 2032 means 2033 starts on the same day, and 2033 is not a leap year: **2033**.
trap: 2028 starts on the same day as 2022, but its 29 February shifts everything from March on.

### Which year has the same calendar as 2021?
level: easy
options: 2026 | 2027 | 2029 | 2032
answer: b
check: [y for y in range(2022, 2100) if calendar.isleap(y) == calendar.isleap(2021) and datetime.date(y, 1, 1).weekday() == datetime.date(2021, 1, 1).weekday()][0]
sim: l02-years y=2021
1. Odd days: 2021 gives 1, 2022 gives 1, 2023 gives 1, 2024 (leap) gives 2, 2025 gives 1, 2026 gives 1.
2. Total 7, a whole week, so 2027 starts on the same day as 2021.
3. Neither is a leap year: **2027**.

### The calendar of the leap year 2024 can be used again in which year?
level: medium
options: 2030 | 2035 | 2046 | 2052
answer: d
check: [y for y in range(2025, 2100) if calendar.isleap(y) == calendar.isleap(2024) and datetime.date(y, 1, 1).weekday() == datetime.date(2024, 1, 1).weekday()][0]
sim: l02-years y=2024
1. A leap year can only reuse its calendar in another leap year.
2. Four years (three ordinary, one leap) give 1 + 1 + 1 + 2 = 5 odd days.
3. You need a multiple of 7, so you need 7 such blocks: 7 × 5 = 35, which is 5 whole weeks. 7 blocks is 28 years.
4. 2024 + 28 = **2052**.

### The calendar of the leap year 2096 can be used again in which year?
level: hard
options: 2108 | 2118 | 2124 | 2136
answer: a
check: [y for y in range(2097, 2200) if calendar.isleap(y) == calendar.isleap(2096) and datetime.date(y, 1, 1).weekday() == datetime.date(2096, 1, 1).weekday()][0]
sim: l02-years y=2096
1. The 28-year rule needs a leap year every 4 years, but 2100 is not a leap year, so work it out.
2. Odd days from 2096: 2096 gives 2, 2097 to 2099 give 1 each, 2100 gives 1 (not leap), 2101 to 2103 give 1 each, 2104 gives 2, 2105 to 2107 give 1 each.
3. Total: 2 + 3 + 1 + 3 + 2 + 3 = 14, exactly 2 weeks, so 2108 starts on the same day as 2096.
4. 2108 divides by 4 and is not a century year, so it is a leap year too: **2108**.
trap: 2124 is 2096 + 28, the rule used without checking for 2100.
