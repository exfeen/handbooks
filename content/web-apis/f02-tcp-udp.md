title: TCP, UDP and QUIC

IP gets packets across the world but promises nothing: they can be lost, doubled or out of order. The transport layer sits on top: TCP turns the mess into a reliable, ordered stream of bytes, UDP passes packets on as they are, and QUIC rebuilds TCP's promises on top of UDP to make the web faster.

## Cheat sheet

| Term | What it means |
| --- | --- |
| TCP | Transmission Control Protocol: a reliable, ordered byte stream over a connection |
| UDP | User Datagram Protocol: single packets, no connection, no promises |
| QUIC | A newer transport on top of UDP, with TLS 1.3 built in; HTTP/3 runs on it |
| Segment | One TCP packet; a UDP one is called a datagram |
| Three-way handshake | SYN, SYN-ACK, ACK: how a TCP connection starts; costs 1 round trip |
| Sequence number | The number of the first byte in a segment; the receiver uses it to put bytes in order |
| ACK | Acknowledgement: "I have every byte before this number" |
| Retransmission | Sending a lost segment again, after a timeout or after 3 duplicate ACKs |
| Flow control | The receiver says how much more it can take (the receive window), so it is not flooded |
| Congestion control | The sender guesses how much the network can take and slows down when packets are lost |
| Slow start | A new connection starts with about 10 segments (about 14 KB) and doubles every round trip |
| FIN, RST | A polite close ("I am done sending"), and an abrupt reset ("this connection is dead") |
| TIME_WAIT | The state the side that closes first waits in (60 s on Linux) before the connection is fully forgotten |
| Head-of-line blocking | Data that has arrived waits because something earlier is missing |
| RTT | Round trip time: from sending something to getting the reply |

> remember Words first: a **connection** is a conversation that both sides have agreed to start and keep track of; UDP has none. A **stream** is data read as one long run of bytes, with no packet edges visible to the program. A **buffer** is memory where bytes wait until the program reads them. A **handshake** is a few messages exchanged before real data, to agree on how to talk.

## Why a transport layer

