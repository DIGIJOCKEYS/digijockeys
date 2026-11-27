from __future__ import annotations

import os
import platform
import re
from dataclasses import dataclass
from pathlib import Path

from app.collectors.base import BaseCollector
from app.schemas.common import ServiceHealth, SourceType
from app.schemas.monitoring import (
    CpuMetrics,
    MemoryMetrics,
    NetworkInterfaceMetrics,
    OperatingSystemInfo,
    StorageVolumeMetrics,
    VpsMonitoringData,
)

PROC_ROOT = Path("/proc")
ETC_OS_RELEASE = Path("/etc/os-release")

# Bounded reads: these files are small kernel-generated text. A hard cap keeps a
# surprise (or a bind mount) from turning a read into a memory spike.
MAX_PROC_BYTES = 64 * 1024

# Interfaces that only ever carry loopback or container-internal traffic.
_IGNORED_INTERFACES = frozenset({"lo", "docker0", "veth", "br-", "virbr", "tunl0"})

# Volumes that are not host storage the operator cares about.
_IGNORED_FILESYSTEMS = frozenset(
    {
        "tmpfs",
        "devtmpfs",
        "squashfs",
        "overlay",
        "proc",
        "sysfs",
        "cgroup",
        "cgroup2",
        "ramfs",
        "autofs",
        "nsfs",
        "fuse.lxcfs",
    }
)


@dataclass(frozen=True)
class HostPaths:
    """Every path the collector is allowed to touch, fixed at construction."""

    proc: Path = PROC_ROOT
    os_release: Path = ETC_OS_RELEASE
    mounts: Path = Path("/proc/mounts")

    def child(self, name: str) -> Path:
        return self.proc / name


class VpsCollector(BaseCollector[VpsMonitoringData]):
    """Read-only host telemetry from the kernel's own /proc and /etc/os-release.

    No shell, no subprocess, no privilege: only bounded reads of fixed paths plus
    ``os.statvfs`` on the mount points already listed in ``/proc/mounts``.
    """

    source_id = "vps"
    source_name = "VPS infrastructure"
    source_type = SourceType.VPS_INFRASTRUCTURE
    collector_id = "vps-read-only"
    data_model = VpsMonitoringData
    configured = False

    def __init__(
        self,
        *,
        timeout_seconds: float = 10,
        paths: HostPaths | None = None,
        max_volumes: int = 8,
        configured: bool | None = None,
    ) -> None:
        super().__init__(timeout_seconds=timeout_seconds)
        if not isinstance(max_volumes, int) or not 1 <= max_volumes <= 32:
            raise ValueError("max_volumes must be between 1 and 32.")
        self.paths = paths or HostPaths()
        self.max_volumes = max_volumes
        # Collection is opt-in. `None` keeps the class default so subclasses can
        # declare their own configured state.
        if configured is not None:
            self.configured = configured

    async def collect_data(self) -> VpsMonitoringData:
        cpu = self._cpu_metrics()
        memory = self._memory_metrics()
        storage = self._storage_metrics()
        return VpsMonitoringData(
            health=_derive_health(cpu=cpu, memory=memory, storage=storage),
            operating_system=self._operating_system(),
            cpu=cpu,
            memory=memory,
            storage=storage or None,
            uptime_seconds=self._uptime_seconds(),
            network=self._network_metrics() or None,
        )

    # -- reads -------------------------------------------------------------

    def _read_text(self, path: Path) -> str | None:
        """Read a bounded amount of text from a fixed path, or return None."""
        try:
            with open(path, "rb") as handle:
                return handle.read(MAX_PROC_BYTES).decode("utf-8", "replace")
        except OSError:
            return None

    def _operating_system(self) -> OperatingSystemInfo | None:
        raw = self._read_text(self.paths.os_release)
        fields: dict[str, str] = {}
        if raw:
            for line in raw.splitlines():
                if "=" not in line or line.lstrip().startswith("#"):
                    continue
                key, _, value = line.partition("=")
                fields[key.strip()] = value.strip().strip('"').strip("'")
        name = fields.get("PRETTY_NAME") or fields.get("NAME")
        architecture = platform.machine() or None
        if not name and not architecture:
            return None
        return OperatingSystemInfo(
            name=name[:120] if name else None,
            version=(fields.get("VERSION_ID") or None),
            architecture=architecture[:64] if architecture else None,
        )

    def _cpu_metrics(self) -> CpuMetrics | None:
        logical = _logical_processor_count(self.paths.child("cpuinfo"))
        load1 = _first_load_average(self.paths.child("loadavg"))
        usage = _cpu_utilization(self.paths.child("stat"))
        if logical is None and load1 is None and usage is None:
            return None
        return CpuMetrics(
            utilization_percent=usage,
            logical_processors=logical,
            load_average_1m=load1,
        )

    def _memory_metrics(self) -> MemoryMetrics | None:
        raw = self._read_text(self.paths.child("meminfo"))
        if not raw:
            return None
        values: dict[str, int] = {}
        for line in raw.splitlines():
            key, _, rest = line.partition(":")
            parts = rest.split()
            if not parts:
                continue
            try:
                # /proc/meminfo reports kibibytes.
                values[key.strip()] = int(parts[0]) * 1024
            except ValueError:
                continue
        total = values.get("MemTotal")
        available = values.get("MemAvailable")
        if total is None or total <= 0:
            return None
        if available is not None:
            available = min(available, total)
        used = total - available if available is not None else None
        percent = None
        if used is not None:
            percent = round(min(100.0, used / total * 100.0), 1)
        return MemoryMetrics(
            utilization_percent=percent,
            total_bytes=total,
            used_bytes=used,
            available_bytes=available,
        )

    def _storage_metrics(self) -> list[StorageVolumeMetrics]:
        raw = self._read_text(self.paths.mounts)
        if not raw:
            return []
        seen_mounts: set[str] = set()
        volumes: list[StorageVolumeMetrics] = []
        for line in raw.splitlines():
            parts = line.split()
            if len(parts) < 3:
                continue
            _device, mount_point, filesystem = parts[0], parts[1], parts[2]
            if filesystem in _IGNORED_FILESYSTEMS or mount_point in seen_mounts:
                continue
            seen_mounts.add(mount_point)
            try:
                stats = os.statvfs(mount_point)
            except OSError:
                continue
            total = stats.f_blocks * stats.f_frsize
            if total <= 0:
                continue
            used = total - stats.f_bfree * stats.f_frsize
            used = max(0, min(used, total))
            volumes.append(
                StorageVolumeMetrics(
                    volume_id=mount_point[:120],
                    filesystem=filesystem[:64],
                    total_bytes=total,
                    used_bytes=used,
                    utilization_percent=round(used / total * 100.0, 1),
                )
            )
        volumes.sort(key=lambda volume: volume.total_bytes or 0, reverse=True)
        return volumes[: self.max_volumes]

    def _uptime_seconds(self) -> int | None:
        raw = self._read_text(self.paths.child("uptime"))
        if not raw:
            return None
        parts = raw.split()
        if not parts:
            return None
        try:
            return max(0, int(float(parts[0])))
        except ValueError:
            return None

    def _network_metrics(self) -> list[NetworkInterfaceMetrics]:
        raw = self._read_text(self.paths.child("net/dev"))
        if not raw:
            return []
        interfaces: list[NetworkInterfaceMetrics] = []
        # The first two lines are the two header rows.
        for line in raw.splitlines()[2:]:
            name, _, rest = line.partition(":")
            interface = name.strip()
            if not interface or interface in _IGNORED_INTERFACES:
                continue
            if any(
                interface.startswith(prefix)
                for prefix in _IGNORED_INTERFACES
                if prefix.endswith("-")
            ):
                continue
            columns = rest.split()
            if len(columns) < 9:
                continue
            try:
                received = int(columns[0])
                transmitted = int(columns[8])
            except ValueError:
                continue
            interfaces.append(
                NetworkInterfaceMetrics(
                    interface_id=interface[:64],
                    received_bytes=max(0, received),
                    transmitted_bytes=max(0, transmitted),
                )
            )
        return interfaces[:8]


