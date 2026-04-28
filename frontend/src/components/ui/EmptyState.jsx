export default function EmptyState({ icon: Icon, title, desc, className = '', children }) {
  return (
    <div className={`empty-state ${className}`}>
      {Icon && <Icon size={40} className="empty-icon" />}
      {title && <p className="empty-title">{title}</p>}
      {desc && <p className="empty-desc">{desc}</p>}
      {children}
    </div>
  );
}
