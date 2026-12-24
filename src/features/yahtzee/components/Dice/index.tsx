import { Check, LockKeyhole, Sparkles } from 'lucide-react';
const pips: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export function DiceFace({ value }: { value: number }) {
  return <span className="yz-dice-face" aria-hidden="true">{value ? Array.from({ length: 9 }, (_, i) => <i key={i} className={pips[value]?.includes(i) ? 'yz-pip-on' : ''} />) : <Sparkles size={20} />}</span>;
}
export function Dice({ dice, held, disabled = true, onHold, settled = false }: { dice: number[]; held: boolean[]; disabled?: boolean; onHold?: (index: number) => void; settled?: boolean }) {
  return <div className="yz-dice-row">{dice.map((value, index) => <div key={index} className={held[index] ? 'yz-die yz-held' : 'yz-die'}>
    <button type="button" disabled={disabled} onClick={() => onHold?.(index)} aria-pressed={held[index]} aria-label={`骰子 ${index + 1}，${value ? `${value} 点，${held[index] ? '已保留，点击松开' : settled ? '已落定' : '点击保留'}` : '尚未掷出'}`} data-testid={`die-${index}`}><DiceFace value={value} />{held[index] && <span className="yz-held-check"><Check size={11} /></span>}</button>
    <small>{held[index] ? <><LockKeyhole size={10} />已保留</> : settled ? '已落定' : value ? '可重掷' : `0${index + 1}`}</small>
  </div>)}</div>;
}
