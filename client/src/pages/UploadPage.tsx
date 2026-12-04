import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { uploadDocument } from '@/services/api';
import { getErrorMessage } from '@/utils/errors';

const MAX_BYTES = 5 * 1024 * 1024;

function validateFile(file: File) {
  const name = file.name.toLowerCase();
  if (!name.endsWith('.txt') && !name.endsWith('.pdf')) return 'Upload a TXT or text-based PDF file.';
  if (file.size === 0) return 'The file is empty.';
  if (file.size > MAX_BYTES) return 'File exceeds the 5 MB limit.';
  return '';
}

export function UploadPage() {
  const { projectId = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const upload = useMutation({
    mutationFn: (next: File) => uploadDocument(projectId, next, setProgress),
    onSuccess: async (version) => {
      await queryClient.invalidateQueries({ queryKey: ['versions', projectId] });
      await queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(`Version ${version.versionNumber} stored`);
      navigate(`/projects/${projectId}`);
    },
    onError: (uploadError) => {
      setError(getErrorMessage(uploadError));
      toast.error(getErrorMessage(uploadError));
    },
  });

  function choose(next: File | null) {
    if (!next) return;
    const message = validateFile(next);
    setError(message);
    setFile(message ? null : next);
    setProgress(0);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Versions"
        title="Upload a brief"
        description="TXT and text-based PDF files are accepted. Each upload is stored as a new version."
        action={<Button variant="secondary" asChild><Link to={`/projects/${projectId}`}>Back to project</Link></Button>}
      />
      <Card>
        <label
          htmlFor="brief-file"
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            choose(event.dataTransfer.files[0] ?? null);
          }}
          className={`block cursor-pointer rounded-2xl border border-dashed px-6 py-14 text-center ${dragging ? 'border-navy bg-mist' : 'border-line bg-white'}`}
        >
          <p className="font-display text-2xl text-navy">Drop the revised brief</p>
          <p className="mt-2 text-sm text-slate-600">or choose a file up to 5 MB</p>
          <input
            id="brief-file"
            className="sr-only"
            type="file"
            accept=".txt,.pdf,text/plain,application/pdf"
            onChange={(event) => choose(event.target.files?.[0] ?? null)}
          />
        </label>
        {file ? <p className="mt-4 text-sm text-navy">Selected: {file.name}</p> : null}
        {error ? <p className="mt-3 text-sm text-[#8d2f2f]" role="alert">{error}</p> : null}
        {upload.isPending ? (
          <div className="mt-4" aria-live="polite">
            <div className="h-2 overflow-hidden rounded-full bg-mist">
              <div className="h-full bg-navy" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-2 text-sm text-slate-500">Uploading {progress}%</p>
          </div>
        ) : null}
        <Button className="mt-5" disabled={!file || upload.isPending} onClick={() => file && upload.mutate(file)}>
          {upload.isPending ? 'Uploading…' : 'Store version'}
        </Button>
      </Card>
    </div>
  );
}
