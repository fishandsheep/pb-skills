"""Exercise local video diagnostics without writing review images."""
from pathlib import Path
import json
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'skills/pb/assets/template'))
from video_check import check_video


class VideoTests(unittest.TestCase):
    def test_flags_and_no_stills(self):
        with tempfile.TemporaryDirectory() as folder:
            video = Path(folder)/'test.mp4'
            subprocess.run(['ffmpeg','-v','error','-f','lavfi','-i','color=black:s=128x72:r=24:d=2',
                            '-f','lavfi','-i','anullsrc=r=48000:cl=stereo:d=2',
                            '-c:v','libx264','-c:a','aac',str(video)], check=True)
            events = check_video(video)
            starts = {e['kind']:e['seconds'] for e in events if e['edge']=='start'}
            self.assertEqual(starts, dict(black=0,freeze=0,silence=0))
            report = video.with_suffix('.review.json')
            self.assertEqual(json.loads(report.read_text())['events'],events)
            self.assertEqual(set(video.parent.iterdir()),{video,report})

    def test_invalid_video_fails(self):
        with tempfile.TemporaryDirectory() as folder:
            video = Path(folder)/'broken.mp4'
            video.write_bytes(b'not an mp4')
            with self.assertRaises(RuntimeError):
                check_video(video)
            self.assertFalse(video.with_suffix('.review.json').exists())


if __name__ == '__main__':
    unittest.main()
