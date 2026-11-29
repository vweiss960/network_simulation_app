## Access, aggregation and transport

A service provider network has three jobs, and this lesson is about the first
and the last:

| Layer | Job | Technologies |
|---|---|---|
| **Access** | Reach the customer: the "last mile" from a central office or cabinet to the home, business or cell site | xDSL over copper, DOCSIS over coax, xPON over fiber, Ethernet, (legacy) TDM circuits |
| **Aggregation** | Collect thousands of access connections and hand them to the core; terminate subscriber sessions (BNG) | Ethernet / MPLS rings, Metro Ethernet |
| **Core and transport** | Move huge volumes between cities and data centers | IP/MPLS (or SR) routers over **DWDM** optical transport |

Two questions decide the access technology: **what's already in the ground**
(copper telephone lines, cable TV coax, or fiber) and **how much bandwidth per
customer** is needed. The transport question is how to carry tens of terabits
over each fiber pair, which is what DWDM does.

## xDSL: broadband over telephone copper

**DSL** (digital subscriber line) reuses the twisted-pair telephone line. Voice
uses only the bottom 4 kHz; DSL puts data in the much higher frequencies above
it, so both share one wire (a **splitter** or filter separates them).

- The customer's **DSL modem** (CPE) talks to a **DSLAM** (DSL access
  multiplexer) at the other end of the copper **loop**: in the central office,
  or in a street **cabinet** fed by fiber (**FTTC / FTTN**, fiber to the
  cabinet / node).
- Bandwidth falls quickly with distance: the shorter the copper, the faster.

| Standard | Typical downstream | Reach / notes |
|---|---|---|
| ADSL2+ | up to ~24 Mb/s | a few km from the central office; asymmetric (much more down than up) |
| VDSL2 | up to ~100 Mb/s | short loops (< ~1 km), usually from a cabinet (FTTC) |
| VDSL2 with **vectoring** | ~100+ Mb/s on more lines | cancels **crosstalk** between the pairs in a cable bundle, which otherwise limits VDSL2 |
| G.fast | up to ~1 Gb/s | very short loops (< ~250 m): fiber to the building / distribution point |

After the DSLAM, traffic is aggregated (Ethernet) and the subscriber's session
is terminated on a **BNG** (broadband network gateway) that authenticates the
customer (RADIUS), assigns an address and applies their service: with
**PPPoE** (a PPP session over Ethernet) or **IPoE** (DHCP-based).

```diagram
title: Fiber to the cabinet (FTTC) with VDSL2
nodes:
  - {id: cpe, label: "VDSL2 modem", sub: "home", x: 0, y: 1}
  - {id: cab, label: "Cabinet DSLAM", sub: "street", x: 2, y: 1}
  - {id: co, label: "Aggregation", sub: "central office", x: 4, y: 1}
  - {id: bng, label: "BNG", sub: "PPPoE / IPoE, RADIUS", x: 6, y: 1}
  - {id: core, label: "IP/MPLS core", x: 8, y: 1}
links:
  - {from: cpe, to: cab, label: "copper < 1 km"}
  - {from: cab, to: co, label: "fiber"}
  - {from: co, to: bng, label: "Ethernet"}
  - {from: bng, to: core}
steps:
  - {caption: "The home's VDSL2 modem uses the existing telephone pair. Data rides above the voice band.", highlight: [cpe, cpe-cab]}
  - {caption: "The copper only runs to a street cabinet: short loops are what make VDSL2's ~100 Mb/s possible. Vectoring there cancels crosstalk between pairs.", highlight: [cab, cpe-cab]}
  - {caption: "From the cabinet, fiber (FTTC). The cabinet's DSLAM puts subscribers' traffic onto Ethernet.", highlight: [cab-co, co]}
  - {caption: "The BNG terminates each subscriber session (PPPoE or IPoE), authenticates it with RADIUS and applies the service.", highlight: [co-bng, bng]}
  - {caption: "Then the traffic enters the IP/MPLS core like any other service.", highlight: [bng-core, core]}
```

## DOCSIS: broadband over cable TV (HFC)

