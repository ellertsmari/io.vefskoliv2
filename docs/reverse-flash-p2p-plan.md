# Reverse Flash: peer-to-peer relay tree plan

Status: plan, September 2026. Nothing here is built yet.

## Goal

Add a second way to distribute the teacher's screen share on `/LMS/live`:
instead of every student pulling the video from the LiveKit server, the teacher
sends encoded frames to a handful of "relay" students over WebRTC DataChannels,
and each relay forwards the same bytes to a handful of "leaf" students. No
browser ever decodes and re-encodes on the way down. This is the
"WebCodecs plus DataChannels" route, and it is chosen over the Encoded Transform
hack because the latter is fragile across browsers and gives no control over
the outgoing bitrate.

The point is as much pedagogical as practical: students will be able to see,
in a stats overlay, why real SFUs exist (loss recovery, keyframe requests,
backpressure, churn). Camera and microphone stay on LiveKit throughout. Only the
screen-share video travels through the tree.

## Architecture

### Roles

- **Origin**: the teacher's tab. Captures the screen, encodes once with
  `VideoEncoder`, packetises each `EncodedVideoChunk`, sends the packets to up
  to `FANOUT` (default 5) children. Also owns the tree layout.
- **Relay**: a student tab with children. Receives packets from its parent,
  writes the identical bytes to each child's DataChannel, and separately
  reassembles and decodes for its own display.
- **Leaf**: a student tab with no children. Reassembles, decodes with
  `VideoDecoder`, paints frames to a `<canvas>`.

Every student runs the same code; role is just "do I have children right now".

### Transport

- One `RTCPeerConnection` per parent/child pair, holding a single DataChannel
  created with `ordered: false, maxRetransmits: 0`. Unreliable and unordered,
  so the browser never stalls on a lost packet. DTLS encrypts each link.
- ICE uses STUN only. A TURN relay would route the media through a server
  again, which defeats the exercise. Consequence: the tree only forms between
  machines that can reach each other directly, which on the school Wi-Fi means
  checking that client isolation is off. LiveKit remains the fallback.

### Packet format (the "tiny RTP" students would write)

Each encoded chunk is split into packets of at most 16 KiB so that nothing
ever hits the SCTP message size limit. Header, all big-endian:

| bytes | field | notes |
|---|---|---|
| 0-3 | frame sequence number | increments per encoded frame |
| 4-5 | packet index | 0-based within the frame |
| 6-7 | packet count | for reassembly |
| 8 | flags | bit 0: keyframe |
| 9-16 | timestamp (µs) | copied from the chunk |
| 17- | payload slice | |

Relays forward packets by header inspection only; they never reassemble on the
forwarding path.

### Control messages (reliable, tiny, JSON)

Sent over the signalling channel described below, not over the media channel.

- `keyframe-request` from any node, travelling up parent by parent to the
  origin. A relay collapses duplicate requests within 500 ms and forwards at
  most one. The origin calls `encoder.encode(frame, { keyFrame: true })` and
  rate-limits to one forced keyframe per second.
- `stalled` from a node that has received nothing for 3 s. The origin
  reattaches that node to another parent.
- `stats` from every node once per second (fps, dropped frames, bufferedAmount
  per child). Feeds the overlay.

### Loss and recovery rules

- A frame with any packet missing after 200 ms is dropped whole.
- After dropping any frame, a decoder is considered broken until the next
  keyframe: it discards deltas and sends one `keyframe-request`.
- The origin forces a keyframe every 3 s regardless, and encodes with
  `latencyMode: "realtime"`, `contentHint: "text"`. Codec is VP8 in v1, since
  every target browser decodes it without needing a description blob. H.264
  can be added later for hardware decode.
- Backpressure: before writing a packet to a child, a relay checks
  `bufferedAmount`. Above 1 MiB it drops the rest of that frame and every delta
  after it on that link until the next keyframe, then resumes. The child sees
  the sequence gap and waits for the keyframe on its own. Rule in one line:
  never send part of a frame, and never send a delta the receiver cannot use.
- A new joiner always starts with a `keyframe-request`.

### Tree layout

The origin is the single authority. It keeps a list of nodes and a parent
pointer per node.

- The first `FANOUT` students become children of the origin. Later students
  are attached to the non-full node closest to the root.
- When a node leaves or is reported stalled, its subtree is reattached with
  the same rule, and each reattached node requests a keyframe.
- Layout changes are pushed as `attach { parent }` messages; the child opens
  the peer connection (child sends the offer, so NAT-wise the parent only
  answers).

### Signalling

Everything except media goes through a small `Signal` interface
(`send(to, message)`, `onMessage`). Two implementations:

1. **BroadcastChannel** for the three-tabs-on-one-machine prototype. No server
   at all.
2. **LiveKit data messages** for the real page. Students are already in the
   LiveKit room, so `localParticipant.publishData(bytes, { reliable: true,
   destinationIdentities: [id] })` is a free signalling bus. This needs
   `canPublishData: true` in the token grant. Only a participant whose
   metadata role is `teacher` may act as origin; every other message is
   validated with zod and ignored unless the sender is on the room roster.

Deployment stays on Vercel, so a dedicated WebSocket signalling server is
deliberately not part of this plan.

