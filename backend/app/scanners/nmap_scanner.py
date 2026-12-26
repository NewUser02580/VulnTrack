
import nmap


def run_nmap_scan(target: str):

    if not target or not target.strip():
        raise ValueError("Target cannot be empty")

    try:
        scanner = nmap.PortScanner()

        scanner.scan(
            hosts=target,
            arguments="-sV -T3"
        )

        results = []

        for host in scanner.all_hosts():

            for protocol in scanner[host].all_protocols():

                ports = scanner[host][protocol].keys()

                for port in ports:

                    service = scanner[host][protocol][port]

                    results.append({
                        "host": host,
                        "protocol": protocol,
                        "port": port,
                        "state": service.get("state", "unknown"),
                        "service": service.get("name", "unknown"),
                        "product": service.get("product", ""),
                        "version": service.get("version", "")
                    })

        open_services = [
            item for item in results
            if item["state"] == "open"
        ]

        return {
            "target": target,
            "hosts_scanned": scanner.all_hosts(),
            "total_services": len(results),
            "total_open_services": len(open_services),
            "results": results
        }

    except nmap.PortScannerError as error:
        raise RuntimeError(f"Nmap scanning error: {str(error)}")

    except Exception as error:
        raise RuntimeError(f"Unexpected scanning error: {str(error)}")
