import {
  Document,
  Image,
  Line,
  Page,
  Rect,
  StyleSheet,
  Svg,
  Text,
  View,
  renderToBuffer,
} from '@react-pdf/renderer';
import path from 'path';

const LOGO_URL = path.join(process.cwd(), 'assets/logo.png');

const C = {
  lime: '#D9F99D',
  limeInk: '#3F6212',
  ink: '#111827',
  muted: '#6B7280',
  border: '#E5E7EB',
  good: '#3F6212',
  bad: '#B91C1C',
};

export type ReportPdfData = {
  from: string;
  to: string;
  summary?: {
    occupancyRate: number;
    adr: string;
    revPar: string;
    totalRevenue: string;
    roomRevenue: string;
    roomNightsSold: number;
    roomNightsAvailable: number;
    activeRooms: number;
    nights: number;
    deltas: {
      occupancyRate: number | null;
      adr: number | null;
      revPar: number | null;
      totalRevenue: number | null;
    };
  } | null;
  invoices?: {
    counts: { paid: number; partiallyPaid: number; unpaid: number; void: number };
    amounts: { paid: string; partiallyPaid: string; unpaid: string };
  } | null;
  staff?: {
    byStaff: { name: string | null; role: string | null; bookingsCreated: number }[];
    housekeeping: { completed: number; total: number; completionRate: number };
  } | null;
  trend?: { by: 'day' | 'week' | 'month'; points: { date: string; revenue: string }[] } | null;
};

const styles = StyleSheet.create({
  page: {
    paddingVertical: 44,
    paddingHorizontal: 46,
    fontSize: 10,
    fontFamily: 'Helvetica',
    color: C.ink,
  },
  logo: { height: 34, marginBottom: 12, objectFit: 'contain', alignSelf: 'flex-start' },
  title: { fontSize: 18, fontFamily: 'Helvetica-Bold', letterSpacing: 0.3 },
  range: { fontSize: 9, color: C.muted, marginTop: 5 },
  accent: {
    height: 4,
    backgroundColor: C.lime,
    borderRadius: 999,
    marginTop: 16,
    marginBottom: 22,
  },

  kpis: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  kpi: { width: '23.5%', borderWidth: 1, borderColor: C.border, borderRadius: 12, padding: 12 },
  kpiLabel: { fontSize: 7.5, color: C.muted, letterSpacing: 1 },
  kpiValue: { fontSize: 16, fontFamily: 'Helvetica-Bold', marginTop: 6 },
  kpiDelta: { fontSize: 8.5, marginTop: 5, fontFamily: 'Helvetica-Bold' },

  section: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    letterSpacing: 0.8,
    marginTop: 26,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  thead: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: C.ink, paddingBottom: 6 },
  th: { fontSize: 7.5, color: C.muted, letterSpacing: 1 },
  cell: { fontSize: 10 },
  dim: { color: C.muted },
  right: { textAlign: 'right' },
  note: { fontSize: 9, color: C.muted, marginTop: 8 },

  // invoice columns
  iStatus: { width: '55%' },
  iCount: { width: '15%' },
  iAmount: { width: '30%' },
  // staff columns
  sMember: { width: '50%' },
  sRole: { width: '25%' },
  sBook: { width: '25%' },

  footer: {
    position: 'absolute',
    bottom: 34,
    left: 46,
    right: 46,
    textAlign: 'center',
    fontSize: 8,
    color: C.muted,
  },
});

const delta = (v: number | null) =>
  v == null
    ? { t: '—', c: C.muted }
    : { t: `${v > 0 ? '+' : ''}${v.toFixed(1)}% vs prev`, c: v >= 0 ? C.good : C.bad };

function Kpi({ label, value, d }: { label: string; value: string; d: number | null }) {
  const dl = delta(d);
  return (
    <View style={styles.kpi}>
      <Text style={styles.kpiLabel}>{label}</Text>
      <Text style={styles.kpiValue}>{value}</Text>
      <Text style={[styles.kpiDelta, { color: dl.c }]}>{dl.t}</Text>
    </View>
  );
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtK = (v: number) =>
  v >= 1e6
    ? `${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)}M`
    : v >= 1e3
      ? `${Math.round(v / 1e3)}k`
      : String(Math.round(v));

function TrendChart({ trend }: { trend: NonNullable<ReportPdfData['trend']> }) {
  const pts = trend.points.map((p) => ({ date: p.date, v: parseFloat(p.revenue) }));
  const n = pts.length || 1;
  const W = 520;
  const H = 152;
  const mL = 26;
  const mR = 6;
  const mT = 8;
  const mB = 18;
  const plotH = H - mT - mB;
  const max = Math.max(...pts.map((p) => p.v), 1);
  const yFor = (v: number) => mT + plotH * (1 - v / max);
  const base = mT + plotH;
  const slot = (W - mL - mR) / n;
  const bw = Math.min(slot * 0.68, 22);
  const grid = [0, 0.5, 1];
  const xLabel = (d: string) =>
    trend.by === 'month' ? MONTHS[parseInt(d.slice(5, 7), 10) - 1] : d.slice(5);
  const every = trend.by === 'month' ? 1 : Math.ceil(n / 7);

  return (
    <Svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 152, marginTop: 6 }}>
      {grid.map((f, i) => (
        <Line
          key={`g${i}`}
          x1={mL}
          y1={yFor(max * f)}
          x2={W - mR}
          y2={yFor(max * f)}
          stroke={C.border}
          strokeWidth={0.5}
        />
      ))}
      {grid.map((f, i) => (
        <Text
          key={`yl${i}`}
          x={mL - 6}
          y={yFor(max * f) + 2.5}
          textAnchor="end"
          fill={C.muted}
          style={{ fontSize: 6.5 }}
        >
          {fmtK(max * f)}
        </Text>
      ))}
      {pts.map((p, i) => {
        const x = mL + i * slot + slot / 2 - bw / 2;
        return (
          <Rect
            key={`b${i}`}
            x={x}
            y={yFor(p.v)}
            width={bw}
            height={base - yFor(p.v)}
            fill={C.limeInk}
          />
        );
      })}
      {pts.map((p, i) =>
        i % every === 0 || i === n - 1 ? (
          <Text
            key={`xl${i}`}
            x={mL + i * slot + slot / 2}
            y={H - 5}
            textAnchor="middle"
            fill={C.muted}
            style={{ fontSize: 6.5 }}
          >
            {xLabel(p.date)}
          </Text>
        ) : null,
      )}
    </Svg>
  );
}

