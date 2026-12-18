import importlib.util
from pathlib import Path
import tempfile
import unittest
import wave

spec = importlib.util.spec_from_file_location("assemble_narration", Path(__file__).with_name("assemble-narration.py"))
assembler = importlib.util.module_from_spec(spec)
spec.loader.exec_module(assembler)


def part(cue, first, last):
    return {"cue": cue, "startMs": first, "endMs": last}


def sentence(name, *parts):
    return {"id": name, "file": name + ".wav", "parts": parts}


def plan(*sentences):
    return {"durationMs": 1000, "chapters": [{"sentences": sentences}]}


class PartialAssembly(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.takes = Path(self.tmp.name)

    def take(self, name):
        with wave.open(str(self.takes / (name + ".wav")), "wb") as wav:
            wav.setparams((1, 2, 24000, 0, "NONE", "not compressed"))
            wav.writeframes(b"\x20\x01" * 240)

    def test_preserves_total_duration_and_leaves_missing_cues_silent(self):
        self.take("ready")
        output = assembler.assemble(plan(sentence("missing", part("one", 0, 200)),
                                         sentence("ready", part("two", 350, 500))),
                                    self.takes, {}, partial=True)
        self.assertEqual(len(output), 48000)
        self.assertEqual(output[:350*48], bytes(350*48))
        self.assertEqual(output[350*48:360*48], b"\x20\x01" * 240)
        self.assertEqual(output[360*48:], bytes((1000 - 360)*48))

    def test_expands_missing_through_shared_and_spanning_cues(self):
        self.take("spanning")
        self.take("second")
        self.take("third")
        output = assembler.assemble(plan(sentence("missing", part("one", 0, 200)),
                                         sentence("spanning", part("one", 0, 200), part("two", 250, 400)),
                                         sentence("second", part("two", 250, 400)),
                                         sentence("third", part("three", 450, 700))),
                                    self.takes, {}, partial=True)
        self.assertFalse(any(output[:450*48]))
        self.assertTrue(any(output[450*48:460*48]))

    def test_no_complete_cue_is_an_error(self):
        with self.assertRaisesRegex(ValueError, "No complete verified cues"):
            assembler.assemble(plan(sentence("missing", part("one", 0, 200))),
                               self.takes, {}, partial=True)

    def test_default_still_requires_every_recording(self):
        with self.assertRaises(FileNotFoundError):
            assembler.assemble(plan(sentence("missing", part("one", 0, 200))),
                               self.takes, {})


if __name__ == "__main__":
    unittest.main()
