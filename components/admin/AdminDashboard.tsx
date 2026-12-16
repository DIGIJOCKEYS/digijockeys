'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BriefcaseBusiness, FolderKanban, MessageSquareQuote, Plus, ArrowUpRight } from 'lucide-react';

import PageHeader from '@/components/shared/PageHeader';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { createClient } from '@/lib/supabase/client';
import { statusLabels } from '@/components/admin/status';

const statisticDefaults = [
  {
    title: 'Total Layanan',
    value: '08',
    description: 'Layanan bisnis yang tersedia',
    icon: BriefcaseBusiness,
  },
  {
    title: 'Proyek Portofolio',
    value: '24',
    description: 'Proyek dalam portofolio Anda',
    icon: FolderKanban,
  },
  {
    title: 'Testimoni',
    value: '18',
    description: 'Testimoni pelanggan',
    icon: MessageSquareQuote,
  },
];

const recentProjects: { id: string; name: string; category: string; status: string; date: string }[] = [];

function getStatusVariant(status: string) {
  switch (status) {
    case 'Published':
      return 'default';
    case 'Ditinjau':
      return 'secondary';
    default:
      return 'outline';
  }
}

export default function DashboardPage() {
  const router = useRouter();
  const [statistics, setStatistics] = useState(statisticDefaults.map((item) => ({ ...item, value: '0' })));
  const [projects, setProjects] = useState(recentProjects);
  useEffect(() => {
    void (async () => {
      const db = createClient();
      const [services, portfolio, reviews] = await Promise.all([
        db.from('services').select('id', { count: 'exact', head: true }),
        db.from('portfolio_projects').select('id, project_name, category, status, updated_at').order('updated_at', { ascending: false }).limit(4),
        db.from('testimonials').select('id', { count: 'exact', head: true }),
      ]);
      setStatistics((current) => current.map((item) => ({ ...item, value: item.title === 'Total Layanan' ? String(services.count ?? 0) : item.title === 'Proyek Portofolio' ? String(portfolio.data?.length ?? 0) : String(reviews.count ?? 0) })));
      setProjects((portfolio.data ?? []).map((p) => ({ id: p.id, name: p.project_name, category: p.category, status: p.status === 'published' ? 'Published' : 'Draft', date: new Date(p.updated_at).toLocaleDateString('id-ID') })));
    })();
  }, []);
  return (
    <div className="space-y-8">
      {/* Page Header */}
      <PageHeader
        title="Ringkasan Dasbor"
        description="Pantau performa bisnis dan kelola konten Anda."
        action={
            <Button onClick={() => router.push('/admin/portfolio')}>
            <Plus className="size-4" />
            Tambah Baru
          </Button>
        }
      />

      {/* Statistics */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {statistics.map((item) => {
          const Icon = item.icon;

          return (
            <Card key={item.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardDescription>{item.title}</CardDescription>

                <div className="rounded-lg bg-primary/10 p-2 text-primary">
                  <Icon className="size-4" />
                </div>
              </CardHeader>

              <CardContent>
                <CardTitle className="text-2xl font-bold">{item.value}</CardTitle>

                <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </section>

      {/* Recent Projects */}
      <section>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="space-y-1">
              <CardTitle>Proyek Terbaru</CardTitle>
              <CardDescription>Ringkasan proyek portofolio terbaru Anda.</CardDescription>
            </div>

              <Button variant="outline" size="sm" onClick={() => router.push('/admin/portfolio')}>
              Lihat Semua
              <ArrowUpRight className="size-4" />
              </Button>
          </CardHeader>

          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama Proyek</TableHead>
                    <TableHead>Kategori</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Terakhir Diperbarui</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {projects.map((project) => (
                    <TableRow key={project.id}>
                      <TableCell className="font-medium">{project.name}</TableCell>

                      <TableCell className="text-muted-foreground">{project.category}</TableCell>

                      <TableCell>
                        <Badge variant={getStatusVariant(project.status)}>{statusLabels[project.status]}</Badge>
                      </TableCell>

                      <TableCell className="text-muted-foreground">{project.date}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
