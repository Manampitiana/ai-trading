const styles: Record<string, string> = {
  BUY: 'bg-bull/10 text-bull ring-bull/30',
  SELL: 'bg-bear/10 text-bear ring-bear/30',
  WAIT: 'bg-wait/10 text-wait ring-wait/30',
  'NO TRADE': 'bg-ink/10 text-ink ring-ink/20',
}

export default function Badge({ value }: { value: string }) {
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ring-1 ${styles[value] ?? 'bg-slate-100 text-slate-600 ring-slate-300'}`}>
      {value}
    </span>
  )
}