import pytest
import nmap
from unittest.mock import patch, MagicMock

from backend.app.scanners.nmap_scanner import run_nmap_scan

side_effect=nmap.PortScannerError("Nmap executable not found")

def test_empty_target():
    with pytest.raises(ValueError, match="Target cannot be empty"):
        run_nmap_scan("")

def test_whitespace_target():
    with pytest.raises(ValueError, match="Target cannot be empty"):
        run_nmap_scan("   ")

def test_successful_nmap_scan():

    mock_scanner = MagicMock()

    mock_scanner.all_hosts.return_value = ["127.0.0.1"]

    mock_scanner.__getitem__.return_value.all_protocols.return_value = ["tcp"]

    mock_scanner.__getitem__.return_value.__getitem__.return_value.keys.return_value = [80]

    mock_scanner.__getitem__.return_value.__getitem__.return_value.__getitem__.return_value = {
        "state": "open",
        "name": "http",
        "product": "Apache",
        "version": "2.4"
    }

    with patch("backend.app.scanners.nmap_scanner.nmap.PortScanner", return_value=mock_scanner):

        result = run_nmap_scan("127.0.0.1")

    assert result["target"] == "127.0.0.1"
    assert result["hosts_scanned"] == ["127.0.0.1"]
    assert result["total_services"] == 1
    assert result["total_open_services"] == 1
    assert result["results"][0]["port"] == 80
    assert result["results"][0]["service"] == "http"
    assert result["results"][0]["state"] == "open"

def test_multiple_services_counting():

    mock_scanner = MagicMock()

    mock_scanner.all_hosts.return_value = ["127.0.0.1"]

    mock_scanner.__getitem__.return_value.all_protocols.return_value = ["tcp"]

    mock_scanner.__getitem__.return_value.__getitem__.return_value.keys.return_value = [80, 443]

    mock_scanner.__getitem__.return_value.__getitem__.return_value.__getitem__.side_effect = [
        {
            "state": "open",
            "name": "http",
            "product": "Apache",
            "version": "2.4"
        },
        {
            "state": "closed",
            "name": "https",
            "product": "",
            "version": ""
        }
    ]

    with patch(
        "backend.app.scanners.nmap_scanner.nmap.PortScanner",
        return_value=mock_scanner
    ):

        result = run_nmap_scan("127.0.0.1")

    assert result["total_services"] == 2
    assert result["total_open_services"] == 1
    assert len(result["results"]) == 2

def test_nmap_scanner_error():

    with patch(
        "backend.app.scanners.nmap_scanner.nmap.PortScanner",
        side_effect=__import__(
            "nmap"
        ).PortScannerError("Nmap executable not found")
    ):

        with pytest.raises(RuntimeError, match="Nmap scanning error"):
            run_nmap_scan("127.0.0.1")

def test_missing_service_information():

    mock_scanner = MagicMock()

    mock_scanner.all_hosts.return_value = ["127.0.0.1"]

    mock_scanner.__getitem__.return_value.all_protocols.return_value = ["tcp"]

    mock_scanner.__getitem__.return_value.__getitem__.return_value.keys.return_value = [8080]

    mock_scanner.__getitem__.return_value.__getitem__.return_value.__getitem__.return_value = {
        "state": "open"
    }

    with patch(
        "backend.app.scanners.nmap_scanner.nmap.PortScanner",
        return_value=mock_scanner
    ):

        result = run_nmap_scan("127.0.0.1")

    service = result["results"][0]

    assert service["state"] == "open"
    assert service["service"] == "unknown"
    assert service["product"] == ""
    assert service["version"] == ""

def test_unexpected_scanner_error():

    with patch(
        "backend.app.scanners.nmap_scanner.nmap.PortScanner",
        side_effect=Exception("Unexpected failure")
    ):

        with pytest.raises(
            RuntimeError,
            match="Unexpected scanning error"
        ):
            run_nmap_scan("127.0.0.1")