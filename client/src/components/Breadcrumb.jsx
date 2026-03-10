import './Breadcrumb.css';

export default function Breadcrumb({ level, selectedDepartment, selectedProvince, onNavigate }) {
  return (
    <nav className="breadcrumb" aria-label="Navegación del mapa">
      <span
        className={level === 0 ? 'breadcrumb-current' : 'breadcrumb-link'}
        onClick={() => level > 0 && onNavigate(0)}
        role={level > 0 ? 'button' : undefined}
        tabIndex={level > 0 ? 0 : undefined}
      >
        Perú
      </span>

      {level >= 1 && selectedDepartment && (
        <>
          <span className="breadcrumb-separator">&gt;</span>
          <span
            className={level === 1 ? 'breadcrumb-current' : 'breadcrumb-link'}
            onClick={() => level > 1 && onNavigate(1)}
            role={level > 1 ? 'button' : undefined}
            tabIndex={level > 1 ? 0 : undefined}
          >
            {selectedDepartment.name}
          </span>
        </>
      )}

      {level >= 2 && selectedProvince && (
        <>
          <span className="breadcrumb-separator">&gt;</span>
          <span className="breadcrumb-current">
            {selectedProvince.name}
          </span>
        </>
      )}
    </nav>
  );
}
