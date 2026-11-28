"use client";

import { useMemo } from "react";
import { ArrowDownRight, ArrowUpRight, BarChart3, Megaphone, Wallet } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatIdr, summarizeFinanceEntries, type FinanceEntry } from "@/lib/finance/types";
import type { ContentItem } from "@/lib/marketing/types";
import { Panel } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import styles from "./business-dashboard.module.css";

const chartData = [
  { name: "Sen", masuk: 1250000, keluar: 360000, konten: 2 },
  { name: "Sel", masuk: 840000, keluar: 180000, konten: 1 },
  { name: "Rab", masuk: 1760000, keluar: 420000, konten: 3 },
  { name: "Kam", masuk: 920000, keluar: 250000, konten: 2 },
  { name: "Jum", masuk: 2180000, keluar: 570000, konten: 4 },
  { name: "Sab", masuk: 640000, keluar: 140000, konten: 1 },
  { name: "Min", masuk: 900000, keluar: 210000, konten: 2 },
];

function FinanceCards({ entries }: { entries: FinanceEntry[] }) {
  const summary = useMemo(() => summarizeFinanceEntries(entries), [entries]);
  return <div className={styles.kpis}>
    <div className={styles.kpi}><span className={styles.kpiIcon}><Wallet size={18}/></span><span className={styles.kpiLabel}>Saldo Bersih</span><strong>{formatIdr(summary.netBalance)}</strong><small>{entries.length} transaksi tercatat</small></div>
    <div className={styles.kpi}><span className={`${styles.kpiIcon} ${styles.green}`}><ArrowUpRight size={18}/></span><span className={styles.kpiLabel}>Pemasukan Bulan Ini</span><strong>{formatIdr(summary.monthIncome)}</strong><small>Total {formatIdr(summary.totalIncome)}</small></div>
    <div className={styles.kpi}><span className={`${styles.kpiIcon} ${styles.red}`}><ArrowDownRight size={18}/></span><span className={styles.kpiLabel}>Pengeluaran Bulan Ini</span><strong>{formatIdr(summary.monthExpense)}</strong><small>Total {formatIdr(summary.totalExpense)}</small></div>
  </div>;
}

export function BusinessDashboard({ entries, content }: { entries: FinanceEntry[]; content: ContentItem[] }) {
  const scheduled = content.filter((item) => item.status === "scheduled" || item.status === "published").length;
  const drafts = content.filter((item) => item.status === "brief" || item.status === "draft").length;
  return <div className={styles.page}>
    <SectionHeading title="Business Overview" description="Ringkasan keuangan, marketing, pekerjaan aktif, dan performa operasional DigiJockeys." />
    <section><div className={styles.sectionTitle}><Wallet size={17}/> Keuangan</div><FinanceCards entries={entries}/></section>
    <div className={styles.grid}>
      <Panel label="Arus Kas 7 Hari Terakhir"><div className={styles.chart}><ResponsiveContainer width="100%" height={280}><AreaChart data={chartData}><defs><linearGradient id="incomeFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity={.28}/><stop offset="100%" stopColor="#10b981" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/><XAxis dataKey="name" tickLine={false} axisLine={false}/><YAxis hide/><Tooltip formatter={(value) => formatIdr(Number(value))}/><Area type="monotone" dataKey="masuk" stroke="#10b981" fill="url(#incomeFill)" strokeWidth={2}/><Area type="monotone" dataKey="keluar" stroke="#ef4444" fill="transparent" strokeWidth={2}/></AreaChart></ResponsiveContainer></div></Panel>
      <Panel label="Marketing"><div className={styles.marketingStats}><div><Megaphone size={19}/><strong>{content.length}</strong><span>Konten terdaftar</span></div><div><BarChart3 size={19}/><strong>{scheduled}</strong><span>Terjadwal / published</span></div><div><strong>{drafts}</strong><span>Draft dan brief</span></div></div><div className={styles.chartSmall}><ResponsiveContainer width="100%" height={154}><BarChart data={chartData}><XAxis dataKey="name" tickLine={false} axisLine={false}/><Tooltip/><Bar dataKey="konten" fill="#3b82f6" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></div></Panel>
    </div>
  </div>;
}

export function FinanceOverview({ entries }: { entries: FinanceEntry[] }) { return <div className={styles.page}><SectionHeading title="Finance Overview" description="Laporan keuangan, tren arus kas, dan posisi saldo DigiJockeys."/><FinanceCards entries={entries}/><Panel label="Grafik Arus Kas"><div className={styles.chart}><ResponsiveContainer width="100%" height={330}><AreaChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/><XAxis dataKey="name"/><YAxis/><Tooltip formatter={(value) => formatIdr(Number(value))}/><Area type="monotone" dataKey="masuk" stroke="#10b981" fill="#10b98133"/><Area type="monotone" dataKey="keluar" stroke="#ef4444" fill="#ef444422"/></AreaChart></ResponsiveContainer></div></Panel></div>; }

export function MarketingOverview({ content }: { content: ContentItem[] }) { const active = content.filter((x) => x.status !== "published").length; return <div className={styles.page}><SectionHeading title="Marketing Overview" description="Performa konten, pekerjaan marketing, dan jadwal publikasi."/><div className={styles.kpis}><div className={styles.kpi}><span className={styles.kpiIcon}><Megaphone size={18}/></span><span className={styles.kpiLabel}>Konten Terdaftar</span><strong>{content.length}</strong><small>Seluruh pipeline konten</small></div><div className={styles.kpi}><span className={`${styles.kpiIcon} ${styles.green}`}><BarChart3 size={18}/></span><span className={styles.kpiLabel}>Konten Aktif</span><strong>{active}</strong><small>Belum published</small></div><div className={styles.kpi}><span className={styles.kpiIcon}><ArrowUpRight size={18}/></span><span className={styles.kpiLabel}>Published</span><strong>{content.filter(x => x.status === "published").length}</strong><small>Konten selesai</small></div></div><Panel label="Aktivitas Konten Mingguan"><div className={styles.chart}><ResponsiveContainer width="100%" height={320}><BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/><XAxis dataKey="name"/><YAxis allowDecimals={false}/><Tooltip/><Bar dataKey="konten" name="Konten" fill="#3b82f6" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div></Panel></div>; }