Cable operators built **HFC** (hybrid fiber-coax) networks for TV: fiber from
the headend to a **fiber node** in each neighborhood, then a shared **coax**
tree with amplifiers to the homes. **DOCSIS** (Data Over Cable Service
Interface Specification) puts data on it.

- The customer's **cable modem (CM)** talks to the **CMTS** (cable modem
  termination system), or its successor, the **CCAP**, at the headend.
- The coax is **shared** by every home on the node: downstream is broadcast
  (each modem picks its own traffic; encrypted), and **upstream is scheduled by
  the CMTS**, which grants each modem time slots (TDMA, and OFDMA in 3.1).
  Busy evenings share the capacity, so operators "split nodes" to serve fewer
  homes per node.

| Version | Downstream / upstream (max) | What changed |
|---|---|---|
| DOCSIS 3.0 | ~1 Gb/s / ~200 Mb/s | **channel bonding**: several 6/8 MHz channels used together |
| DOCSIS 3.1 | ~10 Gb/s / ~1–2 Gb/s | **OFDM / OFDMA** wide channels, higher-order QAM, better FEC |
| DOCSIS 4.0 | ~10 Gb/s / ~6 Gb/s | extended spectrum (to 1.8 GHz) or **full duplex** (up and down in the same spectrum) |

**Distributed access architecture (DAA)**: with **Remote PHY**, the physical
layer moves from the headend into the fiber node, and the link to it becomes
digital Ethernet over fiber. The node is then a small IP device, which makes
the HFC network look much more like the rest of the IP network.

```diagram
title: HFC with DOCSIS
nodes:
  - {id: cm1, label: "Cable modem", sub: "home A", x: 0, y: 0}
  - {id: cm2, label: "Cable modem", sub: "home B", x: 0, y: 2}
  - {id: amp, label: "Amplifier / taps", sub: "coax tree", x: 2, y: 1}
  - {id: node, label: "Fiber node", sub: "neighborhood", x: 4, y: 1}
  - {id: cmts, label: "CMTS / CCAP", sub: "headend", x: 6, y: 1}
  - {id: core, label: "IP/MPLS core", x: 8, y: 1}
links:
  - {from: cm1, to: amp, label: "coax"}
  - {from: cm2, to: amp, label: "coax"}
  - {from: amp, to: node, label: "coax"}
  - {from: node, to: cmts, label: "fiber"}
  - {from: cmts, to: core}
steps:
  - {caption: "Every modem on the node shares the same coax: it's a shared medium, like old Ethernet.", highlight: [cm1, cm2, amp, cm1-amp, cm2-amp]}
  - {caption: "Downstream, the CMTS broadcasts on the coax; each modem keeps only its own (encrypted) traffic.", highlight: [cmts, node-cmts, amp-node, cm1-amp, cm2-amp]}
  - {caption: "Upstream, modems can't all talk at once: the CMTS grants each one time slots (TDMA, or OFDMA in DOCSIS 3.1).", highlight: [cm1, cm2, cmts]}
  - {caption: "The fiber node converts between fiber and coax. With Remote PHY, the PHY lives here and the fiber carries Ethernet.", highlight: [node, node-cmts]}
  - {caption: "The CMTS / CCAP is the IP edge for cable customers, handing traffic to the core.", highlight: [cmts, cmts-core, core]}
```

## xPON: passive optical networks

**PON** brings fiber to the home (**FTTH**) or building (FTTB) cheaply by
**sharing** one fiber from the central office between many customers through
**passive** (unpowered) optical **splitters**:

- **OLT** (optical line terminal): in the central office, one port per PON tree.
- **Splitter**: divides the light 1:32 or 1:64 (sometimes in two stages); no
  power, no electronics: cheap and reliable in the field.
- **ONT / ONU** (optical network terminal / unit): at the customer.

Directions work differently:

- **Downstream** is broadcast on one wavelength: every ONT receives
  everything and keeps its own frames (encrypted, AES).
- **Upstream**: ONTs share the fiber back to the OLT, so the OLT schedules them
  in **time slots** (**TDMA**). Each ONT is at a different distance, so the OLT
  first measures it (**ranging**) and tells each ONT how long to delay so their
  bursts never overlap.

