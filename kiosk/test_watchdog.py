"""Offline tests for dm-monitor-watchdog; never signal the running kiosk."""

from pathlib import Path
import runpy
import tempfile
import unittest
from unittest.mock import Mock, patch


watchdog = runpy.run_path(str(Path(__file__).parent / "usr/local/bin/dm-monitor-watchdog"))
namespace = watchdog["diagnose"].__globals__
HEALTHY = {10: "cage", 11: "firefox-esr", 12: "Isolated Web Co", 13: "Web Content"}


class DiagnoseTests(unittest.TestCase):
    def diagnose(self, running, age=9999, free=5_000_000, busy=(0, 50_000_000)):
        with patch.dict(namespace, processes=lambda uid: running, age_seconds=lambda pid: age,
                        free_kb=lambda: free, main_thread_ns=Mock(side_effect=busy)), \
                patch.object(namespace["time"], "sleep"):
            return watchdog["diagnose"](1000)

    def without(self, name):
        return {pid: n for pid, n in HEALTHY.items() if n != name}

    def test_states(self):
        self.assertIsNone(self.diagnose(HEALTHY))
        self.assertEqual(self.diagnose({}), "no_cage")
        self.assertEqual(self.diagnose({5: "kiosk.sh"}), "starting")
        self.assertEqual(self.diagnose(self.without("Isolated Web Co"), age=20), "starting")
        self.assertEqual(self.diagnose(self.without("firefox-esr")), "no_firefox")
        self.assertEqual(self.diagnose(self.without("Isolated Web Co")), "tab_dead")
        self.assertEqual(self.diagnose(HEALTHY, free=100_000), "low_memory")
        self.assertEqual(self.diagnose(HEALTHY, busy=(500, 900)), "tab_frozen")
        self.assertEqual(self.diagnose(HEALTHY, busy=(500, None)), "tab_dead")


class StepTests(unittest.TestCase):
    def setUp(self):
        self.state = {"failures": 0, "restarts": {}, "recent": []}
        self.restart = Mock()

    def step(self, status, now):
        with patch("builtins.print"):
            watchdog["step"](self.state, status, now, self.restart)

    def test_restarts_only_after_consecutive_failures(self):
        for now, status in enumerate(["tab_dead", "tab_dead", None, "tab_dead", "tab_dead"]):
            self.step(status, now)
        self.restart.assert_not_called()
        self.step("tab_dead", 5)
        self.restart.assert_called_once()
        self.assertEqual(self.state["restarts"], {"tab_dead": 1})
        self.assertEqual(self.state["failures"], 0)

    def test_hourly_limit(self):
        for now in range(0, 1200, 60):
            self.step("tab_dead", now)
        self.assertEqual(self.restart.call_count, 3)
        self.step("tab_dead", 3600 + 200)
        self.assertEqual(self.restart.call_count, 4)

    def test_failed_restart_is_not_counted(self):
        self.restart.side_effect = OSError
        self.state["failures"] = 2
        with self.assertRaises(OSError):
            self.step("tab_dead", 0)
        self.assertEqual(self.state["restarts"], {})
        self.assertEqual(self.state["failures"], 3)


class FileTests(unittest.TestCase):
    def test_corrupt_state_is_reset(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "state.json"
            for content in ("", "[]", "{", '{"failures": "x"}'):
                path.write_text(content)
                self.assertEqual(watchdog["load_state"](path)["failures"], 0)

    def test_metrics(self):
        text = watchdog["metrics"]("tab_dead", {"restarts": {"tab_dead": 2}}, 100.5, 3)
        self.assertIn("dm_monitor_kiosk_healthy 0\n", text)
        self.assertIn('restarts_total{reason="tab_dead"} 2\n', text)
        self.assertIn('restarts_total{reason="no_cage"} 0\n', text)
        self.assertIn("dm_monitor_kiosk_tab_memory_bytes 3072\n", text)

    def test_tab_memory(self):
        with tempfile.TemporaryDirectory() as directory:
            proc = Path(directory)
            for pid, name in (("12", "Isolated Web Co"), ("13", "Web Content")):
                (proc / pid).mkdir()
                (proc / pid / "comm").write_text(name + "\n")
                (proc / pid / "status").write_text(
                    "VmRSS:\t 99 kB\nRssAnon:\t 10 kB\nRssShmem:\t 20 kB\nVmSwap:\t 5 kB\n")
            uid = proc.stat().st_uid
            self.assertEqual(watchdog["tab_memory_kb"](uid, proc), 35)


if __name__ == "__main__":
    unittest.main()
