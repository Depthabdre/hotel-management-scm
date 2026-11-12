import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from '@react-pdf/renderer';
import { Prisma } from '@prisma/client';
import { InvoiceWithRelations } from '../serializers/invoice.serializer';
import { SERVICE_RATE, VAT_RATE } from '../config/billing';
import path from 'path';

const LOGO_URL = path.join(process.cwd(), 'assets/logo.png');

const COLORS = {
  lime: '#D9F99D',
  limeSoft: '#F7FEE7',
  limeInk: '#3F6212',
  ink: '#111827',
  muted: '#6B7280',
  border: '#E5E7EB',
};

const styles = StyleSheet.create({
  page: {
    paddingVertical: 44,
    paddingHorizontal: 46,
    fontSize: 10,
    fontFamily: 'Helvetica',
    color: COLORS.ink,
  },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  logo: { height: 35, marginLeft: -12, objectFit: 'contain' },
  hotel: { fontSize: 15, fontFamily: 'Helvetica-Bold', letterSpacing: 0.3 },
  address: { fontSize: 8, color: COLORS.muted, marginTop: 7 },

  badge: {
    backgroundColor: COLORS.lime,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  badgeText: { fontSize: 9, fontFamily: 'Helvetica-Bold', color: COLORS.limeInk, letterSpacing: 1 },

  accent: {
    height: 4,
    backgroundColor: COLORS.lime,
    borderRadius: 999,
    marginTop: 18,
    marginBottom: 22,
  },

  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 26 },
  metaCol: { width: '48%' },
  label: { fontSize: 7.5, color: COLORS.muted, letterSpacing: 1, marginBottom: 4 },
  metaValue: { fontSize: 11, fontFamily: 'Helvetica-Bold' },
  metaSub: { fontSize: 9, color: COLORS.muted, marginTop: 3 },

  pill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingVertical: 3,
    paddingHorizontal: 9,
    marginTop: 6,
  },
  pillText: { fontSize: 8, fontFamily: 'Helvetica-Bold', letterSpacing: 0.5 },

  section: { fontSize: 9, fontFamily: 'Helvetica-Bold', letterSpacing: 0.8, marginBottom: 8 },
  thead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.ink,
    paddingBottom: 6,
  },
  th: { fontSize: 7.5, color: COLORS.muted, letterSpacing: 1 },
  tr: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tdDesc: { fontSize: 10 },
  tdAmt: { fontSize: 10 },

  panel: { backgroundColor: COLORS.limeSoft, borderRadius: 14, padding: 16, marginTop: 22 },
  panelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 7 },
  panelLabel: { fontSize: 10, color: COLORS.muted },
  panelValue: { fontSize: 10 },

  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.lime,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 6,
  },
  totalLabel: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.limeInk,
    letterSpacing: 0.5,
  },
  totalValue: { fontSize: 13, fontFamily: 'Helvetica-Bold', color: COLORS.limeInk },

  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  balanceLabel: { fontSize: 11, fontFamily: 'Helvetica-Bold' },
  balanceValue: { fontSize: 12, fontFamily: 'Helvetica-Bold' },

  footer: {
    position: 'absolute',
    bottom: 34,
    left: 46,
    right: 46,
    textAlign: 'center',
    fontSize: 8,
    color: COLORS.muted,
  },
});

const pct = (rate: Prisma.Decimal) => `${rate.mul(100).toFixed(0)}%`;

const statusStyle = (status: string) =>
  status === 'PAID'
    ? { bg: COLORS.lime, fg: COLORS.limeInk }
    : status === 'VOID'
      ? { bg: '#F3F4F6', fg: COLORS.muted }
      : { bg: '#FEF3C7', fg: '#92400E' };

function InvoiceDocument({ invoice }: { invoice: InvoiceWithRelations }) {
  const money = (d: Prisma.Decimal) => `${d.toFixed(2)} ${invoice.currency}`;

  const amountPaid = invoice.payments
    .filter((p) => p.status === 'COMPLETED')
    .reduce((sum, p) => sum.add(p.amount), new Prisma.Decimal(0));

  const status = statusStyle(invoice.status);

  return (
    <Document title={`Invoice ${invoice.number}`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Image src={LOGO_URL} style={styles.logo} />
            <Text style={styles.address}>Addis Ababa, Ethiopia</Text>
          </View>
        </View>

        <View style={styles.accent} />

        <View style={styles.metaRow}>
          <View style={styles.metaCol}>
            <Text style={styles.label}>BILLED TO</Text>
            <Text style={styles.metaValue}>{invoice.billedTo}</Text>
            <Text style={styles.metaSub}>Guest: {invoice.reservation.guest.fullName}</Text>
          </View>
          <View style={styles.metaCol}>
            <Text style={styles.label}>INVOICE NUMBER</Text>
            <Text style={styles.metaValue}>{invoice.number}</Text>
            <Text style={styles.metaSub}>Issued {invoice.issuedAt.toISOString().slice(0, 10)}</Text>
            <View style={{ marginTop: 4 }}>
              <Text>
                Status:{' '}
                <Text style={[styles.pillText, { color: status.fg }]}>{invoice.status}</Text>
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.section}>CHARGES</Text>
        <View style={styles.thead}>
          <Text style={styles.th}>DESCRIPTION</Text>
          <Text style={styles.th}>AMOUNT</Text>
        </View>
        {invoice.items.map((item) => (
          <View key={item.id} style={styles.tr}>
            <Text style={styles.tdDesc}>{item.description}</Text>
            <Text style={styles.tdAmt}>{money(item.amount)}</Text>
          </View>
        ))}

        <View style={styles.panel}>
          <View style={styles.panelRow}>
            <Text style={styles.panelLabel}>Subtotal</Text>
            <Text style={styles.panelValue}>{money(invoice.subtotal)}</Text>
          </View>
          <View style={styles.panelRow}>
            <Text style={styles.panelLabel}>Service charge ({pct(SERVICE_RATE)})</Text>
            <Text style={styles.panelValue}>{money(invoice.serviceCharge)}</Text>
          </View>
          <View style={styles.panelRow}>
            <Text style={styles.panelLabel}>VAT ({pct(VAT_RATE)})</Text>
            <Text style={styles.panelValue}>{money(invoice.vat)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>TOTAL</Text>
            <Text style={styles.totalValue}>{money(invoice.total)}</Text>
          </View>
        </View>

        {invoice.payments.length > 0 && (
          <View style={{ marginTop: 22 }}>
            <Text style={styles.section}>PAYMENTS</Text>
            {invoice.payments.map((p) => (
              <View key={p.id} style={styles.tr}>
                <Text style={styles.tdDesc}>
                  {p.method}
                  {p.reference ? ` (${p.reference})` : ''}
                </Text>
                <Text style={styles.tdAmt}>{money(p.amount)}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.balanceRow}>
          <Text style={styles.balanceLabel}>Amount paid</Text>
          <Text style={styles.balanceValue}>{money(amountPaid)}</Text>
        </View>
        <View style={[styles.balanceRow, { marginTop: 0, borderTopWidth: 0, paddingTop: 4 }]}>
          <Text style={styles.balanceLabel}>Balance due</Text>
          <Text style={styles.balanceValue}>{money(invoice.total.sub(amountPaid))}</Text>
        </View>

        <Text style={styles.footer}>
          Thank you for staying with us. Hill Side Hotel, Addis Ababa, Ethiopia
        </Text>
      </Page>
    </Document>
  );
}

export function renderInvoicePdf(invoice: InvoiceWithRelations): Promise<Buffer> {
  return renderToBuffer(<InvoiceDocument invoice={invoice} />);
}
