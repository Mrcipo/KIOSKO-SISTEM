const COLORS = {
  blue:   'badge-blue',
  green:  'badge-green',
  yellow: 'badge-yellow',
  red:    'badge-red',
  gray:   'badge-gray',
  orange: 'badge-orange',
};

export default function Badge({ color = 'gray', className = '', children }) {
  return (
    <span className={`${COLORS[color] ?? 'badge-gray'} ${className}`}>
      {children}
    </span>
  );
}
