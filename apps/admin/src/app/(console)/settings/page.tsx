import { PageShell, PageHeader, Card, CardContent, EmptyState } from '@/components/ui';

export default function SettingsPage() {
  return (
    <PageShell>
      <PageHeader title="Ayarlar" description="Panel ve entegrasyon ayarları bu bölümde yer alacak." />
      <Card>
        <CardContent>
          <EmptyState className="text-center">Yakında.</EmptyState>
        </CardContent>
      </Card>
    </PageShell>
  );
}
