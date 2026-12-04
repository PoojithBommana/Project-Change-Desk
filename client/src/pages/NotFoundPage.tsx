import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-16 text-center">
      <h1 className="font-display text-4xl text-navy">That page is not on this desk</h1>
      <p className="mt-3 text-sm text-slate-600">The link may belong to another organisation, or the page has moved.</p>
      <Button className="mt-6" asChild>
        <Link to="/">Back to your desk</Link>
      </Button>
    </div>
  );
}
