import React, { useState, useEffect } from 'react';
import { Play, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { DataTable, Column } from '../components/DataTable';
import { StatusBadge } from '../components/StatusBadge';
import { QikinkDiagnosticResult } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

interface DispatchLog {
  id: string;
  orderNumber: string;
  qikinkOrderId: string;
  courier: string;
  trackingNumber: string;
  status: 'acknowledged' | 'printing' | 'shipped' | 'delivered';
  timestamp: string;
}

export const AdminFulfillmentPage: React.FC = () => {
  const [diagnosticResult, setDiagnosticResult] = useState<QikinkDiagnosticResult | null>(null);
  const [testing, setTesting] = useState<boolean>(false);
  const [dispatchLogs, setDispatchLogs] = useState<DispatchLog[]>([]);

  const fetchFulfillments = async () => {
    try {
      const [localRes, qikinkRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/v1/admin/orders`).catch(() => null),
        fetch(`${API_BASE_URL}/api/v1/admin/qikink/orders`).catch(() => null),
      ]);

      const combined: DispatchLog[] = [];
      const seenQikinkIds = new Set<string>();

      if (qikinkRes && qikinkRes.ok) {
        const qData = await qikinkRes.json();
        if (Array.isArray(qData)) {
          qData.forEach((q: any, idx: number) => {
            const qId = String(q.order_id || '');
            if (qId) seenQikinkIds.add(qId);
            const st = String(q.status || '').toLowerCase();
            combined.push({
              id: `qk_${qId || idx}`,
              orderNumber: q.number || `QIK-${qId}`,
              qikinkOrderId: qId || 'Pending',
              courier: q.shipping?.courier_provider_name || q.shipping_type || 'Qikink Domestic Shipping',
              trackingNumber: q.shipping?.awb || 'Awaiting AWB',
              status: st.includes('deliver')
                ? 'delivered'
                : st.includes('ship') || st.includes('dispatch')
                  ? 'shipped'
                  : st.includes('print') || st.includes('prod')
                    ? 'printing'
                    : 'acknowledged',
              timestamp: q.created_on || '',
            });
          });
        }
      }

      if (localRes && localRes.ok) {
        const data = await localRes.json();
        if (Array.isArray(data)) {
          data.forEach((o: any, idx: number) => {
            const qId = String(o.qikinkOrderId || o.qikink_order_id || '');
            if (qId && seenQikinkIds.has(qId)) return;
            const ordNum = o.orderNumber || o.order_number || '';
            const trackNum = o.trackingNumber || o.tracking_number;
            combined.push({
              id: String(o.id || idx + 1),
              orderNumber: ordNum,
              qikinkOrderId: qId || 'Pending',
              courier: (trackNum || '').includes('BLUE') ? 'BlueDart Express' : 'Delhivery Surface',
              trackingNumber: trackNum || 'Awaiting AWB',
              status: o.status === 'delivered' ? 'delivered' : o.status === 'dispatched' ? 'shipped' : o.status === 'processing' ? 'printing' : 'acknowledged',
              timestamp: o.createdAt || o.created_at || '',
            });
          });
        }
      }

      setDispatchLogs(combined);
    } catch (err) {
      console.warn('Failed to fetch fulfillments:', err);
    }
  };

  useEffect(() => {
    fetchFulfillments();
  }, []);

  const runSandboxDiagnostic = async () => {
    setTesting(true);
    const start = performance.now();

    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/admin/qikink/sandbox-test`, {
        method: 'POST',
      });
      const latencyMs = Math.round(performance.now() - start);
      const data = await res.json().catch(() => ({}));

      const formatDetail = (detail: any): string => {
        if (!detail) return '';
        if (typeof detail === 'string') return detail;
        if (Array.isArray(detail)) return detail.map((d) => d?.msg || JSON.stringify(d)).join(', ');
        return JSON.stringify(detail);
      };

      if (res.ok && data.success !== false) {
        setDiagnosticResult({
          timestamp: new Date().toLocaleTimeString(),
          status: 'success',
          httpStatus: res.status,
          latencyMs,
          message: String(data.message || 'Qikink sandbox test order successfully dispatched and validated.'),
          rawPayload: data,
        });
        fetchFulfillments();
      } else {
        setDiagnosticResult({
          timestamp: new Date().toLocaleTimeString(),
          status: 'error',
          httpStatus: res.status,
          latencyMs,
          message: formatDetail(data.detail) || String(data.message || 'Qikink API rejected simulated dispatch test.'),
          rawPayload: data,
        });
      }
    } catch (err: any) {
      const latencyMs = Math.round(performance.now() - start);
      setDiagnosticResult({
        timestamp: new Date().toLocaleTimeString(),
        status: 'error',
        latencyMs,
        message: 'Network failure connecting to FastAPI orders sandbox endpoint.',
        rawPayload: { error: String(err) },
      });
    } finally {
      setTesting(false);
    }
  };

  const columns: Column<DispatchLog>[] = [
    {
      key: 'orderNumber',
      header: 'Order Reference',
      render: (d) => <span className="font-bold text-[#F4F0E8]">{d.orderNumber}</span>,
    },
    {
      key: 'qikinkOrderId',
      header: 'Qikink POD ID',
      render: (d) => <span className="text-[#A8A29E] font-medium">{d.qikinkOrderId}</span>,
    },
    {
      key: 'courier',
      header: 'Assigned Carrier',
      render: (d) => <span className="text-[#F4F0E8]">{d.courier}</span>,
    },
    {
      key: 'trackingNumber',
      header: 'AWB Waybill',
      render: (d) => <span className="text-xs text-[#C85A2E] font-semibold">{d.trackingNumber}</span>,
    },
    {
      key: 'status',
      header: 'Fulfillment State',
      render: (d) => <StatusBadge status={d.status} />,
    },
    {
      key: 'timestamp',
      header: 'Dispatch Time',
      align: 'right',
      render: (d) => <span className="text-[#716B63]">{d.timestamp}</span>,
    },
  ];

  return (
    <div className="space-y-6 font-montserrat">
      {/* Header */}
      <div>
        <span className="text-[10px] uppercase font-bold tracking-[0.24em] text-[#C85A2E] block mb-1">
          CARRIER INTEGRATION
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F0E8]">
          Fulfillment & Qikink POD Console<span className="text-[#C85A2E]">.</span>
        </h1>
        <p className="text-xs text-[#A8A29E] mt-1">
          Monitor automated print-on-demand dispatches, carrier AWB syncs, and sandbox health
        </p>
      </div>

      {/* Interactive POD Sandbox Diagnostics Card */}
      <div className="bg-[#141414] border border-[#242321] rounded-2xl p-6 sm:p-7 shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#242321]">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-widest text-[#C85A2E]">
              LIVE DIAGNOSTICS
            </span>
            <h3 className="text-lg font-bold text-[#F4F0E8] mt-1">
              Qikink POD Sandbox Diagnostic Test
            </h3>
            <p className="text-xs text-[#716B63] mt-1">
              Sends an automated test payload to Qikink sandbox to verify API token authentication & schema validity
            </p>
          </div>

          <button
            onClick={runSandboxDiagnostic}
            disabled={testing}
            className="px-4 py-2.5 bg-[#C85A2E] hover:bg-[#a64720] disabled:opacity-50 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-2 cursor-pointer shrink-0"
          >
            {testing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-white" />}
            <span>{testing ? 'Testing Sandbox...' : 'Run Sandbox Test'}</span>
          </button>
        </div>

        {/* Diagnostic Output Panel */}
        {diagnosticResult && (
          <div className="mt-5 p-4 bg-[#0B0B0B] border border-[#242321] rounded-xl text-xs space-y-3 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {diagnosticResult.status === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#86C286]" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-[#D47984]" />
                )}
                <span className={diagnosticResult.status === 'success' ? 'text-[#86C286] font-bold' : 'text-[#D47984] font-bold'}>
                  {diagnosticResult.message}
                </span>
              </div>
              <span className="text-[#716B63]">
                Latency: <span className="text-[#F4F0E8] font-bold">{diagnosticResult.latencyMs}ms</span> | {diagnosticResult.timestamp}
              </span>
            </div>

            {diagnosticResult.rawPayload && (
              <pre className="p-3 bg-[#141414] border border-[#242321] rounded-lg text-[11px] text-[#A8A29E] overflow-x-auto max-h-48 leading-relaxed font-mono">
                {JSON.stringify(diagnosticResult.rawPayload, null, 2)}
              </pre>
            )}
          </div>
        )}
      </div>

      {/* Dispatch History Table */}
      <DataTable
        columns={columns}
        data={dispatchLogs}
        searchKey={(d) => `${d.orderNumber} ${d.qikinkOrderId} ${d.trackingNumber}`}
        searchPlaceholder="Filter dispatches by order or tracking number..."
      />
    </div>
  );
};
