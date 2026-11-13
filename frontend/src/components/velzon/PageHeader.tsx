import React from 'react';
import { NavLink } from 'react-router-dom';

export interface BreadcrumbItem {
  label: string;
  path?: string;
}

export interface PageHeaderProps {
  title: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
  subtitle?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  breadcrumbs = [],
  actions,
  subtitle,
}) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b border-[#e9ebec] dark:border-[#2a2f34] gap-3">
      <div>
        <h4 className="text-[18px] sm:text-[20px] font-semibold text-[#495057] dark:text-[#ced4da] tracking-tight mb-1">
          {title}
        </h4>
        {subtitle && (
          <p className="text-[12px] text-[#878a99] dark:text-[#6c757d] mb-1">
            {subtitle}
          </p>
        )}
        {breadcrumbs.length > 0 && (
          <nav className="flex items-center gap-1.5 text-[12px] text-[#878a99] dark:text-[#6c757d]">
            <NavLink
              to="/dashboard"
              className="hover:text-[#4eb529] dark:hover:text-[#a89ce6] transition-colors"
            >
              Velzon
            </NavLink>
            {breadcrumbs.map((item, idx) => (
              <React.Fragment key={idx}>
                <span>/</span>
                {item.path ? (
                  <NavLink
                    to={item.path}
                    className="hover:text-[#4eb529] dark:hover:text-[#a89ce6] transition-colors"
                  >
                    {item.label}
                  </NavLink>
                ) : (
                  <span className="text-[#495057] dark:text-[#ced4da] font-medium">
                    {item.label}
                  </span>
                )}
              </React.Fragment>
            ))}
          </nav>
        )}
      </div>

      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
};

