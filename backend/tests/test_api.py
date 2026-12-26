from fastapi.testclient import TestClient
from bson import ObjectId
from backend.app.main import app
from datetime import datetime, timezone, timedelta

client = TestClient(app)


def test_home_endpoint():

    response = client.get("/")

    assert response.status_code == 200
    assert response.json()["status"] == "running"
    assert response.json()["version"] == "1.0.0"


def test_health_endpoint():

    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "healthy"
    assert response.json()["application"] == "VulnTrack"


def test_database_health_endpoint():

    response = client.get("/database-health")

    assert response.status_code == 200
    assert response.json()["status"] == "connected"
    assert response.json()["database"] == "vulntrack"

def test_dashboard_summary_endpoint():

    response = client.get("/dashboard/summary")

    assert response.status_code == 200

    data = response.json()

    assert "total_findings" in data
    assert "severity_summary" in data


def test_dashboard_targets_endpoint():

    response = client.get("/dashboard/targets")

    assert response.status_code == 200

    data = response.json()

    assert "total_targets" in data
    assert "active_targets" in data
    assert "target_types" in data


def test_dashboard_scans_endpoint():

    response = client.get("/dashboard/scans")

    assert response.status_code == 200

    data = response.json()

    assert "total_scans" in data
    assert "status_summary" in data
    assert "scan_types" in data


def test_dashboard_findings_endpoint():

    response = client.get("/dashboard/findings")

    assert response.status_code == 200

    data = response.json()

    assert "total_findings" in data
    assert "severity_summary" in data

def test_dashboard_overview_endpoint():

    response = client.get("/dashboard/overview")

    assert response.status_code == 200

    data = response.json()

    assert "targets" in data
    assert "scans" in data
    assert "findings" in data

    assert "total" in data["targets"]
    assert "completed" in data["scans"]
    assert "critical" in data["findings"]

def test_target_crud_endpoints():

    # 1. Create target
    target_data = {
        "name": "pytest-vulntrack-target",
        "target": "127.0.0.1",
        "target_type": "ip",
        "description": "Temporary automated API test",
        "authorized": False
    }

    response = client.post("/targets/", json=target_data)

    assert response.status_code == 200

    target_id = response.json()["target_id"]

    try:
        # 2. List targets
        response = client.get("/targets/")
        assert response.status_code == 200

        # 3. Get target by ID
        response = client.get(f"/targets/{target_id}")
        assert response.status_code == 200
        assert response.json()["name"] == target_data["name"]

        # 4. Search target
        response = client.get(
            "/targets/search",
            params={"keyword": "pytest-vulntrack"}
        )
        assert response.status_code == 200
        assert any(
            item["_id"] == target_id
            for item in response.json()
        )

        # 5. Update target
        response = client.put(
            f"/targets/{target_id}",
            json={"description": "Updated by automated test"}
        )
        assert response.status_code == 200

        # 6. Deactivate target
        response = client.patch(
            f"/targets/{target_id}/status",
            params={"is_active": False}
        )
        assert response.status_code == 200
        assert response.json()["is_active"] is False

    finally:
        # 7. Delete temporary target
        client.delete(f"/targets/{target_id}")

    # Verify deletion
    response = client.get(f"/targets/{target_id}")
    assert response.status_code == 404


