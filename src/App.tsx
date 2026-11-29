import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  PublicBootstrapData,
  PublicWebsite,
} from './components/PublicWebsite';
import {
  ManagementPortal,
  WorkspaceData,
} from './components/ManagementPortal';
import {
  AdmissionRecord,
  InternalModuleId,
  PublicPageId,
  RoleCode,
} from './types/domain';
import { canRoleAccessModule, getAllowedModulesForRole } from './utils/tahfidzLogic';

export default function App() {
  const [publicData, setPublicData] = useState<PublicBootstrapData | null>(null);
  const [workspaceData, setWorkspaceData] = useState<WorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Token held strictly in React memory (never in localStorage)
  const authTokenRef = useRef<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const [viewMode, setViewMode] = useState<'public' | 'dashboard'>('public');
  const [activePublicPage, setActivePublicPage] =
    useState<PublicPageId>('home');
  const [activeInternalModule, setActiveInternalModule] =
    useState<InternalModuleId>('overview');

  const apiRequest = useCallback(
    async <T = unknown>(
      path: string,
      options: RequestInit = {}
    ): Promise<T> => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...((options.headers as Record<string, string>) || {}),
      };
      if (authTokenRef.current) {
        headers.Authorization = `Bearer ${authTokenRef.current}`;
      }
      const res = await fetch(path, {
        ...options,
        headers,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || `Permintaan gagal (${res.status})`);
      }
      return json as T;
    },
    []
  );

  const fetchPublicBootstrap = useCallback(async () => {
    const data = await apiRequest<PublicBootstrapData>('/api/public/bootstrap');
    setPublicData(data);
    return data;
  }, [apiRequest]);

  const fetchWorkspace = useCallback(async () => {
    if (!authTokenRef.current) return;
    const ws = await apiRequest<WorkspaceData>('/api/workspace');
    setWorkspaceData(ws);
    if (!canRoleAccessModule(ws.currentUser.role, activeInternalModule)) {
      const allowed = getAllowedModulesForRole(ws.currentUser.role);
      setActiveInternalModule(allowed[0] || 'overview');
    }
  }, [apiRequest, activeInternalModule]);

  const handleLogin = useCallback(
    async (payload: {
      usernameOrEmail?: string;
      password?: string;
      roleCode?: RoleCode;
    }) => {
      const resp = await apiRequest<{
        token: string;
        user: { role: RoleCode };
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      authTokenRef.current = resp.token;
      setIsAuthenticated(true);
      await fetchWorkspace();
      const allowed = getAllowedModulesForRole(resp.user.role);
      setActiveInternalModule(allowed[0] || 'overview');
      setViewMode('dashboard');
    },
    [apiRequest, fetchWorkspace]
  );

  const handleClaimAdminPassword = useCallback(
    async (newPassword: string) => {
      const resp = await apiRequest<{
        token: string;
      }>('/api/auth/claim-admin', {
        method: 'POST',
        body: JSON.stringify({ newPassword }),
      });
      authTokenRef.current = resp.token;
      setIsAuthenticated(true);
      await fetchPublicBootstrap();
      await fetchWorkspace();
      setActiveInternalModule('overview');
      setViewMode('dashboard');
    },
    [apiRequest, fetchPublicBootstrap, fetchWorkspace]
  );

  const handleSubmitAdmission = useCallback(
    async (payload: Record<string, unknown>): Promise<AdmissionRecord> => {
      const resp = await apiRequest<{ admission: AdmissionRecord }>(
        '/api/public/admissions',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );
      await fetchPublicBootstrap();
      if (authTokenRef.current) {
        await fetchWorkspace();
      }
      return resp.admission;
    },
    [apiRequest, fetchPublicBootstrap, fetchWorkspace]
  );

  const handleQuickSwitchRole = useCallback(
    async (role: RoleCode) => {
      await handleLogin({ roleCode: role });
    },
    [handleLogin]
  );

  const handleLogout = useCallback(() => {
    authTokenRef.current = null;
    setIsAuthenticated(false);
    setWorkspaceData(null);
    setViewMode('public');
    setActivePublicPage('home');
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        await fetchPublicBootstrap();
        const params = new URLSearchParams(window.location.search);
        if (params.get('autostart') === '1') {
          await handleLogin({ roleCode: 'SUPER_ADMIN' });
        }
      } catch (err: unknown) {
        if (mounted) {
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Gagal memuat data lembaga TPQ Tahfidz Al Bayan.'
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [fetchPublicBootstrap, handleLogin]);

  if (loading && !publicData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F6EF] text-[#064E3B] p-6">
        <div className="bg-white rounded-xl border border-[#26332E]/10 p-8 max-w-md w-full text-center space-y-3">
          <div className="text-lg font-bold text-[#064E3B]">
            TPQ Tahfidz Al Bayan
          </div>
          <p className="text-xs text-[#87918A]">
            Memuat sistem informasi lembaga dan database tahfidz...
          </p>
        </div>
      </div>
    );
  }

  if (loadError || !publicData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F6EF] text-[#26332E] p-6">
        <div className="bg-white rounded-xl border border-red-200 p-8 max-w-md w-full space-y-4">
          <div className="text-base font-bold text-red-700">
            Gangguan Koneksi Sistem
          </div>
          <p className="text-xs text-[#26332E]/80">
            {loadError || 'Data tidak tersedia.'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#087A55] rounded-lg cursor-pointer"
          >
            Muat Ulang Halaman
          </button>
        </div>
      </div>
    );
  }

  if (viewMode === 'dashboard' && isAuthenticated && workspaceData) {
    return (
      <ManagementPortal
        workspace={workspaceData}
        activeModule={activeInternalModule}
        onSelectModule={setActiveInternalModule}
        onSwitchToPublic={() => setViewMode('public')}
        onLogout={handleLogout}
        onQuickSwitchRole={handleQuickSwitchRole}
        apiRequest={apiRequest}
        onRefreshWorkspace={async () => {
          await fetchWorkspace();
          await fetchPublicBootstrap();
        }}
      />
    );
  }

  return (
    <PublicWebsite
      data={publicData}
      activePage={activePublicPage}
      onNavigate={setActivePublicPage}
      onSubmitAdmission={handleSubmitAdmission}
      onLogin={handleLogin}
      onClaimAdminPassword={handleClaimAdminPassword}
      isAuthenticated={isAuthenticated}
      onOpenDashboard={() => setViewMode('dashboard')}
    />
  );
}