| Standard | Down / up | Wavelengths (down / up) |
|---|---|---|
| GPON (ITU-T G.984) | 2.5 / 1.25 Gb/s | 1490 / 1310 nm |
| XGS-PON (G.9807) | 10 / 10 Gb/s | 1577 / 1270 nm |
| NG-PON2 (G.989) | 4–8 × 10 Gb/s | several wavelengths (TWDM) |
| EPON / 10G-EPON (IEEE) | 1 or 10 Gb/s | the Ethernet family of PON |

Because GPON and XGS-PON use **different wavelengths**, they can **coexist on
the same fiber and splitters**: an operator upgrades customers to 10 Gb/s one
ONT at a time, without touching the outside plant. PON is also used for
business and as cheap fiber to small cells.

```diagram
title: A GPON tree
nodes:
  - {id: olt, label: "OLT", sub: "central office", x: 0, y: 2}
  - {id: split, label: "Splitter 1:32", sub: "passive", x: 3, y: 2}
  - {id: ont1, label: "ONT", sub: "home 1", x: 6, y: 0}
  - {id: ont2, label: "ONT", sub: "home 2", x: 6, y: 2}
  - {id: ont3, label: "ONT", sub: "home 32", x: 6, y: 4}
links:
  - {from: olt, to: split, label: "feeder fiber"}
  - {from: split, to: ont1, label: "drop"}
  - {from: split, to: ont2, label: "drop"}
  - {from: split, to: ont3, label: "drop"}
steps:
  - {caption: "One OLT port feeds a whole tree over a single feeder fiber.", highlight: [olt, olt-split]}
  - {caption: "The splitter is passive glass: it copies the light to every drop. Nothing in the field needs power.", highlight: [split]}
  - {caption: "Downstream (1490 nm for GPON) every ONT receives every frame and keeps only its own; the traffic is encrypted.", highlight: [olt-split, split-ont1, split-ont2, split-ont3]}
  - {caption: "Upstream (1310 nm) ONTs take turns: the OLT ranged each one and grants time slots, so bursts don't collide at the splitter.", highlight: [ont1, ont2, ont3, olt]}
  - {caption: "XGS-PON uses other wavelengths (1577 / 1270 nm) on the same fiber: upgrade one ONT at a time.", highlight: [olt, split, ont2]}
```

## TDM: the circuit-switched legacy

Before packet networks, carriers moved voice and data in **time-division
multiplexing (TDM)** circuits: each channel owns a fixed time slot in a
repeating frame, whether it has anything to send or not. Bandwidth is
guaranteed and delay is constant, but nothing is shared.

- **PDH**: the base unit is a 64 kb/s voice channel (**DS0**). **T1** (North
  America) = 24 × DS0 = **1.544 Mb/s**; **E1** (rest of the world) = 32
  timeslots = **2.048 Mb/s**.
- **SONET** (North America) / **SDH** (international) are synchronous optical
  hierarchies: OC-3 / **STM-1 = 155.52 Mb/s**, OC-12 / STM-4 = 622 Mb/s,
  OC-48 / **STM-16 = 2.5 Gb/s**, OC-192 / STM-64 = 10 Gb/s. Built as **rings**
  with automatic protection switching under **50 ms**, which is still the
  benchmark for "carrier grade" restoration.
- Everything is **synchronized** to a common clock: TDM needs precise timing,
  which is why timing distribution (now SyncE and PTP) is still part of
  service provider design.

TDM services still exist (old leased lines, legacy cell sites, utilities). An
MPLS network carries them as **circuit emulation** pseudowires: **SAToP**
(structure-agnostic, a whole T1/E1) or **CESoPSN** (structure-aware, selected
timeslots), with the clock recovered at the far end. That lets operators
retire SONET/SDH gear while keeping the circuits.

## DWDM: many wavelengths on one fiber

**Dense wavelength-division multiplexing** sends many independent channels,
each on its own **wavelength** ("color", lambda), through one fiber, in the
**C-band** (around 1530–1565 nm, where fiber loss is lowest and optical
amplifiers work):

