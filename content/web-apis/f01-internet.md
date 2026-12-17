title: How the Internet Moves Data

The internet is millions of separate networks that agreed to pass each other's packets along. This chapter follows one packet: the address it is sent to, the routers it hops through, the port that picks the program at the end, and why distance costs more time than a slow line.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Packet | A small piece of data (usually up to 1,500 bytes) with a header saying where it goes |
| IP address | The number a device is reached at: IPv4 `93.184.215.14` (32 bits) or IPv6 `2606:2800:21f:cb07::1` (128 bits) |
| Private address | Only valid inside one network: `10.x.x.x`, `172.16.x.x` to `172.31.x.x`, `192.168.x.x` |
| Public address | Unique on the whole internet, reachable from anywhere |
| NAT | Network address translation: a router lets many private devices share one public address |
| CIDR, `/24` | How many leading bits of an address name the network; the rest name the host |
| Subnet mask | The same idea written as an address: `/24` = `255.255.255.0` |
| Router | A device that passes packets between networks, one hop at a time |
| Hop | One router-to-router step on a packet's way |
| TTL | Time to live: a counter in each packet, taken down by 1 at every router; at 0 the packet is dropped |
| Port | A number from 0 to 65535 that picks which program on a machine gets the data |
| Socket | One end of a conversation: an IP address plus a port, like `93.184.215.14:443` |
| MAC address | The hardware address of a network card, used only within one local network |
| Layers | Link (Wi-Fi, Ethernet), Internet (IP), Transport (TCP, UDP), Application (HTTP, DNS) |
| Latency | How long one bit takes to get there (round trip time, RTT, for there and back) |
| Bandwidth | How many bits per second the line can carry |

> remember Words first: a **network** is a group of devices that can send to each other directly, like everything on your home Wi-Fi. A **protocol** is an agreed set of rules for talking, like "say the address first, then the data". A **header** is the label a protocol sticks on the front of the data, the way an envelope carries the address of the letter inside. **Bit** means one 0 or 1; a **byte** is 8 bits.

## Packets: data cut into envelopes

When you load a page, the data does not flow down one private wire from the server to you. It is cut into **packets**, small pieces of usually up to about 1,500 bytes, and each packet travels on its own.

Every packet is like an envelope: a **header** on the front says where it comes from and where it goes, and the data rides inside. The network only reads the header.

Why cut data up at all?

- **Sharing:** millions of people use the same cables at once. Small packets from everyone take turns, so no one blocks the line with one giant file.
- **Surviving failures:** if a cable breaks, later packets simply go another way. The old telephone network reserved a whole circuit per call; the internet does not, which is why it is called **packet switched**.
- **Cheap retries:** if one packet is lost, only that piece needs to be sent again, not the whole file.