def test_scan_crud_endpoints():

    from backend.app.api.findings import findings_collection
    from backend.app.api.services import services_collection

    # 1. Create temporary target
    target_data = {
        "name": "pytest-scan-target",
        "target": "127.0.0.1",
        "target_type": "ip",
        "description": "Temporary scan API test",
        "authorized": False
    }

    target_response = client.post("/targets/", json=target_data)
    assert target_response.status_code == 200

    target_id = target_response.json()["target_id"]

    scan_id = None
    running_scan_id = None

    finding_id = None
    service_id = None

    try:
        # 2. Create scan
        scan_data = {
            "target_id": target_id,
            "scan_type": "quick"
        }

        response = client.post("/scans/", json=scan_data)
        assert response.status_code == 200

        scan_id = response.json()["scan_id"]

        # 3. List scans
        response = client.get("/scans/")
        assert response.status_code == 200

        # 4. Get scan by ID
        response = client.get(f"/scans/{scan_id}")
        assert response.status_code == 200
        assert response.json()["target_id"] == target_id

        # 5. Get scans by target
        response = client.get(f"/scans/target/{target_id}")
        assert response.status_code == 200
        assert any(
            item["_id"] == scan_id
            for item in response.json()
        )

        # 6. Search scans
        response = client.get(
            "/scans/search",
            params={"scan_type": "quick"}
        )
        assert response.status_code == 200
        assert any(
            item["_id"] == scan_id
            for item in response.json()
        )

        # 7. Update scan status to completed
        response = client.patch(
            f"/scans/{scan_id}/status",
            params={"status": "completed"}
        )

        assert response.status_code == 200
        assert response.json()["status"] == "completed"

        # 8. Verify completed scan cannot run again
        response = client.post(f"/scans/{scan_id}/run")
        assert response.status_code == 409

        # 9. Create another scan for running-status test
        response = client.post("/scans/", json=scan_data)
        assert response.status_code == 200

        running_scan_id = response.json()["scan_id"]

        # 10. Change second scan status to running
        response = client.patch(
            f"/scans/{running_scan_id}/status",
            params={"status": "running"}
        )

        assert response.status_code == 200

        # 11. Verify running scan cannot run again
        response = client.post(f"/scans/{running_scan_id}/run")
        assert response.status_code == 409

        # 12. Insert temporary finding associated with first scan
        finding_result = findings_collection.insert_one({
            "scan_id": scan_id,
            "title": "pytest deletion test",
            "description": "Temporary finding for deletion test",
            "severity": "low"
        })

        finding_id = str(finding_result.inserted_id)

        # 13. Insert temporary service associated with first scan
        service_result = services_collection.insert_one({
            "scan_id": scan_id,
            "host": "127.0.0.1",
            "protocol": "tcp",
            "port": 8080,
            "state": "open",
            "service": "pytest-service"
        })

        service_id = str(service_result.inserted_id)

        # 14. Delete first scan
        response = client.delete(f"/scans/{scan_id}")
        assert response.status_code == 200

        assert "findings" in response.json()["message"]
        assert "services" in response.json()["message"]

        # 15. Verify scan deletion
        response = client.get(f"/scans/{scan_id}")
        assert response.status_code == 404

        # 16. Verify associated finding deletion
        assert findings_collection.find_one(
            {"_id": ObjectId(finding_id)}
        ) is None

        # 17. Verify associated service deletion
        assert services_collection.find_one(
            {"_id": ObjectId(service_id)}
        ) is None

    finally:

        # Clean up temporary finding
        if finding_id:
            findings_collection.delete_one(
                {"_id": ObjectId(finding_id)}
            )

        # Clean up temporary service
        if service_id:
            services_collection.delete_one(
                {"_id": ObjectId(service_id)}
            )

        # Clean up temporary scans
        if scan_id:
            client.delete(f"/scans/{scan_id}")

        if running_scan_id:
            client.delete(f"/scans/{running_scan_id}")

        # Clean up temporary target
        client.delete(f"/targets/{target_id}")