IP, from [the last chapter](#f01), gets a packet to the right machine, with **best effort** and nothing more. It does not promise that a packet arrives, that it arrives once, or that packets arrive in the order they were sent. And it only finds the machine, not the program.

The transport layer fixes the second problem for everyone, with **ports**, and offers two answers to the first:

| | TCP | UDP |
| --- | --- | --- |
| Connection | Yes: a handshake first | No: just send |
| Delivery | Every byte, or an error | Maybe |
| Order | Always in order | As they come |
| Duplicates | Removed | Possible |
| Slows down when the network is full | Yes | No (the app must) |
| Header size | 20 bytes or more | 8 bytes |
| What the app sees | A stream of bytes | Separate messages |
| Used by | HTTP/1.1, HTTP/2, databases, SSH, email | DNS, video and voice calls, games, QUIC (so HTTP/3) |

TCP's promises are not free: they cost a handshake before any data, waiting while lost data is resent, and slowing down to share the network. UDP skips all that, and leaves anything it needs to the application.

### A live voice call app has to pick a transport. Which fits best, and why?
level: easy
options: TCP, because every sound must arrive | UDP, because it encrypts the audio | TCP, because UDP cannot carry audio | UDP, because a late piece of sound is useless, so resending it only adds delay
answer: d
1. In a call, a piece of sound that arrives half a second late cannot be played anyway: the moment has passed.
2. TCP would hold every later piece until the lost one was resent, so the whole call would stutter.
3. With UDP the app plays what arrives and hides small gaps. UDP does not encrypt anything; calls add encryption themselves (SRTP, or QUIC).

## The three-way handshake

Before TCP sends any data, the two sides open a **connection**. Each side must learn that the other is there and can both send and receive, and each picks a random **starting sequence number** for the bytes it will send. Step through it, along with a small request and its answer:

```sim flow
title=opening a TCP connection and sending a request
parties=Client|Server
steps=Client>Server: SYN, seq=1000 :: SYN means synchronise. The client says it wants to talk and that its bytes will be counted from 1000. The number is random, so an attacker cannot guess it.|Server>>Client: SYN-ACK, seq=5000, ack=1001 :: The server agrees, picks its own random start (5000) and acknowledges the client's SYN by asking for byte 1001 next.|Client>Server: ACK, ack=5001 :: The client acknowledges the server's SYN. Both sides now know the other can send and receive. One round trip has passed.|Client>Server: bytes 1001 to 1200 :: The request (say GET / HTTP/1.1) can go right after the ACK, or with it.|Server>>Client: ACK 1201 :: I have everything before 1201.|Server>>Client: bytes 5001 to 6400 :: The response, which may take many segments.|Client>Server: ACK 6401 :: I have the whole response.
```

Why three messages and not two? Each side has to send its own starting number **and** hear it acknowledged. The client's SYN is acknowledged by the server's SYN-ACK; the server's SYN is acknowledged by the client's last ACK. The middle message does two jobs at once, so three is the minimum.

The cost: one full **round trip** before the request can leave. With HTTPS, the TLS handshake adds one more round trip on top (see [TLS](#f06)). This is why reusing an open connection matters so much.

What if nothing is listening? The server's operating system answers the SYN with **RST** (reset), and your program gets **connection refused** at once. If a firewall silently drops the SYN instead, the client keeps resending it and gives up much later with **connection timed out**.

```bash watching a handshake
curl -v http://example.com/ 2>&1 | head -5    # "Connected to example.com (93.184.215.14) port 80"
nc -zv example.com 443                         # just try the handshake: succeeded or refused
sudo tcpdump -n "tcp[tcpflags] & (tcp-syn|tcp-fin|tcp-rst) != 0"   # see SYN, FIN and RST go by
```

> tip SYN floods: an attack that sends masses of SYNs and never finishes the handshake, to fill the server's table of half-open connections. Servers defend with **SYN cookies**, which encode the connection's details in the SYN-ACK's sequence number so nothing needs storing until the final ACK arrives.

### `curl http://10.0.0.5:8080` fails instantly with "Connection refused". Another server gives "Connection timed out" after 75 seconds. What does each tell you?
level: medium
options: Refused: the machine answered the SYN with RST, so nothing listens on that port; timed out: the SYN got no answer at all, often a firewall dropping it | Both mean the server is down | Refused: a firewall blocked it; timed out: the server is busy | Refused: wrong password; timed out: DNS failed
answer: a
1. "Refused" needs an answer: the machine is reachable, and its operating system replied RST because no program listens on 8080. Check that the app is running and on the right port and address.
2. "Timed out" means the SYN was never answered. The client resent it a few times, then gave up. Usually a firewall or security group drops the packet, or the address is wrong and nobody is there.
3. Passwords and DNS failures give different errors.
why: Refused points at the app; timed out points at the network path.

### How many round trips does a new TCP connection cost before the client can send its request?
level: easy
options: None | One | Two | Three
answer: b
1. SYN goes out, SYN-ACK comes back: that is one round trip.
2. The client sends its final ACK and the request straight after it, without waiting for anything more.
3. So the request leaves after one round trip, and its answer arrives a round trip after that. TLS, if used, adds its own round trips in between.
trap: Three messages is not three round trips: the third message travels with the data.

## Sequence numbers and ACKs

TCP numbers every **byte**, not every packet. Each segment carries the **sequence number** of its first byte, so the receiver always knows where a piece belongs, even if it arrives out of order or twice.

The receiver answers with **ACKs**, and TCP's ACKs are **cumulative**: `ACK 2001` means "I have every byte before 2001; send 2001 next". It does not say anything about bytes after a gap. Modern TCP also uses **selective ACKs** (SACK), which add "and I also have 3001 to 5000", so the sender only resends what is really missing.

| Sent | Arrived? | Receiver replies |
| --- | --- | --- |
| bytes 1 to 1000 | yes | `ACK 1001` |
| bytes 1001 to 2000 | lost | (nothing for this one) |
| bytes 2001 to 3000 | yes, early | `ACK 1001` again: "I still need 1001" |
| bytes 3001 to 4000 | yes, early | `ACK 1001` again |

Bytes that arrive early wait in the receive **buffer**. The program reading from the socket only ever gets bytes in order: it sees one smooth **stream**, never the segments.

> trap A stream, not messages: if a client writes 100 bytes and then 50 bytes, the server may read 150 bytes at once, or 30 and then 120. Protocols on top of TCP must mark where each message ends themselves: HTTP uses `Content-Length` or chunked encoding, other protocols put a length in front of each message.

### A client sends bytes 1 to 1000, 1001 to 2000 and 2001 to 3000. The second segment is lost. What does the receiver ACK after the third one arrives?
level: medium
options: `ACK 1001` | `ACK 2001` | `ACK 3001` | `ACK 2000`
answer: a
check: 1001
sim: f02-loss drop=2
1. After the first segment the receiver has bytes 1 to 1000, so it ACKs 1001.
2. The second segment never arrives. The third arrives early and is stored, but there is still a hole at 1001.
3. A cumulative ACK can only name the first missing byte, so it sends `ACK 1001` again: a duplicate ACK.

## When a segment is lost

TCP finds out about a loss in two ways, and resends:

- **Fast retransmit:** when the sender gets **3 duplicate ACKs** for the same number, later segments are clearly arriving while one is missing, so it resends that one at once, about one round trip after the loss.
- **Timeout:** every segment starts a **retransmission timer** (the RTO, worked out from the measured round trip, at least 200 ms on Linux and often around 1 s). If no ACK comes before it runs out, the sender resends. This is the slow path, used when there are no later segments to cause duplicate ACKs, for example when the **last** segment is lost.

Drop a segment, then try the last one, then switch to UDP:

```sim f02-loss
drop=3
```

Look at the yellow boxes. Segments after the lost one have arrived, but the program cannot read them until the gap is filled, because TCP only hands over bytes in order. This is **head-of-line blocking**, and it matters most when one TCP connection carries several independent things, as HTTP/2 does: a single lost packet holds up every file on the connection, not just its own. That is the main reason QUIC exists.

### Why is losing the last segment of a response slower to recover from than losing the third of eight?
level: hard
options: The last segment is always bigger | The receiver closes the connection after the last segment | With nothing sent after it, no duplicate ACKs arrive, so the sender must wait for its retransmission timer | TCP never resends the last segment
answer: c
sim: f02-loss drop=8
1. When segment 3 is lost, segments 4 to 8 still arrive and each triggers a duplicate `ACK 3`. After three of them the sender resends at once.
2. When the last segment is lost, nothing comes after it, so no duplicate ACKs are sent at all.
3. The sender only notices when its retransmission timer runs out, at least 200 ms and often a second, far longer than a round trip.
why: This "tail loss" is why short responses can be slowed badly by a single lost packet. Linux adds a "tail loss probe" to help.

### One TCP connection carries three files at once. A packet of file A is lost. What happens to the data of files B and C that has already arrived?
level: medium
options: It is handed to the program at once, since it belongs to other files | It is thrown away and sent again | It is kept in the buffer and not handed over until file A's lost packet is resent | It is passed to a second connection
answer: c
sim: f02-loss drop=2
1. TCP knows nothing about files: it sees one stream of numbered bytes.
2. It may only hand bytes over in order, so everything after the hole waits in the buffer, whichever file it belongs to.
3. Once the lost packet arrives, all the waiting bytes are released together. This is head-of-line blocking, which QUIC removes by giving each stream its own order.

## Flow control and congestion control

Two different things could be overwhelmed by a fast sender, and TCP guards each one:

| | Flow control | Congestion control |
| --- | --- | --- |
| Protects | The **receiver** | The **network** between them |
| Who decides | The receiver: every ACK carries a **receive window**, the free space in its buffer | The sender: it keeps a **congestion window** (cwnd), its guess of what the path can carry |
| Signal | "I have 64 KB of room" (0 means stop) | Lost packets (and, in newer algorithms, rising delay) |

The sender may have at most the **smaller** of the two windows of unacknowledged data in flight.

How congestion control behaves:

1. **Slow start:** a new connection starts with a congestion window of about **10 segments** (about 14 KB) and doubles it every round trip while all is well: 10, 20, 40, 80 segments.
2. **Congestion avoidance:** past a threshold it grows more gently, about one segment per round trip.
3. **On loss:** it takes loss as a sign the network is full, and cuts its window (classic algorithms halve it). This "add a little, cut a lot" pattern is called AIMD. Linux uses CUBIC by default, and Google's **BBR** estimates the bandwidth and delay instead of waiting for loss.

Why a web developer cares: a brand new connection can only send about 14 KB in its first round trip. A page whose HTML and critical CSS fit in that first 14 KB starts rendering a round trip or more sooner. And a reused, warmed-up connection is faster than a new one, even after the handshake.

### A new connection starts with a congestion window of 10 segments of 1,460 bytes. About how many bytes can the server send in the first round trip?
level: easy
options: 1,460 | 14,600 | 65,535 | 146,000
answer: b
check: 10 * 1460
1. The congestion window limits how much unacknowledged data may be in flight.
2. At the start it is 10 segments, and each carries up to 1,460 bytes of data on a normal Ethernet path.
3. 10 × 1,460 = 14,600 bytes, about 14 KB, before the sender has to wait for ACKs.

### Slow start begins at 10 segments and doubles every round trip. How many round trips does it take to send a 150-segment file (ignoring losses and the handshake)?
level: hard
options: 3 | 4 | 5 | 15
answer: b
check: min(n for n in range(1, 20) if sum(10 * 2 ** k for k in range(n)) >= 150)
1. Round trip 1 sends 10 segments, 10 in total.
2. Round trip 2 sends 20 (30 in total), round trip 3 sends 40 (70 in total).
3. Round trip 4 sends 80, bringing the total to 150. So it takes 4 round trips.
why: Without slow start, a full-speed sender could do it in one round trip; the start-up costs three more, which is why big files on new connections start slowly.

### A server's app is busy and stops reading from a socket. Its buffer fills up. What stops the client from sending more?
level: medium
options: Congestion control, because the network is full | The client gets a RST | Flow control: the server's ACKs advertise a receive window of 0, so the client must wait | Nothing: the extra data is lost and resent forever
answer: c
1. The network is fine here; the problem is the receiving program, so this is flow control, not congestion control.
2. Every ACK carries the receiver's free buffer space. As the buffer fills, it falls to 0, and the sender must stop.
3. The sender then checks now and then with small probes, and carries on once the receiver reads and the window opens again.

## Closing a connection

TCP closes each direction separately. Whoever is done sending sends a **FIN**; the other side ACKs it, and can still send until it sends its own FIN.

```sim flow
title=closing a TCP connection politely
parties=Client|Server
steps=Client>Server: FIN :: The client has nothing more to send.|Server>>Client: ACK :: Received. The connection is now half closed: the server may still send.|Server: sends its last bytes :: Anything still owed to the client goes out now.|Server>>Client: FIN :: The server is done too.|Client>Server: ACK :: The server can forget the connection now.|Client: waits in TIME_WAIT :: The side that closed first waits (60 s on Linux) so a late, delayed packet from this connection cannot be mistaken for part of a new one on the same ports, and so it can resend its last ACK if that was lost.
```

A **RST** (reset) is the rude version: "this connection is dead, forget it". You see it when a process crashes, when a load balancer or firewall drops an idle connection, or when something connects to a closed port. The program on the other end gets **connection reset by peer**.

**TIME_WAIT** is normal, but a client that opens and closes thousands of short connections to the same server can pile up so many that it runs out of ephemeral ports. The fix is not to tune the kernel first, but to **reuse connections**: HTTP keep-alive and connection pools.

### A load test tool opens a new connection to one API for every request, thousands per second. After a minute it fails with "cannot assign requested address". Why?
level: hard
options: The API has banned the tool's address | Its closed connections wait in TIME_WAIT, holding their ephemeral ports, until no free source port is left | The DNS cache is full | The server's receive window is 0
answer: b
1. Every connection to the same server address and port needs a different source port, from a pool of roughly 28,000 on Linux.
2. The tool closes each connection first, so each one sits in TIME_WAIT for 60 s, still holding its port.
3. Thousands per second for 60 s is more than the pool, so new connections cannot get a source port. Reusing connections with keep-alive fixes it.

## UDP

UDP is almost nothing on top of IP: an 8-byte header with the two ports, a length and a checksum. There is no handshake, no ACK, no resend, no order and no slowing down. One `send` is one packet, and the other side gets it whole or not at all.

```js udp.js
// a tiny UDP echo server in Node: no connection, each message stands alone
const dgram = require("node:dgram");
const sock = dgram.createSocket("udp4");
sock.on("message", (msg, from) => sock.send(msg, from.port, from.address));   // reply to whoever sent it
sock.bind(41234);
```

When is that better?

- **Tiny questions and answers:** a [DNS](#f03) lookup fits in one packet each way. A handshake would triple the time, and if a packet is lost the client just asks again.
- **Live media and games:** late data is useless, so resending it only adds delay. The app hides small gaps instead.
- **Building your own transport:** QUIC builds exactly the reliability it needs on top of UDP.

Anything reliable an app needs on UDP (order, resends, not flooding the network), the app must do itself.

### Which statement about UDP is true?
level: easy
options: It resends lost packets after a timeout | It guarantees order but not delivery | It needs a handshake, but a shorter one than TCP | Each send is a separate datagram that arrives whole, once, or not at all, possibly out of order
answer: d
1. UDP has no ACKs and no timers, so it never resends anything.
2. Each datagram is independent: the receiver gets it complete or does not get it, and datagrams can arrive in any order (or, rarely, twice).
3. There is no handshake at all: the first packet can carry data.

## QUIC and HTTP/3

TCP has two problems that cannot be fixed inside TCP, because TCP lives in every operating system kernel and in countless network boxes that expect it to look a certain way:

- **Too many round trips:** TCP's handshake, then TLS's handshake, before the first request.
- **Head-of-line blocking:** one lost packet stalls every stream on a connection.

**QUIC** (standardised in 2021, the basis of **HTTP/3** in 2022) solves both by building a new transport **on top of UDP**, which every network already lets through, and running it inside the app or browser instead of the kernel:

- **TLS 1.3 is built in.** The transport handshake and the encryption handshake happen together in **one round trip**. On a return visit, **0-RTT** can send the request in the very first packet.
- **Independent streams.** Each request gets its own stream with its own ordering. A lost packet only holds up the stream it belonged to.
- **Connection IDs, not addresses.** A connection is named by an ID, so it survives your phone moving from Wi-Fi to mobile data, which changes its IP address and would kill a TCP connection.
- **Encrypted almost entirely,** even most of its headers, so network boxes cannot meddle with it and it can keep evolving.

Compare how many round trips each setup needs before the first byte of a page, and slide the round trip time up to a user far away:

```sim f02-rtt
rtt=100
```

> trap Not unreliable: QUIC runs over UDP, but UDP is only the envelope; QUIC itself has ACKs, resends, flow control and congestion control, just like TCP, but per stream.

> trap Replays: an attacker who copies a 0-RTT first packet can send it again. Servers only accept safe, repeatable requests (like a GET) as 0-RTT data.

### The round trip to a server is 150 ms and the name is already cached. With TCP and TLS 1.3, how long before the first byte of the response can arrive?
level: medium
options: 150 ms | 300 ms | 450 ms | 600 ms
answer: c
check: 3 * 150
sim: f02-rtt rtt=150
1. TCP handshake: 1 round trip.
2. TLS 1.3 handshake: 1 round trip.
3. The request and the first byte of the response: 1 round trip. In total 3 × 150 ms = 450 ms. TLS 1.2 would make it 600 ms, and QUIC 300 ms.

### Why was QUIC built on top of UDP rather than as a brand new protocol beside TCP and UDP?
level: medium
options: UDP is encrypted already | UDP is faster than IP | Routers, firewalls and NAT boxes across the internet only pass TCP and UDP, and UDP lets QUIC run in apps instead of the kernel | QUIC needs UDP's built-in resends
answer: c
1. A truly new protocol would be blocked or dropped by huge numbers of firewalls and NAT routers that only understand TCP and UDP.
2. UDP passes through them, and it is so thin that it gets in the way of nothing.
3. Being on UDP also means QUIC can live inside browsers and apps, so it can be updated like an app instead of waiting years for every operating system's kernel.
trap: UDP has no resends and no encryption. QUIC adds both itself.

## Interview questions

### Explain the TCP three-way handshake. Why three messages and not two? *
level: easy
1. **SYN:** the client sends a segment with the SYN flag and its random initial sequence number (ISN), say x.
2. **SYN-ACK:** the server replies with its own SYN and ISN, y, and acknowledges the client's with `ack = x + 1`.
3. **ACK:** the client acknowledges the server's SYN with `ack = y + 1`. It can send data straight after, or with it.

Why three: each side must announce its starting sequence number and see it acknowledged, which proves both directions work. That is two SYNs and two ACKs, and the server's SYN and ACK share one segment, so three is the minimum. With two, the server could never be sure the client received its sequence number, and an old, delayed SYN could open a phantom connection.

Why the ISN is random: so an attacker who cannot see the traffic cannot guess the numbers and inject fake segments.

The cost is one round trip before any data. Follow-ups: SYN floods and SYN cookies; TCP Fast Open (data in the SYN, rarely used); and that HTTPS adds the TLS handshake on top.

### What is the difference between TCP and UDP, and when would you use each? *
level: easy
| | TCP | UDP |
| --- | --- | --- |
| Connection | Handshake first | None |
| Reliability | ACKs and resends: every byte arrives | None: packets can be lost |
| Order | In order | Any order |
| Data model | A byte stream | Separate datagrams |
| Congestion control | Built in | None (the app must behave) |
| Header | 20+ bytes | 8 bytes |

Use **TCP** when every byte must arrive in order and a little delay is fine: web pages and APIs over HTTP/1.1 and HTTP/2, databases, SSH, file transfer, email.

Use **UDP** when speed matters more than completeness, or when you want to build your own rules: DNS lookups (one small packet each way), voice and video calls, online games, live streaming, and QUIC, which builds its own reliability on UDP for HTTP/3.

A strong answer adds that "UDP is unreliable" means it promises nothing, not that it loses much; on a good network, most UDP packets arrive.

### How does TCP make delivery reliable and ordered? *
level: medium
- **Sequence numbers** on every byte let the receiver put segments in order and drop duplicates.
- **Cumulative ACKs** (plus selective ACKs, SACK) tell the sender what has arrived.
- **Retransmission:** a segment is resent after **3 duplicate ACKs** (fast retransmit) or when its **retransmission timer** runs out. The timer is based on the measured round trip time and backs off on repeated loss.
- **Checksums** catch damaged segments, which are dropped and so resent.
- **The receive buffer** holds early segments until the gap is filled, and the program reads only in-order bytes.
- **Flow control** (the receive window) stops a fast sender from overflowing a slow receiver.

Then name the cost: waiting for a lost segment blocks every later byte (head-of-line blocking), and the handshake and slow start add delay on new connections.

### What is the difference between flow control and congestion control?
level: medium
They answer different questions about the same sender:

- **Flow control** protects the **receiver**. Each ACK carries the **receive window**, how much buffer space the receiver has left. If the app reading the socket is slow, the window shrinks to 0 and the sender stops until it opens.
- **Congestion control** protects the **network**. The sender keeps a **congestion window** (cwnd), its estimate of what the path can carry. It starts small (**slow start**, about 10 segments, doubling every round trip), grows gently later, and cuts back sharply when it sees loss, on the theory that loss means a full queue somewhere.

The sender can have at most the smaller of the two windows unacknowledged in flight. Algorithms: Reno and CUBIC (the Linux default) react to loss; BBR models bandwidth and round trip time instead, which helps on long, slightly lossy paths.

Practical effects: a new connection cannot use the full line at once, so reusing warm connections matters, and so does fitting the critical part of a page in the first 14 KB or so.

### What is TIME_WAIT, why does it exist, and when does it cause trouble?
level: hard
**TIME_WAIT** is the state the side that **closes first** enters after the FIN and ACK exchange. It lasts twice the maximum segment lifetime (fixed at 60 s on Linux).

It exists for two reasons:

1. If the final ACK is lost, the other side resends its FIN, and the closer must still be around to ACK it again.
2. Delayed segments from the old connection might still be wandering the network. Waiting ensures they die before a new connection reuses the same four values (addresses and ports) and mistakes them for its own data.

Trouble comes with many short-lived connections from one client to one server: each TIME_WAIT socket holds an ephemeral port, and at thousands of connections per second the port range runs out ("cannot assign requested address"). Servers usually close first in HTTP/1.0 style traffic and accumulate them too, though that costs only a little memory.

Fixes, in order: **reuse connections** (keep-alive, connection pools, HTTP/2), let the client close instead of the server, and only then kernel settings like `net.ipv4.tcp_tw_reuse` or a wider port range.

### What is head-of-line blocking? Where does it happen in the web stack?
level: hard
Head-of-line blocking is when ready data waits because something in front of it is not ready. It shows up at two levels:

- **HTTP/1.1:** one connection handles one request at a time. A slow response blocks every request queued behind it on that connection. Browsers work around it by opening about 6 connections per host.
- **TCP:** TCP delivers bytes strictly in order. If one segment is lost, every later byte waits in the buffer until it is resent, even bytes that belong to unrelated responses.

**HTTP/2** fixes the first by multiplexing many streams over one connection, but that makes the second worse: all streams share one TCP connection, so one lost packet stalls all of them. On lossy mobile networks HTTP/2 can even be slower than HTTP/1.1 with six connections.

**HTTP/3 over QUIC** fixes the second: each stream has its own ordering, so a loss only delays the stream it hit.

### What is QUIC, and why is HTTP/3 built on it? *
level: medium
**QUIC** is a transport protocol that runs on top of **UDP** and includes **TLS 1.3**. HTTP/3 is HTTP's mapping onto it.

What it improves over TCP + TLS:

| Problem with TCP + TLS | QUIC's answer |
| --- | --- |
| 2 to 3 round trips of handshakes before a request | Transport and TLS handshake together: 1 round trip; 0-RTT on return visits |
| One lost packet stalls every HTTP/2 stream | Streams are ordered independently |
| A changed IP address (Wi-Fi to mobile) kills the connection | Connections are named by a connection ID and can migrate |
| TCP is in the kernel and network boxes interfere with it, so it barely changes | QUIC runs in user space and is almost fully encrypted, so it can evolve |

Why UDP: firewalls and NAT routers only let TCP and UDP through, so a new protocol had to ride inside one of them.

Trade-offs: some networks block or throttle UDP, so browsers race QUIC against TCP and fall back (a server advertises HTTP/3 with the `Alt-Svc` header or a DNS HTTPS record); it costs more CPU than kernel TCP; and 0-RTT data can be replayed, so it must be limited to safe requests.

### A user says the first visit to your site is slow even on a fast connection, but later pages are quick. What is going on?
level: medium
The first visit pays for setting things up, and almost all of it is **round trips**, which bandwidth does not shorten:

1. **DNS lookup** for the name, often one round trip or more to the resolver.
2. **TCP handshake**: one round trip.
3. **TLS handshake**: one round trip with TLS 1.3, two with TLS 1.2.
4. **Slow start**: the new connection may send only about 14 KB in its first round trip, then doubles, so a large page needs several more round trips.

Later pages reuse the cached DNS answer and the open, warmed-up connection (keep-alive), so they skip all of that.

What helps: a CDN close to users (shorter round trips), TLS 1.3 and HTTP/3 (fewer round trips), `preconnect` hints for third-party origins, keeping the HTML and critical CSS small, and reusing connections on the server side too.
