"""Vidéo de la page (sans le son, sans la bande du bas) et ses deux images fixes. python video.py <dossier>"""
import subprocess, sys, cv2, imageio_ffmpeg
from fenetre import VIDEO, IPS, I0, K0, K1
O = sys.argv[1]; a = I0 + 2 * K0; n = 2 * (K1 - K0) + 1
subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-v", "error", "-ss", f"{(a - .5) / IPS:.4f}", "-i", VIDEO, "-frames:v", str(n), "-an",
                "-vf", "crop=1920:948:0:0", "-c:v", "libx264", "-preset", "medium", "-crf", "25", "-maxrate", "4200k", "-bufsize", "8400k",
                "-pix_fmt", "yuv420p", "-g", "60", "-threads", "6", "-movflags", "+faststart", O + "/match.mp4"], check=True)
c = cv2.VideoCapture(O + "/match.mp4"); print(int(c.get(7)), "images", c.get(5))
for f, i in (("debut", 0), ("affiche", 2 * (246 - K0))):
    c.set(1, i); cv2.imwrite(f"{O}/{f}.jpg", cv2.resize(c.read()[1], (1600, 790), interpolation=cv2.INTER_AREA), [1, 80])
