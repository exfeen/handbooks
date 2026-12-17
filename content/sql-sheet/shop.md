table departments: dept_id int pk, dept_name, location
1 | Engineering | Delhi
2 | Sales | Mumbai
3 | Support | Pune
4 | Legal | Delhi

table employees: emp_id int pk, name, dept_id int, manager_id int, salary decimal(10,2), hire_date date, email
1 | Ada | 1 | NULL | 9200 | 2019-03-11 | ada@shop.test
2 | Bruno | 2 | 1 | 7400 | 2020-07-01 | bruno@shop.test
3 | Chen | 1 | 1 | 8800 | 2020-01-15 | chen@shop.test
4 | Divya | 1 | 3 | 8800 | 2021-05-20 | divya@shop.test
5 | Emil | 2 | 2 | 5100 | 2022-02-14 | emil@shop.test
6 | Farah | 3 | 1 | 6000 | 2021-11-08 | farah@shop.test
7 | Gita | 3 | 6 | 4500 | 2023-06-19 | NULL
8 | Hugo | NULL | 1 | 5600 | 2023-09-04 | hugo@shop.test

table customers: cust_id int pk, name, city, country, signup_date date
1 | Maya | Delhi | India | 2023-01-10
2 | Noah | London | UK | 2023-02-03
3 | Olga | Mumbai | India | 2023-04-22
4 | Pavel | Leeds | UK | 2023-07-15
5 | Qi | Pune | India | 2023-12-01
6 | Rosa | Madrid | Spain | 2024-01-20

table products: product_id int pk, name, category, price decimal(10,2), stock int
1 | Notebook | Paper | 120 | 40
2 | Pen | Writing | 25 | 300
3 | Desk lamp | Home | 900 | 12
4 | Backpack | Bags | 1500 | 8
5 | Marker | Writing | 60 | 0
6 | Wall clock | Home | 700 | 5

table orders: order_id int pk, cust_id int, order_date date, status, amount decimal(10,2)
101 | 1 | 2024-01-05 | delivered | 290
102 | 2 | 2024-01-19 | delivered | 900
103 | 1 | 2024-02-02 | shipped | 1500
104 | 3 | 2024-02-14 | cancelled | 120
105 | 4 | 2024-02-28 | delivered | 1025
106 | 1 | 2024-03-03 | delivered | 60
107 | 2 | 2024-03-17 | pending | 700
108 | 5 | 2024-03-30 | shipped | 240

table order_items: item_id int pk, order_id int, product_id int, qty int, unit_price decimal(10,2)
1 | 101 | 1 | 2 | 120
2 | 101 | 2 | 2 | 25
3 | 102 | 3 | 1 | 900
4 | 103 | 4 | 1 | 1500
5 | 104 | 1 | 1 | 120
6 | 105 | 3 | 1 | 900
7 | 105 | 2 | 5 | 25
8 | 106 | 5 | 1 | 60
9 | 107 | 6 | 1 | 700
10 | 108 | 1 | 2 | 120
