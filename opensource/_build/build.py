#!/usr/bin/env python3
"""Generates /opensource/index.html and the per-plug-in pages.

Edit the PLUGINS list below, then run:  python3 opensource/_build/build.py
(The _build folder is ignored by GitHub Pages/Jekyll, so it is not published.)
"""
import html, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # .../opensource
OWNER = "nagualcode"
SITE = "https://jardimsonoro.com/opensource/"

CATS = [  # key, label, colour token
    ("synth", "Synthesizers"),
    ("vocal", "Vocals"),
    ("fx", "Effects"),
    ("master", "Mastering"),
    ("tool", "Studio tools"),
]
CAT_LABEL = dict(CATS)

PLUGINS = [
    dict(repo="youth106", name="Youth106", cat="synth", origin="Roland Juno-106", year="1984",
         kind="Polyphonic synthesizer", formats="AU · VST3 · CLAP",
         short="The Juno-106: one oscillator, one filter and that chorus.",
         about=["Youth106 is an emulation of the Roland Juno-106, the six-voice workhorse behind four decades of pads, basses and arpeggios.",
                "It has one DCO, a high-pass filter, the resonant VCF, a simple envelope, the arpeggiator and the chorus. It's simple enough to learn in an afternoon."],
         ad=dict(layout="b", headline="Born in 1984. Still out every night.",
                 alt="An elderly woman roller-skating down a seaside boardwalk at sunset, arms outstretched",
                 body=["Some instruments age. This one just collects more records. The Juno-106 has played the pads, basses and late-night arpeggios of four decades and shows no sign of going home early.",
                       "Youth106 recreates it with one oscillator, one beautiful filter and the chorus that made the whole thing glow.",
                       "It's simple enough to learn in an afternoon and good enough to keep for the rest of your life. Press Chorus II. Everybody does."],
                 cap="Chorus II pressed, obviously.", what="Polyphonic synthesizer after the Roland Juno-106.")),
    dict(repo="soundhack3000", name="SoundHack3000", cat="fx", origin="Tom Erbe's SoundHack", year="1991",
         kind="Spectral processors", formats="Standalone · AU · VST3 · CLAP",
         short="Tom Erbe's SoundHack: seven spectral machines behind one selector.",
         about=["SoundHack3000 brings Tom Erbe's SoundHack, the spectral toolbox of generations of electroacoustic composers, to today's hosts. Its seven processors share one window: a phase vocoder with spectral freeze, Polansky and Erbe's spectral mutation, per-bin dynamics, steady-state and transient extraction, binaural placement on the MIT KEMAR head, spectral convolution and windowed-sinc varispeed.",
                "It is a port of Erbe's own MIT-licensed C code, quirks included, with click-free switching between the modules, a FREEZE button and a PANIC reset."],
         ad=dict(layout="a", headline="Seven spectral machines. One window.",
                 alt="SoundHack3000's interface",
                 body=["SoundHack shaped how a generation listened inside the FFT.",
                       "SoundHack3000 ports its processors from the original C code and puts them one click apart."],
                 cap="Seven spectral processors, one selector.", what="Spectral processors after Tom Erbe's SoundHack.")),
    dict(repo="th0nk3000", name="th0nk3000", cat="fx", origin="Audio Ease Th0nk", year="1996",
         kind="Granular collider", formats="Standalone · AU · VST3 · CLAP",
         short="The cult Mac OS 9 granular app, reverse-engineered and back.",
         about=["th0nk3000 is a reverse-engineered recreation of Audio Ease's 1996 Mac OS 9 app Th0nk. It takes any sample, breaks it into grains and collides them into new, unpredictable material.",
                "It runs as a standalone app or as a plug-in, with density, pitch, pan and source lanes and a seed you can lock."],
         ad=dict(layout="a", headline="Nobody knows what happens next. Not even us.",
                 alt="A china plate frozen mid-shatter above a dinner table",
                 body=["In 1996 a little Mac program took any sound you gave it, smashed it into grains and rebuilt it in ways no one could predict. People loved it. Then the operating system it ran on disappeared.",
                       "th0nk3000 is a reverse-engineered recreation of Audio Ease's cult Th0nk, back as a modern app and plug-in. This time the source is open, so it can't vanish again.",
                       "Drop in a sample and press the button. Each press gives you a different collision, and some of them will end up on your record."],
                 cap="Results may vary. Wildly.", what="Granular collider. Standalone and plug-in.")),
    dict(repo="magnitude", name="Magnitude", cat="master", origin="PRESSURE plug-in", year="2006",
         kind="Upward compressor", formats="AU · VST3 · CLAP",
         short="Upward mastering compressor: lifts the quiet, leaves the peaks.",
         about=["Magnitude is an upward compressor for mastering. Instead of pushing the peaks down, it raises the low-level detail underneath them, so you get density without pumping.",
                "It descends from PRESSURE, the 2006 plug-in by Tom & Jeremy Gersic, and was rebuilt in Rust with look-ahead, colour, sidechain HPF and an HQ mode."],
         ad=dict(layout="b", headline="It lifts the quiet. It leaves the loud alone.",
                 alt="A single hot-air balloon rising over a misty valley at dawn",
                 body=["Most compressors make a mix louder by pushing the peaks down. Magnitude works the other way round: it lifts the detail underneath them.",
                       "Room tone, reverb tails and the breath before a line all come up into the light, while the peaks stay exactly where you left them. You get density without pumping.",
                       "It's a descendant of PRESSURE, the 2006 plug-in by Tom and Jeremy Gersic, reborn in Rust."],
                 cap="Upward compression for the mastering chain.", what="Upward mastering compressor.")),
    dict(repo="sunbliss", name="Sunbliss", cat="master", origin="", year="",
         kind="Clipper · soft saturation", formats="AU · VST3 · CLAP",
         short="Converter-style mastering clipper and soft saturation.",
         about=["Sunbliss is a mastering clipper and soft saturator that behaves like an overloaded A/D converter. It has several clipper modes, a soft-saturation stage, oversampling up to Extra Pristine, and converter features such as word length, dither and noise shaping.",
                "It's a study project: every curve was derived by measuring audio and reading public manuals, and the method is documented in the repository."],
         ad=dict(layout="a", headline="Loud is a lovely place to spend the summer.",
                 alt="Studio headphones on a striped beach towel next to sun cream and sunglasses",
                 body=["There's a particular kind of loud that only happens when an analogue-to-digital converter is pushed a little past polite. It's dense and warm, and strangely it never sounds broken.",
                       "Sunbliss is a mastering clipper and soft saturator built to behave exactly like that. Every curve came from measuring real audio and reading public manuals, and the method is documented on GitHub.",
                       "Turn it up and the record gets louder and warmer, not uglier."],
                 cap="Converter-style clipping and soft saturation.", what="Converter-style clipper and soft saturation.")),
    # ---- Audio Ease classics, rebuilt from the original binaries (bundle repos: one id per plug-in) ----
    dict(repo="nautilus3000", id="riverrun3k", asset="riverrun", name="RiverRun3K", cat="fx", origin="Audio Ease Riverrun", year="2000",
         kind="Granular synthesizer", formats="AU · VST3 · CLAP",
         short="Audio Ease's granular river, rebuilt bit for bit from the binary.",
         about=["RiverRun3K is Audio Ease's Riverrun, rebuilt in Rust from the original machine code. It freezes a few seconds of sound and plays it back as thousands of tiny grains, each with its own envelope, pitch and place in the stereo field.",
                "The original runs in an emulator next to the new engine, and their output matches bit for bit."],
         ad=dict(layout="a", headline="Say one word. It comes back as weather.",
                 alt="A man on a cliff shouting into the wind, his breath turning into a cloud of spray",
                 body=["In 2000 a small Dutch company sold a plug-in that froze a few seconds of sound and then threw it at you as thousands of tiny grains. Its about box thanked Barry Truax, the composer who first made granular synthesis run in real time.",
                       "RiverRun3K was rebuilt from the original machine code. The old binary runs in an emulator next to the new engine, and the two agree on every sample.",
                       "Freeze a voice, let the glass walk across it and pick a chord. One sentence turns into a choir, a drone or a storm."],
                 cap="The input screen, the grain glass and the keyboard.", what="Real-time granular synthesizer after Audio Ease Riverrun.")),
    dict(repo="nautilus3000", id="deepphasenine3k", asset="deepphasenine", name="DeepPhaseNine3K", cat="fx", origin="Audio Ease Deep Phase Nine", year="2000",
         kind="24-notch phaser", formats="AU · VST3 · CLAP",
         short="Up to 24 notches per channel, from Audio Ease's Deep Phase Nine.",
         about=["DeepPhaseNine3K is Audio Ease's Deep Phase Nine, rebuilt from the original binary: up to 24 notches per channel, a beat-synced LFO with one-shot sweeps, and the original look-ahead limiter.",
                "Its output matches the original bit for bit."],
         ad=dict(layout="b", headline="Eight times more phaser than anyone asked for.",
                 alt="A spiral staircase seen from above, repeating down into darkness",
                 body=["A classic phaser sweeps three notches through your sound. In 2000 Audio Ease decided twenty-four per channel was a better number, then added a limiter so the resonance couldn't hurt anybody.",
                       "DeepPhaseNine3K is rebuilt from the original binary and checked against it bit for bit, beat-synced LFO and one-shot sweeps included.",
                       "Push the feedback to the edge and the notches start to sing. The look-ahead limiter keeps them from screaming."],
                 cap="Both channels' notches, plotted live.", what="24-notch phaser after Audio Ease Deep Phase Nine.")),
    dict(repo="nautilus3000", id="periscope3k", asset="periscope", name="Periscope3K", cat="master", origin="Audio Ease PeriScope", year="2000",
         kind="Zoomable 32-band EQ", formats="AU · VST3 · CLAP",
         short="32 zoomable linear-phase bands, with the spectrum behind the faders.",
         about=["Periscope3K is Audio Ease's PeriScope, rebuilt from the original binary. Two needles set the range, and thirty-two linear-phase bands spread out between them, over a live spectrum.",
                "Its output matches the original bit for bit."],
         ad=dict(layout="a", headline="It can take one whistle out of a whole orchestra.",
                 alt="A conductor in tails raising a single finger to his lips in front of a full orchestra",
                 body=["Most equalizers give you knobs at fixed frequencies. PeriScope gave you two needles: put them anywhere, and thirty-two razor-sharp bands spread out between them.",
                       "Periscope3K is rebuilt from the 2000 binary and matches it bit for bit. It's linear-phase, so cutting a band never smears the sound around it.",
                       "Zoom into 20 to 400 Hz to sort out the bass, or pull a 10 Hz slice out of 3 kHz to remove a whistle. You watch the spectrum while you do it."],
                 cap="Thirty-two faders over the live spectrum.", what="Zoomable 32-band EQ after Audio Ease PeriScope.")),
    dict(repo="rocketscience3000", id="roger3k", asset="roger", name="Roger3K", cat="fx", origin="Audio Ease Roger", year="2001",
         kind="Vowel filter", formats="AU · VST3 · CLAP",
         short="A vowel filter with three voices that babbles in tempo.",
         about=["Roger3K is Audio Ease's Roger, rebuilt from the original binary: ten vowels in the voices of a man, a woman and a child, glides between them, and an Auto mode that babbles in time with the song.",
                "Its output matches the original bit for bit."],
         ad=dict(layout="b", headline="Meet Roger, Patty and Cindy. They'll say anything.",
                 alt="A 1950s family of three on a sofa, all with their mouths wide open in the same vowel",
                 body=["In 1952 two scientists measured the vowels of men, women and children. Fifty years later Audio Ease put their numbers in a plug-in and gave the voices names: Roger, Patty and Cindy.",
                       "Roger3K is rebuilt from the original binary and checked against it bit for bit, down to the original's typo in the value of two pi.",
                       "Run a synth pad through it and it starts to talk. Switch on Auto and the family babbles in time with your song."],
                 cap="The mouth: the vowel chart and the live filter.", what="Vowel filter after Audio Ease Roger.")),
    dict(repo="rocketscience3000", id="follo3k", asset="follo", name="Follo3K", cat="fx", origin="Audio Ease Follo", year="2001",
         kind="Envelope-driven resonator", formats="AU · VST3 · CLAP",
         short="A resonant band that follows how hard you play.",
         about=["Follo3K is Audio Ease's Follo, rebuilt from the original binary: one resonant band whose frequency follows the level of the input, between a resting and a peak frequency you set.",
                "Its output matches the original bit for bit."],
         ad=dict(layout="a", headline="The harder you play, the higher it goes.",
                 alt="A circus strongman swinging a hammer at a high striker, the puck flying towards the bell",
                 body=["Follo listens to how loud you are and moves a single resonant band to match. Play softly and it rests on the yellow slider. Dig in and it jumps to the blue one.",
                       "Follo3K is rebuilt from the 2001 binary and verified bit for bit against it.",
                       "Use it as an auto-wah on a guitar. Or set both sliders low and narrow, and every kick turns into a thump of resonating bass."],
                 cap="Two sliders, one ball, one band.", what="Envelope-driven band booster after Audio Ease Follo.")),
    dict(repo="rocketscience3000", id="orbit3k", asset="orbit", name="Orbit3K", cat="fx", origin="Audio Ease Orbit", year="2001",
         kind="Flight path simulator", formats="AU · VST3 · CLAP",
         short="A sound flying around a virtual room, with real Doppler.",
         about=["Orbit3K is Audio Ease's Orbit, rebuilt from the original binary: a sound source moving in a virtual room, heard through up to five orders of wall reflections, each with its own delay and Doppler shift.",
                "Its output matches the original bit for bit."],
         ad=dict(layout="b", headline="Hear it fly past. Then hear the walls.",
                 alt="A paper aeroplane caught mid-flight in a long empty ballroom, its shadow on the parquet",
                 body=["Orbit puts your sound in a room and lets it fly. Every reflection off every wall reaches each ear with its own delay, its own loudness and its own Doppler shift.",
                       "Orbit3K is rebuilt from the 2001 binary and matches it bit for bit, from the mirror images in the walls to the path-finding routine its programmers called “man with dog”.",
                       "Click a path and it follows. Draw an ellipse and it circles you. Or set it loose, which the manual described as Buck Rogers on LSD."],
                 cap="The room from above: walls, mirror images and the flight path.", what="Flight path simulator after Audio Ease Orbit.")),
]

