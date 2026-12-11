# Fatih design reference

## Principles
- Premium, calm, confident. White or very light page, navy ink, one gradient accent used sparingly (hero, primary button, meters, logo).
- Plain words. Say "Add what I did", not "Create log entry".
- One primary action per screen. Large touch targets (min 44px). Forms: one column on phone, 16px inputs (prevents iOS zoom).
- Every role gets a distinct home: employee progress hero, manager approvals queue, admin results dashboard.
- Day mode is the default for everyone. Night mode is a switch, never automatic.

## Tokens (globals.css)
Use `light-dark()` with `:root{color-scheme:light}` and `html[data-theme="dark"]{color-scheme:dark}`. Layout reads cookie `<app>_theme=dark|light` via `cookies()` and sets `<html data-theme>`.

```css
:root{color-scheme:light;
 --page:light-dark(#f6f6fc,#0a0c1a); --bg:light-dark(#fff,#0e1020);
 --ink:light-dark(#1b2238,#eceefb); --mut:light-dark(#5f677d,#a3a9c4);
 --rule:light-dark(#e5e7f1,#272b48); --card:light-dark(#fff,#151832);
 --teal:light-dark(#6d38e8,#a78bfa); --teal-deep:light-dark(#5524c4,#c4b5fd);
 --teal-soft:light-dark(#f0ebff,#1f1c40);
 --warn:light-dark(#8a5300,#f1b860); --bad:light-dark(#b3261e,#ff8f86);
 --grad:linear-gradient(120deg,#b32ad6,#6d38e8 48%,#2a62ea);
 --shadow:0 10px 30px -14px rgba(70,40,160,.28),0 2px 6px -2px rgba(40,30,100,.08);}
```
Token names `--teal*` are historical; they carry the brand accent. For a new brand change only the accent hexes and `--grad`, derived from the logo.

## Components (Tailwind `@layer components`)
`.card` (radius 20, border, shadow) · `.chip` / `.chip-warn` / `.chip-bad` · `.btn` (gradient) · `.btn-outline` · `.btn-white` (on hero) · `.field` · `.label` · `.meter` (gradient fill) · `.hero` (gradient banner with two translucent circles) · `.grad-text`.

## Layout
- Header: logo mark + bold uppercase wordmark, right side theme toggle and user chip with gradient avatar.
- Phone: rounded bottom tab bar. Desktop: top tabs.
- Dashboard: headline sentence first ("The pilot has recovered 24% of its $7,500 training cost"), then KPI row, then chart, then per-person table, then "Needs attention" list.

## Logo handling
User logos arrive as JPEG with a white background. Crop the mark, convert white to alpha, save `public/logo-mark.png`, and also `src/app/icon.png` and `apple-icon.png`.
