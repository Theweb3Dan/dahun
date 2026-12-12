#!/usr/bin/env python3
"""Dáhùn demo video v1: teaser + narrated animated design mocks.
Visuals recreate verified live states; not a live screen capture."""
import json, subprocess, pathlib, textwrap
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
WORK = pathlib.Path("/tmp/dahun-demo"); WORK.mkdir(exist_ok=True)
W, H = 1920, 1080
INK=(16,24,40); ROYAL=(36,91,255); RED=(230,57,70); MIST=(220,230,247); WHITE=(255,255,255)
FONT="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_R="/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

SECTIONS=[
 dict(img="gallery-1-poster.png", eyebrow="01 · THE NAME", title="Dáhùn means “answer”",
   caption="A critical result isn't safe until somebody answers for it.",
   say="Dahun means answer in Yoruba. In a laboratory, a critical result isn't safe until somebody answers for it. This is Dahun, critical results, answered: a Forge app for Jira, built for the labs small teams actually run."),
 dict(img="pitch-onepager.png", eyebrow="02 · THE PROBLEM", title="Phone calls leave it unanswered",
   caption="Small labs · paper logs · no closed loop",
   say="Here is the problem. In small laboratories without a full hospital system, a critical result is phoned through and written in a paper log. If nobody picks up, nothing escalates, and nobody can prove who was told. Dahun closes that loop inside the Jira ticket the team already uses."),
 dict(img="gallery-3-panel.png", eyebrow="03 · THE CLOCK", title="Potassium 6.8 — clock running",
   caption="Owner named · backup named · SOP one click away · sample IDs only",
   say="A critical potassium result has been raised: six point eight millimoles per litre, sample S M P eight eight four one. The acknowledgement clock is already running. The responsible role is named, the backup is named, and the lab S O P is one click away in Confluence. Sample IDs only. No patient names anywhere in this system."),
 dict(img="gallery-3-panel.png", eyebrow="04 · READ-BACK", title="Wrong value: 5.8 ✗ refused",
   caption="“Read-back did not match. Loop stays open.” — deterministic code",
   say="To acknowledge, a human must read back the value. Watch the wrong value, five point eight: refused, recorded in the timeline, and the loop stays open. There is no click to dismiss, and no A I decides the match. It is deterministic code."),
 dict(img="gallery-2-dashboard.png", eyebrow="05 · ESCALATION", title="No answer? It escalates itself",
   caption="15 min → duty consultant · 30 min → duty manager",
   say="Nobody answered. On the sixty-times demo clock you can watch fifteen minutes pass: near-breach warning, then breach, and the loop escalates itself to the duty consultant, then the duty manager. Escalation is evaluated on every read, and a scheduled sweep runs every five minutes."),
 dict(img="gallery-3-panel.png", eyebrow="06 · ANSWERED", title="Correct read-back: 6.8 ✓",
   caption="Acknowledged → closed · every step in the timeline",
   say="Now the clinician answers, reads back six point eight, and only then does the loop close. Every step is in the timeline: raised, notified, the wrong read-back, the escalation, and the answer."),
 dict(img="gallery-2-dashboard.png", eyebrow="07 · OPEN LOOPS", title="Longest waiting first",
   caption="3 open loops · breaches flagged · median acknowledgement 9 min · audit export",
   say="The project page is the open-loops board: longest waiting first, breaches flagged, median acknowledgement time of nine minutes, and a one-click audit export of who was asked, who answered, and when."),
 dict(img="gallery-4-rovo.png", eyebrow="08 · ROVO AGENT", title="It reports. It cannot acknowledge.",
   caption="Read-only Rovo + MCP actions · find-sop returns the potassium SOP",
   say="The Rovo agent reports open loops and escalation ownership, and finds the potassium S O P in Confluence. The same read-only actions are exposed as M C P tools. But ask it to acknowledge a result and it refuses, because it cannot: there is no acknowledge action for an agent to call."),
 dict(img="devpost-thumbnail-1200x800.png", eyebrow="09 · FOR JUDGES", title="Install it and answer one yourself",
   caption="Production Forge app · sharing link · fictional demo data resets in one click",
   say="For judges: Dahun is deployed to production and shared with an installation link for Jira and Confluence. Install it, open the open-loops board, reset the fictional demo data, and try the wrong read-back yourself. It will refuse you, exactly as it should."),
]


def font(sz,bold=True): return ImageFont.truetype(FONT if bold else FONT_R, sz)