def test_finding_crud_endpoints():

    # 1. Create temporary target
    target_data = {
        "name": "pytest-finding-target",
        "target": "127.0.0.1",
        "target_type": "ip",
        "description": "Temporary finding API test",
        "authorized": False
    }

    target_response = client.post("/targets/", json=target_data)
    assert target_response.status_code == 200

    target_id = target_response.json()["target_id"]
    scan_id = None
    finding_id = None

    try:
        # 2. Create temporary scan
        scan_data = {
            "target_id": target_id,
            "scan_type": "quick"
        }

        scan_response = client.post("/scans/", json=scan_data)
        assert scan_response.status_code == 200

        scan_id = scan_response.json()["scan_id"]

        # 3. Create finding
        finding_data = {
            "scan_id": scan_id,
            "title": "pytest test vulnerability",
            "description": "Temporary finding for automated testing",
            "severity": "medium",
            "affected_service": "test-service",
            "port": 8080,
            "cve_id": "CVE-2026-12345",
            "remediation": "Temporary test remediation"
        }

        response = client.post("/findings/", json=finding_data)
        assert response.status_code == 200

        finding_id = response.json()["finding_id"]

        # 4. List findings
        response = client.get("/findings/")
        assert response.status_code == 200

        # 5. Filter findings by severity
        response = client.get(
            "/findings/",
            params={"severity": "medium"}
        )
        assert response.status_code == 200
        assert any(
            item["_id"] == finding_id
            for item in response.json()
        )

        # 6. Get finding by ID
        response = client.get(f"/findings/{finding_id}")
        assert response.status_code == 200
        assert response.json()["title"] == finding_data["title"]

        # 7. Get findings by scan
        response = client.get(f"/findings/scan/{scan_id}")
        assert response.status_code == 200
        assert any(
            item["_id"] == finding_id
            for item in response.json()
        )

        # 8. Search findings
        response = client.get(
            "/findings/search",
            params={"keyword": "pytest test vulnerability"}
        )
        assert response.status_code == 200
        assert any(
            item["_id"] == finding_id
            for item in response.json()
        )

        # 9. Update finding
        response = client.put(
            f"/findings/{finding_id}",
            json={
                "title": "pytest updated vulnerability",
                "severity": "high"
            }
        )

        assert response.status_code == 200

        updated = client.get(f"/findings/{finding_id}")
        assert updated.json()["title"] == "pytest updated vulnerability"
        assert updated.json()["severity"] == "high"

        # 10. Verify scan finding counter
        scan_response = client.get(f"/scans/{scan_id}")
        assert scan_response.json()["total_findings"] == 1

        # 11. Delete finding
        response = client.delete(f"/findings/{finding_id}")
        assert response.status_code == 200

        # 12. Verify finding deletion
        response = client.get(f"/findings/{finding_id}")
        assert response.status_code == 404

        # 13. Verify scan finding counter decreased
        scan_response = client.get(f"/scans/{scan_id}")
        assert scan_response.json()["total_findings"] == 0

    finally:
        # Cleanup temporary data
        if finding_id:
            client.delete(f"/findings/{finding_id}")

        if scan_id:
            client.delete(f"/scans/{scan_id}")

        client.delete(f"/targets/{target_id}")


