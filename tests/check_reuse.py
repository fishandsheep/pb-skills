"""Run from the repository root with python3 tests/check_reuse.py."""
import os
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'skills/pb/assets/blender'))
from reuse import record, restore, source_digest


class ReuseTests(unittest.TestCase):
    def setUp(self):
        project = tempfile.TemporaryDirectory()
        self.addCleanup(project.cleanup)
        self.addCleanup(os.chdir, Path.cwd())
        os.chdir(project.name)
        self.plan = dict(fps=24, coat='blue', scenes=[
            dict(id='a', t0=0, t1=2/24), dict(id='b', t0=2/24, t1=4/24)])
        self.before = Path('out/final-before')
        self.after = Path('out/final-after')
        self.before.mkdir(parents=True)
        self.after.mkdir()
        for f in ['a.blend', 'b.blend'] + [f'f{i:05d}.png' for i in range(4)]:
            (self.before / f).write_text(f)
        record(self.before, self.plan, 'renderer')

    def recover(self, renderer='renderer'):
        return restore(self.before, self.after, self.plan, renderer)

    def test_local_change_and_independent_copy(self):
        self.plan['scenes'][0]['shots'] = [{'at': 0}]
        self.assertEqual(self.recover(), {'b'})
        self.assertFalse((self.after / 'a.blend').exists())
        (self.after / 'b.blend').write_text('updated')
        self.assertEqual((self.before / 'b.blend').read_text(), 'b.blend')

    def test_damage(self):
        (self.before / 'f00001.png').write_text('corrupt')
        (self.before / 'b.blend').unlink()
        self.assertFalse(self.recover())
        self.assertEqual(list(self.after.iterdir()), [])

    def test_global_changes(self):
        self.assertFalse(self.recover('other'))
        self.plan['scenes'][1]['t1'] = 1
        self.assertFalse(self.recover())
        self.plan['scenes'][1]['t1'] = 4/24
        Path('props').mkdir()
        Path('props/model.py').write_text('changed')
        self.assertFalse(self.recover())

    def test_audio(self):
        stamp = source_digest()
        Path('audio').mkdir()
        Path('audio/mix.wav').write_bytes(b'audio')
        self.assertEqual(source_digest(), stamp)
        Path('audio/score.py').write_text('changed')
        self.assertNotEqual(source_digest(), stamp)
        self.plan['scenes'][0]['music'] = 'dawn'
        self.assertEqual(self.recover(), {'a', 'b'})

    def test_changed_inputs_block_publication(self):
        stamp = source_digest()
        Path('visual-spec.json').write_text('{}')
        (self.before / 'reuse.json').unlink()
        with self.assertRaisesRegex(ValueError, 'changed'):
            record(self.before, self.plan, 'renderer', source=stamp)
        self.assertFalse((self.before / 'reuse.json').exists())

    def test_no_manifest(self):
        (self.before / 'reuse.json').unlink()
        self.assertFalse(self.recover())


if __name__ == '__main__':
    unittest.main()
