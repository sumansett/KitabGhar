export default function Stars({ value = 0, count, small = false, onChange }) {
  const rounded = Math.round(value);
  return (
    <span className={`stars ${small ? 'stars-sm' : ''}`} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className={`star ${n <= rounded ? 'on' : ''} ${onChange ? 'clickable' : ''}`}
          onClick={onChange ? () => onChange(n) : undefined}
          role={onChange ? 'button' : undefined}
          aria-label={onChange ? `Rate ${n}` : undefined}
        >
          ★
        </span>
      ))}
      {count !== undefined && <span className="stars-count">{value ? value.toFixed(1) : 'New'}{count ? ` (${count})` : ''}</span>}
    </span>
  );
}