- **ITU grid**: channels 100 GHz or 50 GHz apart (40–96 channels), or
  **flex-grid** (any width in 12.5 GHz slices) for today's wide coherent
  signals.
- **Coherent optics** (phase and polarization modulation, QAM, a DSP in the
  receiver) carry 100G–800G and more per wavelength over long distances.
  A fiber pair carries tens of Tb/s.

The building blocks:

| Element | Job |
|---|---|
| **Transponder** / muxponder | Takes a router's grey (short-reach) client signal and converts it to a colored, long-haul wavelength; a muxponder combines several clients into one wavelength |
| **Mux / demux** | Combines wavelengths onto the fiber / separates them |
| **EDFA** (erbium-doped fiber amplifier) | Amplifies **all** wavelengths at once, optically, every ~80 km; no conversion to electricity |
| **ROADM** (reconfigurable optical add-drop multiplexer) | At a site, **adds** or **drops** chosen wavelengths and **expresses** the others straight through, set by software; modern ones are colorless, directionless and contentionless (CDC) |
| **OTN** (ITU-T G.709) | The digital wrapper on a wavelength: framing, strong FEC and monitoring, and ODU switching of sub-wavelength circuits |

DWDM is the transport under the IP core: a link between two core routers is
usually a wavelength across an optical network of ROADMs and amplifiers.

```diagram
title: A DWDM span, then routed optical networking
nodes:
  - {id: r1, label: "Router A", x: 0, y: 1}
  - {id: tp1, label: "Transponder", sub: "grey → colored", x: 2, y: 0}
  - {id: rd1, label: "ROADM", sub: "site A", x: 4, y: 1}
  - {id: amp, label: "EDFA", sub: "every ~80 km", x: 6, y: 1}
  - {id: rd2, label: "ROADM", sub: "site B", x: 8, y: 1}
  - {id: tp2, label: "Transponder", x: 10, y: 0}
  - {id: r2, label: "Router B", x: 12, y: 1}
links:
  - {from: r1, to: tp1, label: "grey 100G"}
  - {from: tp1, to: rd1, label: "λ1"}
  - {from: r1, to: rd1, label: "400G ZR+ in the router"}
  - {from: rd1, to: amp}
  - {from: amp, to: rd2}
  - {from: rd2, to: tp2, label: "λ1"}
  - {from: tp2, to: r2, label: "grey 100G"}
  - {from: rd2, to: r2, label: "400G ZR+ in the router"}
steps:
  - {caption: "Traditionally: the router sends a grey, short-reach signal to a transponder, a separate shelf.", highlight: [r1, r1-tp1, tp1]}
  - {caption: "The transponder turns it into a colored wavelength (λ1) that the ROADM adds onto the line fiber with other wavelengths.", highlight: [tp1, tp1-rd1, rd1]}
  - {caption: "Optical amplifiers boost every wavelength at once, without converting to electricity.", highlight: [rd1-amp, amp, amp-rd2]}
  - {caption: "The far ROADM drops λ1 to a transponder, which hands a grey signal to router B. Other wavelengths could express through.", highlight: [rd2, rd2-tp2, tp2, tp2-r2]}
  - {caption: "Routed optical networking: a coherent 400G ZR+ pluggable sits in the router port itself and connects straight to the ROADM. No transponder shelves.", highlight: [r1, r1-rd1, rd1, rd1-amp, amp, amp-rd2, rd2, rd2-r2, r2]}
```

## Routed optical networking

For decades the IP and optical layers were separate networks, run by separate
teams: every router link needed a grey optic, a fiber jumper, a **transponder**
in a DWDM shelf, and the line system. **Routed optical networking** (RON, the
modern form of IPoDWDM) collapses that:

- **Coherent pluggable optics** in the router's own ports (QSFP-DD / OSFP)
  generate the DWDM wavelength directly:
  - **400ZR** (OIF): ~80–120 km, data center interconnect over amplified or
    unamplified links;
  - **ZR+ / OpenZR+**: more transmit power, stronger FEC and more rates
    (100–400G), for metro and regional distances over ROADM networks;
  - 800G generations follow.
