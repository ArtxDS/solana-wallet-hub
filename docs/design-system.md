---
name: Obsidian Solana Interface
colors:
  surface: '#101319'
  surface-dim: '#101319'
  surface-bright: '#36393f'
  surface-container-lowest: '#0b0e13'
  surface-container-low: '#191c21'
  surface-container: '#1d2025'
  surface-container-high: '#272a30'
  surface-container-highest: '#32353b'
  on-surface: '#e1e2ea'
  on-surface-variant: '#bacbbc'
  inverse-surface: '#e1e2ea'
  inverse-on-surface: '#2d3036'
  outline: '#849587'
  outline-variant: '#3b4a3f'
  surface-tint: '#00e38b'
  primary: '#bbffd1'
  on-primary: '#00391f'
  primary-container: '#14f195'
  on-primary-container: '#00693d'
  inverse-primary: '#006d40'
  secondary: '#d3fbff'
  on-secondary: '#00363a'
  secondary-container: '#00eefc'
  on-secondary-container: '#00686f'
  tertiary: '#f7ebff'
  on-tertiary: '#450086'
  tertiary-container: '#e2c9ff'
  on-tertiary-container: '#7b19e1'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#56ffa8'
  primary-fixed-dim: '#00e38b'
  on-primary-fixed: '#002110'
  on-primary-fixed-variant: '#00522f'
  secondary-fixed: '#7df4ff'
  secondary-fixed-dim: '#00dbe9'
  on-secondary-fixed: '#002022'
  on-secondary-fixed-variant: '#004f54'
  tertiary-fixed: '#eddcff'
  tertiary-fixed-dim: '#d8b9ff'
  on-tertiary-fixed: '#290055'
  on-tertiary-fixed-variant: '#6300bb'
  background: '#101319'
  on-background: '#e1e2ea'
  surface-variant: '#32353b'
typography:
  display-xl:
    fontFamily: Plus Jakarta Sans
    fontSize: 56px
    fontWeight: '800'
    lineHeight: 64px
    letterSpacing: -0.03em
  display-xl-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 36px
    fontWeight: '800'
    lineHeight: 42px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.015em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 26px
    letterSpacing: -0.005em
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
    letterSpacing: 0em
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 18px
    letterSpacing: 0.005em
  label-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
    letterSpacing: 0.01em
  label-mono:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.02em
  caption-mono:
    fontFamily: JetBrains Mono
    fontSize: 10px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.04em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-sm: 1rem
  gutter-lg: 2rem
  margin: 2rem
  margin-sm: 1rem
  margin-lg: 4rem
  space-2xs: 0.25rem
  space-xs: 0.5rem
  space-sm: 0.75rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
  space-2xl: 3rem
  space-3xl: 4.5rem
---

## Brand & Style

This design system embodies a high-conviction fusion of developer precision (evoking tools like Linear and Raycast) and futuristic Web3 luxury. Tailored for sophisticated crypto natives, Solana ecosystem developers, and power users, the UI conveys precision, absolute speed, and deep cryptographic security.

### Core Visual Principles
- **Obsidian Immersion:** Deep, carbon-rich surfaces (`#080B10`, `#0B0F17`) replace flat grays, framing interfaces like high-end terminal hardware.
- **Luminescent Accentuation:** The signature Solana spectrum—emerald mint, electric cyan, and deep ultraviolet—serves as focused energetic feedback, never gratuitous clutter.
- **Glass & Micro-Glow Tactility:** Interactive surfaces use translucent smoke layers, blurred underlays, and hairline 1px borders with localized radial glows to signify interactivity and state changes.
- **Command-First Ergonomics:** Keyboard-driven interaction patterns (such as omnipresent `⌘K` command palettes, quick actions, and status indicators) ensure rapid execution for high-frequency transactions.

## Colors

The palette leverages an OLED-optimized dark spectrum with high-spectral luminescent accents.

### Palette Architecture
- **Primary (`#14F195` - Solana Emerald):** Used for primary confirmations, active node status, transaction success, and key interactive highlights.
- **Secondary (`#00F0FF` - Electric Cyan):** Used alongside emerald in dual-tone gradients, focused states, and navigational active indicators.
- **Tertiary (`#9945FF` - Solana Violet):** Deployed for subtle background nebulas, secondary brand accents, token badges, and ambient glow transitions.
- **Neutral Foundations:**
  - Canvas Deep: `#080B10`
  - Card & Container Fill: `rgba(15, 22, 34, 0.65)` with backdrop blur.
  - Border Hairline: `rgba(255, 255, 255, 0.08)` resting, upgrading to `rgba(20, 241, 149, 0.35)` or `rgba(0, 240, 255, 0.35)` on hover and active states.
  - Text Primary: `#FFFFFF`
  - Text Secondary: `#94A3B8`
  - Text Muted: `#475569`

## Typography

