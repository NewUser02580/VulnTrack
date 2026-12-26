
import os
import subprocess
import json
import tempfile

NUCLEI_PATH = r"D:\Tools\Nuclei\nuclei.exe"
TEMPLATES_PATH = r"D:\SecurityTools\nuclei-templates"


def run_nuclei_scan(target: str):

    if not target or not target.strip():
        raise ValueError("Target cannot be empty")

    if not os.path.isfile(NUCLEI_PATH):
        raise FileNotFoundError("Nuclei executable not found")

    if not os.path.isdir(TEMPLATES_PATH):
        raise FileNotFoundError("Nuclei templates directory not found")

    with tempfile.NamedTemporaryFile(
        mode="w",
        suffix=".jsonl",
        delete=False,
        encoding="utf-8"
    ) as output_file:
        output_path = output_file.name

    command = [
        NUCLEI_PATH,
        "-u", target,
        "-t", os.path.join(TEMPLATES_PATH, "http", "technologies"),
        "-jsonl-export", output_path,
        "-silent",
        "-no-color",
        "-rate-limit", "5",
        "-concurrency", "5",
        "-timeout", "10",
        "-retries", "1",
        "-no-stdin"
    ]

    try:
        result = subprocess.run(
            command,
            capture_output=True,
            text=True,
            timeout=300,
            check=False
        )

        findings = []

        if os.path.exists(output_path):
            with open(output_path, "r", encoding="utf-8") as file:
                for line in file:
                    if line.strip():
                        findings.append(json.loads(line))

        if result.returncode != 0 and not findings:
            raise RuntimeError(
                result.stderr.strip() or "Nuclei scan failed"
            )

        return {
            "target": target,
            "total_findings": len(findings),
            "findings": findings
        }

    finally:
        if os.path.exists(output_path):
            os.remove(output_path)


def normalize_nuclei_finding(finding: dict, scan_id: str):

    info = finding.get("info", {})

    title = info.get("name", "Unknown Nuclei Finding")
    severity = info.get("severity", "info").lower()

    valid_severities = {
        "critical", "high", "medium", "low", "info"
    }

    if severity not in valid_severities:
        severity = "info"

    template_id = finding.get("template-id", "unknown")
    matched_at = finding.get("matched-at", "")
    description = info.get("description", "")

    full_description = (
        f"{description}\n"
        f"Template ID: {template_id}\n"
        f"Matched URL: {matched_at}"
    )

    return {
        "scan_id": scan_id,
        "title": title[:200],
        "description": full_description,
        "severity": severity,
        "affected_service": finding.get("type"),
        "port": (
            int(finding["port"])
            if str(finding.get("port", "")).isdigit()
            else None
        ),
        "cve_id": finding.get("info", {}).get("classification", {}).get("cve-id"),
        "remediation": info.get("remediation")
    }
