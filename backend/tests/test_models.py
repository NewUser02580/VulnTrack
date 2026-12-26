
import pytest
from pydantic import ValidationError

from backend.app.models.target import TargetModel
from backend.app.models.scan import ScanModel
from backend.app.models.finding import FindingModel
from backend.app.models.service import ServiceModel

def test_target_model():
    target = TargetModel(
        name="Test Website",
        target="scanme.nmap.org",
        target_type="domain"
    )
    assert target.name == "Test Website"
    assert target.is_active is True


def test_scan_model():
    scan = ScanModel(
        target_id="target123",
        scan_type="full"
    )
    assert scan.status == "pending"
    assert scan.total_findings == 0


def test_finding_model():
    finding = FindingModel(
        scan_id="scan123",
        title="Open Port Detected",
        description="An open port was detected.",
        severity="medium",
        port=8080
    )
    assert finding.severity == "medium"
    assert finding.port == 8080


def test_invalid_target_type():
    with pytest.raises(ValidationError):
        TargetModel(
            name="Test Website",
            target="example.com",
            target_type="invalid"
        )


def test_invalid_severity():
    with pytest.raises(ValidationError):
        FindingModel(
            scan_id="scan123",
            title="Test Finding",
            description="Test description",
            severity="urgent"
        )


def test_service_model():

    service = ServiceModel(
        scan_id="scan123",
        host="127.0.0.1",
        protocol="tcp",
        port=3306,
        state="open",
        service="mysql",
        product="MySQL",
        version="8.0.44"
    )

    assert service.port == 3306
    assert service.protocol == "tcp"
    assert service.state == "open"


def test_service_model_optional_fields():

    service = ServiceModel(
        scan_id="scan123",
        host="127.0.0.1",
        protocol="tcp",
        port=80,
        state="open"
    )

    assert service.service is None
    assert service.product is None
    assert service.version is None


def test_invalid_service_port():

    with pytest.raises(ValidationError):
        ServiceModel(
            scan_id="scan123",
            host="127.0.0.1",
            protocol="tcp",
            port=-1,
            state="open"
        )

def test_invalid_service_protocol():

    with pytest.raises(ValidationError):
        ServiceModel(
            scan_id="scan123",
            host="127.0.0.1",
            protocol="invalid",
            port=3306,
            state="open"
        )

def test_invalid_service_state():

    with pytest.raises(ValidationError):
        ServiceModel(
            scan_id="scan123",
            host="127.0.0.1",
            protocol="tcp",
            port=3306,
            state="invalid"
        )