def test_service_crud_endpoints():

    # 1. Create temporary target
    target_data = {
        "name": "pytest-service-target",
        "target": "127.0.0.1",
        "target_type": "ip",
        "description": "Temporary service API test",
        "authorized": False
    }

    target_response = client.post("/targets/", json=target_data)
    assert target_response.status_code == 200

    target_id = target_response.json()["target_id"]
    scan_id = None
    service_id = None

    try:
        # 2. Create temporary scan
        scan_data = {
            "target_id": target_id,
            "scan_type": "quick"
        }

        scan_response = client.post("/scans/", json=scan_data)
        assert scan_response.status_code == 200

        scan_id = scan_response.json()["scan_id"]

        # 3. Insert temporary service directly into test database
        from backend.app.api.services import services_collection

        service_data = {
            "scan_id": scan_id,
            "host": "127.0.0.1",
            "protocol": "tcp",
            "port": 8080,
            "state": "open",
            "service": "pytest-service",
            "product": "Test Product",
            "version": "1.0"
        }

        result = services_collection.insert_one(service_data)
        service_id = str(result.inserted_id)

        # 4. List services
        response = client.get("/services/")
        assert response.status_code == 200
        assert any(item["_id"] == service_id for item in response.json())

        # 5. Get services by scan
        response = client.get(f"/services/scan/{scan_id}")
        assert response.status_code == 200
        assert any(item["_id"] == service_id for item in response.json())

        # 6. Search by port
        response = client.get("/services/search", params={"port": 8080})
        assert response.status_code == 200
        assert any(item["_id"] == service_id for item in response.json())

        # 7. Search by service name
        response = client.get(
            "/services/search",
            params={"service": "pytest-service"}
        )
        assert response.status_code == 200
        assert any(item["_id"] == service_id for item in response.json())

        # 8. Search by protocol and state
        response = client.get(
            "/services/search",
            params={"protocol": "tcp", "state": "open"}
        )
        assert response.status_code == 200
        assert any(item["_id"] == service_id for item in response.json())

        # 9. Get service by ID
        response = client.get(f"/services/{service_id}")
        assert response.status_code == 200
        assert response.json()["port"] == 8080

        # 10. Global statistics
        response = client.get("/services/statistics")
        assert response.status_code == 200
        assert response.json()["total_services"] >= 1
        assert response.json()["open_services"] >= 1

        # 11. Statistics by scan
        response = client.get(
            f"/services/statistics/scan/{scan_id}"
        )
        assert response.status_code == 200
        assert response.json()["total_services"] == 1
        assert response.json()["open_services"] == 1
        assert response.json()["protocol_summary"]["tcp"] == 1

        # 12. Update service
        response = client.put(
            f"/services/{service_id}",
            json={
                "service": "pytest-updated-service",
                "version": "2.0"
            }
        )
        assert response.status_code == 200

        updated = client.get(f"/services/{service_id}")
        assert updated.json()["service"] == "pytest-updated-service"
        assert updated.json()["version"] == "2.0"

        # 13. Delete service
        response = client.delete(f"/services/{service_id}")
        assert response.status_code == 200

        # 14. Verify deletion
        response = client.get(f"/services/{service_id}")
        assert response.status_code == 404

    finally:
        # Cleanup temporary service
        if service_id:
            services_collection.delete_one(
                {"_id": ObjectId(service_id)}
            )

        # Cleanup temporary scan and target
        if scan_id:
            client.delete(f"/scans/{scan_id}")

        client.delete(f"/targets/{target_id}")




from unittest.mock import patch
from backend.app.api import scans



def test_nuclei_scan_execution():

    # Create temporary target
    target_data = {
        "name": "pytest-nuclei-target",
        "target": "http://127.0.0.1:8000",
        "target_type": "url",
        "description": "Temporary Nuclei test",
        "authorized": True
    }

    target_response = client.post("/targets/", json=target_data)
    assert target_response.status_code == 200

    target_id = target_response.json()["target_id"]
    scan_id = None

    mock_results = {
        "target": "http://127.0.0.1:8000",
        "total_findings": 1,
        "findings": [
            {
                "template-id": "test-template",
                "matched-at": "http://127.0.0.1:8000",
                "type": "http",
                "port": "8000",
                "info": {
                    "name": "Test Technology Detection",
                    "severity": "info"
                }
            }
        ]
    }

    try:
        # Create scan
        scan_response = client.post(
            "/scans/",
            json={
                "target_id": target_id,
                "scan_type": "quick"
            }
        )

        assert scan_response.status_code == 200
        scan_id = scan_response.json()["scan_id"]

        # Mock Nuclei scanner
        with patch.object(
            scans,
            "run_nuclei_scan",
            return_value=mock_results
        ) as mocked_scanner:

            response = client.post(
                f"/scans/{scan_id}/run-nuclei"
            )

            mocked_scanner.assert_called_once_with(
                "http://127.0.0.1:8000"
            )

        assert response.status_code == 200

        data = response.json()

        assert data["nuclei_status"] == "completed"
        assert data["overall_status"] == "completed"
        assert data["total_findings"] == 1
        assert data["findings"][0]["severity"] == "info"
        assert data["findings"][0]["source"] == "nuclei"

    finally:
        if scan_id:
            client.delete(f"/scans/{scan_id}")

        client.delete(f"/targets/{target_id}")


