"""Regression checks for production boundaries, independent of Blender."""
from pathlib import Path
import copy
import json
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

assets = Path(__file__).resolve().parents[1] / 'skills/pb/assets'
sys.path.insert(0, str(assets/'blender'))
from produce import audit, validate
from scheduler import checked_render, concurrency, render, samples


class ProductionTests(unittest.TestCase):
    def setUp(self):
        self.plan = json.loads((assets/'blender/timeline.json').read_text())

    def test_timeline(self):
        self.assertEqual(validate(self.plan), 120)
        for mutation in [{'t0':1}, {'id':'../old'}, {'shots':[{'at':0}]},
                         {'shots':[{'at':0},{'at':.01}]}]:
            plan = copy.deepcopy(self.plan)
            plan['scenes'][0].update(mutation)
            with self.assertRaises(ValueError):
                validate(plan)

    def test_existing_project_intact(self):
        with tempfile.TemporaryDirectory() as temp:
            marker = Path(temp)/'pb-spec.md'
            marker.write_text('keep')
            proc = subprocess.run([sys.executable,assets/'new3d.py',temp],capture_output=True)
            self.assertNotEqual(proc.returncode,0)
            self.assertEqual(marker.read_text(),'keep')
            self.assertEqual(list(Path(temp).iterdir()),[marker])

    @patch('scheduler.os.sched_getaffinity', create=True, return_value=set(range(24)))
    @patch('scheduler.Path.exists', return_value=True)
    @patch('scheduler.Path.read_text')
    def test_auto_limits(self, read, exists, affinity):
        read.return_value = 'MemAvailable: 32000000 kB'
        self.assertEqual([concurrency('auto', n) for n in (1, 3, 5, 10)], [1, 2, 4, 6])
        read.return_value = 'MemAvailable: 4000000 kB'
        self.assertEqual(concurrency('auto', 8), 1)
        self.assertEqual(concurrency('2', 8), 2)

    def test_parallel_preview_ranges(self):
        self.plan['scenes'] = [dict(id=str(i), t0=i, t1=i+1, shots=[{'at': 0}, {'at': .5}])
                               for i in range(5)]
        frames = samples(self.plan, 30, 89)
        self.assertEqual((min(frames), max(frames)), (30, 88))
        self.assertTrue({35, 36, 47, 48, 71, 72}.issubset(frames))

        def worker(command, check):
            self.assertEqual(command[-3:-1], ['30', '89'])
            for ticket in Path(command[-1]).iterdir():
                try:
                    ticket.unlink()
                except FileNotFoundError:
                    continue
                claimed.append(ticket.name)

        claimed = []
        with tempfile.TemporaryDirectory() as folder, patch('scheduler.subprocess.run', worker):
            count = render('blender', self.plan, Path(folder), 960, 30, 89, 2)
        self.assertEqual(count, 2)
        self.assertCountEqual(claimed, ['1', '2', '3'])

    @patch('scheduler.pixels', side_effect=[['a', 'b'], ['a', 'c']])
    @patch('scheduler.render', side_effect=[2, 1, 1])
    def test_mismatch_discards_entire_batch(self, run, pixels):
        with tempfile.TemporaryDirectory() as folder:
            dest = Path(folder)
            for name in ('relay.blend', 'f00000.png', 'f00001.png'):
                (dest / name).touch()
            report = checked_render('blender', self.plan, dest, 1920, 0, 2, 2, set(), True)
            self.assertEqual(report['workers'], 1)
            self.assertIn('Pixel mismatch', report['fallback'])
            self.assertTrue((dest / 'rejected/f00000.png').exists())
            self.assertFalse((dest / 'f00000.png').exists())
            self.assertEqual(run.call_args.args[-1], 1)

    @patch('scheduler.render', side_effect=[subprocess.CalledProcessError(1, 'blender'), 1])
    def test_worker_failure_discards_reuse(self, run):
        with tempfile.TemporaryDirectory() as folder:
            report = checked_render('blender', self.plan, Path(folder), 960, 0, 120,
                                    'auto', {'relay'}, False)
            self.assertEqual(report['reused'], [])
            self.assertEqual(run.call_args.args[-1], 1)

    def test_missing_frame(self):
        with tempfile.TemporaryDirectory() as temp:
            with self.assertRaisesRegex(ValueError,'f00024'):
                audit(Path(temp),24,48)


if __name__ == '__main__':
    unittest.main()
