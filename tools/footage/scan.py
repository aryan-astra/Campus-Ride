#!/usr/bin/env python3
"""Measure frame-to-frame changes in a local movie or a directory of <seconds>.png samples.

CSV goes to stdout. No footage, audio, or derivative images are written.
Requires Pillow and, for movie input, ffmpeg and ffprobe.
"""
import argparse
import csv
from decimal import Decimal
from pathlib import Path
import subprocess
import sys

from PIL import Image, ImageChops, ImageStat

SIZE = (64, 36)


def samples(path):
    files = sorted(path.glob("*.png"), key=lambda p: Decimal(p.stem))
    for filename in files:
        with Image.open(filename) as frame:
            yield Decimal(filename.stem), frame.convert("RGB").resize(SIZE, Image.Resampling.BOX)


def movie(path):
    # Read decoded frame timestamps instead of inferring a constant frame rate.
    query = ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_frames",
             "-show_entries", "frame=best_effort_timestamp_time", "-of", "csv=p=0", str(path)]
    lines = subprocess.check_output(query, text=True).splitlines()
    times = [Decimal(first) for line in lines if (first := line.partition(",")[0].strip())]
    w, h = SIZE
    args = ["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", str(path),
            "-map", "0:v:0", "-vf", f"scale={w}:{h}:flags=area", "-fps_mode", "passthrough",
            "-pix_fmt", "rgb24", "-f", "rawvideo", "pipe:1"]
    with subprocess.Popen(args, stdout=subprocess.PIPE) as decoder:
        for t in times:
            data = decoder.stdout.read(w * h * 3)
            if len(data) != w * h * 3:
                raise ValueError(f"No complete frame for timestamp {t}")
            yield t, Image.frombytes("RGB", SIZE, data)
        if decoder.stdout.read(1):
            raise ValueError("More decoded frames than timestamps")
        if decoder.wait():
            raise RuntimeError("Decoding failed")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("--fps", type=Decimal, help="Expected rate of PNG samples, used to detect gaps")
    args = parser.parse_args()
    folder = args.source.is_dir()
    if folder and (args.fps is None or args.fps <= 0):
        parser.error("Positive --fps required for timestamped PNG samples")
    writer = csv.writer(sys.stdout)
    writer.writerow(["index", "seconds", "gap_before", "mean_luma", "rgb_change"])
    previous = last_time = None
    frames = samples(args.source) if folder else movie(args.source.resolve(strict=True))
    for i, (t, frame) in enumerate(frames):
        gap = folder and last_time is not None and (t - last_time) * args.fps > Decimal("1.5")
        change = ""
        if previous is not None and not gap:
            delta = ImageChops.difference(frame, previous)
            change = round(sum(ImageStat.Stat(delta).mean) / 3, 3)
        writer.writerow([i, t, int(gap), round(ImageStat.Stat(frame.convert("L")).mean[0], 3), change])
        last_time, previous = t, frame
    if previous is None:
        parser.error("Source contains no frames")


if __name__ == "__main__":
    main()