def test_nuclei_scan_failure():

    target_data = {
        "name": "pytest-nuclei-failure",
        "target": "http://127.0.0.1:8000",
        "target_type": "url",
        "description": "Nuclei failure test",
        "authorized": True
    }

    target_response = client.post("/targets/", json=target_data)
    assert target_response.status_code == 200

    target_id = target_response.json()["target_id"]
    scan_id = None

    try:
        scan_response = client.post(
            "/scans/",
            json={
                "target_id": target_id,
                "scan_type": "quick"
            }
        )

        assert scan_response.status_code == 200
        scan_id = scan_response.json()["scan_id"]

        with patch.object(
            scans,
            "run_nuclei_scan",
            side_effect=RuntimeError("Simulated Nuclei failure")
        ):

            response = client.post(
                f"/scans/{scan_id}/run-nuclei"
            )

        assert response.status_code == 500
        assert "Nuclei scan failed" in response.json()["detail"]

        # Verify database status
        scan = scans.scans_collection.find_one(
            {"_id": ObjectId(scan_id)}
        )

        assert scan["nuclei_status"] == "failed"
        assert scan["overall_status"] == "failed"
        assert scan["nuclei_error"] == "Simulated Nuclei failure"

    finally:
        if scan_id:
            client.delete(f"/scans/{scan_id}")

        client.delete(f"/targets/{target_id}")


def test_nmap_success_keeps_overall_running_when_nuclei_running():

    target_data = {
        "name": "pytest-status-target",
        "target": "127.0.0.1",
        "target_type": "ip",
        "description": "Scanner status aggregation test",
        "authorized": True
    }

    target_response = client.post("/targets/", json=target_data)
    assert target_response.status_code == 200

    target_id = target_response.json()["target_id"]
    scan_id = None

    mock_nmap_results = {
        "target": "127.0.0.1",
        "total_open_services": 0,
        "results": []
    }

    try:
        scan_response = client.post(
            "/scans/",
            json={
                "target_id": target_id,
                "scan_type": "quick"
            }
        )

        assert scan_response.status_code == 200
        scan_id = scan_response.json()["scan_id"]

        # Simulate Nuclei already running
        scans.scans_collection.update_one(
            {"_id": ObjectId(scan_id)},
            {"$set": {"nuclei_status": "running"}}
        )

        with patch.object(
            scans,
            "run_nmap_scan",
            return_value=mock_nmap_results
        ):

            response = client.post(
                f"/scans/{scan_id}/run"
            )

        assert response.status_code == 200

        scan = scans.scans_collection.find_one(
            {"_id": ObjectId(scan_id)}
        )

        assert scan["nmap_status"] == "completed"
        assert scan["nuclei_status"] == "running"
        assert scan["overall_status"] == "running"

    finally:
        if scan_id:
            client.delete(f"/scans/{scan_id}")

        client.delete(f"/targets/{target_id}")


def test_nmap_failure_keeps_overall_running_when_nuclei_running():

    target_data = {
        "name": "pytest-nmap-failure-target",
        "target": "127.0.0.1",
        "target_type": "ip",
        "description": "Nmap failure aggregation test",
        "authorized": True
    }

    target_response = client.post("/targets/", json=target_data)
    assert target_response.status_code == 200

    target_id = target_response.json()["target_id"]
    scan_id = None

    try:
        scan_response = client.post(
            "/scans/",
            json={
                "target_id": target_id,
                "scan_type": "quick"
            }
        )

        assert scan_response.status_code == 200
        scan_id = scan_response.json()["scan_id"]

        # Simulate Nuclei already running
        scans.scans_collection.update_one(
            {"_id": ObjectId(scan_id)},
            {"$set": {"nuclei_status": "running"}}
        )

        with patch.object(
            scans,
            "run_nmap_scan",
            side_effect=RuntimeError("Simulated Nmap failure")
        ):

            response = client.post(
                f"/scans/{scan_id}/run"
            )

        assert response.status_code == 500

        scan = scans.scans_collection.find_one(
            {"_id": ObjectId(scan_id)}
        )

        assert scan["nmap_status"] == "failed"
        assert scan["nuclei_status"] == "running"
        assert scan["overall_status"] == "running"

    finally:
        if scan_id:
            client.delete(f"/scans/{scan_id}")

        client.delete(f"/targets/{target_id}")