function ReportDocument({ data }: { data: ReportPdfData }) {
  const s = data.summary;
  const ETB = (v: string) => `${v} ETB`;
  return (
    <Document title={`Performance Report ${data.from} to ${data.to}`}>
      <Page size="A4" style={styles.page}>
        <Image src={LOGO_URL} style={styles.logo} />
        <Text style={styles.title}>Performance Report</Text>
        <Text style={styles.range}>
          {data.from} to {data.to}
          {s ? ` · ${s.nights} nights · ${s.activeRooms} rooms` : ''}
        </Text>
        <View style={styles.accent} />

        {s && (
          <View>
            <View style={styles.kpis}>
              <Kpi
                label="OCCUPANCY"
                value={`${(s.occupancyRate * 100).toFixed(1)}%`}
                d={s.deltas.occupancyRate}
              />
              <Kpi label="ADR" value={ETB(s.adr)} d={s.deltas.adr} />
              <Kpi label="REVPAR" value={ETB(s.revPar)} d={s.deltas.revPar} />
              <Kpi label="REVENUE" value={ETB(s.totalRevenue)} d={s.deltas.totalRevenue} />
            </View>
            <Text style={styles.note}>
              Room nights sold {s.roomNightsSold} of {s.roomNightsAvailable} available. Deltas
              compare the preceding equal-length period; a dash means there is no prior period to
              compare.
            </Text>
          </View>
        )}

        {data.trend && data.trend.points.length > 0 && (
          <View>
            <Text style={styles.section}>REVENUE TREND</Text>
            <TrendChart trend={data.trend} />
            <Text style={styles.note}>
              Revenue by {data.trend.by} · {data.trend.points.length} periods · peak{' '}
              {Math.round(
                Math.max(...data.trend.points.map((p) => parseFloat(p.revenue)), 0),
              ).toLocaleString()}{' '}
              ETB
            </Text>
          </View>
        )}

        {data.invoices && (
          <View>
            <Text style={styles.section}>INVOICES</Text>
            <View style={styles.thead}>
              <Text style={[styles.th, styles.iStatus]}>STATUS</Text>
              <Text style={[styles.th, styles.iCount, styles.right]}>COUNT</Text>
              <Text style={[styles.th, styles.iAmount, styles.right]}>AMOUNT</Text>
            </View>
            {[
              ['Paid', data.invoices.counts.paid, data.invoices.amounts.paid],
              [
                'Partially paid',
                data.invoices.counts.partiallyPaid,
                data.invoices.amounts.partiallyPaid,
              ],
              ['Unpaid', data.invoices.counts.unpaid, data.invoices.amounts.unpaid],
              ['Void', data.invoices.counts.void, '—'],
            ].map(([label, count, amount]) => (
              <View key={String(label)} style={styles.row}>
                <Text style={[styles.cell, styles.iStatus]}>{label}</Text>
                <Text style={[styles.cell, styles.iCount, styles.right]}>{count}</Text>
                <Text style={[styles.cell, styles.iAmount, styles.right]}>
                  {amount === '—' ? '—' : ETB(String(amount))}
                </Text>
              </View>
            ))}
          </View>
        )}

        {data.staff && (
          <View>
            <Text style={styles.section}>STAFF</Text>
            <View style={styles.thead}>
              <Text style={[styles.th, styles.sMember]}>MEMBER</Text>
              <Text style={[styles.th, styles.sRole]}>ROLE</Text>
              <Text style={[styles.th, styles.sBook, styles.right]}>BOOKINGS</Text>
            </View>
            {data.staff.byStaff.length === 0 && (
              <Text style={[styles.note, { marginTop: 6 }]}>
                No bookings created in this period.
              </Text>
            )}
            {data.staff.byStaff.map((m, i) => (
              <View key={i} style={styles.row}>
                <Text style={[styles.cell, styles.sMember]}>{m.name ?? 'Unknown'}</Text>
                <Text style={[styles.cell, styles.sRole, styles.dim]}>{m.role ?? '—'}</Text>
                <Text style={[styles.cell, styles.sBook, styles.right]}>{m.bookingsCreated}</Text>
              </View>
            ))}
            <View style={styles.row}>
              <Text style={[styles.cell, { width: '70%' }]}>Housekeeping completion</Text>
              <Text style={[styles.cell, { width: '30%' }, styles.right]}>
                {data.staff.housekeeping.completed}/{data.staff.housekeeping.total} (
                {(data.staff.housekeeping.completionRate * 100).toFixed(0)}%)
              </Text>
            </View>
          </View>
        )}

        <Text style={styles.footer} fixed>
          Hill Side Hotel, Addis Ababa, Ethiopia · generated {new Date().toISOString().slice(0, 10)}
        </Text>
      </Page>
    </Document>
  );
}

export function renderReportPdf(data: ReportPdfData): Promise<Buffer> {
  return renderToBuffer(<ReportDocument data={data} />);
}