The price is that packets can arrive late, out of order, twice, or not at all. The internet itself promises nothing; it only makes a **best effort**. Putting the pieces back in order and asking for lost ones is the job of TCP, which [the next chapter](#f02) covers.

### Why does the internet send data as many small packets instead of one continuous stream?
level: easy
options: Small packets are encrypted and big ones are not | Packets always arrive in the order they were sent | Routers can only store one byte at a time | Many users can share the same lines, and a lost piece can be resent on its own
answer: d
1. A shared line is used fairly when everyone's data takes turns in small pieces, so one big download does not block everyone else.
2. If one packet is lost or a cable fails, only that packet is sent again, possibly by another route.
3. Packets are not encrypted by being small, and they can arrive out of order: putting them back in order is TCP's job.
trap: "Packets arrive in order" is false. IP makes no promise about order or delivery at all.

## IP addresses: IPv4 and IPv6

Every device on a network gets an **IP address** so packets can be sent to it. There are two versions in use.

**IPv4** addresses are 32 bits, written as four numbers from 0 to 255 separated by dots: `192.168.1.10`, `93.184.215.14`. 32 bits give about 4.3 billion addresses (2³² = 4,294,967,296), and the world ran out of new ones in the 2010s.

**IPv6** addresses are 128 bits, written as eight groups of four hex digits separated by colons. Two shortcuts make them readable:

- leading zeros in a group can be dropped: `0db8` becomes `db8`
- one run of all-zero groups can be written as `::`, once per address

So `2001:0db8:0000:0000:0000:0000:0000:0001` is written `2001:db8::1`. There are about 3.4 × 10³⁸ IPv6 addresses, enough for every device to have its own. Most phones and many home networks already use IPv6 alongside IPv4; this is called **dual stack**.

Some address ranges are special:

| Range | What it is for |
| --- | --- |
| `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` | **Private** IPv4: free for anyone to use inside a network, never routed on the internet |
| `127.0.0.1` (all of `127.0.0.0/8`), IPv6 `::1` | **Loopback**: this same machine, also called `localhost` |
| `169.254.x.x`, IPv6 `fe80::/10` | **Link-local**: a device gave itself an address because no one handed it one |
| `100.64.0.0/10` | Carrier-grade NAT: private addresses your mobile or broadband provider uses |
| `0.0.0.0` | "Any address on this machine" when a server listens; "no address yet" elsewhere |
| `192.0.2.x`, `198.51.100.x`, `203.0.113.x` | Reserved for examples in documentation, like this book |

A **public** address is unique on the whole internet and can be reached from anywhere. A **private** address only means something inside its own network: thousands of homes all have a `192.168.1.10`, and that is fine because none of them is visible from outside.

```bash seeing your own addresses
ip addr                      # Linux: every network card and its addresses (ifconfig on macOS)
ipconfig                     # Windows
curl https://api.ipify.org   # the public address the rest of the internet sees you as
```

> trap Your laptop does not know its public address: `ip addr` shows a private one like `192.168.1.23`. The public address belongs to your router, which is why you have to ask an outside service to see it.

### Which of these is a private IPv4 address?
level: easy
options: `8.8.8.8` | `172.32.0.5` | `172.16.4.20` | `100.25.3.1`
answer: c
1. The private IPv4 ranges are `10.0.0.0/8`, `192.168.0.0/16` and `172.16.0.0/12`.
2. `172.16.0.0/12` covers `172.16.0.0` to `172.31.255.255`, so `172.16.4.20` is private.
3. `172.32.0.5` is just past the end of that range, so it is public. `8.8.8.8` is Google's public DNS resolver, and `100.25.3.1` is outside `100.64.0.0/10`, so it is public too.
trap: Not every `172.` address is private: only 172.16 to 172.31.

### Which is a correct short form of `2001:0db8:0000:0000:0000:0000:0000:0001`?
level: easy
options: `2001:db8::1` | `2001:db8:1` | `2001::db8::1` | `2001.db8.0.1`
answer: a
1. Drop the leading zeros in each group: `2001:db8:0:0:0:0:0:1`.
2. Replace the one run of zero groups with `::`: `2001:db8::1`.
3. `::` may appear only once, or the reader could not tell how many zeros each one stands for, so `2001::db8::1` is invalid. `2001:db8:1` has lost groups without a `::`, and IPv6 uses colons, not dots.

## Networks, prefixes and CIDR

An IP address has two parts: the first bits name the **network**, the rest name the **host** (the device) on that network. The **prefix length**, written after a slash, says where the split is. This way of writing it is called **CIDR** (classless inter-domain routing).

`192.168.37.130/24` means: the first 24 bits (`192.168.37`) are the network, the last 8 bits (`.130`) are the device. Older tools write the same split as a **subnet mask**, ones over the network part: `/24` is `255.255.255.0`.

Slide the prefix and watch the network grow and shrink:

```sim f01-subnet
prefix=24
```

The counting rule: a prefix of `/p` leaves `32 - p` host bits, so the network holds 2 to the power (32 - p) addresses. The first (all host bits 0) names the network itself and the last (all host bits 1) is the **broadcast** address, so that number minus 2 devices fit.

| Prefix | Mask | Addresses | Usable hosts |
| --- | --- | --- | --- |
| `/8` | `255.0.0.0` | 16,777,216 | 16,777,214 |
| `/16` | `255.255.0.0` | 65,536 | 65,534 |
| `/24` | `255.255.255.0` | 256 | 254 |
| `/26` | `255.255.255.192` | 64 | 62 |
| `/30` | `255.255.255.252` | 4 | 2 |
| `/32` | `255.255.255.255` | 1 | one exact address |

Why does this matter? Your computer uses it to decide **who to send a packet to**:

- If the destination is on **its own network** (the same prefix), it sends the packet straight to that device.
- If not, it sends the packet to its **default gateway**, the router, and lets the router worry about it.

You meet CIDR every day as a backend developer: cloud networks (a VPC of `10.0.0.0/16` split into subnets of `/24`), firewall rules (`allow 203.0.113.0/24`), and database allowlists (`0.0.0.0/0` means "every address", which is rarely what you want for a database).

### How many devices can a `/26` network hold?
level: medium
options: 30 | 62 | 64 | 126
answer: b
check: 2 ** (32 - 26) - 2
sim: f01-subnet prefix=26
1. A `/26` leaves 32 - 26 = 6 bits for hosts.
2. 6 bits give 2⁶ = 64 addresses.
3. The first is the network address and the last is the broadcast address, so 64 - 2 = 62 devices fit.
trap: 64 counts the two addresses no device may use.

### Two servers use `192.168.1.10/25` and `192.168.1.200/25`. Can they reach each other without a router?
level: hard
options: Yes, every 192.168.1.x address is on one network | Yes, private addresses can always talk directly | No, private addresses always need a router | No: a `/25` splits 192.168.1.x in two, and they are in different halves
answer: d
sim: f01-subnet addr=192.168.37.130 prefix=25
1. A `/25` leaves 7 host bits, so each network holds 128 addresses.
2. `192.168.1.0/25` runs from .0 to .127, and `192.168.1.128/25` runs from .128 to .255.
3. .10 is in the first half and .200 in the second, so each sees the other as "not my network" and sends through its gateway.
why: Same first three numbers does not mean same network: only the prefix decides.

## NAT: many devices, one public address

There are not enough IPv4 addresses for every phone and laptop, so homes, offices and mobile networks share them. Your router has **one public address**; every device behind it has a **private** one. **NAT** (network address translation) is how that works:

1. Your laptop `192.168.1.10` sends a packet from its port 51000 to a server.
2. The router rewrites the source to its own public address and a free port of its own, say `203.0.113.7:40001`, and writes the pair in its **NAT table**.
3. The server replies to `203.0.113.7:40001`, the only address it ever saw.
4. The router looks up port 40001 in its table, rewrites the destination back to `192.168.1.10:51000` and passes it in.

Try more devices, then a packet that nobody inside asked for:

```sim f01-nat
devices=2
```

This has consequences you will meet as a developer:

- **Inbound is blocked by default.** A packet from outside that does not match a table entry has nowhere to go, so it is dropped. That is why your laptop cannot simply host a site for the internet, and why tools like ngrok or a cloud server exist. **Port forwarding** adds a fixed entry by hand.
- **Servers see the router's address,** not the device's. Behind carrier-grade NAT, hundreds of customers share one public address, so blocking or rate limiting "by IP" can hit many innocent users at once.
- NAT is **not a firewall,** even though it blocks unasked packets. It is a side effect of having no table entry, not a security rule.

IPv6 has enough addresses that every device can have a public one, so NAT is not needed there; a firewall on the router blocks unasked inbound traffic instead.

### Your laptop at home runs a web app on port 3000. A friend at another house types your public address with `:3000` and it times out. What is the most likely reason?
level: medium
options: The home router has no NAT entry for an unasked packet on port 3000, so it drops it | Browsers refuse every port except 80 and 443 | Your laptop's private address is already used by someone else | DNS has not yet learned your address
answer: a
sim: f01-nat inbound=unasked
1. Your friend's packet arrives at the router's public address, port 3000, without your laptop having sent anything first.
2. The NAT table only holds entries for connections started from inside, so there is no entry for port 3000 and the router drops the packet.
3. A port forwarding rule (public 3000 to `192.168.1.x:3000`), or a tunnel service, would let it in. Browsers allow any port, and DNS is not involved when you type an address.

### Four phones behind one router all load the same site. When a reply arrives at the router's one public address, how does the router know which phone it is for?
level: easy
options: By the phone's MAC address written in the reply | It sends the reply to all four and lets them decide | By the destination port, which it looks up in its NAT table | By the TTL left in the packet
answer: c
sim: f01-nat devices=4
1. When each phone sent its first packet, the router gave it a different public port and wrote the pair in its table.
2. The site replies to that public port, so the port alone tells the router which private address and port to rewrite it to.
3. The server never sees the phones' MAC or private addresses, so it cannot put them in the reply.

## Routers, hops and the TTL

No router knows the whole internet. Each one keeps a **routing table**: a list of prefixes and, for each, which neighbour to pass the packet to next. A packet crosses the world one **hop** at a time, every router making its own small decision:

| Destination prefix | Send it to |
| --- | --- |
| `192.168.1.0/24` | straight out of the home network port |
| `10.20.0.0/16` | the VPN link |
| `0.0.0.0/0` | the ISP's router (the **default route**: "everything else") |

When several entries match, the router uses the **longest prefix**, the most specific one. Between the big networks (ISPs, clouds, universities), routers swap their routes with a protocol called **BGP**, which is how a route to a new network spreads around the world.

What stops a packet from going round in circles forever if two routers point at each other by mistake? Every IPv4 packet carries a **TTL** (time to live; IPv6 calls it the hop limit). Each router takes 1 off. A router that brings it to 0 throws the packet away and sends back an ICMP "time exceeded" message. Play it, then lower the TTL below the number of routers:

```sim f01-hops
hops=5
ttl=8
```

Operating systems start at 64 (Linux, macOS) or 128 (Windows), which is far more than the 10 to 30 hops a real path needs.

**traceroute** turns this into a tool: it sends packets with TTL 1, then 2, then 3, and so on. Each router that drops one replies from its own address, so you learn the path hop by hop, with the round-trip time to each.

```bash traceroute
traceroute example.com        # tracert on Windows; mtr shows a live, repeating version
#  1  192.168.1.1     1.2 ms    your home router
#  2  100.64.0.1      8.5 ms    your provider (carrier-grade NAT range)
#  3  * * *                     a router that does not answer traceroute probes
#  4  72.14.215.85   18.9 ms
#  ...
# 11  93.184.215.14  92.4 ms    the server
```

> tip Reading traceroute: a row of `* * *` in the middle while later hops answer is normal; that router just does not reply to these probes. A sudden jump in time that stays high for every later hop shows where the long stretch is, often an ocean cable.

### A packet leaves with TTL 64 and crosses 12 routers. What is its TTL when it reaches the server?
level: easy
options: 64 | 53 | 52 | 76
answer: c
check: 64 - 12
1. Every router takes 1 off the TTL before passing the packet on.
2. 12 routers take off 12: 64 - 12 = 52.
3. The server itself does not decrement it; only routers do.
why: The TTL a server sees is a rough clue to how many hops away the sender is, and whether it started at 64 or 128.

### A packet starts with TTL 3 and must cross 5 routers. What happens?
level: medium
options: It arrives with TTL 0 | Router 3 drops it and sends back an ICMP "time exceeded" | Router 2 drops it | It arrives, because TTL only counts seconds
answer: b
sim: f01-hops ttl=3 hops=5
1. Router 1 takes it to 2, router 2 takes it to 1.
2. Router 3 takes it to 0, so it must drop the packet and tell the sender.
3. A packet can never arrive with TTL 0. Despite the name, today the TTL counts hops, not seconds.

### Your traceroute to a site shows `* * *` at hop 5, but hops 6 to 11 answer and the site loads normally. What does hop 5 tell you?
level: medium
options: The site is down | The packets are looping between hops 4 and 5 | Your TTL was set too high | That router forwards traffic fine but does not reply to traceroute's expired packets
answer: d
1. Hops 6 to 11 answered, so packets clearly went through hop 5.
2. A router may simply not send "time exceeded" messages, or limit how many it sends. Each `*` means "no reply in time", not "lost".
3. A loop would show the same addresses repeating, and the site loading proves it is up.

## Ports and sockets

An IP address gets a packet to the right **machine**. But one machine runs many programs: a web server, a database, SSH. A **port**, a number from 0 to 65535 in the TCP or UDP header, picks the program.

| Port | Usually |
| --- | --- |
| 22 | SSH |
| 53 | DNS |
| 80 | HTTP |
| 443 | HTTPS (and HTTP/3 over UDP) |
| 5432, 3306, 27017, 6379 | PostgreSQL, MySQL, MongoDB, Redis |
| 3000, 5173, 8080 | Common for development servers, by habit only |
| 49152 to 65535 | **Ephemeral** ports: picked at random for the client end of a connection (Linux uses 32768 to 60999) |

Ports below 1024 are **well known**, and on Linux only an administrator may listen on them, which is one reason Node apps listen on 3000 behind a proxy on 443.

A **socket** is one end of a conversation: an address plus a port, like `93.184.215.14:443`. A TCP connection is named by **four** things: the client's address and port, and the server's address and port. That is why one server port can serve thousands of clients at once: every client connection differs in at least the client's address or port.

```js server.js
// listen on port 3000 on every address of this machine
const http = require("node:http");
http.createServer((req, res) => {
  // the other end of this connection: the client's address and its ephemeral port
  res.end(`hello ${req.socket.remoteAddress}:${req.socket.remotePort}\n`);
}).listen(3000, "0.0.0.0");
```

```bash who is using a port
ss -tlnp                 # Linux: every TCP port something is listening on
lsof -i :3000            # macOS and Linux: which process holds port 3000
```

> trap Address already in use: the error `EADDRINUSE` means another process is already listening on that port, often an old copy of your own server. Find it with `lsof -i :3000` and stop it.

> tip `localhost` versus `0.0.0.0`: a server listening on `127.0.0.1` can only be reached from the same machine. Listening on `0.0.0.0` accepts connections on every network card. Inside a Docker container a server must listen on `0.0.0.0`, or nothing outside the container can reach it.

### One server runs a website on port 443 and SSH on port 22, on one IP address. How does an arriving packet reach the right program?
level: easy
options: By its destination port | By its destination IP address | By the MAC address of the server's network card | By how many hops it has crossed
answer: a
1. Both programs share the same IP address, so the address only gets the packet to the machine.
2. The operating system reads the destination port in the TCP header and hands the data to whichever program listens on it.
3. MAC addresses only matter on the local network, and the hop count says nothing about the program.

### Two tabs on your laptop both open a connection to `example.com:443`. How does your laptop keep their data apart?
level: medium
options: It cannot; browsers allow one connection per site | The server adds a tab number to every packet | Each connection gets its own ephemeral source port, so the four numbers naming the connections differ | Each tab uses a different IP address
answer: c
1. Both connections share three of the four numbers: your address, the server's address and port 443.
2. The operating system gives each connection a different random source port, such as 51234 and 51240.
3. Replies come back to those ports, so the laptop can tell which connection, and so which tab, each packet belongs to.

## The layers

Sending a packet involves several jobs, and each is done by a different **layer**. Each layer only talks to the layer above and below, and adds its own **header** in front of the data. This is called **encapsulation**: like a letter in an envelope inside a parcel.

| Layer (TCP/IP model) | Example protocols | What its header adds | Answers the question |
| --- | --- | --- | --- |
| Application | HTTP, DNS, SMTP, SSH | Method, path, headers | What do the programs want? |
| Transport | TCP, UDP, QUIC | Source and destination **ports**, sequence numbers | Which program, and did it all arrive? |
| Internet | IP (v4, v6) | Source and destination **IP addresses**, TTL | Which machine, across the world? |
| Link | Ethernet, Wi-Fi | Source and destination **MAC addresses** | Which device on this cable or Wi-Fi? |

Put the layers in order, from the one your code talks to down to the radio waves:

```sim arrange
items=Application: HTTP|Transport: TCP|Internet: IP|Link: Wi-Fi
lines=yes
```

You will also hear about the **OSI model**, which has 7 layers. It is mostly used for naming: people say "layer 7" for application, "layer 4" for transport and "layer 3" for IP.

| OSI | TCP/IP | You hear it in |
| --- | --- | --- |
| 7 Application, 6 Presentation, 5 Session | Application | "a layer 7 load balancer reads HTTP paths" |
| 4 Transport | Transport | "a layer 4 load balancer only sees IPs and ports" |
| 3 Network | Internet | "routing is layer 3" |
| 2 Data link, 1 Physical | Link | "switches work at layer 2" |

**MAC versus IP.** Every network card has a **MAC address** like `3c:22:fb:1a:9e:07`, used to deliver a frame to one device on the **local** network. An IP address is used **end to end**. At each hop, the router keeps the IP addresses (only NAT changes them) but wraps the packet in a new link header with new MAC addresses for the next step. To learn which MAC address goes with a local IP address, a device asks the whole local network with **ARP** ("who has 192.168.1.1?").

### As a packet crosses three routers (with no NAT), which addresses in it are replaced at every hop?
level: medium
options: The source and destination IP addresses | The source and destination ports | The source and destination MAC addresses | The `Host` header
answer: c
1. The IP addresses name the two ends of the whole journey, so they stay the same from laptop to server (only NAT rewrites them).
2. MAC addresses only name devices on one local link. Each router unwraps the frame and wraps the packet in a new one addressed to the next device's MAC.
3. Ports and HTTP headers belong to the two end programs and are not touched by routers.

### A load balancer chooses a server by looking at the URL path (`/api` or `/images`). At which layer does it work?
level: medium
options: Layer 2, because it switches traffic | Layer 3, because it routes by IP | Layer 4, because it uses TCP | Layer 7, because it reads HTTP
answer: d
1. The URL path is part of the HTTP request, which is application data.
2. To read it the load balancer must finish the TCP connection (and TLS) and parse HTTP: that is layer 7.
3. A layer 4 balancer only sees addresses and ports, so it could not tell `/api` from `/images`.

## Latency versus bandwidth

Two different numbers decide how fast the network feels:

- **Latency** is how long a bit takes to arrive. The **round trip time** (RTT) is there and back: send a question, get the first byte of the answer. It is set mostly by **distance**: light in fibre covers about 200,000 km per second, which is about 1 ms for every 200 km one way. Mumbai to New York is about 12,500 km, so a round trip can never be under about 125 ms, and is usually more.
- **Bandwidth** is how many bits per second the line carries: 100 Mbit/s, 1 Gbit/s. It decides how long a **big** download takes.

Think of a motorway: bandwidth is how many lanes it has, latency is how long the drive is. Adding lanes does not make the drive shorter.

| Task | Bound by |
| --- | --- |
| Downloading a 2 GB video | Bandwidth |
| Loading an API response of 2 KB | Latency: the data is tiny, the waiting is in the round trips |
| A page that makes 10 requests one after another | Latency × 10 |
| Video calls, games | Latency (and its jitter, how much it varies) |

Most web pages are **latency bound**: they are many small requests, each costing at least one round trip, and setting up a connection costs extra round trips (see [TCP](#f02) and [TLS](#f06)). That is why the big speed-ups on the web come from fewer round trips (connection reuse, HTTP/2 and HTTP/3) and from moving servers closer to users (CDNs), not from faster lines.

```bash measuring it
ping -c 4 example.com      # the round trip time to a host, four times
curl -o /dev/null -s -w "connect %{time_connect}s  first byte %{time_starttransfer}s  total %{time_total}s\n" https://example.com
```

> remember Units: network speeds are in **bits** per second (Mbit/s), file sizes in **bytes** (MB). One byte is 8 bits, so a 100 Mbit/s line moves at most 12.5 MB per second.

### A page makes 5 small API calls one after another, each needing one round trip. The RTT is 100 ms and the line is 100 Mbit/s. About how long do the calls take?
level: medium
options: 5 ms | 100 ms | 500 ms | 5 s
answer: c
check: 5 * 100
1. Each call is tiny, so sending its bytes takes almost no time at 100 Mbit/s.
2. Each call still waits a full round trip of 100 ms for its answer.
3. One after another: 5 × 100 ms = 500 ms. Running them in parallel would bring it near 100 ms.

### About how long does a 25 MB file take to download over a 100 Mbit/s line, ignoring latency?
level: easy
options: 0.25 s | 2 s | 4 s | 25 s
answer: b
check: 25 * 8 / 100
1. Turn bytes into bits: 25 MB × 8 = 200 Mbit.
2. Divide by the speed: 200 Mbit ÷ 100 Mbit/s = 2 s.
trap: Forgetting the × 8 gives 0.25 s, eight times too fast.

### Users in India say your app, hosted in the US, feels slow. You double the server's bandwidth and nothing changes. What would actually help?
level: hard
options: A faster disk on the server | Fewer round trips per page, and servers or a CDN closer to the users | A bigger TTL on every packet | Sending larger packets
answer: b
1. Each round trip between India and the US takes over 200 ms, set by distance and the speed of light, not by bandwidth.
2. An app that makes many small requests spends most of its time waiting on those round trips, so more bandwidth changes nothing.
3. What helps: fewer round trips (batch requests, reuse connections, HTTP/2 or HTTP/3) and shorter ones (a CDN or a server region near India).
why: Small requests are latency bound. Bandwidth only helps big downloads.

## Interview questions

### What is the difference between IPv4 and IPv6, and why do we still use both? *
level: easy
| | IPv4 | IPv6 |
| --- | --- | --- |
| Size | 32 bits, about 4.3 billion addresses | 128 bits, about 3.4 × 10³⁸ |
| Written as | `93.184.215.14` | `2606:2800:21f:cb07::1` |
| Sharing | Needs NAT, because there are not enough | Every device can have a public address |
| Header | Has a checksum and allows routers to fragment | Simpler fixed header; routers never fragment |
| Setup | DHCP hands out addresses | Devices can configure themselves (SLAAC), or DHCPv6 |

The free pool of IPv4 addresses ran out in the 2010s, which is why NAT spread everywhere. IPv6 fixes the shortage, but the two are not compatible on the wire, so the internet runs **dual stack**: devices and servers have both, and clients try IPv6 first and fall back quickly to IPv4 if it is slow ("happy eyeballs"). Moving fully takes decades because every router, server, firewall and line of code that stores an address must support it.

Follow-up worth mentioning: a backend storing client IPs must handle IPv6 (a column wide enough for 39 characters, or a proper `inet` type), and rate limits on IPv6 usually work per `/64`, because one user can hold a whole `/64`.

### What is NAT, why is it used, and what problems does it cause? *
level: medium
**NAT** (network address translation) lets many devices with **private** addresses share one **public** address. The router rewrites each outgoing packet's source to its public address and a free port, remembers the pair in its NAT table, and rewrites replies back.

Why: there are not enough IPv4 addresses for every device. A home, an office or a whole mobile network can hide behind a handful of public addresses.

Problems it causes:

- **No inbound connections by default:** a packet nobody inside asked for has no table entry and is dropped. Hosting a server needs port forwarding; peer to peer apps (video calls) need tricks like STUN and TURN to get through.
- **Many users share one address:** behind carrier-grade NAT, blocking or rate limiting by IP hits innocent users, and logs need the source port as well to trace one user.
- **It breaks the end-to-end idea:** a server cannot tell devices apart, and protocols that put addresses inside their data need special help.
- **Timeouts:** the router forgets idle entries, so long-lived idle connections (websockets) need keep-alive messages.

NAT is not a firewall, though it blocks unasked traffic as a side effect. IPv6 has enough addresses to make NAT unnecessary.

### Explain the layers of the network stack. What does each one add? *
level: medium
The working model is the **TCP/IP** one, with four layers. Each layer wraps the data from the layer above in its own header (encapsulation), and the receiver unwraps them in reverse:

| Layer | Protocols | Header holds | Job |
| --- | --- | --- | --- |
| Application | HTTP, DNS, TLS-protected HTTP, SMTP | Method, path, headers | What the programs say to each other |
| Transport | TCP, UDP, QUIC | Ports, sequence numbers, ACKs | Which program; reliability and order (TCP) |
| Internet | IPv4, IPv6 | IP addresses, TTL | Getting across many networks, hop by hop |
| Link | Ethernet, Wi-Fi | MAC addresses | One hop on one local network |

The **OSI** model splits this into 7 (physical, data link, network, transport, session, presentation, application) and is mostly used for vocabulary: "a layer 4 load balancer" balances TCP connections by address and port, "a layer 7 load balancer" reads HTTP and can route by path or header.

The point of layering: each layer can change without the others. HTTP does not care whether it runs over Wi-Fi or fibre, and IP does not care whether it carries a web page or a video call.

### What is the difference between a MAC address and an IP address?
level: easy
- A **MAC address** (`3c:22:fb:1a:9e:07`) is burned into, or set on, a network card. It is used on the **local network** only, to deliver a frame across one link (one Wi-Fi or Ethernet segment). Switches forward by MAC.
- An **IP address** is given to a device by the network it joins (by DHCP, usually). It is used **end to end**, across many networks. Routers forward by IP.

As a packet travels, its IP addresses stay the same (unless NAT rewrites them) while its MAC addresses are replaced at every hop, because each router wraps the packet in a new frame for the next link.

The link between them is **ARP** (for IPv4): to send to `192.168.1.1` on the local network, a device broadcasts "who has 192.168.1.1?", and the owner replies with its MAC. A server never sees your laptop's MAC address, only the last router's.

### What is a port, what is a socket, and how can one server port handle thousands of clients? *
level: medium
- A **port** is a 16-bit number (0 to 65535) in the TCP or UDP header that picks which program on a machine gets the data: 443 for HTTPS, 5432 for PostgreSQL.
- A **socket** is one end of a conversation: an IP address and a port. In code, it is the object you read from and write to.
- A **TCP connection** is identified by four values: client IP, client port, server IP, server port (five with the protocol).

The server **listens** on one port, say 443. Each client connects from its own address and a random **ephemeral** port. Every connection therefore has a different four-value name, and the operating system gives each one its own socket, so a single listening port can carry tens of thousands of connections at once. The real limits are memory, file descriptors (`ulimit -n`) and CPU, not the port number.

Follow-up: on the client side, ephemeral ports can run out. A service that opens a new connection for every request to one database or API can use up the roughly 28,000 ephemeral ports, especially with closed connections waiting in `TIME_WAIT`. The fix is connection pooling and keep-alive.

### What does `/24` mean in `10.0.1.0/24`, and how do you plan the subnets of a cloud network?
level: medium
`/24` is the **prefix length** in CIDR notation: the first 24 bits name the network, the last 8 name hosts. So `10.0.1.0/24` covers `10.0.1.0` to `10.0.1.255`: 256 addresses, 254 usable (the first is the network address and the last the broadcast; clouds like AWS reserve 5 per subnet).

The rule: `/p` gives 2 to the power (32 - p) addresses. Smaller prefix, bigger network: `/16` is 65,536 addresses, `/28` is 16.

Planning a cloud network (a VPC):

- Pick a private range that does not overlap your office network or other VPCs you may connect later, for example `10.20.0.0/16`.
- Split it into subnets per zone and role: public subnets (load balancers) like `10.20.0.0/24`, private subnets (app servers) like `10.20.10.0/24`, and database subnets.
- Leave room to grow: running out of addresses in a subnet is painful to fix.
- Write firewall rules by CIDR: allow the database port only from the app subnet's range, never from `0.0.0.0/0`.

### What is the difference between latency and bandwidth? Which matters more for a typical web app? *
level: medium
- **Latency** is the delay for data to get there, usually measured as the **round trip time** (RTT). It is set mostly by distance (light in fibre: about 1 ms per 200 km one way) plus time spent in routers and queues.
- **Bandwidth** is how much data per second the line can carry.

A transfer takes roughly: round trips × RTT + size ÷ bandwidth.

For a typical web app, **latency matters more**. API responses and page resources are small, so the size term is tiny, but every request costs at least one round trip, and a new HTTPS connection costs one to three more for TCP and TLS. Ten sequential requests across an ocean at 200 ms are 2 seconds no matter how fast the line is.

How to fight latency:

- fewer round trips: reuse connections (keep-alive, pooling), HTTP/2 or HTTP/3, TLS 1.3, batch or parallelise requests;
- shorter round trips: CDNs and servers in regions near users, caching at the edge;
- send less up front so the useful bytes arrive in the first round trips.

Bandwidth matters for big downloads, video, backups and replication.

### How does traceroute work?
level: hard
traceroute uses the **TTL** field. Every router takes 1 off a packet's TTL and, when it reaches 0, drops the packet and sends back an ICMP **time exceeded** message from its own address.

So traceroute sends probes with TTL 1, then 2, then 3 and so on (usually three probes each):

1. TTL 1 dies at the first router, which replies: now you know hop 1 and its round trip time.
2. TTL 2 dies at the second router, and so on.
3. When a probe finally reaches the destination, it answers differently (an ICMP "port unreachable" for the UDP probes used on Linux and macOS, or an echo reply for Windows `tracert`, which uses ICMP echo), and traceroute stops.

Reading the output:

- `* * *` means no reply in time: that router does not answer probes or limits them. If later hops answer, traffic is flowing.
- A jump in time that stays for all later hops marks a long link (an ocean cable) or a congested one; a jump at one hop only usually means that router answers slowly, not that traffic is slow.
- Paths can differ per probe and per direction, so the return path may not be the one you see.

`mtr` combines traceroute and ping into a live view with loss per hop, which is the usual tool when a user reports a slow or flaky route.

### How does a packet from your laptop reach a server on another continent?
level: hard
1. **Name to address:** the browser resolves the name with [DNS](#f03).
2. **Same network or not:** the laptop compares the destination with its own address and prefix. It is not local, so the packet goes to the **default gateway**, the home router. The laptop learns the router's MAC with ARP and sends a Wi-Fi frame to it.
3. **NAT:** the home router rewrites the private source address and port to its public address and a port of its own, and records the pair.
4. **Hop by hop:** each router looks up the destination in its routing table (longest prefix match), takes 1 off the TTL and passes the packet to the next router in a new link-layer frame. Inside your ISP this follows the ISP's own routes; between ISPs and clouds the routes come from **BGP**, by which networks announce which prefixes they can reach.
5. **Arrival:** the server's network delivers it to the server, whose operating system reads the destination port and hands the data to the program listening there.
6. **The way back** is routed separately and may take a different path; the home router's NAT table turns the reply's destination back into your laptop's private address.

None of this guarantees delivery or order: TCP on top adds that.