def test_nmap_success_marks_overall_failed_when_nuclei_failed():

    target_data = {
        "name": "pytest-nmap-success-target",
        "target": "127.0.0.1",
        "target_type": "ip",
        "description": "Nmap success aggregation test",
        "authorized": True
    }

    target_response = client.post("/targets/", json=target_data)
    assert target_response.status_code == 200

    target_id = target_response.json()["target_id"]
    scan_id = None

    mock_nmap_results = {
        "target": "127.0.0.1",
        "total_open_services": 0,
        "results": []
    }

    try:
        scan_response = client.post(
            "/scans/",
            json={
                "target_id": target_id,
                "scan_type": "quick"
            }
        )

        assert scan_response.status_code == 200
        scan_id = scan_response.json()["scan_id"]

        # Simulate Nuclei already failed
        scans.scans_collection.update_one(
            {"_id": ObjectId(scan_id)},
            {"$set": {"nuclei_status": "failed"}}
        )

        with patch.object(
            scans,
            "run_nmap_scan",
            return_value=mock_nmap_results
        ):

            response = client.post(
                f"/scans/{scan_id}/run"
            )

        assert response.status_code == 200

        scan = scans.scans_collection.find_one(
            {"_id": ObjectId(scan_id)}
        )

        assert scan["nmap_status"] == "completed"
        assert scan["nuclei_status"] == "failed"
        assert scan["overall_status"] == "failed"

    finally:
        if scan_id:
            client.delete(f"/scans/{scan_id}")

        client.delete(f"/targets/{target_id}")


def test_nmap_failure_marks_overall_failed_when_nuclei_completed():

    target_data = {
        "name": "pytest-nmap-failure-completed",
        "target": "127.0.0.1",
        "target_type": "ip",
        "description": "Nmap failure aggregation test",
        "authorized": True
    }

    target_response = client.post("/targets/", json=target_data)
    assert target_response.status_code == 200

    target_id = target_response.json()["target_id"]
    scan_id = None

    try:
        scan_response = client.post(
            "/scans/",
            json={
                "target_id": target_id,
                "scan_type": "quick"
            }
        )

        assert scan_response.status_code == 200
        scan_id = scan_response.json()["scan_id"]

        # Simulate Nuclei already completed
        scans.scans_collection.update_one(
            {"_id": ObjectId(scan_id)},
            {"$set": {"nuclei_status": "completed"}}
        )

        with patch.object(
            scans,
            "run_nmap_scan",
            side_effect=RuntimeError("Simulated Nmap failure")
        ):

            response = client.post(
                f"/scans/{scan_id}/run"
            )

        assert response.status_code == 500

        scan = scans.scans_collection.find_one(
            {"_id": ObjectId(scan_id)}
        )

        assert scan["nmap_status"] == "failed"
        assert scan["nuclei_status"] == "completed"
        assert scan["overall_status"] == "failed"

    finally:
        if scan_id:
            client.delete(f"/scans/{scan_id}")

        client.delete(f"/targets/{target_id}")

def test_scan_status_uses_overall_status():

    target_data = {
        "name": "pytest-status-consistency",
        "target": "127.0.0.1",
        "target_type": "ip",
        "description": "Status consistency test",
        "authorized": True
    }

    target_response = client.post("/targets/", json=target_data)
    assert target_response.status_code == 200

    target_id = target_response.json()["target_id"]
    scan_id = None

    try:
        scan_response = client.post(
            "/scans/",
            json={
                "target_id": target_id,
                "scan_type": "quick"
            }
        )

        assert scan_response.status_code == 200
        scan_id = scan_response.json()["scan_id"]

        # Simulate Nuclei completion
        scans.scans_collection.update_one(
            {"_id": ObjectId(scan_id)},
            {
                "$set": {
                    "status": "pending",
                    "overall_status": "completed"
                }
            }
        )

        # Check individual scan endpoint
        response = client.get(f"/scans/{scan_id}")

        assert response.status_code == 200
        assert response.json()["status"] == "completed"
        assert response.json()["overall_status"] == "completed"

    finally:
        if scan_id:
            client.delete(f"/scans/{scan_id}")

        client.delete(f"/targets/{target_id}")