def compose(sec, idx):
    bg=Image.new("RGB",(W,H),MIST)
    # soft glow
    glow=Image.new("RGB",(W,H),(185,203,239)); glow=glow.filter(ImageFilter.GaussianBlur(120))
    bg=Image.blend(bg,glow,0.35)
    img=Image.open(ASSETS/sec["img"]).convert("RGB")
    # contain within upper area
    box=(W-160,H-300); img.thumbnail(box, Image.LANCZOS)
    x=(W-img.width)//2; y=36
    shadow=Image.new("RGBA",(W,H),(0,0,0,0)); sd=ImageDraw.Draw(shadow)
    sd.rounded_rectangle([x+8,y+14,x+img.width+8,y+img.height+14],28,fill=(16,24,40,70))
    bg.paste(Image.alpha_composite(bg.convert("RGBA"),shadow.filter(ImageFilter.GaussianBlur(18))).convert("RGB"),(0,0))
    bg.paste(img,(x,y))
    d=ImageDraw.Draw(bg)
    # lower third
    bar_y=H-262
    d.rounded_rectangle([90,bar_y,W-90,H-72],30,fill=INK)
    d.ellipse([112,bar_y+42,136,bar_y+66],fill=RED)
    d.text((152,bar_y+34),sec["eyebrow"],font=font(30),fill=(150,180,255))
    d.text((110,bar_y+76),sec["title"],font=font(54),fill=WHITE)
    d.text((112,bar_y+146),sec["caption"],font=font(32,False),fill=(205,216,240))
    out=WORK/f"frame{idx}.png"; bg.save(out); return out

def endcard():
    bg=Image.new("RGB",(W,H),INK); d=ImageDraw.Draw(bg)
    icon=Image.open(ASSETS/"icon-512.png").convert("RGBA"); icon.thumbnail((190,190))
    bg.paste(icon,((W-icon.width)//2,150),icon)
    lines=[("The agent reports. The human answers.",64,WHITE,430),
           ("Dáhùn — Critical results, answered.",54,(150,180,255),540),
           ("Built on Atlassian Forge · Codegeist 2026 · Fictional demo data",34,(205,216,240),660),
           ("Design visuals recreating verified live behaviour",28,(150,165,195),730)]
    for text,sz,col,yy in lines:
        f=font(sz,sz>40); tw=d.textlength(text,font=f); d.text(((W-tw)/2,yy),text,font=f,fill=col)
    out=WORK/"endcard.png"; bg.save(out); return out

KOKORO=None
def tts(text, idx):
    global KOKORO
    out=WORK/f"vo{idx}.wav"
    if not out.exists():
        if KOKORO is None:
            from kokoro_onnx import Kokoro
            KOKORO=Kokoro(str(pathlib.Path.home()/".cache/kokoro/kokoro-v1.0.onnx"),
                          str(pathlib.Path.home()/".cache/kokoro/voices-v1.0.bin"))
        import soundfile as sf
        samples,rate=KOKORO.create(text,voice="am_michael",speed=0.92,lang="en-us")
        sf.write(str(out),samples,rate)
        print(idx,"kokoro am_michael")
    dur=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(out)]))
    return out,dur

def segment(frame,audio,idx,pad=2.4):
    dur=audio[1]+pad; out=WORK/f"seg{idx}.mp4"; frames=int(dur*30)
    zoom="zoompan=z='min(1+0.00025*on,1.04)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=%d:s=1920x1080:fps=30"%frames
    subprocess.run(["ffmpeg","-y","-loop","1","-i",str(frame),"-i",str(audio[0]),
      "-filter_complex",f"[0:v]scale=2200:1238,{zoom}[v];[1:a]adelay=500|500,apad[a]",
      "-map","[v]","-map","[a]","-t",str(dur),"-c:v","libx264","-pix_fmt","yuv420p","-r","30","-c:a","aac","-ar","48000",str(out)],
      check=True,capture_output=True)
    return out,dur

segs=[]; total=10.0
for i,sec in enumerate(SECTIONS):
    a=tts(sec["say"],i); s,d=segment(compose(sec,i),a,i); segs.append(s); total+=d; print(i,round(d,1))
end_say="The agent reports. The human answers. Dahun, critical results, answered."
a=tts(end_say,99); s,d=segment(endcard(),a,99,pad=2.2); segs.append(s); total+=d
print("estimated total",round(total,1))

# normalize teaser
teaser=WORK/"teaser.mp4"
subprocess.run(["ffmpeg","-y","-i",str(ASSETS/"demo-teaser-1920x1080.mp4"),
 "-vf","scale=1920:1080,fps=30,format=yuv420p","-c:v","libx264","-c:a","aac","-ar","48000",str(teaser)],check=True,capture_output=True)
lst=WORK/"concat.txt"; lst.write_text("".join(f"file '{p}'\n" for p in [teaser]+segs))
out=ASSETS/"demo-video-v1-1920x1080.mp4"
subprocess.run(["ffmpeg","-y","-f","concat","-safe","0","-i",str(lst),"-c","copy",str(out)],check=True,capture_output=True)
print(out)