- The router port connects straight to a ROADM, to a simple passive mux, or to
  dark fiber.

Why it matters:

| Benefit | Because |
|---|---|
| Lower cost (CapEx) | No transponder shelves, fewer grey optics and patch cords |
| Lower power and space | One device instead of two per end |
| Simpler operations | One layer to manage: the router sees the optical performance (OSNR, pre-FEC BER) and a hierarchical / SDN controller (e.g. Cisco Crosswork Hierarchical Controller) plans IP and optical together |
| Faster service | Turn up a wavelength like a router interface |

It pairs naturally with a **segment routing** core and a simplified optical
layer (open line systems, or point-to-point dark fiber), and it's how most
operators now build new metro and core capacity. Transponders remain where
reach or performance needs exceed what a pluggable can do.

## Choosing an access technology

| | xDSL | DOCSIS (HFC) | xPON (FTTH) | Ethernet (dedicated fiber) |
|---|---|---|---|---|
| Medium | telephone copper | coax (+ fiber to the node) | fiber, passive splitters | fiber per customer |
| Typical speed | 10–100 Mb/s (G.fast ~1 Gb/s) | up to ~10 Gb/s, shared | 1–10 Gb/s, shared per tree | 1–100 Gb/s, dedicated |
| Shared? | dedicated loop, but speed depends on distance and crosstalk | shared coax per node | shared fiber per splitter tree | no |
| Reach | very distance-sensitive | tens of km to the node | ~20 km OLT to ONT | depends on optics |
| Best for | reusing an existing copper plant | operators with an HFC plant | new builds, highest residential capacity | business, cell sites, wholesale |

And for **transport** between sites: DWDM (with routed optical pluggables
where the distance allows), and leftover TDM services carried as
circuit-emulation pseudowires over MPLS.

## Glossary

```flashcards
- [DSLAM, "DSL access multiplexer: terminates the customers' DSL lines in a central office or street cabinet."]
- [Vectoring, "VDSL2 technique that cancels crosstalk between the pairs in a cable bundle, keeping speeds high."]
- [FTTC, "Fiber to the cabinet: fiber to a street cabinet, then short copper (VDSL2) to the home."]
- [BNG, "Broadband network gateway: terminates subscriber sessions (PPPoE / IPoE), authenticates with RADIUS, applies the service."]
- [HFC, "Hybrid fiber-coax: fiber to a neighborhood fiber node, then a shared coax tree to the homes."]
- [CMTS / CCAP, "The cable headend's IP edge: schedules upstream time slots and broadcasts downstream to cable modems."]
- [Remote PHY, "DOCSIS distributed access: the physical layer moves into the fiber node, connected to the headend by Ethernet."]
- [OLT, "Optical line terminal: the PON head end in the central office; schedules the ONTs' upstream bursts."]
- [ONT / ONU, "Optical network terminal / unit: the PON device at the customer."]
- [Ranging, "PON: the OLT measures each ONT's distance and sets its delay so upstream bursts don't collide."]
- [E1 / T1, "PDH circuits: E1 = 32 timeslots, 2.048 Mb/s; T1 = 24 DS0s, 1.544 Mb/s."]
- [STM-1 / OC-3, "155.52 Mb/s, the first level of SDH / SONET."]
- [SAToP / CESoPSN, "Circuit emulation pseudowires carrying TDM over MPLS: a whole T1/E1, or selected timeslots."]
- [ROADM, "Reconfigurable optical add-drop multiplexer: adds, drops or expresses wavelengths at a site, under software control."]
- [EDFA, "Erbium-doped fiber amplifier: amplifies every wavelength in the C-band at once, optically."]
- [Transponder, "Converts a router's grey client signal into a colored DWDM wavelength (and back)."]
- [OTN, "Optical transport network (G.709): framing, FEC, monitoring and sub-wavelength switching on a wavelength."]
- [400ZR / ZR+, "Coherent DWDM pluggable optics for router ports: ZR ~80-120 km DCI; ZR+ longer reach over ROADM networks."]
- [Routed optical networking, "Coherent pluggables in the routers replace transponder shelves: IP and optical become one layer to manage."]
```