def test_all_scan_retrieval_endpoints_use_overall_status():

    target_data = {
        "name": "pytest-all-status-endpoints",
        "target": "127.0.0.1",
        "target_type": "ip",
        "description": "Status endpoint consistency test",
        "authorized": True
    }

    target_response = client.post("/targets/", json=target_data)
    assert target_response.status_code == 200

    target_id = target_response.json()["target_id"]
    scan_id = None

    try:
        scan_response = client.post(
            "/scans/",
            json={
                "target_id": target_id,
                "scan_type": "quick"
            }
        )

        assert scan_response.status_code == 200
        scan_id = scan_response.json()["scan_id"]

        scans.scans_collection.update_one(
            {"_id": ObjectId(scan_id)},
            {
                "$set": {
                    "status": "pending",
                    "overall_status": "completed"
                }
            }
        )

        # GET all scans
        all_response = client.get("/scans/")
        assert all_response.status_code == 200

        matching = [
            s for s in all_response.json()["scans"]
            if s["_id"] == scan_id
        ]
        assert matching[0]["status"] == "completed"

        # GET scans by target
        target_scans = client.get(
            f"/scans/target/{target_id}"
        )
        assert target_scans.status_code == 200
        assert target_scans.json()[0]["status"] == "completed"

        # GET scan search
        search_response = client.get(
            "/scans/search?status=completed"
        )
        assert search_response.status_code == 200

        assert any(
            s["_id"] == scan_id
            for s in search_response.json()
        )

    finally:
        if scan_id:
            client.delete(f"/scans/{scan_id}")

        client.delete(f"/targets/{target_id}")

def test_manual_scan_status_updates_both_fields():

    target_data = {
        "name": "pytest-manual-status",
        "target": "127.0.0.1",
        "target_type": "ip",
        "description": "Manual status synchronization test",
        "authorized": True
    }

    target_response = client.post("/targets/", json=target_data)
    assert target_response.status_code == 200

    target_id = target_response.json()["target_id"]
    scan_id = None

    try:
        scan_response = client.post(
            "/scans/",
            json={
                "target_id": target_id,
                "scan_type": "quick"
            }
        )

        assert scan_response.status_code == 200
        scan_id = scan_response.json()["scan_id"]

        response = client.patch(
            f"/scans/{scan_id}/status",
            params={"status": "completed"}
        )

        assert response.status_code == 200

        scan = scans.scans_collection.find_one(
            {"_id": ObjectId(scan_id)}
        )

        assert scan["status"] == "completed"
        assert scan["overall_status"] == "completed"

    finally:
        if scan_id:
            client.delete(f"/scans/{scan_id}")

        client.delete(f"/targets/{target_id}")

def test_scan_pagination():

    base_time = datetime.now(timezone.utc)

    test_scans = [
        {
            "target_id": "pagination-test",
            "scan_type": "quick",
            "status": "completed",
            "overall_status": "completed",
            "created_at": base_time + timedelta(seconds=i)
        }
        for i in range(3)
    ]

    result = scans.scans_collection.insert_many(test_scans)
    inserted_ids = result.inserted_ids

    try:
        total_before = scans.scans_collection.count_documents({})

        # Test first page
        response = client.get("/scans/?skip=0&limit=2")

        assert response.status_code == 200

        data = response.json()

        assert data["total"] == total_before
        assert data["skip"] == 0
        assert data["limit"] == 2
        assert len(data["scans"]) == 2

        # Test second page
        response = client.get("/scans/?skip=1&limit=2")

        assert response.status_code == 200

        data = response.json()

        assert data["skip"] == 1
        assert len(data["scans"]) == 2

        # Verify the first record was skipped
        assert data["scans"][0]["_id"] != str(inserted_ids[2])

    finally:
        scans.scans_collection.delete_many({
            "_id": {"$in": inserted_ids}
        })

def test_scan_pagination_validation():

    # Negative skip should fail
    response = client.get("/scans/?skip=-1&limit=10")
    assert response.status_code == 422

    # Zero limit should fail
    response = client.get("/scans/?skip=0&limit=0")
    assert response.status_code == 422

    # Limit above 100 should fail
    response = client.get("/scans/?skip=0&limit=101")
    assert response.status_code == 422