Typography establishes an architectural hierarchy between expressive hero moments and data-dense financial telemetry:
- **Headlines (Plus Jakarta Sans):** Geometric geometry with subtle warmth, delivering punchy, authoritative headers with negative letter-spacing for tightness.
- **Body & Controls (Inter):** Highly legible neutral grotesque used for transaction descriptions, system feedback, and navigational labels.
- **Telemetry & Hashes (JetBrains Mono):** Monospaced utility for public wallet keys, signature hashes, gas fees, and keyboard shortcuts (`⌘K`).

## Layout & Spacing

The system operates on an 8-point base grid inside a fluid max-width container (`1440px`).

### Breakpoint Architecture
- **Desktop (1024px+):** Fluid 12-column grid. Command hub centered, modal assistant dockable to the right flank or overlaying with backdrop blur. Margins: `4rem`.
- **Tablet (768px - 1023px):** 8-column layout. Quick action pill rows horizontally scrollable with masked edge fades. Margins: `2rem`.
- **Mobile (< 768px):** 4-column layout. Search command becomes sticky bottom or top compact bar; modal panels transition into bottom sheets. Margins: `1rem`.

### Spatial Flow
Whitespace is generous around structural anchors, but compact and dense within transaction items, cards, and input panels to maintain high information bandwidth.

## Elevation & Depth

Depth is produced through glass-like surface layers, dark atmospheric gradients, and neon luminescence rather than standard opaque drop shadows.

### Atmospheric Planes
1. **Canvas Layer (Base):** Solid `#080B10` with soft ambient radial gradients (`rgba(153, 69, 255, 0.08)` top-left, `rgba(20, 241, 149, 0.06)` top-right).
2. **Glass Base (Containers & Cards):** Background `rgba(13, 19, 29, 0.70)`, backdrop-filter `blur(16px)`, border `1px solid rgba(255, 255, 255, 0.07)`.
3. **Elevated Dynamic (Active Action Nodes & Flying Menus):** Background `rgba(18, 26, 40, 0.85)`, backdrop-filter `blur(24px)`, with a dual inner-glow:
   - Outer glow: `0 0 24px -4px rgba(20, 241, 149, 0.25)`
   - Border: `1px solid rgba(20, 241, 149, 0.50)`
4. **Command Overlay / Assistant Dock:** Background `rgba(11, 16, 24, 0.92)`, border `1px solid rgba(153, 69, 255, 0.25)`, drop shadow `0 20px 48px rgba(0, 0, 0, 0.8)`.

## Shapes

The design balances technical sharpness with organic ergonomic curves:
- **Default Components (Inputs, Cards, Dialogs):** Medium rounded corners (`0.5rem` / `8px` up to `1rem` / `16px` for structural cards).
- **Status Pills, Quick Actions & Command Bars:** Fully rounded pill shapes (`9999px`) provide contrast to structured rectangular content blocks.
- **Interactive Badges:** Soft pill contours that fit snugly within headers and lists.

## Components

### 1. Command Bar (`⌘K` Search Hub)
- **Container:** High-density glass pill or `rounded-xl` bar (`rgba(16, 24, 37, 0.8)`), 1px border `rgba(255, 255, 255, 0.1)`.
- **Shortcut Tag:** Keyboard badge styled with JetBrains Mono, border `1px solid rgba(255, 255, 255, 0.15)`, background `rgba(255, 255, 255, 0.05)`, text color `#94A3B8`.
- **Forward Action:** Integrated circular/pill button with gradient fill (`linear-gradient(135deg, #14F195, #00F0FF)`), icon in rich black `#080B10`.

### 2. Action Hub Cards & Orbiting Nodes
- **Structure:** Modular cards connected by faint SVG tether lines (`stroke: rgba(20, 241, 149, 0.2); stroke-dasharray: 4 4`).
- **Interactive Micro-Glow:** On hover, border smoothly animates from `rgba(255, 255, 255, 0.08)` to `rgba(20, 241, 149, 0.6)` with a matching box shadow of `0 0 20px rgba(20, 241, 149, 0.2)`.
- **Icon Vessels:** Squircle or circle backdrops in `rgba(20, 241, 149, 0.1)` framing vibrant mint or cyan vector icons.

### 3. Interactive Chips & Filters
- **Resting:** `rgba(255, 255, 255, 0.04)` fill, `1px solid rgba(255, 255, 255, 0.1)` border, Inter 13px medium text.
- **Active / Network Status:** Dot indicator with breathing pulse animation (`#14F195`), emerald tinted border, text shifted to bright white.

### 4. Interactive Assistant & Sliding Panels
- **Container:** High-clarity frosted dark panel with top accent line (`linear-gradient(90deg, #14F195, #9945FF)`).
- **Chat Prompts:** Minimalist bubble pills with `rgba(255, 255, 255, 0.06)` backgrounds, accompanied by subtle directional arrow badges.
- **Quick Suggestion Badges:** Interactive micro-buttons with outward arrow glyphs (`↗`), converting queries into instant actions.

### 5. Form Inputs & Destination Fields
- **Input Surface:** Recessed obsidian well (`rgba(6, 9, 14, 0.8)`), border `1px solid rgba(255, 255, 255, 0.1)`.
- **Focus State:** Border illuminated by `#00F0FF` with a 2px diffuse cyan halo. Monospace text mode toggleable for Solana base58 wallet address entry.