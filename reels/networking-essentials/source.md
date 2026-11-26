# Source: Hello Interview — "Networking Essentials" (hellointerview.com/learn/system-design/core-concepts/networking-essentials)
Summary in our own words. Credit Hello Interview in the caption. Do not copy their wording.

1. Layers (OSI): L3 Network = IP (addressing/routing, best-effort). L4 Transport = TCP, UDP, QUIC. L7 Application = DNS, HTTP, WebSockets, WebRTC. App protocols in user space, lower layers in kernel.
2. Simple web request: DNS lookup → TCP 3-way handshake (SYN, SYN-ACK, ACK) → HTTP GET → server work → response → TCP teardown (FIN/ACK x2). Every hop adds latency; keep-alive / HTTP/2 reuse connections to skip setup.
3. IP: addresses via DHCP; public IPs allocated by regional registries.
4. UDP: no handshake, no delivery/ordering guarantee, 8-byte header, lowest latency. For live video, gaming, VoIP, DNS. Browsers only get UDP via WebRTC.
5. TCP: connection-oriented, reliable, ordered, flow + congestion control, 20–60 byte header. The default. Interview tip: TCP is default; earn points by justifying UDP. Hybrid: video calls use TCP for signaling, UDP for media. QUIC/HTTP3 = newer TCP-like on UDP, less adopted.
6. HTTP/HTTPS: stateless request/response: method, status, headers, body. GET/DELETE idempotent; POST, PUT, PATCH. Codes: 200, 201, 301, 302, 401, 403, 404, 429, 500, 502. HTTPS = TLS against eavesdropping/MITM. Encryption ≠ trusting the client: validate user IDs server-side.
7. REST: resources + HTTP verbs, JSON (GET /users/{id}). The default API choice. JSON is inefficient at very high throughput.
8. GraphQL: client asks for exactly the fields it needs: fixes over-fetching and under-fetching. Good for fast-changing frontends/mobile. Cost: backend query complexity/latency.
9. gRPC: HTTP/2 + Protocol Buffers. Same record ~40 bytes JSON vs ~15 bytes protobuf. Streaming, deadlines, typed stubs. Use internally; browsers don't support it. Rule: REST outside, gRPC inside.
10. SSE: server streams many events over one long-lived HTTP response (one-way push). Example: live auction highest bid. Proxies may cut connections; EventSource reconnects with last event ID.
11. WebSockets: HTTP upgrade → persistent two-way channel. For chat, games, high-frequency bidirectional. Stateful and costly at scale; every hop must support it; justify before using.
12. WebRTC: peer-to-peer, uses UDP. NAT problem → STUN finds your public IP/port, TURN relays when direct fails, a signaling server exchanges info. Use for audio/video calls only.
13. Load balancing: vertical (bigger box) vs horizontal (more boxes).
   - Client-side LB: client holds server list and picks (Redis Cluster: hash key → node, MOVED redirect; DNS round-robin, limited by TTL; gRPC built-in). No extra hop.
   - Dedicated LB: extra hop, fast updates. L4 = routes on IP/port, doesn't read content, fast, best for WebSockets/persistent connections. L7 = reads HTTP, routes by URL/header/cookie, terminates connections, more CPU; for HTTP traffic.
   - Health checks remove dead servers (TCP check or HTTP 200 check).
   - Algorithms: round robin, random, least connections (good for WebSocket/SSE), least response time, IP hash (stickiness).
   - Real: HAProxy, NGINX, Envoy, AWS ALB/NLB, F5 hardware.
14. Regionalization & latency: NY→London ~5,600 km; light in fiber ~200,000 km/s (2/3 c) → ~56 ms round-trip minimum, >80 ms in practice vs <1 ms nearby. Data locality. CDNs cache static assets (images, video, JS) at the edge. Regional partitioning: Uber — a Miami rider never needs a New York driver, so each region gets its own DB.
15. Failures — the network is not reliable:
   - Timeouts + retries with exponential backoff + jitter (so clients don't retry in sync).
   - Idempotency: a retried $10 charge must not bill twice → idempotency key; server checks if already processed.
   - Circuit breaker: count failures → trip OPEN (fail fast) → after timeout HALF-OPEN → test request → CLOSED or back to OPEN. Prevents cascading failures and thundering herds.
16. Wrap-up (4 takeaways): IP/DNS/TCP model; TCP vs UDP + HTTP, WebSockets, gRPC; client-side vs dedicated LB; regionalization + failure patterns. Always justify choices against requirements.
