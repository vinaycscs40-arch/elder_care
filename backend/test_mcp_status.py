"""Focused tests for MCP system-status configuration reporting."""

import unittest
from unittest.mock import patch

import mcp_server


class SystemStatusTests(unittest.TestCase):
    def test_reports_configured_watsonx_model_id(self):
        model_id = "ibm/granite-4-h-small"
        with patch.dict(mcp_server.os.environ, {"WATSONX_MODEL_ID": model_id}):
            status = mcp_server.get_system_status()

        self.assertEqual(status["model"], model_id)


if __name__ == "__main__":
    unittest.main()
