import * as os from 'os';

export interface SandboxCapability {
  platform: 'linux' | 'win32' | 'darwin' | string;
  is_isolated_process_supported: boolean;
  is_network_isolation_supported: boolean;
  is_rlimit_supported: boolean;
  is_cgroup_supported: boolean;
  sandbox_status: 'AVAILABLE' | 'RESTRICTED' | 'UNAVAILABLE';
  reasons: string[];
}

export function probeSandboxCapabilities(): SandboxCapability {
  const platform = os.platform();
  const reasons: string[] = [];
  let isIsolatedProcess = true;
  let isNetworkIsolation = false;
  let isRlimit = false;
  let isCgroup = false;

  if (platform === 'linux') {
    isRlimit = true;
    isNetworkIsolation = true; // supported via unshare -n / network namespaces
    isCgroup = true;
  } else if (platform === 'win32') {
    isIsolatedProcess = true;
    isNetworkIsolation = false;
    isRlimit = false;
    reasons.push('Windows 平台使用独立 JobObject 与受限环境变量运行，不支持 Linux setrlimit');
  } else if (platform === 'darwin') {
    isRlimit = true;
    isNetworkIsolation = false;
  }

  let status: 'AVAILABLE' | 'RESTRICTED' | 'UNAVAILABLE' = 'AVAILABLE';
  if (!isNetworkIsolation) {
    status = 'RESTRICTED';
    reasons.push('未检测到完全硬件级网络名称空间隔离，已启用应用层无网络子进程与受控环境');
  }

  return {
    platform,
    is_isolated_process_supported: isIsolatedProcess,
    is_network_isolation_supported: isNetworkIsolation,
    is_rlimit_supported: isRlimit,
    is_cgroup_supported: isCgroup,
    sandbox_status: status,
    reasons,
  };
}