def _logical_processor_count(cpuinfo: Path) -> int | None:
    try:
        with open(cpuinfo, "rb") as handle:
            raw = handle.read(MAX_PROC_BYTES).decode("utf-8", "replace")
    except OSError:
        return None
    count = len(re.findall(r"^processor\s*:", raw, flags=re.MULTILINE))
    return count or None


def _first_load_average(loadavg: Path) -> float | None:
    try:
        with open(loadavg, "rb") as handle:
            raw = handle.read(1024).decode("utf-8", "replace")
    except OSError:
        return None
    parts = raw.split()
    if not parts:
        return None
    try:
        value = float(parts[0])
    except ValueError:
        return None
    return value if value >= 0 else None


def _cpu_utilization(stat: Path) -> float | None:
    """Aggregate non-idle jiffies since boot as a 0-100 utilisation figure."""
    try:
        with open(stat, "rb") as handle:
            raw = handle.read(MAX_PROC_BYTES).decode("utf-8", "replace")
    except OSError:
        return None
    for line in raw.splitlines():
        if not line.startswith("cpu "):
            continue
        columns = line.split()[1:]
        if len(columns) < 4:
            return None
        try:
            values = [int(column) for column in columns]
        except ValueError:
            return None
        total = sum(values)
        idle = values[3] + (values[4] if len(values) > 4 else 0)
        if total <= 0:
            return None
        busy = max(0, total - idle)
        return round(min(100.0, busy / total * 100.0), 1)
    return None


def _derive_health(
    *,
    cpu: CpuMetrics | None,
    memory: MemoryMetrics | None,
    storage: list[StorageVolumeMetrics],
) -> ServiceHealth:
    """Healthy/degraded/unhealthy from measured thresholds, never from absence.

    A missing metric is not evidence of health, so it cannot by itself produce
    ``healthy``: unknown inputs leave the derived state at ``unknown`` unless a
    measured value is already bad.
    """
    measured = False
    degraded = False
    unhealthy = False

    if memory is not None and memory.utilization_percent is not None:
        measured = True
        degraded = degraded or memory.utilization_percent >= 85
        unhealthy = unhealthy or memory.utilization_percent >= 95

    for volume in storage:
        if volume.utilization_percent is None:
            continue
        measured = True
        degraded = degraded or volume.utilization_percent >= 85
        unhealthy = unhealthy or volume.utilization_percent >= 95

    if cpu is not None:
        if cpu.utilization_percent is not None:
            measured = True
            degraded = degraded or cpu.utilization_percent >= 85
            unhealthy = unhealthy or cpu.utilization_percent >= 95
        if (
            cpu.load_average_1m is not None
            and cpu.logical_processors is not None
            and cpu.logical_processors > 0
        ):
            measured = True
            per_processor = cpu.load_average_1m / cpu.logical_processors
            degraded = degraded or per_processor >= 1.5
            unhealthy = unhealthy or per_processor >= 3.0

    if unhealthy:
        return ServiceHealth.UNHEALTHY
    if degraded:
        return ServiceHealth.DEGRADED
    return ServiceHealth.HEALTHY if measured else ServiceHealth.UNKNOWN