e = html.escape
gh = lambda r: f"https://github.com/{OWNER}/{r}"
GH_ICON = '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>'
DL_ICON = '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M7 1h2v8.2l2.8-2.8 1.4 1.4L8 13 2.8 7.8l1.4-1.4L7 9.2z"/><path d="M2 14h12v2H2z"/></svg>'

FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'


def head(title, desc, url, image, css, extra_fonts, canonical=None, jsonld=None, og_type="website"):
    canon = f'<link rel="canonical" href="{canonical}">\n' if canonical else ""
    ld = "".join(f'<script type="application/ld+json">{json.dumps(j, ensure_ascii=False)}</script>\n' for j in (jsonld or []))
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
{canon}<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:type" content="{og_type}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{image}">
<meta property="og:site_name" content="Jardim Sonoro">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico">
{FONTS}
<link href="https://fonts.googleapis.com/css2?{extra_fonts}&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{css}">
{ld}</head>
"""


# ---------------------------------------------------------------- /opensource
# Words that take over the screen when the highlighted term in each plug-in is hovered / tapped.
WORDS = {
    "velvet73": ["bark", "bell", "tines", "1975"],
    "apolo9": ["skin", "organism", "drone", "FM"],
    "apolo11": ["chords", "TAME", "RETUNE", "1969"],
    "dendron": ["neurons", "sing", "growl", "evolve"],
    "tyrell80": ["brass", "ribbon", "1977", "rain"],
    "obxtra": ["arenas", "unison", "brass", "1979"],
    "shizuoka7": ["bells", "e-piano", "FM", "1983"],
    "youth106": ["chorus", "pads", "arps", "1984"],
    "zynabre": ["ADD", "SUB", "PAD", "abre"],
    "buenovox": ["in tune", "natural", "human"],
    "muchovox": ["thirds", "fifths", "choir"],
    "sideral": ["primes", "orbit", "eclipse", "drift"],
    "mutante": ["dub", "sweep", "light", "1974"],
    "th0nk3000": ["grains", "chance", "collide"],
    "soundhack3000": ["spectra", "freeze", "mutate", "1991"],
    "magnitude": ["lift", "detail", "density"],
    "sunbliss": ["loud", "warm", "summer"],
    "liveremote": ["REC", "far away", "alone"],
    "riverrun3k": ["grains", "river", "freeze", "2000"],
    "deepphasenine3k": ["notches", "sweep", "whistle", "2000"],
    "periscope3k": ["zoom", "32 bands", "phase", "2000"],
    "roger3k": ["vowels", "babble", "Roger", "2001"],
    "follo3k": ["wah", "follow", "thump", "2001"],
    "orbit3k": ["Doppler", "walls", "fly-by", "2001"],
}
FACTS = {'velvet73': ['73 or 88 tines · hammers, tone bars, pickups', 'Into a Twin Reverb or a Leslie 147 · 14 presets'],
    'apolo9': ['8 CD4093 voices · skin-conductance sensors', '2 PT2399s simulated bit by bit · 19 presets, from drones to harsh noise'],
    'apolo11': ['8 voice cards · self-tuning · TAME from polite to feral', '2 PT2399s simulated bit by bit · 48 presets in 8 drawers'],
    'dendron': ['6 analogue neurons · 6 webs · tuned to the key', '24 gene pools, 18 of them inherited · 23 presets'],
    'sideral': ['21 programs in 5 constellations', 'Prime-length lines · loops locked to the host bars'],
    'tyrell80': ['8 voices, two complete synth lines each', '75 presets, incl. the 22 factory tones'],
    'obxtra': ['Up to 32 voices', '613 presets, incl. the OB-Xa factory bank'],
    'shizuoka7': ['6 operators · 32 algorithms', '41 cartridges · 1,312 voices built in'],
    'youth106': ['6 voices (8 or 10 optional)', '299 presets, incl. all 128 Juno-106 patches'],
    'zynabre': ['16 parts × 16 kit items', '1,517 instruments in 42 banks'],
    'buenovox': ['Natural, Classic and Hard modes', 'Key + 12 scales, MIDI target or MIDI scale'],
    'muchovox': ['Up to 4 harmony voices (8 with Double)', 'Chord, scale, MIDI chord or MIDI notes'],
    'mutante': ['2 × six-stage optical phasers', '3 routings: In A, Out A, In B'],
    'soundhack3000': ['PVOC, MUTATE, DYNAMICS, EXTRACT, BINAURAL, CONVOLVE, VARISPEED', "From Tom Erbe's MIT-licensed C code"],
    'th0nk3000': ['7 grain parameters scored over 20 minutes', 'Standalone app + plug-in, live input'],
    'magnitude': ['Look-ahead 0–100 ms', '4× oversampled HQ mode · 10 presets'],
    'sunbliss': ['Classic, Modern and Hard clippers', 'HPDF dither, NS1–NS4 noise shaping'],
    'liveremote': ['Session, Arrangement, mixer and REC screen', 'Ableton Live 11 · nothing to install on the phone'],
    'riverrun3k': ['Up to 2,000 grains a second · 23 pitch grids', 'Bit-identical to the original: 57 of 57 tests'],
    'deepphasenine3k': ['Up to 24 notches per channel · beat sync', 'Bit-identical to the original: 39 of 39 tests'],
    'periscope3k': ['32 linear-phase bands between two needles', 'Bit-identical to the original: 28 of 28 tests'],
    'roger3k': ['10 vowels × 3 voices · Auto babble in tempo', 'Bit-identical to the original: 55 of 55 tests'],
    'follo3k': ['One band, 20 Hz to 10 kHz, driven by the level', 'Bit-identical to the original: 41 of 41 tests'],
    'orbit3k': ['61 reflection paths per ear · Doppler', 'Bit-identical to the original: 39 of 39 tests']}


TYPED = [
    "Open-source instruments & effects.",
    "Circuit-modelled from service manuals.",
    "Instrumentos abertos, feitos no Brasil.",
    "オープンソースの楽器",
    "Des instruments à code ouvert.",
    "Test it. Break it. Fix it.",
    "Pull requests welcome.",
    "音の庭、オープンソース",
    "Written in Rust, with love.",
]


def loop(text, words=None):
    return f'<span class="loopCol">{e(text)}</span>'



def fmt_time(sec):
    sec = int(round(sec))
    return f"{sec // 60}:{sec % 60:02d}"


def demo_html(repo):
    """Waveform player for audio/demos/<repo>.mp3 (made by _build/demos.py), if one exists."""
    j = os.path.join(ROOT, "demos", repo + ".json")
    if not os.path.exists(j):
        return ""
    d = json.load(open(j))
    pk = d["peaks"]
    bars = "".join(f'<rect x="{i * 2}" y="{20 - v * 19:.2f}" width="1.2" height="{max(v * 38, .6):.2f}"/>' for i, v in enumerate(pk))
    svg = f'<svg viewBox="0 0 {len(pk) * 2} 40" preserveAspectRatio="none" aria-hidden="true">{bars}</svg>'
    return f"""
      <div class="demo" data-src="/opensource/demos/{d.get('file', repo + '.mp3')}">
        <button class="play" type="button" aria-label="Play the {e(d['piece'])} demo"><span class="i-play"></span></button>
        <div class="wave" role="slider" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">{svg}<div class="prog">{svg}</div></div>
        <p class="cap">{e(d['piece'])} <span class="dim">{('· preset ' + e(d['sound']) + ' ') if d.get('sound') else ''}· <span class="time">{fmt_time(d['duration'])}</span></span></p>
      </div>"""


def pid(p):
    return p.get("id", p["repo"])


def ordered():
    """Plug-ins in menu order with their category label (the number is only an internal index)."""
    out, n = [], 0
    for key, label in CATS:
        for p in PLUGINS:
            if p["cat"] == key:
                n += 1
                out.append((p, f"{n:02d}", label))
    return out


def page_url(p):
    return f"{SITE}{pid(p)}/"


def describe(p):
    """A search-snippet sized description: the short line plus the start of the story."""
    d = p["short"] + " " + p["about"][0]
    if len(d) > 158:
        d = d[:155].rsplit(" ", 1)[0].rstrip(",.;:") + "…"
    return d


def card_html(p, num, label, open_detail):
    r, repo = pid(p), p["repo"]
    asset_attr = f' data-asset="{p["asset"]}"' if p.get("asset") else ""
    state = " open" if open_detail else ""
    expanded = "true" if open_detail else "false"
    tag = "h2"
    detail = detail_html(p, num, label) if open_detail else ""
    return f"""
    <article class="plug{state}" id="{r}" data-repo="{repo}" data-cat="{p['cat']}"{asset_attr}>
      <a class="card" href="/opensource/{r}/" aria-expanded="{expanded}" aria-controls="d-{r}">
        <span class="thumb"><img src="/opensource/shots/{r}-800.webp" alt="{e(p['name'])} interface" loading="lazy" decoding="async"></span>
        <span class="meta"><span class="kind">{e(label)}</span></span>
        <{tag} class="cname">{e(p['name'])}</{tag}>
        <span class="short">{e(p['short'])}</span>
      </a>{detail}
    </article>"""


def detail_html(p, num, label):
    r, a, repo = pid(p), p["ad"], p["repo"]
    ref = f'{p["origin"]}{", " + p["year"] if p["year"] else ""}' if p["origin"] else p["kind"]
    body = "".join(f"<p>{e(t)}</p>" for t in p["about"])
    kind_li = f"<li>_ {e(p['kind'])}</li>" if p["origin"] else ""
    return f"""
      <div class="detail" id="d-{r}">
        <a class="close" href="/opensource/" aria-label="Close {e(p['name'])} and return to all plug-ins">&times;</a>
        <h4>{e(label)}</h4>
        <h1 class="name">{e(p['name'])}</h1>
        <p class="headline">{e(p['short'])}</p>
        <div class="cols">
          <div class="text">{body}</div>
          <div class="aside">
            <p class="tagline">{loop('“' + a['headline'].strip('“”') + '”', WORDS.get(r, [p['name']]))}</p>
            <ul class="specs">
              <li>_ {e(ref)}</li>
              {kind_li}
              {''.join(f"<li>_ {e(f)}</li>" for f in FACTS.get(r, []))}
            </ul>
          </div>
        </div>
        <figure class="ui"><img src="/opensource/shots/{r}-800.webp" srcset="/opensource/shots/{r}-800.webp 800w, /opensource/shots/{r}-1600.webp 1600w" sizes="(max-width:900px) 100vw, 70vw" alt="{e(p['name'])} interface" loading="lazy"></figure>{demo_html(r)}
        <div class="get">
          <div class="get-head">
            <span class="get-label">Download</span>
          </div>
          <div class="dls">
            <a class="dl" data-os="mac" href="{gh(repo)}/releases/latest">macOS</a>
            <a class="dl" data-os="linux" href="{gh(repo)}/releases/latest">Linux</a>
            <a class="dl" data-os="win" href="{gh(repo)}/releases/latest">Windows</a>
            <a class="dl" href="{gh(repo)}">Source code</a>
          </div>
          <p class="ver" data-ver>Latest release on GitHub</p>
        </div>
      </div>"""


ORG = {"@type": "Organization", "name": "Jardim Sonoro", "url": "https://jardimsonoro.com/"}


def app_ld(p):
    return {
        "@context": "https://schema.org", "@type": "SoftwareApplication",
        "name": p["name"], "url": page_url(p), "description": describe(p),
        "image": f"{SITE}shots/{pid(p)}-1600.webp",
        "applicationCategory": "MultimediaApplication", "applicationSubCategory": p["kind"],
        "operatingSystem": "macOS, Windows, Linux", "isAccessibleForFree": True,
        "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
        "author": ORG, "publisher": ORG, "sameAs": [gh(p["repo"])],
    }


INDEX_TITLE = "Jardim Sonoro: Open Source — audio plug-ins"
INDEX_DESC = ("Open-source audio plug-ins for macOS, Windows and Linux: a Juno-106, Tom Erbe's SoundHack, the granular th0nk, "
              "Audio Ease classics rebuilt bit for bit from their binaries, and mastering tools. Written in Rust.")


def page(selected=None):
    items = ordered()
    chips = '<button class="chip on" type="button" data-cat="all" aria-pressed="true">All <span>{}</span></button>'.format(len(items))
    for key, label in CATS:
        n = sum(1 for p, _, _ in items if p["cat"] == key)
        if n:
            chips += f'<button class="chip" type="button" data-cat="{key}" aria-pressed="false">{e(label)} <span>{n}</span></button>'
    cards = "".join(card_html(p, num, label, p is selected) for p, num, label in items)

    if selected:
        p = selected
        what = p["ad"]["what"].rstrip(".")
        title = f"{p['name']} — {what}"
        if len(title) < 62:
            title += " | Jardim Sonoro"
        desc = describe(p)
        url = page_url(p)
        image = f"{SITE}shots/{pid(p)}-1600.webp"
        crumbs = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Jardim Sonoro", "item": "https://jardimsonoro.com/"},
            {"@type": "ListItem", "position": 2, "name": "Open Source", "item": SITE},
            {"@type": "ListItem", "position": 3, "name": p["name"], "item": url}]}
        ld = [app_ld(p), crumbs]
        logo_tag, og = "p", "product"
    else:
        title, desc = INDEX_TITLE, INDEX_DESC
        url, image = SITE, SITE + "shots/og.jpg"
        ld = [{"@context": "https://schema.org", "@type": "CollectionPage", "name": "Jardim Sonoro Open Source", "url": SITE,
               "description": desc, "publisher": ORG,
               "mainEntity": {"@type": "ItemList", "numberOfItems": len(items), "itemListElement": [
                   {"@type": "ListItem", "position": i + 1, "url": page_url(q), "name": q["name"]} for i, (q, _, _) in enumerate(items)]}}]
        logo_tag, og = "h1", "website"

    out = head(title, desc, url, image, "/opensource/style.css?v=20261114c",
               "family=Ubuntu:ital,wght@0,300;0,400;0,500;0,700;1,400", canonical=url, jsonld=ld, og_type=og) + f"""<body{' class="has-open"' if selected else ''}>

