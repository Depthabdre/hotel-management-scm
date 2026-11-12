import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from '@react-pdf/renderer';
import path from 'path';

const LOGO_URL = path.join(process.cwd(), 'assets/logo.png');

const C = {
  lime: '#D9F99D',
  ink: '#111827',
  muted: '#6B7280',
  border: '#E5E7EB',
  zebra: '#FAFAF9',
};

export type AuditPdfRow = {
  createdAt: Date;
  user: { firstName: string; lastName: string; role: string } | null;
  action: string;
  entity: string;
  entityId: number | null;
  summary: string;
};

export type AuditPdfData = {
  rows: AuditPdfRow[];
  total: number;
  cap: number;
  filters: { from?: Date; to?: Date; entity?: string; action?: string; userId?: number };
};

const styles = StyleSheet.create({
  page: {
    paddingVertical: 40,
    paddingHorizontal: 40,
    fontSize: 8.5,
    fontFamily: 'Helvetica',
    color: C.ink,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  logo: { height: 32, marginLeft: -10, objectFit: 'contain' },
  title: { fontSize: 16, fontFamily: 'Helvetica-Bold' },
  sub: { fontSize: 8, color: C.muted, marginTop: 5, textAlign: 'right' },
  accent: {
    height: 2,
    backgroundColor: C.lime,
    borderRadius: 999,
    marginBottom: 16,
  },

  thead: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: C.ink, paddingBottom: 5 },
  tr: {
    flexDirection: 'row',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  th: { fontSize: 7, color: C.muted, letterSpacing: 0.6 },
  cell: { fontSize: 8.5, paddingRight: 6 },
  cTime: { width: '14%' },
  cUser: { width: '20%' },
  cAction: { width: '16%' },
  cEntity: { width: '17%' },
  cSummary: { width: '33%' },
  dim: { color: C.muted },
  roleLine: { fontSize: 7, marginTop: 1 },
  note: { fontSize: 8, color: C.muted, marginBottom: 10 },
  footer: {
    position: 'absolute',
    bottom: 28,
    left: 40,
    right: 40,
    textAlign: 'center',
    fontSize: 7.5,
    color: C.muted,
  },
});

const dateOf = (d: Date) => d.toISOString().slice(0, 10);
const timeOf = (d: Date) => d.toISOString().slice(11, 16);

function filterLine(f: AuditPdfData['filters']) {
  const parts: string[] = [];
  if (f.from) parts.push(`from ${f.from.toISOString().slice(0, 10)}`);
  if (f.to) parts.push(`to ${f.to.toISOString().slice(0, 10)}`);
  if (f.entity) parts.push(`entity ${f.entity}`);
  if (f.action) parts.push(`action ${f.action}`);
  if (f.userId) parts.push(`user #${f.userId}`);
  return parts.length ? parts.join(' · ') : 'no filters';
}

function AuditDocument({ data }: { data: AuditPdfData }) {
  const truncated = data.total > data.rows.length;
  return (
    <Document title="Audit Log">
      <Page size="A4" style={styles.page}>
        <View
          style={[
            styles.header,
            { marginTop: '15px', marginBottom: '10px', display: 'flex', alignItems: 'flex-end' },
          ]}
          fixed
        >
          <View>
            <Image src={LOGO_URL} style={styles.logo} />
            <Text style={[styles.title, { marginTop: '10px', marginLeft: '2px' }]}>Audit Log</Text>
            <Text style={[styles.sub, { marginLeft: '2px' }]}>{filterLine(data.filters)}</Text>
          </View>
          <View>
            <Text style={styles.sub}>
              {truncated ? `showing ${data.rows.length} of ${data.total}` : `${data.total} entries`}
            </Text>
          </View>
        </View>
        <View style={styles.accent} />

        {truncated && (
          <Text style={styles.note}>
            Showing the most recent {data.cap}. Narrow the date range or filters to export the rest.
          </Text>
        )}

        <View style={styles.thead} fixed>
          <Text style={[styles.th, styles.cTime]}>TIME (UTC)</Text>
          <Text style={[styles.th, styles.cUser]}>USER</Text>
          <Text style={[styles.th, styles.cAction]}>ACTION</Text>
          <Text style={[styles.th, styles.cEntity]}>ENTITY</Text>
          <Text style={[styles.th, styles.cSummary]}>SUMMARY</Text>
        </View>

        {data.rows.length === 0 && <Text style={styles.note}>No entries match these filters.</Text>}

        {data.rows.map((r, i) => (
          <View key={i} style={styles.tr} wrap={false}>
            <View style={styles.cTime}>
              <Text style={styles.cell}>{dateOf(r.createdAt)}</Text>
              <Text style={[styles.cell, styles.dim, styles.roleLine]}>{timeOf(r.createdAt)}</Text>
            </View>
            <View style={styles.cUser}>
              <Text style={styles.cell}>
                {r.user ? `${r.user.firstName} ${r.user.lastName}` : 'System'}
              </Text>
              {r.user ? (
                <Text
                  style={[
                    styles.cell,
                    styles.dim,
                    styles.roleLine,
                    { textTransform: 'capitalize' },
                  ]}
                >
                  {r.user.role.toLowerCase().split('_').join(' ')}
                </Text>
              ) : null}
            </View>
            <Text style={[styles.cell, styles.cAction]}>{r.action}</Text>
            <Text style={[styles.cell, styles.cEntity]}>
              {r.entity}
              {r.entityId != null ? <Text style={styles.dim}> #{r.entityId}</Text> : null}
            </Text>
            <Text style={[styles.cell, styles.cSummary]}>{r.summary}</Text>
          </View>
        ))}

        <Text
          style={styles.footer}
          fixed
          render={({ pageNumber, totalPages }) =>
            `Hill Side Hotel · audit export · page ${pageNumber} of ${totalPages}`
          }
        />
      </Page>
    </Document>
  );
}

export function renderAuditPdf(data: AuditPdfData): Promise<Buffer> {
  return renderToBuffer(<AuditDocument data={data} />);
}
