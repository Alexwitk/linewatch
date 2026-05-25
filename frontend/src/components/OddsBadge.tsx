export default function OddsBadge({ price }: { price: number }) {
  const text = price > 0 ? `+${price}` : `${price}`;
  return <span className={price > 0 ? 'odds positive' : 'odds negative'}>{text}</span>;
}
