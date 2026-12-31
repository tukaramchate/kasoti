import base64
import os
import sys
import unittest
from unittest.mock import patch

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import app as proctor_app
import detector


def _dummy_frame():
    return np.zeros((10, 10, 3), dtype=np.uint8)


class TestAppEndpoints(unittest.TestCase):
    def setUp(self):
        self.client = proctor_app.app.test_client()

    def test_health_returns_up(self):
        res = self.client.get("/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json()["status"], "UP")

    def test_detect_missing_image_returns_400(self):
        res = self.client.post("/detect", json={})
        self.assertEqual(res.status_code, 400)

    def test_detect_empty_image_returns_400(self):
        res = self.client.post("/detect", json={"image": ""})
        self.assertEqual(res.status_code, 400)

    def test_detect_returns_analysis_result(self):
        payload = {"result": "OK", "confidence": 1.0}
        with patch.object(proctor_app, "analyze", return_value=payload) as mock_analyze:
            res = self.client.post("/detect", json={"image": "abc", "referenceImage": "ref"})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json(), payload)
        mock_analyze.assert_called_once_with("abc", "ref")

    def test_detect_internal_error_hides_exception_detail(self):
        with patch.object(proctor_app, "analyze", side_effect=RuntimeError("secret stack info")):
            res = self.client.post("/detect", json={"image": "abc"})
        self.assertEqual(res.status_code, 500)
        body = res.get_json()
        self.assertEqual(body, {"error": "Internal detection error"})
        self.assertNotIn("secret stack info", str(body))


class TestDetectorAnalyze(unittest.TestCase):
    def test_invalid_base64_returns_no_face(self):
        result = detector.analyze("not-valid-base64!!!")
        self.assertEqual(result["result"], "NO_FACE")
        self.assertEqual(result["confidence"], 0.0)

    def test_no_face_detected(self):
        with patch.object(detector, "_decode_image", return_value=_dummy_frame()), \
             patch.object(detector, "_get_landmarks", return_value=[]):
            result = detector.analyze("frame")
        self.assertEqual(result["result"], "NO_FACE")

    def test_multiple_faces_detected(self):
        face = np.zeros((4, 2), dtype=np.float32)
        with patch.object(detector, "_decode_image", return_value=_dummy_frame()), \
             patch.object(detector, "_get_landmarks", return_value=[face, face]):
            result = detector.analyze("frame")
        self.assertEqual(result["result"], "MULTIPLE_PERSON")

    def test_phone_detected(self):
        face = np.zeros((4, 2), dtype=np.float32)
        with patch.object(detector, "_decode_image", return_value=_dummy_frame()), \
             patch.object(detector, "_get_landmarks", return_value=[face]), \
             patch.object(detector, "_detect_phone", return_value=True):
            result = detector.analyze("frame")
        self.assertEqual(result["result"], "PHONE_DETECTED")

    def test_face_mismatch_over_threshold(self):
        face = np.zeros((4, 2), dtype=np.float32)
        other = np.full((4, 2), detector.MISMATCH_THRESHOLD + 0.1, dtype=np.float32)
        with patch.object(detector, "_decode_image", return_value=_dummy_frame()), \
             patch.object(detector, "_get_landmarks", side_effect=[[face], [other]]), \
             patch.object(detector, "_detect_phone", return_value=False):
            result = detector.analyze("frame", base64.b64encode(b"ref").decode())
        self.assertEqual(result["result"], "FACE_MISMATCH")

    def test_matching_face_returns_ok(self):
        face = np.zeros((4, 2), dtype=np.float32)
        with patch.object(detector, "_decode_image", return_value=_dummy_frame()), \
             patch.object(detector, "_get_landmarks", side_effect=[[face], [face]]), \
             patch.object(detector, "_detect_phone", return_value=False):
            result = detector.analyze("frame", base64.b64encode(b"ref").decode())
        self.assertEqual(result, {"result": "OK", "confidence": 1.0})


if __name__ == "__main__":
    unittest.main()

