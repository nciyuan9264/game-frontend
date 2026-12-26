export const observePreferenceKey = 'azul-auto-observe';
export function ObservePreference({ enabled, onChange }: { enabled: boolean; onChange: (enabled: boolean) => void }) {
  return <label className="az-observe-preference"><span>自动查看对手作品</span>
    <input type="checkbox" role="switch" checked={enabled} onChange={event => onChange(event.target.checked)} />
  </label>;
}