<header class="header">
  <nav class="nav"><{logo_tag} class="logo"><a href="/">Jardim Sonoro</a><a href="/opensource/"><span class="badge">Open Source</span></a></{logo_tag}></nav>
</header>

<main>
  <section class="about" id="about">
    <h4>About</h4>
    <p class="lead">An <mark class="hl hl-1">Electroacoustic Garden</mark> for <mark class="hl hl-2">synthesis</mark> and <mark class="hl hl-3">transformation</mark> of sound. <span class="quiet">Open source.</span></p>
  </section>

  <nav class="filters" aria-label="Filter plug-ins by kind">{chips}</nav>

  <div class="grid" id="plugins" data-title="{e(INDEX_TITLE)}" data-desc="{e(INDEX_DESC)}">{cards}
  </div>

  <section id="footer" class="bottom">
    <div class="social-icons">
      <a href="https://www.instagram.com/jardimsonoro.rio" aria-label="Instagram"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="#aaa" viewBox="0 0 24 24"><path d="M12 2.2c3.2 0 3.6 0 4.8.1 1.2.1 2 .2 2.4.4.5.2.9.4 1.3.8s.6.8.8 1.3c.2.4.3 1.2.4 2.4.1 1.2.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 1.2-.2 2-.4 2.4-.2.5-.4.9-.8 1.3s-.8.6-1.3.8c-.4.2-1.2.3-2.4.4-1.2.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-1.2-.1-2-.2-2.4-.4a3.7 3.7 0 01-2.1-2.1c-.2-.4-.3-1.2-.4-2.4C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8c.1-1.2.2-2 .4-2.4A3.7 3.7 0 014.8 2.3c.4-.2 1.2-.3 2.4-.4C8.4 2.2 8.8 2.2 12 2.2zm0 1.8c-3.1 0-3.5 0-4.7.1-1 .1-1.6.2-2 .3a2 2 0 00-1.1 1.1c-.1.4-.2 1-.3 2-.1 1.2-.1 1.6-.1 4.7s0 3.5.1 4.7c.1 1 .2 1.6.3 2a2 2 0 001.1 1.1c.4.1 1 .2 2 .3 1.2.1 1.6.1 4.7.1s3.5 0 4.7-.1c1-.1 1.6-.2 2-.3a2 2 0 001.1-1.1c.1-.4.2-1 .3-2 .1-1.2.1-1.6.1-4.7s0-3.5-.1-4.7c-.1-1-.2-1.6-.3-2a2 2 0 00-1.1-1.1c-.4-.1-1-.2-2-.3-1.2-.1-1.6-.1-4.7-.1zM12 6.5a5.5 5.5 0 110 11 5.5 5.5 0 010-11zm0 1.8a3.7 3.7 0 100 7.4 3.7 3.7 0 000-7.4zm5.4-1.9a1.3 1.3 0 110 2.6 1.3 1.3 0 010-2.6z"/></svg></a>
      <a href="https://x.com/jardimsonoro" aria-label="Twitter"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="#aaa" viewBox="0 0 24 24"><path d="M22.25 2l-7.56 8.87L23.5 22h-5.25l-5.83-6.88L6.5 22H.5l8.14-9.55L.5 2h5.25l5.25 6.18L17.5 2z"/></svg></a>
    </div>
    <p>© 2026 <a href="https://jardimsonoro.com">Jardim Sonoro</a> · Rio de Janeiro, Brasil.</p>
    <p class="fine">Open source, provided as-is. See each repository for its license. Product names are trademarks of their owners, used only to describe what each project models. No affiliation.</p>
  </section>
