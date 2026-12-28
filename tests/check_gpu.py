"""GPU policy checks without requiring graphics hardware."""
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'skills/pb/assets/blender'))
from gpu_check import capacity, detect, graphics_memory, identity


class GpuTests(unittest.TestCase):
    @patch('gpu_check.smi', return_value='0, GPU-a, RTX, 600, 16384, 15000\n')
    def test_vram_and_identity(self, smi):
        cards = detect()
        key = identity(cards, 'auto')
        self.assertEqual(capacity(cards), 4)
        self.assertEqual(capacity(cards, 1500), 2)
        cards[0]['free_mib'] = 3000
        self.assertEqual(capacity(cards), 1)
        self.assertEqual(identity(cards, 'auto'), key)
        cards[0]['driver'] = '601'
        self.assertNotEqual(identity(cards, 'auto'), key)

    @patch('gpu_check.smi', side_effect=FileNotFoundError)
    @patch('gpu_check.Path.exists', return_value=True)
    def test_blocked_device(self, exists, smi):
        with self.assertRaisesRegex(SystemExit, 'GPU access'):
            detect()
        self.assertEqual(detect('off'), [])
        exists.return_value = False
        self.assertEqual(detect(), [])
        with self.assertRaises(SystemExit):
            detect('required')

    def test_only_current_graphics_process(self):
        table = """| 0 N/A N/A 122 C+G blender 450MiB |
| 1 N/A N/A 12 G ...linux-x64/blender 210MiB |
| 0 N/A N/A 13 C other 10MiB |"""
        self.assertEqual(graphics_memory(table, 12), (1, 210))
        self.assertIsNone(graphics_memory(table, 13))
        self.assertIsNone(graphics_memory(table, 2))


if __name__ == '__main__':
    unittest.main()
