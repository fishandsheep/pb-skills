"""Exercise both scaffolds through the same project CLI."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

PB = Path(__file__).resolve().parents[1] / 'skills/pb'


class ProjectTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name) / 'project'

    def cli(self, *args, fails=False):
        run = subprocess.run([sys.executable, 'pb.py', *args], cwd=self.root,
                             capture_output=True, text=True)
        self.assertEqual(run.returncode != 0, fails, run.stderr)
        return run.stderr if fails else run.stdout

    def write(self, plan):
        (self.root/'plan.json').write_text(json.dumps(plan))

    def test_documented_plan(self):
        shutil.copytree(PB/'assets/template', self.root)
        self.cli('build', PB/'references/project.md')
        rows = json.loads(self.cli('role', 'audio'))['scenes']
        self.assertEqual(rows[1]['t0'], 4)
        self.assertNotIn('action', rows[0])
        actor = json.loads(self.cli('role', 'characters', 'pass'))
        self.assertEqual(actor['scenes'][0]['flip'], -1)
        self.assertNotIn('sets', actor['visual'])
        self.assertIn('intro.js', self.cli('check', fails=True))

    def test_recipe_and_validation(self):
        shutil.copytree(PB/'assets/template', self.root)
        plan = dict(visual={'palette':'gold'}, scenes=[
            dict(id='a', dur=2, recipe={}, music='dawn'),
            dict(id='b', dur=3, recipe={'camera':'push'}, music='chase')])
        self.write(plan)
        self.cli('build', 'plan.json')
        self.assertIn('120 frames', self.cli('check'))
        for patch in [dict(id='a'), dict(dur=.01), dict(t0=1), dict(t0=3),
                      dict(music='dawn'), dict(recipe={'camera':'oops'}),
                      dict(foley=[dict(kind='bell', at=4)])]:
            with self.subTest(patch=patch):
                self.write(dict(plan, scenes=[plan['scenes'][0], dict(plan['scenes'][1], **patch)]))
                self.cli('build', 'plan.json', fails=True)
        self.assertIn('120 frames', self.cli('check'))

    def test_blender(self):
        subprocess.run([sys.executable, PB/'assets/new3d.py', self.root], check=True)
        self.cli('check')
        plan = json.loads((self.root/'public/timeline.json').read_text())
        scene = plan['scenes'][0]
        scene.update(dur=5, shots=[dict(at=0, preset='portrait'), dict(at=2, preset='rise')])
        self.write(dict(plan, visual={'palette':'rose'}))
        self.cli('build', 'plan.json')
        self.cli('check')
        self.assertEqual(json.loads(self.cli('role', 'characters'))['coat'], plan['coat'])
        self.assertIn('eye', json.loads(self.cli('role', 'sets'))['scenes'][0]['shots'][0])


if __name__ == '__main__':
    unittest.main()