</main>


<div class="fixedBg" id="fixedBg" aria-hidden="true"><div class="container"></div></div>

<script src="/opensource/app.js?v=20261114" defer></script>
</body>
</html>
"""
    return out


def build_index():
    open(os.path.join(ROOT, "index.html"), "w").write(page())
    for p, _, _ in ordered():
        d = os.path.join(ROOT, pid(p))
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, "index.html"), "w").write(page(p))


def build_sitemap():
    """Writes the /opensource URLs into indexmap.xml (the static tail the blog publisher appends)
    and into the current sitemap.xml, between markers."""
    import datetime, re
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S+00:00")
    urls = [(SITE, "0.9")] + [(page_url(p), "0.8") for p, _, _ in ordered()]
    block = "<!-- audio:begin -->\n" + "".join(
        f"<url>\n  <loc>{u}</loc>\n  <lastmod>{now}</lastmod>\n  <changefreq>monthly</changefreq>\n  <priority>{pr}</priority>\n</url>\n"
        for u, pr in urls) + "<!-- audio:end -->\n"
    site = os.path.dirname(ROOT)
    for name in ("indexmap.xml", "sitemap.xml"):
        path = os.path.join(site, name)
        if not os.path.exists(path):
            continue
        s = open(path).read()
        s = re.sub(r"<!-- audio:begin -->.*?<!-- audio:end -->\n", "", s, flags=re.S)
        i = s.rfind("</urlset>")
        s = s[:i] + block + "\n" + s[i:]
        open(path, "w").write(s)


OLD = ["velvet73", "apolo9", "apolo11", "dendron", "tyrell80", "obxtra", "shizuoka7", "zynabre", "buenovox", "muchovox", "sideral", "mutante", "liveremote"]


def redirect(to):
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Moved</title>
<link rel="canonical" href="https://jardimsonoro.com{to}"><meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url={to}"><script>location.replace("{to}" + location.hash)</script></head>
<body><p><a href="{to}">{to}</a></p></body></html>
"""


def build_redirects():
    """The old /audio/ addresses lead here: each plug-in to its page, the retired ones to the list."""
    old = os.path.join(os.path.dirname(ROOT), "audio")
    os.makedirs(old, exist_ok=True)
    open(os.path.join(old, "index.html"), "w").write(redirect("/opensource/"))
    for r in [pid(p) for p, _, _ in ordered()] + OLD:
        d = os.path.join(old, r)
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, "index.html"), "w").write(redirect(f"/opensource/{r}/" if r not in OLD else "/opensource/"))


if __name__ == "__main__":
    build_index()
    build_redirects()
    build_sitemap()
    print("built", len(PLUGINS), "plug-ins")