### Capture and rendering

- Sender: `getDisplayMedia` then `MediaStreamTrackProcessor` to get
  `VideoFrame`s (Chrome, Edge). Fallback for browsers without it (Firefox,
  older Safari): draw the `<video>` into an `OffscreenCanvas` on
  `requestVideoFrameCallback` and build a `VideoFrame` from the canvas.
- Receiver: `VideoDecoder` output painted with `drawImage` and the frame closed
  immediately. Canvas rather than `MediaStreamTrackGenerator`, because the
  generator is Chrome-only.
- Capability check at load: `"VideoDecoder" in window && "RTCDataChannel" in
  window`. Missing either means the student silently stays on LiveKit.

## Phases

### Phase 0: fix the explainer (15 minutes)

`~/vefskolinn/test/encode-once/index.html`, line 547, currently says a browser
cannot forward packets. Reword to:

> A relay tree is a real technique, and the arithmetic works: two levels of
> fan-out five reaches thirty. A browser cannot forward the packets of a WebRTC
> video track, so a naive relay decodes and re-encodes, pays the cost of a
> five-viewer sender, adds 300 to 500 milliseconds, and hands down a second
> generation of compression. With WebCodecs and DataChannels it *can* forward
> encoded frames byte for byte, at the cost of rebuilding what RTP gives you
> for free: the jitter buffer, loss recovery, keyframe requests and bandwidth
> adaptation. That is the demo on the Live page.

Also update the canvas `aria-label` on line 550 ("each re-encode for five more") to say it shows the naive tree.

### Phase 1: standalone prototype (1 to 2 days)

Pure TypeScript modules under `app/lib/live/p2p/`, framework-free so they are
unit-testable in jest and reusable by a future student exercise:

- `packets.ts`: packetise / depacketise, header encode/decode.
- `receiver.ts`: reassembly buffer, drop rules, "broken until keyframe" state.
- `tree.ts`: layout, attach/detach/reattach, pure functions over a node list.
- `signal.ts`: the `Signal` interface plus `BroadcastChannelSignal`.
- `link.ts`: `RTCPeerConnection` + DataChannel wrapper with backpressure.
- `codec.ts`: thin `VideoEncoder`/`VideoDecoder` adapter behind an interface,
  so tests can substitute a fake.

A dev-only route `app/LMS/live/p2p/page.tsx` (teacher-only) that opens as
three tabs on one machine: pick "origin" in one, the others auto-join. Shows
the stats overlay: role, parent, children, fps, dropped frames, keyframe
requests sent and served, bufferedAmount per link.

Tests (jest, jsdom): packet round trip, loss triggers a single keyframe
request, relay dedupes requests, tree reattaches a stalled subtree,
backpressure drops until the next keyframe. WebCodecs and RTCPeerConnection are
not available in jsdom, so those stay behind the adapters and are verified by
hand with the three-tab page.

### Phase 2: wire into `/LMS/live` (2 to 3 days)

- Add `LiveKitSignal` using `publishData`; set `canPublishData: true` in
  `app/lib/live/classroom.ts` and add a per-identity message rate check on the
  client.
- Teacher gets a "Peer relay (experimental)" toggle next to Share screen. When
  on, the teacher's tab is the origin. In v1 the teacher also keeps publishing
  the normal LiveKit screen track as the fallback, which means encoding twice
  on the teacher's laptop. Acceptable for a demo; a later phase can publish to
  LiveKit only when a fallback student exists.
- Student stage picks the source: tree if capable and receiving frames within
  the last 2 s, otherwise the LiveKit screen track. The stage tag reads
  "PEER RELAY" or "SERVER" so everyone can see which path they are on.
- Stats overlay from Phase 1 becomes a collapsible panel in the sidebar.
- `docs/reverse-flash.md` gains a section on the relay mode, the browser
  matrix, and the Wi-Fi client isolation check.

### Phase 3 (later): student exercise

Package `packets.ts`, `receiver.ts` and `tree.ts` as a guide where students
implement the missing functions against the existing tests. Out of scope for
the first two phases.

## Browser matrix to verify before class

| Browser | Sender (encode) | Receiver (decode) | Note |
|---|---|---|---|
| Chrome / Edge 94+ | yes | yes | primary target |
| Safari 16.4+ | via canvas fallback | yes | check `MediaStreamTrackProcessor` on the version in use |
| Firefox 130+ | via canvas fallback | yes | WebCodecs video shipped late 2024; confirm the students' version |

Check the actual versions the class runs; the fallback path is automatic but
should be tested on at least one machine per browser.

## Decisions still open

- Fan-out: 5 as suggested, or 3 to be gentler on student laptops' upload.
- Whether Phase 2 ships at all or the prototype stays a companion demo to the
  explainer page.
- Screen-share audio stays on LiveKit in every phase; confirm that is fine.

## Rejected

- Encoded Transform inside WebRTC: fragile codec/parameter matching across
  browsers, no control of the outgoing bitrate on a relay, still needs manual
  keyframe relaying. Fun demo, not a base to build on.
- WebAssembly: not needed; JavaScript is fast enough for header inspection and
  copying 16 KiB buffers.
- A separate signalling server: Vercel has no long-lived sockets, and LiveKit
  data messages already reach every participant.
