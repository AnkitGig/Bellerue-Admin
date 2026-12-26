import { toast } from 'sonner';
export function ImageUpload({ label, value, onChange }: { label: string; value?: string; onChange: (url: string) => void }) {
  return (
    <div className="text-sm">
      <label className="block">{label}<input className="input" type="file" accept="image/png,image/jpeg" onChange={(e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 2_000_000) return void toast.error('Choose a PNG or JPG under 2 MB.');
        onChange(URL.createObjectURL(file));
      }} /></label>
      {value && <img src={value} alt={label} className="mt-2 h-24 rounded border object-contain" />}
    </div>
  );
}
