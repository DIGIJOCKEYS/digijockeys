import { Sheet } from '@/components/invoice/InvoiceDocument';
import { expensesByCategory, latestMonthsOf, shortMonth, totalsOf, type Movement } from '@/lib/finance';
import { formatDate, formatRupiah, nowInput, type InvoiceContact } from '@/lib/invoices';

interface FinanceDocumentProps {
  label: string;
  rows: Movement[];
  /** A year also gets the table per month. */
  year: number | null;
  contact: InvoiceContact;
}

/** The report of one period on paper, in the style of the invoice. */
export default function FinanceDocument({ label, rows, year, contact }: FinanceDocumentProps) {
  const { income, expense, balance } = totalsOf(rows);
  const categories = expensesByCategory(rows);

  return (
    <Sheet title="Laporan Keuangan" number={label} note={null} closing={false} contact={contact}>
      <div className="inv-key">
        <div><p>Sisa uang</p><p className="inv-big">{formatRupiah(balance)}</p></div>
        <div>
          <p>Uang masuk</p><strong>{formatRupiah(income)}</strong>
          <p>Uang keluar</p><strong>{formatRupiah(expense)}</strong>
        </div>
      </div>

      {categories.length > 0 && (
        <section className="inv-part">
          <p className="inv-heading">Uang keluar untuk apa</p>
          <table className="inv-table">
            <thead><tr><th className="inv-no">No</th><th>Kategori</th><th className="inv-amount">Jumlah</th></tr></thead>
            <tbody>{categories.map((row, index) => <tr key={row.category}><td className="inv-no">{index + 1}</td><td>{row.category}</td><td className="inv-amount">{formatRupiah(row.amount)}</td></tr>)}</tbody>
          </table>
        </section>
      )}

      {year !== null && (
        <section className="inv-part">
          <p className="inv-heading">Per bulan</p>
          <table className="inv-table">
            <thead><tr><th className="inv-no">No</th><th>Bulan</th><th className="inv-amount">Masuk</th><th className="inv-amount">Keluar</th><th className="inv-amount">Sisa</th></tr></thead>
            <tbody>
              {latestMonthsOf(rows, year, nowInput().slice(0, 10)).map((row, index) => (
                <tr key={row.month}><td className="inv-no">{index + 1}</td><td>{shortMonth(row.month)}</td><td className="inv-amount">{formatRupiah(row.income)}</td><td className="inv-amount">{formatRupiah(row.expense)}</td><td className="inv-amount">{formatRupiah(row.balance)}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section className="inv-part">
        <p className="inv-heading">Rincian</p>
        {rows.length === 0 ? <p>Tidak ada uang masuk atau keluar pada periode ini.</p> : (
          <table className="inv-table">
            <thead><tr><th className="inv-no">No</th><th>Waktu</th><th>Keterangan</th><th className="inv-amount">Masuk</th><th className="inv-amount">Keluar</th></tr></thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.id}>
                  <td className="inv-no">{index + 1}</td>
                  <td className="inv-small">{formatDate(row.time)}</td>
                  <td>{row.title}<p className="inv-small inv-soft">{row.note}</p></td>
                  <td className="inv-amount">{row.kind === 'income' && formatRupiah(row.amount)}</td>
                  <td className="inv-amount">{row.kind === 'expense' && formatRupiah(row.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </Sheet>
  );
}
